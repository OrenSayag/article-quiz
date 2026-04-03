export interface FeedbackItem {
  id: string;
  userId: string;
  userEmail: string | null;
  userName: string | null;
  type: string;
  title: string;
  body: string | null;
  status: string;
  pageUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ListFeedbackResponse {
  feedback: FeedbackItem[];
  total: number;
}

export interface CreateFeedbackRequest {
  type: 'bug' | 'feature' | 'general';
  title: string;
  body?: string;
  pageUrl?: string;
}

export interface CreateFeedbackResponse {
  feedback: FeedbackItem;
}
