export type CollectionSourceType = 'article' | 'repo';

export type AnalysisStatus = 'analyzing' | 'complete' | 'error' | null;

export interface Collection {
  id: string;
  projectId: string;
  name: string;
  sourceType: CollectionSourceType;
  repoId: string | null;
  analysisStatus: AnalysisStatus;
  analysisError: string | null;
  questionsPerArticle: number;
  difficulty: 'easy' | 'medium' | 'hard';
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}
