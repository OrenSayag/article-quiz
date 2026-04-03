export type CollectionSourceType = 'article' | 'repo';

export interface Collection {
  id: string;
  projectId: string;
  name: string;
  sourceType: CollectionSourceType;
  repoId: string | null;
  questionsPerArticle: number;
  difficulty: 'easy' | 'medium' | 'hard';
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}
