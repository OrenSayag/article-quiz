import { eq, and, inArray } from 'drizzle-orm';
import { db } from '../db/index.js';
import {
  collections,
  collectionUrls,
  quizzes,
  repoModules,
} from '../db/schema.js';
import { NotFoundException } from '../utils/exceptions.js';
import { hashUrl } from '../utils/url-hash.js';

export interface CollectionQuestion {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  sourceQuote: string;
  sourceUrl: string;
  sourceFiles?: Array<{ path: string; githubUrl: string; supported?: boolean }>;
  urlTitle?: string;
}

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function shuffleOptions(questions: CollectionQuestion[]): CollectionQuestion[] {
  return questions.map((q) => {
    const indexedOptions = q.options.map((opt, i) => ({ opt, wasCorrect: i === q.correctIndex }));
    const shuffled = shuffleArray(indexedOptions);
    return {
      ...q,
      options: shuffled.map((o) => o.opt),
      correctIndex: shuffled.findIndex((o) => o.wasCorrect),
    };
  });
}

export async function fetchCollectionQuestions(collectionId: string, questionsPerArticle: number, collectionUrlId?: string) {
  const conditions = [
    eq(collectionUrls.collectionId, collectionId),
    eq(collectionUrls.status, 'generated'),
  ];
  if (collectionUrlId) {
    conditions.push(eq(collectionUrls.id, collectionUrlId));
  }

  const urls = await db.query.collectionUrls.findMany({
    where: and(...conditions),
    orderBy: collectionUrls.sortOrder,
  });

  if (urls.length === 0) {
    throw new NotFoundException('No generated questions available');
  }

  const hashes = urls.map((u) => hashUrl(u.url));
  const quizRows = await db.query.quizzes.findMany({
    where: and(
      inArray(quizzes.urlHash, hashes),
      eq(quizzes.questionsPerArticle, questionsPerArticle),
    ),
    with: { questions: true },
  });

  if (quizRows.length === 0) {
    throw new NotFoundException('No generated questions available');
  }

  const quizByHash = new Map(quizRows.map((q) => [q.urlHash, q]));

  const repoModuleIds = urls
    .filter((u) => u.repoModuleId)
    .map((u) => u.repoModuleId!);

  const sourceFilesMap = new Map<string, Array<{ path: string; githubUrl: string; supported?: boolean }>>();
  if (repoModuleIds.length > 0) {
    const modules = await db.query.repoModules.findMany({
      where: inArray(repoModules.id, repoModuleIds),
      columns: { id: true, sourceFiles: true },
    });
    for (const m of modules) {
      sourceFilesMap.set(m.id, m.sourceFiles as Array<{ path: string; githubUrl: string; supported?: boolean }>);
    }
  }

  const allQuestions: CollectionQuestion[] = [];
  for (const u of urls) {
    const quiz = quizByHash.get(hashUrl(u.url));
    if (!quiz) continue;
    const sf = u.repoModuleId ? sourceFilesMap.get(u.repoModuleId) : undefined;
    for (const q of quiz.questions) {
      allQuestions.push({
        id: q.id,
        text: q.text,
        options: q.options as string[],
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        sourceQuote: q.sourceQuote,
        sourceUrl: q.sourceUrl,
        ...(sf ? { sourceFiles: sf } : {}),
        ...(u.title ? { urlTitle: u.title } : {}),
      });
    }
  }

  return { questions: shuffleOptions(allQuestions), urls };
}
