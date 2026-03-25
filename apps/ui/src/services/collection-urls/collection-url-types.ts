export type CollectionUrlStatus =
  | 'processing'
  | 'fetching'
  | 'generating'
  | 'generated'
  | 'error';

export type CollectionStatus =
  | 'empty'
  | 'generating'
  | 'ready'
  | 'partial'
  | 'error';

export interface CollectionUrl {
  id: string;
  collectionId: string;
  url: string;
  title: string | null;
  status: CollectionUrlStatus;
  errorMessage: string | null;
  questionCount: number;
  sortOrder: number;
  addedAt: string;
}
