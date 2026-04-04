export type AttemptStatus = 'in_progress' | 'completed' | 'abandoned';

export interface SourceFile {
  path: string;
  githubUrl: string;
  supported?: boolean;
}

export interface QuizQuestion {
  id: string;
  text: string;
  options: string[];
  // Only present after answering or in review mode
  correctIndex?: number;
  explanation?: string;
  sourceQuote?: string;
  sourceUrl?: string;
  // Present for repo module questions
  sourceFiles?: SourceFile[];
  // Module or article title
  urlTitle?: string;
}

export interface Answer {
  questionId: string;
  selectedIndex: number;
  correct: boolean;
}

export interface QuizAttempt {
  id: string;
  collectionId: string;
  questionsSnapshot: QuizQuestion[];
  answers: Answer[];
  score: number | null;
  total: number;
  status: AttemptStatus;
  startedAt: string;
  completedAt: string | null;
}

export interface SubmitAnswerResponse {
  correct: boolean;
  correctIndex: number;
  explanation: string;
  sourceQuote: string;
}

export interface DeepExplanation {
  explanation: string;
}

export interface AnsweredQuestion {
  questionId: string;
  selectedIndex: number;
  correct: boolean;
  correctIndex: number;
  explanation: string;
  sourceQuote: string;
}

export interface CurrentAttemptResponse {
  id: string;
  collectionId: string;
  questionsSnapshot: QuizQuestion[];
  answeredQuestions: AnsweredQuestion[];
  total: number;
  status: 'in_progress';
  startedAt: string;
}

// For the review page - attempt with deep explanations merged
export interface ReviewQuestion extends Required<Omit<QuizQuestion, 'sourceFiles'>> {
  sourceFiles?: SourceFile[];
  deepExplanation?: string;
}

export interface ReviewAttempt extends Omit<QuizAttempt, 'questionsSnapshot'> {
  questionsSnapshot: ReviewQuestion[];
}
