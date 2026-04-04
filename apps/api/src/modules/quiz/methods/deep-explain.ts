import { eq, and } from 'drizzle-orm';
import { generateText } from 'ai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { db } from '../../../db/index.js';
import { quizAttempts, deepExplanations } from '../../../db/schema.js';
import { config } from '../../../config.js';
import { NotFoundException } from '../../../utils/exceptions.js';
import { logger } from '../../../utils/logger.js';
import type { QuestionSnapshot } from '../dto.js';

function getModel() {
  if (!config.anthropic.apiKey) {
    throw new Error('ANTHROPIC_API_KEY is not configured');
  }
  const anthropic = createAnthropic({ apiKey: config.anthropic.apiKey });
  return anthropic('claude-sonnet-4-20250514');
}

const DEEP_EXPLAIN_SYSTEM_PROMPT = `You are an educational tutor. Given a multiple-choice question, the correct answer, and a quote from the source article, provide a clear and detailed explanation of:

1. Why the correct answer is right
2. Why each incorrect option is wrong
3. The underlying concept being tested
4. Any additional context that helps understand the topic

Be concise but thorough. Use simple language. Do not repeat the question or options verbatim.`;

export async function deepExplain(
  userId: string,
  attemptId: string,
  questionId: string,
) {
  const attempt = await db.query.quizAttempts.findFirst({
    where: eq(quizAttempts.id, attemptId),
  });

  if (!attempt || attempt.userId !== userId) {
    throw new NotFoundException('Attempt not found');
  }

  const snapshot = attempt.questionsSnapshot as QuestionSnapshot[];
  const question = snapshot.find((q) => q.id === questionId);

  if (!question) {
    throw new NotFoundException('Question not found in this attempt');
  }

  // Check cache
  const cached = await db.query.deepExplanations.findFirst({
    where: and(
      eq(deepExplanations.attemptId, attemptId),
      eq(deepExplanations.questionId, questionId),
    ),
  });

  if (cached) {
    return { explanation: cached.explanation };
  }

  const userMessage = `Question: ${question.text}

Options:
${question.options.map((opt, i) => `${i}. ${opt}`).join('\n')}

Correct answer: ${question.options[question.correctIndex]} (index ${question.correctIndex})

Source quote from article: "${question.sourceQuote}"

Brief explanation: ${question.explanation}

Please provide a deeper, more educational explanation.`;

  const { text } = await generateText({
    model: getModel(),
    maxOutputTokens: 1024,
    system: DEEP_EXPLAIN_SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userMessage }],
  });

  const explanation = text.trim();
  if (!explanation) {
    logger.error({ attemptId, questionId }, 'AI returned no text for deep explanation');
    throw new Error('Failed to generate deep explanation');
  }

  await db.insert(deepExplanations).values({
    attemptId,
    questionId,
    explanation,
  });

  return { explanation };
}
