import { generateText, Output, type LanguageModel } from 'ai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { z } from 'zod';
import { config } from '../config.js';

const questionSchema = z.object({
  text: z.string(),
  options: z.array(z.string()).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string(),
  sourceQuote: z.string(),
});

const quizResponseSchema = z.object({
  questions: z.array(questionSchema),
});

export type GeneratedQuestion = z.infer<typeof questionSchema>;

// ─── Repo module decomposition schema ───────────────────────────────────────

const moduleSchema = z.object({
  name: z.string(),
  description: z.string(),
  files: z.array(z.string()),
});

const decompositionSchema = z.object({
  modules: z.array(moduleSchema),
});

export type DecomposedModule = z.infer<typeof moduleSchema>;

// ─── Code quiz question schema (includes file path + line info) ─────────────

const codeQuestionSchema = z.object({
  text: z.string(),
  options: z.array(z.string()).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string(),
  sourceQuote: z.string(),
  sourceFile: z.string().optional(),
  sourceLine: z.number().optional(),
});

const codeQuizResponseSchema = z.object({
  questions: z.array(codeQuestionSchema),
});

export type GeneratedCodeQuestion = z.infer<typeof codeQuestionSchema>;

// ─── Provider registry ──────────────────────────────────────────────────────

const PROVIDERS: Record<string, () => (modelId: string) => LanguageModel> = {
  anthropic: () => {
    if (!config.anthropic.apiKey) {
      throw new Error('ANTHROPIC_API_KEY is not configured');
    }
    return createAnthropic({ apiKey: config.anthropic.apiKey });
  },
};

export function getModel(): LanguageModel {
  const providerName = config.ai.provider;
  const factory = PROVIDERS[providerName];
  if (!factory) {
    throw new Error(`Unknown AI provider: ${providerName}. Supported: ${Object.keys(PROVIDERS).join(', ')}`);
  }
  return factory()(config.ai.model);
}

const DIFFICULTY_INSTRUCTIONS: Record<string, string> = {
  easy: `- Questions should test direct recall of facts explicitly stated in the text
- The correct answer should be obvious to someone who read the article
- Wrong options should be clearly distinguishable from the correct answer
- Avoid inference or synthesis — stick to what is directly stated`,
  medium: `- Questions should require understanding, not just recall
- Some questions should require connecting ideas from different parts of the article
- Wrong options should be plausible but distinguishable with careful reading
- Mix recall and inference questions`,
  hard: `- Questions should require synthesis across multiple concepts in the article
- Wrong options should be highly plausible — subtle distinctions matter
- Include questions that test nuanced understanding and edge cases
- Require the reader to draw inferences not explicitly stated
- At least one question should require understanding implications or consequences`,
};

function buildSystemPrompt(difficulty: string): string {
  const difficultyGuide = DIFFICULTY_INSTRUCTIONS[difficulty] ?? DIFFICULTY_INSTRUCTIONS.medium;

  return `You are a quiz generator. Given an article, create multiple-choice questions that test comprehension of the key concepts.

Difficulty level: ${difficulty.toUpperCase()}
${difficultyGuide}

Each question must:
- Have exactly 4 answer options
- Have one clearly correct answer
- Include an explanation of why the correct answer is right
- Include an exact quote from the article that supports the correct answer
- Cover different parts of the article (don't cluster questions around one section)

IMPORTANT — answer length bias:
- Users instinctively pick the longest answer option as correct, and it often IS correct. You MUST counteract this.
- Make ALL four options similar in length and detail. If the correct answer is long, make the wrong answers equally long. If the correct answer is short, keep the wrong answers short too.
- Do NOT make the correct answer more specific or detailed than the distractors — this is a dead giveaway.
- Vary which position (0-3) holds the correct answer across questions — do not cluster correct answers in one position.

Output ONLY valid JSON matching this schema:
{
  "questions": [
    {
      "text": "question text",
      "options": ["A", "B", "C", "D"],
      "correctIndex": 0,
      "explanation": "why A is correct",
      "sourceQuote": "exact quote from article"
    }
  ]
}`;
}

export async function generateQuizQuestions(
  markdown: string,
  questionsPerArticle: number,
  difficulty: string = 'medium',
): Promise<GeneratedQuestion[]> {
  const { output: object } = await generateText({
    model: getModel(),
    maxOutputTokens: 4096,
    output: Output.object({ schema: quizResponseSchema }),
    system: buildSystemPrompt(difficulty),
    messages: [
      {
        role: 'user',
        content: `Generate exactly ${questionsPerArticle} ${difficulty}-difficulty questions from this article:\n\n${markdown}`,
      },
    ],
  });

  if (!object) {
    throw new Error('Failed to generate quiz questions: no structured output returned');
  }
  return object.questions;
}

// ─── Repo module decomposition ──────────────────────────────────────────────

const DECOMPOSITION_SYSTEM_PROMPT = `You are a code architecture analyzer. Given a repository's file tree and README, decompose it into logical modules.

Each module should represent a coherent area of functionality (e.g., "Authentication", "Database Layer", "API Routes", "CLI Parser").

Rules:
- Return 3-20 modules depending on repo complexity
- Order modules by dependency (foundational first, feature modules later)
- Each module should contain 3-15 key source files
- Only include source code files (not configs, docs, tests, or assets)
- Group files that work together to implement a feature or layer
- Module names should be human-readable and descriptive

Output ONLY valid JSON matching this schema:
{
  "modules": [
    {
      "name": "Module Name",
      "description": "1-2 sentence description of what this module does",
      "files": ["src/auth/middleware.ts", "src/auth/session.ts"]
    }
  ]
}`;

export async function decomposeRepoModules(
  treeText: string,
  readme: string,
): Promise<DecomposedModule[]> {
  const userContent = readme
    ? `Here is the repository README:\n\n${readme.slice(0, 8000)}\n\nHere is the full file tree:\n\n${treeText}`
    : `Here is the full file tree:\n\n${treeText}`;

  const { output: object } = await generateText({
    model: getModel(),
    maxOutputTokens: 4096,
    output: Output.object({ schema: decompositionSchema }),
    system: DECOMPOSITION_SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userContent }],
  });

  if (!object) {
    throw new Error('Failed to decompose repo modules: no structured output returned');
  }
  return object.modules;
}

// ─── Code quiz generation ───────────────────────────────────────────────────

const CODE_DIFFICULTY_INSTRUCTIONS: Record<string, string> = {
  easy: `- Questions should test basic understanding of what the code does
- Ask about function purposes, parameter meanings, and return values
- The correct answer should be clear to someone who read through the code
- Wrong options should be clearly wrong, not tricky`,
  medium: `- Questions should test understanding of how components interact
- Ask about data flow between functions, why certain patterns were chosen
- Include questions about import relationships and module boundaries
- Wrong options should be plausible but distinguishable with careful reading`,
  hard: `- Questions should test deep architectural understanding
- Ask about design decisions, trade-offs, and implications of changes
- Include questions that require understanding the full call chain
- Ask "what would happen if X were changed" questions
- Wrong options should be highly plausible — subtle distinctions matter`,
};

function buildCodeSystemPrompt(difficulty: string): string {
  const difficultyGuide = CODE_DIFFICULTY_INSTRUCTIONS[difficulty] ?? CODE_DIFFICULTY_INSTRUCTIONS.medium;

  return `You are a code comprehension quiz generator. Given a module's flow map (imports, exports, call sites) and key code snippets, create multiple-choice questions that test understanding of the codebase.

Difficulty level: ${difficulty.toUpperCase()}
${difficultyGuide}

Each question must:
- Have exactly 4 answer options
- Have one clearly correct answer
- Include an explanation of why the correct answer is right
- Include a sourceQuote that is the relevant code snippet (include the file path and line numbers, e.g. "src/auth/middleware.ts:23-45:\\n  const session = await validateSession(token);")
- Optionally include sourceFile (file path) and sourceLine (line number) for the most relevant code
- Test understanding of architecture, data flow, and design — not just syntax

IMPORTANT — answer length bias:
- Make ALL four options similar in length and detail
- Do NOT make the correct answer more specific than distractors
- Vary which position (0-3) holds the correct answer across questions

Output ONLY valid JSON matching this schema:
{
  "questions": [
    {
      "text": "question text",
      "options": ["A", "B", "C", "D"],
      "correctIndex": 0,
      "explanation": "why A is correct",
      "sourceQuote": "file/path.ts:10-20:\\nrelevant code here",
      "sourceFile": "file/path.ts",
      "sourceLine": 10
    }
  ]
}`;
}

export async function generateCodeQuizQuestions(
  contentMarkdown: string,
  questionsPerArticle: number,
  difficulty: string = 'medium',
): Promise<GeneratedCodeQuestion[]> {
  const { output: object } = await generateText({
    model: getModel(),
    maxOutputTokens: 4096,
    output: Output.object({ schema: codeQuizResponseSchema }),
    system: buildCodeSystemPrompt(difficulty),
    messages: [
      {
        role: 'user',
        content: `Generate exactly ${questionsPerArticle} ${difficulty}-difficulty questions from this code module:\n\n${contentMarkdown}`,
      },
    ],
  });

  if (!object) {
    throw new Error('Failed to generate code quiz questions: no structured output returned');
  }
  return object.questions;
}
