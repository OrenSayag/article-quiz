export interface Collection {
  id: string;
  projectId: string;
  name: string;
  questionsPerArticle: number;
  difficulty: 'easy' | 'medium' | 'hard';
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}
