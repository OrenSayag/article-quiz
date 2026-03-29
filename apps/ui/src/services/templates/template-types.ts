export interface Template {
  id: string;
  name: string;
  questionsPerArticle: number;
  articleCount: number;
  questionCount: number;
}

export interface CloneTemplateResponse {
  id: string;
  projectId: string;
  name: string;
}
