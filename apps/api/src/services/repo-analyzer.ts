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

  try {
    // ── Step 1: Parse URL and fetch metadata ──
    const { owner, repo } = parseGithubUrl(repoUrl);

    emitProgress(userId, collectionId, '', 'fetching_tree');

    const meta = await getRepoMetadata(owner, repo);

    // Check for cached analysis
    const existingRepo = await db.query.repos.findFirst({
      where: and(
        eq(repos.owner, owner),
        eq(repos.name, repo),
        eq(repos.commitSha, meta.commitSha),
      ),
    });

    if (existingRepo) {
      // Reuse cached analysis — link collection to existing repo
      await db.update(collections).set({ repoId: existingRepo.id }).where(eq(collections.id, collectionId));

      const modules = await db.query.repoModules.findMany({
        where: eq(repoModules.repoId, existingRepo.id),
      });

      emitProgress(userId, collectionId, existingRepo.id, 'complete', {
        moduleCount: modules.length,
        languageCoverage: existingRepo.languageCoverage ?? undefined,
      });
      return;
    }

    // ── Step 2: Fetch and filter tree ──
    const rawTree = await getRepoTree(owner, repo, meta.commitSha);
    const filteredTree = filterTree(rawTree);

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
      } catch {
        logger.warn({ owner, repo }, 'Failed to fetch README');
      }
    }

    // Check language coverage
    const filePaths = filteredTree.map((e) => e.path);
    const langCoverage = calculateLanguageCoverage(filePaths);

    // ── Step 3: Claude decomposes into modules ──
    emitProgress(userId, collectionId, '', 'analyzing_structure', { languageCoverage: langCoverage });

    const treeText = filteredTree.map((e) => e.path).join('\n');
    const decomposed = await decomposeRepoModules(treeText, readmeMarkdown ?? '');

    if (!decomposed.length) {
      throw new Error('Could not analyze repository structure.');
    }

    // ── Step 4: Create repo record ──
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

    // ── Step 5: Fetch source files and extract flow ──
    emitProgress(userId, collectionId, repoRow.id, 'fetching_files', { moduleCount: decomposed.length });

    const moduleRows = [];

    for (let i = 0; i < decomposed.length; i++) {
      const mod = decomposed[i];
      const supportedFiles = mod.files.filter(isSupportedFile);
      const fileContents = new Map<string, string>();

      // Fetch file contents for supported files
      for (const filePath of supportedFiles) {
        try {
          const content = await getFileContent(owner, repo, filePath, meta.commitSha);
          fileContents.set(filePath, content);
        } catch (err) {
          logger.warn({ filePath, error: err }, 'Failed to fetch file, skipping');
        }
      }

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
    if (moduleRows.length > 0) {
      await db.insert(repoModules).values(moduleRows);
    }

    emitProgress(userId, collectionId, repoRow.id, 'complete', {
      moduleCount: moduleRows.length,
      languageCoverage: langCoverage,
    });

    logger.info(
      { owner, repo, commitSha: meta.commitSha, moduleCount: moduleRows.length, langCoverage },
      'Repo analysis completed',
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error during analysis';
    logger.error({ error, repoUrl, collectionId }, 'Repo analysis failed');

    emitProgress(userId, collectionId, '', 'error', { errorMessage });
    throw error; // Re-throw for BullMQ retry
  }
}

// ─── Helpers ────────────────────────────────────────────────────────────────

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
