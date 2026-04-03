import { config } from '../config.js';
import { logger } from '../utils/logger.js';

// ─── Types ──────────────────────────────────────────────────────────────────

export interface RepoMeta {
  owner: string;
  repo: string;
  defaultBranch: string;
  commitSha: string;
}

export interface TreeEntry {
  path: string;
  type: 'blob' | 'tree';
  size?: number;
}

interface GitHubTreeResponse {
  sha: string;
  tree: Array<{
    path: string;
    mode: string;
    type: 'blob' | 'tree';
    sha: string;
    size?: number;
  }>;
  truncated: boolean;
}

interface GitHubRepoResponse {
  default_branch: string;
}

interface GitHubCommitResponse {
  sha: string;
  commit: { tree: { sha: string } };
}

// ─── Rate limit tracking ────────────────────────────────────────────────────

let rateLimitRemaining = Infinity;
let rateLimitReset = 0;

function checkRateLimit() {
  if (rateLimitRemaining <= 5 && Date.now() / 1000 < rateLimitReset) {
    const waitSeconds = Math.ceil(rateLimitReset - Date.now() / 1000);
    throw new GitHubRateLimitError(
      `GitHub API rate limit reached. Resets in ${waitSeconds} seconds.`,
      waitSeconds,
    );
  }
}

function updateRateLimit(headers: Headers) {
  const remaining = headers.get('x-ratelimit-remaining');
  const reset = headers.get('x-ratelimit-reset');
  if (remaining) rateLimitRemaining = parseInt(remaining, 10);
  if (reset) rateLimitReset = parseInt(reset, 10);
}

// ─── Errors ─────────────────────────────────────────────────────────────────

export class GitHubRateLimitError extends Error {
  constructor(
    message: string,
    public retryAfterSeconds: number,
  ) {
    super(message);
    this.name = 'GitHubRateLimitError';
  }
}

export class GitHubNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GitHubNotFoundError';
  }
}

// ─── API helpers ────────────────────────────────────────────────────────────

function buildHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github.v3+json',
    'User-Agent': 'article-quiz-app',
  };
  if (config.github.token) {
    headers.Authorization = `Bearer ${config.github.token}`;
  }
  return headers;
}

async function githubFetch<T>(url: string): Promise<T> {
  checkRateLimit();

  const response = await fetch(url, {
    headers: buildHeaders(),
    signal: AbortSignal.timeout(30_000),
  });

  updateRateLimit(response.headers);

  if (response.status === 404) {
    throw new GitHubNotFoundError(
      'Repository not found or is private. Only public repos are supported.',
    );
  }
  if (response.status === 403) {
    const remaining = response.headers.get('x-ratelimit-remaining');
    if (remaining === '0') {
      const resetAt = parseInt(response.headers.get('x-ratelimit-reset') ?? '0', 10);
      const waitSeconds = Math.max(1, Math.ceil(resetAt - Date.now() / 1000));
      throw new GitHubRateLimitError(
        'GitHub API rate limit reached. Please try again later.',
        waitSeconds,
      );
    }
    throw new Error(`GitHub API forbidden: ${response.statusText}`);
  }
  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<T>;
}

// ─── Public API ─────────────────────────────────────────────────────────────

const GITHUB_URL_RE = /^https?:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?(?:\/.*)?$/;

export function parseGithubUrl(url: string): { owner: string; repo: string } {
  const match = url.trim().match(GITHUB_URL_RE);
  if (!match) {
    throw new Error('Invalid GitHub URL. Expected format: https://github.com/owner/repo');
  }
  return { owner: match[1], repo: match[2] };
}

export async function getRepoMetadata(owner: string, repo: string): Promise<RepoMeta> {
  const repoData = await githubFetch<GitHubRepoResponse>(
    `https://api.github.com/repos/${owner}/${repo}`,
  );

  const commits = await githubFetch<GitHubCommitResponse[]>(
    `https://api.github.com/repos/${owner}/${repo}/commits?sha=${repoData.default_branch}&per_page=1`,
  );

  if (!commits.length) {
    throw new Error('Repository has no commits.');
  }

  return {
    owner,
    repo,
    defaultBranch: repoData.default_branch,
    commitSha: commits[0].sha,
  };
}

export async function getRepoTree(
  owner: string,
  repo: string,
  sha: string,
): Promise<TreeEntry[]> {
  const data = await githubFetch<GitHubTreeResponse>(
    `https://api.github.com/repos/${owner}/${repo}/git/trees/${sha}?recursive=1`,
  );

  if (data.truncated) {
    logger.warn({ owner, repo }, 'GitHub tree response was truncated');
  }

  return data.tree
    .filter((entry) => entry.type === 'blob')
    .map((entry) => ({
      path: entry.path,
      type: entry.type,
      size: entry.size,
    }));
}

export async function getFileContent(
  owner: string,
  repo: string,
  path: string,
  sha: string,
): Promise<string> {
  const url = `https://raw.githubusercontent.com/${owner}/${repo}/${sha}/${path}`;

  checkRateLimit();

  const response = await fetch(url, {
    headers: { 'User-Agent': 'article-quiz-app' },
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch ${path}: ${response.status}`);
  }

  return response.text();
}

export function buildPermalink(
  owner: string,
  repo: string,
  sha: string,
  path: string,
  lineStart?: number,
  lineEnd?: number,
): string {
  let url = `https://github.com/${owner}/${repo}/blob/${sha}/${path}`;
  if (lineStart != null) {
    url += `#L${lineStart}`;
    if (lineEnd != null && lineEnd !== lineStart) {
      url += `-L${lineEnd}`;
    }
  }
  return url;
}

// ─── Tree filtering ─────────────────────────────────────────────────────────

const IGNORED_DIRS = new Set([
  'node_modules', 'vendor', '.git', 'dist', 'build', '__pycache__',
  '.next', '.nuxt', '.output', 'coverage', '.cache', '.turbo',
  'target', 'bin', 'obj', '.idea', '.vscode',
]);

const IGNORED_EXTENSIONS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.ico', '.svg', '.bmp', '.webp',
  '.woff', '.woff2', '.ttf', '.eot', '.otf',
  '.pdf', '.zip', '.tar', '.gz', '.rar',
  '.mp3', '.mp4', '.wav', '.avi', '.mov',
  '.exe', '.dll', '.so', '.dylib',
  '.min.js', '.bundle.js', '.map',
]);

const IGNORED_FILES = new Set([
  'package-lock.json', 'pnpm-lock.yaml', 'yarn.lock',
  'Cargo.lock', 'poetry.lock', 'Gemfile.lock',
  'composer.lock', 'go.sum',
  '.DS_Store', 'Thumbs.db',
]);

export function filterTree(entries: TreeEntry[]): TreeEntry[] {
  return entries.filter((entry) => {
    const parts = entry.path.split('/');
    const fileName = parts[parts.length - 1];

    // Skip ignored directories
    if (parts.some((part) => IGNORED_DIRS.has(part))) return false;

    // Skip ignored files by exact name
    if (IGNORED_FILES.has(fileName)) return false;

    // Skip by extension
    const ext = fileName.includes('.') ? '.' + fileName.split('.').pop()!.toLowerCase() : '';
    if (IGNORED_EXTENSIONS.has(ext)) return false;

    // Skip dotfiles (except meaningful ones)
    if (fileName.startsWith('.') && !fileName.startsWith('.env')) return false;

    // Skip files that look generated
    if (fileName.endsWith('.min.js') || fileName.endsWith('.bundle.js')) return false;

    return true;
  });
}

export const MAX_FILTERED_FILES = 15000;

export function getRateLimitInfo() {
  return { remaining: rateLimitRemaining, resetAt: rateLimitReset };
}
