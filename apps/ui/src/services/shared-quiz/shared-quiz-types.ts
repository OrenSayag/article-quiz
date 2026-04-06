import type { SourceFile } from '../quiz/quiz-types';

export interface SharedQuestion {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  sourceQuote: string;
  sourceUrl: string;
  sourceFiles?: SourceFile[];
  urlTitle?: string;
}

export interface SharedQuiz {
  title: string;
  difficulty: string;
  questions: SharedQuestion[];
}

export interface ShareInfo {
  shareToken: string;
  isActive: boolean;
  createdAt: string;
  title: string;
  questionCount: number;
  difficulty: string;
}

export interface CreateShareResponse {
  shareToken: string;
  shareUrl: string;
}
