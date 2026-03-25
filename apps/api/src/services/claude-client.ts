import Anthropic from '@anthropic-ai/sdk';
import { z } from '@hono/zod-openapi';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';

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

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!config.anthropic.apiKey) {
    throw new Error('ANTHROPIC_API_KEY is not configured');
  }
  if (!client) {
    client = new Anthropic({ apiKey: config.anthropic.apiKey });
  }
  return client;
}

const SYSTEM_PROMPT = `You are a quiz generator. Given an article, create multiple-choice questions that test comprehension of the key concepts.

Each question must:
- Have exactly 4 answer options
- Have one clearly correct answer
- Include an explanation of why the correct answer is right
- Include an exact quote from the article that supports the correct answer
- Cover different parts of the article (don't cluster questions around one section)
- Range in difficulty from recall to inference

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

export async function generateQuizQuestions(
  markdown: string,
  questionsPerArticle: number,
): Promise<GeneratedQuestion[]> {
  const anthropic = getClient();

  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Generate exactly ${questionsPerArticle} questions from this article:\n\n${markdown}`,
      },
    ],
  });

  const textBlock = message.content.find((block) => block.type === 'text');
  if (!textBlock || textBlock.type !== 'text') {
    throw new Error('Claude returned no text response');
  }

  const jsonStr = textBlock.text.trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonStr);
  } catch {
    // Try extracting JSON from markdown code block
    const match = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (match) {
      parsed = JSON.parse(match[1].trim());
    } else {
      logger.error({ response: jsonStr.slice(0, 500) }, 'Failed to parse Claude response as JSON');
      throw new Error('Failed to parse quiz response');
    }
  }

  const result = quizResponseSchema.parse(parsed);
  return result.questions;
}
