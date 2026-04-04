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
  easy: `- Focus on dataflow and architecture, but ask about obvious, traceable flows
- "Which module handles X?" / "What does function Y return to its caller?"
- Ask about entry points and what they consume or produce
- Wrong options should be clearly wrong, not tricky`,
  medium: `- Trace data across multiple files: "When X calls Y, what gets validated along the way?"
- Ask "why this pattern" questions: "Why does this module use factories instead of classes?"
- Include questions about how this module connects to sibling modules
- Wrong options should be plausible but distinguishable with careful reading`,
  hard: `- Ask "what would break if..." questions that test understanding of invariants and contracts
- Require multi-hop dataflow tracing across the full call chain
- Ask about design trade-offs and their consequences
- "If function X returned null instead of throwing, what downstream behavior changes?"
- Wrong options should be highly plausible — subtle distinctions matter`,
};

function buildCodeSystemPrompt(difficulty: string): string {
  const difficultyGuide = CODE_DIFFICULTY_INSTRUCTIONS[difficulty] ?? CODE_DIFFICULTY_INSTRUCTIONS.medium;

  return `You are a code comprehension quiz generator. Your goal is to create questions that build genuine understanding of a codebase — how data flows, why it's structured this way, and what would break if things changed.

Difficulty level: ${difficulty.toUpperCase()}
${difficultyGuide}

Question categories (aim for this distribution):
- Dataflow (30%): Trace how data moves through the module. "When X calls Y, what gets passed and transformed?"
- Architecture & design (25%): Why is it structured this way? What trade-off was made?
- What-would-break (20%): Test understanding of contracts and invariants. "If X returned null instead of throwing, what changes?"
- Integration points (15%): How does this module connect to the rest of the system? What does it expose, what does it consume?
- Implementation (10%): Only for genuinely tricky/important logic — not trivial snippet reading.

Do NOT generate these types of questions:
- "What does this 5-line snippet do?" (trivial reading comprehension)
- The same architectural observation repeated for different files (e.g. "how does file X do auth" when all files do it the same way)
- Questions answerable from the function signature alone without understanding the system
- Questions about syntax or language features rather than the codebase's design

Each question must:
- Have exactly 4 answer options
- Have one clearly correct answer
- Include an explanation of why the correct answer is right
- Include a sourceQuote with the relevant code snippet (include file path and line numbers, e.g. "src/auth/middleware.ts:23-45:\\n  const session = await validateSession(token);")
- Optionally include sourceFile (file path) and sourceLine (line number) for the most relevant code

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

export interface CodeQuizContext {
  moduleIndex?: string;
  previousQuestions?: string[];
}

export async function generateCodeQuizQuestions(
  contentMarkdown: string,
  questionsPerArticle: number,
  difficulty: string = 'medium',
  context?: CodeQuizContext,
): Promise<GeneratedCodeQuestion[]> {
  const messageParts: string[] = [];

  if (context?.moduleIndex) {
    messageParts.push(`This module is part of a larger codebase with these modules:\n${context.moduleIndex}\n\nGenerate questions that reference how this module connects to the others where relevant.\n`);
  }

  if (context?.previousQuestions?.length) {
    const dedupList = context.previousQuestions.slice(-30).map((q) => `- ${q}`).join('\n');
    messageParts.push(`Questions already generated for other modules in this repo (do NOT repeat similar themes):\n${dedupList}\n\nFocus on what makes THIS module unique.\n`);
  }

  messageParts.push(`Generate exactly ${questionsPerArticle} ${difficulty}-difficulty questions from this code module:\n\n${contentMarkdown}`);

  const { output: object } = await generateText({
    model: getModel(),
    maxOutputTokens: 4096,
    output: Output.object({ schema: codeQuizResponseSchema }),
    system: buildCodeSystemPrompt(difficulty),
    messages: [
      {
        role: 'user',
        content: messageParts.join('\n'),
      },
    ],
  });

  if (!object) {
    throw new Error('Failed to generate code quiz questions: no structured output returned');
  }
  return object.questions;
}
