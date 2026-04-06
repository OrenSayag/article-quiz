export interface AttemptSummary {
  id: string;
  collectionId: string;
  collectionName: string;
  projectId: string;
  score: number;
  total: number;
  percentage: number;
  completedAt: string;
  collectionUrlTitle: string | null;
}

export interface HistoryGroup {
  collectionId: string;
  collectionName: string;
  projectId: string;
  attempts: AttemptSummary[];
}

export interface ListHistoryResponse {
  groups: HistoryGroup[];
}

export interface StatsResponse {
  quizzesTaken: number;
  averageScore: number | null;
  collectionCount: number;
}

