import { config } from '../config.js';
import { logger } from '../utils/logger.js';

interface JinaResponse {
  code: number;
  data: {
    title: string;
    content: string;
    url: string;
  };
}

export async function fetchArticle(url: string): Promise<{ markdown: string; title: string }> {
  if (!config.jina.apiKey) {
    throw new Error('JINA_API_KEY is not configured');
  }

  const response = await fetch(`https://r.jina.ai/${url}`, {
    headers: {
      Authorization: `Bearer ${config.jina.apiKey}`,
      Accept: 'application/json',
      'X-Return-Format': 'markdown',
    },
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    logger.error({ status: response.status, url, body: text }, 'Jina Reader request failed');
    throw new Error(`Failed to fetch article: ${response.status}`);
  }

  const json = (await response.json()) as JinaResponse;

  if (!json.data?.content) {
    throw new Error('Jina Reader returned empty content');
  }

  return {
    markdown: json.data.content,
    title: json.data.title || new URL(url).hostname,
  };
}
