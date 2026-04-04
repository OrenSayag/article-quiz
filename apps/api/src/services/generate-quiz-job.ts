import { eq, inArray } from 'drizzle-orm';
import { db } from '../db/index.js';
import { collectionUrls, collections, repoModules, repos, quizzes, questions } from '../db/schema.js';
import { fetchArticle } from './jina-reader.js';
import { generateQuizQuestions, generateCodeQuizQuestions, type CodeQuizContext } from './claude-client.js';
import { findCachedQuiz, cacheQuiz } from './quiz-cache.js';
import { eventBus } from './event-bus.js';
import { createNotification } from './create-notification.js';
import { logger } from '../utils/logger.js';

export interface GenerateQuizJobData {
  collectionUrlId: string;
  collectionId: string;
  url: string;
  questionsPerArticle: number;
  difficulty: string;
}

async function updateStatus(
  urlId: string,
  status: string,
  extra: Record<string, unknown> = {},
) {
  await db
    .update(collectionUrls)
    .set({ status, ...extra })
    .where(eq(collectionUrls.id, urlId));
}

function resolveCollectionStatus(statuses: string[]): string {
  if (statuses.length === 0) return 'empty';
  if (statuses.every((s) => s === 'generated')) return 'ready';
  if (statuses.some((s) => ['processing', 'fetching', 'generating'].includes(s))) return 'generating';
  if (statuses.some((s) => s === 'error') && statuses.some((s) => s === 'generated')) return 'partial';
  return 'error';
}

async function emitCollectionStatus(userId: string, collectionId: string) {
  const urls = await db.query.collectionUrls.findMany({
    where: eq(collectionUrls.collectionId, collectionId),
    columns: { status: true },
  });

  const status = resolveCollectionStatus(urls.map((u) => u.status));
  eventBus.emitCollectionStatusChanged({ userId, collectionId, status });
}

export async function executeGenerateQuizJob(
  userId: string,
  data: GenerateQuizJobData,
) {
  const { collectionUrlId, collectionId, url, questionsPerArticle, difficulty } = data;

  // Check if this is a repo module or an article URL
  const urlRow = await db.query.collectionUrls.findFirst({
    where: eq(collectionUrls.id, collectionUrlId),
    columns: { repoModuleId: true, title: true },
  });

  const isRepoModule = !!urlRow?.repoModuleId;

  logger.info(
    { collectionUrlId, url, isRepoModule, repoModuleId: urlRow?.repoModuleId ?? null },
    'Quiz generation job started',
  );

  try {
    if (isRepoModule) {
      // ── Repo module path: skip fetching, use pre-extracted flow map ──
      logger.info({ collectionUrlId, url }, 'Repo module path: skipping fetch, using flow map');
      await updateStatus(collectionUrlId, 'generating');
      eventBus.emitUrlStatusChanged({
        userId, collectionId, urlId: collectionUrlId, status: 'generating', title: urlRow?.title ?? undefined,
      });

      const cached = await findCachedQuiz(url, questionsPerArticle, difficulty);
      let questionCount: number;

      if (cached) {
        questionCount = cached.questions.length;
        logger.info({ url, questionCount, difficulty }, 'Code quiz found in cache');
      } else {
        // Get the content markdown and repo GitHub URL
        const repoModule = await db.query.repoModules.findFirst({
          where: eq(repoModules.id, urlRow!.repoModuleId!),
          columns: { contentMarkdown: true, repoId: true },
          with: { repo: { columns: { githubUrl: true } } },
        });

        if (!repoModule?.contentMarkdown) {
          logger.error({ repoModuleId: urlRow!.repoModuleId }, 'No contentMarkdown on repo module');
          throw new Error('No content available for this module');
        }

        // Build cross-module context for better quiz questions
        const context: CodeQuizContext = {};

        // Module index: sibling modules for integration-point questions
        const siblingModules = await db.query.repoModules.findMany({
          where: eq(repoModules.repoId, repoModule.repoId),
          columns: { name: true, description: true },
        });
        if (siblingModules.length > 1) {
          context.moduleIndex = siblingModules
            .map((m) => `- ${m.name}: ${m.description}`)
            .join('\n');
        }

        // Dedup: collect question texts from already-generated sibling modules
        const siblingUrls = await db.query.collectionUrls.findMany({
          where: eq(collectionUrls.collectionId, collectionId),
          columns: { url: true, status: true },
        });
        const generatedSiblingUrls = siblingUrls
          .filter((u) => u.status === 'generated' && u.url !== url);
        if (generatedSiblingUrls.length > 0) {
          const existingQs = await db
            .select({ text: questions.text })
            .from(questions)
            .innerJoin(quizzes, eq(questions.quizId, quizzes.id))
            .where(inArray(quizzes.url, generatedSiblingUrls.map((u) => u.url)));

          if (existingQs.length > 0) {
            context.previousQuestions = existingQs.map((q) => q.text);
          }
        }

        logger.info(
          {
            repoModuleId: urlRow!.repoModuleId,
            contentLength: repoModule.contentMarkdown.length,
            siblingModules: siblingModules.length,
            previousQuestions: context.previousQuestions?.length ?? 0,
          },
          'Calling AI for code quiz generation',
        );
        const generatedQuestions = await generateCodeQuizQuestions(
          repoModule.contentMarkdown,
          questionsPerArticle,
          difficulty,
          context,
        );
        const githubUrl = repoModule.repo?.githubUrl ?? url;
        const result = await cacheQuiz(url, questionsPerArticle, difficulty, generatedQuestions, githubUrl);
        questionCount = result.questionCount;
        logger.info({ url, questionCount }, 'Code quiz generated and cached');
      }

      await updateStatus(collectionUrlId, 'generated');
      eventBus.emitUrlStatusChanged({
        userId, collectionId, urlId: collectionUrlId, status: 'generated',
        title: urlRow?.title ?? undefined, questionCount,
      });
    } else {
      // ── Article URL path: fetch via Jina, generate article quiz ──
      await updateStatus(collectionUrlId, 'fetching');
      eventBus.emitUrlStatusChanged({
        userId, collectionId, urlId: collectionUrlId, status: 'fetching',
      });

      const { markdown, title } = await fetchArticle(url);

      await updateStatus(collectionUrlId, 'fetching', {
        title,
        articleMarkdown: markdown,
      });

      await updateStatus(collectionUrlId, 'generating');
      eventBus.emitUrlStatusChanged({
        userId, collectionId, urlId: collectionUrlId, status: 'generating', title,
      });

      const cached = await findCachedQuiz(url, questionsPerArticle, difficulty);
      let questionCount: number;

      if (cached) {
        questionCount = cached.questions.length;
        logger.info({ url, questionCount, difficulty }, 'Quiz found in cache');
      } else {
        const generatedQuestions = await generateQuizQuestions(markdown, questionsPerArticle, difficulty);
        const result = await cacheQuiz(url, questionsPerArticle, difficulty, generatedQuestions);
        questionCount = result.questionCount;
        logger.info({ url, questionCount }, 'Quiz generated and cached');
      }

      await updateStatus(collectionUrlId, 'generated');
      eventBus.emitUrlStatusChanged({
        userId, collectionId, urlId: collectionUrlId, status: 'generated', title, questionCount,
      });
    }
  } catch (error) {
    const rawMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error({ error, url, collectionUrlId }, 'Quiz generation failed');
    const errorMessage = 'Failed to generate quiz. Please try again later.';

    await updateStatus(collectionUrlId, 'error', { errorMessage });
    eventBus.emitUrlStatusChanged({
      userId, collectionId, urlId: collectionUrlId, status: 'error', errorMessage,
    });
  }

  // Always emit collection status after a URL completes
  await emitCollectionStatus(userId, collectionId);

  // Create notification if all URLs in collection are resolved
  await checkCollectionCompletion(userId, collectionId);
}

async function checkCollectionCompletion(userId: string, collectionId: string) {
  const urls = await db.query.collectionUrls.findMany({
    where: eq(collectionUrls.collectionId, collectionId),
    columns: { status: true },
  });

  const statuses = urls.map((u) => u.status);
  const hasProcessing = statuses.some((s) => ['processing', 'fetching', 'generating'].includes(s));
  if (hasProcessing) return; // Still in progress

  const collection = await db.query.collections.findFirst({
    where: eq(collections.id, collectionId),
    columns: { name: true, projectId: true, sourceType: true },
  });
  if (!collection) return;

  const linkTo = `/projects/${collection.projectId}/collections/${collectionId}`;
  const allGenerated = statuses.every((s) => s === 'generated');
  const hasErrors = statuses.some((s) => s === 'error');
  const unit = collection.sourceType === 'repo' ? 'modules' : 'articles';

  if (allGenerated) {
    await createNotification({
      userId,
      type: 'quiz_ready',
      message: `${collection.name} quiz ready — ${urls.length} ${unit}`,
      linkTo,
    });
  } else if (hasErrors) {
    await createNotification({
      userId,
      type: 'generation_failed',
      message: `Quiz generation failed for ${collection.name}`,
      linkTo,
    });
  }
}
