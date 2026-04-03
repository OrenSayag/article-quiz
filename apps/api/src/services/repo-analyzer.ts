import { eq, and } from 'drizzle-orm';
import { db } from '../db/index.js';
import { repos, repoModules, collections } from '../db/schema.js';
import {
  parseGithubUrl,
  getRepoMetadata,
  getRepoTree,
  getFileContent,
  filterTree,
  buildPermalink,
  MAX_FILTERED_FILES,
  type TreeEntry,
} from './github-client.js';
import {
  analyzeFile,
  findCallSites,
  buildFlowMap,
  selectKeySnippets,
  buildContentMarkdown,
  calculateLanguageCoverage,
  isSupportedFile,
  type FileAnalysis,
} from './code-flow-extractor.js';
import { decomposeRepoModules } from './claude-client.js';
import { eventBus } from './event-bus.js';
import { logger } from '../utils/logger.js';
import type { RepoAnalysisJobPayload } from './repo-queue.js';

// ─── Types ──────────────────────────────────────────────────────────────────

interface DecomposedModule {
  name: string;
  description: string;
  files: string[];
}

// ─── Main job executor ──────────────────────────────────────────────────────

export async function executeRepoAnalysisJob(data: RepoAnalysisJobPayload) {
  const { userId, collectionId, repoUrl } = data;
  const t0 = Date.now();

  logger.info({ repoUrl, collectionId }, '[repo-analysis] Job started');

  try {
    // ── Step 1: Parse URL and fetch metadata ──
    const { owner, repo } = parseGithubUrl(repoUrl);

    logger.info({ owner, repo }, '[repo-analysis] Step 1: Fetching repo metadata');
    emitProgress(userId, collectionId, '', 'fetching_tree');

    const meta = await getRepoMetadata(owner, repo);
    logger.info(
      { owner, repo, branch: meta.defaultBranch, sha: meta.commitSha, elapsed: ms(t0) },
      '[repo-analysis] Metadata fetched',
    );

    // Check for cached analysis
    const existingRepo = await db.query.repos.findFirst({
      where: and(
        eq(repos.owner, owner),
        eq(repos.name, repo),
        eq(repos.commitSha, meta.commitSha),
      ),
    });

    if (existingRepo) {
      logger.info({ repoId: existingRepo.id, elapsed: ms(t0) }, '[repo-analysis] Cache hit — reusing existing analysis');
      await db.update(collections).set({ repoId: existingRepo.id, analysisStatus: 'complete', analysisError: null }).where(eq(collections.id, collectionId));

      const modules = await db.query.repoModules.findMany({
        where: eq(repoModules.repoId, existingRepo.id),
      });

      emitProgress(userId, collectionId, existingRepo.id, 'complete', {
        moduleCount: modules.length,
        languageCoverage: existingRepo.languageCoverage ?? undefined,
      });
      eventBus.emitCollectionStatusChanged({ userId, collectionId, status: 'ready' });
      return;
    }

    // ── Step 2: Fetch and filter tree ──
    logger.info({ owner, repo, elapsed: ms(t0) }, '[repo-analysis] Step 2: Fetching repo tree');
    const rawTree = await getRepoTree(owner, repo, meta.commitSha);
    const filteredTree = filterTree(rawTree);

    logger.info(
      { rawFiles: rawTree.length, filteredFiles: filteredTree.length, elapsed: ms(t0) },
      '[repo-analysis] Tree fetched and filtered',
    );

    if (filteredTree.length === 0) {
      throw new Error('This repository has no source files to analyze.');
    }

    if (filteredTree.length > MAX_FILTERED_FILES) {
      throw new Error(`Repository too large for analysis (${filteredTree.length} files, max ${MAX_FILTERED_FILES}).`);
    }

    // Fetch README
    const readmeEntry = rawTree.find((e) =>
      /^readme\.md$/i.test(e.path) || /^readme\.rst$/i.test(e.path),
    );
    let readmeMarkdown: string | null = null;
    if (readmeEntry) {
      try {
        readmeMarkdown = await getFileContent(owner, repo, readmeEntry.path, meta.commitSha);
        logger.info({ readmeLength: readmeMarkdown.length, elapsed: ms(t0) }, '[repo-analysis] README fetched');
      } catch {
        logger.warn({ owner, repo }, '[repo-analysis] Failed to fetch README');
      }
    }

    // Check language coverage
    const filePaths = filteredTree.map((e) => e.path);
    const langCoverage = calculateLanguageCoverage(filePaths);
    logger.info({ langCoverage, elapsed: ms(t0) }, '[repo-analysis] Language coverage calculated');

    // ── Step 3: Claude decomposes into modules ──
    logger.info({ treeLines: filteredTree.length, elapsed: ms(t0) }, '[repo-analysis] Step 3: Calling Claude for module decomposition');
    emitProgress(userId, collectionId, '', 'analyzing_structure', { languageCoverage: langCoverage });

    const treeText = filteredTree.map((e) => e.path).join('\n');
    const decomposed = await decomposeRepoModules(treeText, readmeMarkdown ?? '');

    logger.info(
      { moduleCount: decomposed.length, moduleNames: decomposed.map((m) => m.name), elapsed: ms(t0) },
      '[repo-analysis] Claude decomposition complete',
    );

    if (!decomposed.length) {
      throw new Error('Could not analyze repository structure.');
    }

    // ── Step 4: Create repo record ──
    logger.info({ elapsed: ms(t0) }, '[repo-analysis] Step 4: Creating repo record');
    const [repoRow] = await db
      .insert(repos)
      .values({
        githubUrl: repoUrl,
        owner,
        name: repo,
        defaultBranch: meta.defaultBranch,
        commitSha: meta.commitSha,
        treeJson: filteredTree,
        readmeMarkdown,
        languageCoverage: langCoverage,
      })
      .onConflictDoUpdate({
        target: [repos.owner, repos.name, repos.commitSha],
        set: { analyzedAt: new Date() },
      })
      .returning();

    // Link collection to repo
    await db.update(collections).set({ repoId: repoRow.id }).where(eq(collections.id, collectionId));
    logger.info({ repoId: repoRow.id, elapsed: ms(t0) }, '[repo-analysis] Repo record created, collection linked');

    // ── Step 5: Fetch source files and extract flow ──
    logger.info({ moduleCount: decomposed.length, elapsed: ms(t0) }, '[repo-analysis] Step 5: Fetching files & extracting flow');
    emitProgress(userId, collectionId, repoRow.id, 'fetching_files', { moduleCount: decomposed.length });

    const moduleRows = [];

    for (let i = 0; i < decomposed.length; i++) {
      const mod = decomposed[i];
      const supportedFiles = mod.files.filter(isSupportedFile);
      const fileContents = new Map<string, string>();

      logger.info(
        { module: mod.name, totalFiles: mod.files.length, supportedFiles: supportedFiles.length, elapsed: ms(t0) },
        `[repo-analysis] Module ${i + 1}/${decomposed.length}: fetching files`,
      );

      // Fetch file contents for supported files
      for (let j = 0; j < supportedFiles.length; j++) {
        const filePath = supportedFiles[j];
        try {
          const content = await getFileContent(owner, repo, filePath, meta.commitSha);
          fileContents.set(filePath, content);
          if ((j + 1) % 5 === 0 || j === supportedFiles.length - 1) {
            logger.debug(
              { module: mod.name, fetched: j + 1, total: supportedFiles.length, elapsed: ms(t0) },
              '[repo-analysis] File fetch progress',
            );
          }
        } catch (err) {
          logger.warn({ filePath, error: err }, '[repo-analysis] Failed to fetch file, skipping');
        }
      }

      logger.info(
        { module: mod.name, fetchedFiles: fileContents.size, elapsed: ms(t0) },
        '[repo-analysis] Extracting flow map',
      );
      emitProgress(userId, collectionId, repoRow.id, 'extracting_flow', {
        moduleCount: decomposed.length,
      });

      // Analyze each file
      const analyses: FileAnalysis[] = [];
      for (const [filePath, content] of fileContents) {
        const analysis = analyzeFile(filePath, content);
        if (analysis) analyses.push(analysis);
      }

      // Build flow map and select snippets
      const callSites = findCallSites(analyses, fileContents);
      const flowMap = buildFlowMap(analyses, callSites);
      const snippets = selectKeySnippets(analyses, callSites);
      const contentMarkdown = buildContentMarkdown(flowMap, snippets);

      logger.info(
        {
          module: mod.name,
          analyzedFiles: analyses.length,
          callSites: callSites.length,
          snippets: snippets.length,
          contentLength: contentMarkdown.length,
          elapsed: ms(t0),
        },
        '[repo-analysis] Flow extraction complete for module',
      );

      // Build source files with GitHub permalinks
      const sourceFiles = mod.files.map((filePath) => ({
        path: filePath,
        githubUrl: buildPermalink(owner, repo, meta.commitSha, filePath),
        supported: isSupportedFile(filePath),
      }));

      moduleRows.push({
        repoId: repoRow.id,
        name: mod.name,
        description: mod.description,
        sourceFiles,
        sortOrder: i,
        contentMarkdown,
      });
    }

    // ── Step 6: Insert modules ──
    logger.info({ moduleCount: moduleRows.length, elapsed: ms(t0) }, '[repo-analysis] Step 6: Inserting modules into DB');
    if (moduleRows.length > 0) {
      await db.insert(repoModules).values(moduleRows);
    }

    // Mark analysis as complete in DB
    await db
      .update(collections)
      .set({ analysisStatus: 'complete', analysisError: null })
      .where(eq(collections.id, collectionId));

    emitProgress(userId, collectionId, repoRow.id, 'complete', {
      moduleCount: moduleRows.length,
      languageCoverage: langCoverage,
    });

    // Emit collection status changed so UI refetches collection data
    eventBus.emitCollectionStatusChanged({ userId, collectionId, status: 'ready' });

    logger.info(
      { owner, repo, commitSha: meta.commitSha, moduleCount: moduleRows.length, langCoverage, totalElapsed: ms(t0) },
      '[repo-analysis] COMPLETE',
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error during analysis';
    logger.error({ error, repoUrl, collectionId, totalElapsed: ms(t0) }, '[repo-analysis] FAILED');

    // Mark analysis as failed in DB
    await db
      .update(collections)
      .set({ analysisStatus: 'error', analysisError: errorMessage })
      .where(eq(collections.id, collectionId))
      .catch(() => {}); // Don't let DB error mask the original

    emitProgress(userId, collectionId, '', 'error', { errorMessage });

    eventBus.emitCollectionStatusChanged({ userId, collectionId, status: 'error' });

    throw error; // Re-throw for BullMQ retry
  }
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function ms(start: number): string {
  return `${((Date.now() - start) / 1000).toFixed(1)}s`;
}

function emitProgress(
  userId: string,
  collectionId: string,
  repoId: string,
  stage: 'fetching_tree' | 'analyzing_structure' | 'fetching_files' | 'extracting_flow' | 'complete' | 'error',
  extra: { moduleCount?: number; languageCoverage?: number; errorMessage?: string } = {},
) {
  eventBus.emitRepoAnalysisProgress({
    userId,
    collectionId,
    repoId,
    stage,
    ...extra,
  });
}
