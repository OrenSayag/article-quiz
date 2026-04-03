export interface SourceFile {
  path: string;
  githubUrl: string;
  supported: boolean;
}

export interface RepoModule {
  id: string;
  name: string;
  description: string;
  sourceFiles: SourceFile[];
  sortOrder: number;
  collectionUrlId: string | null;
}

export interface RepoInfo {
  id: string;
  githubUrl: string;
  owner: string;
  name: string;
  commitSha: string;
  languageCoverage: number | null;
}

export interface ModulesResponse {
  repo: RepoInfo | null;
  modules: RepoModule[];
}

export type AnalysisStage =
  | 'fetching_tree'
  | 'analyzing_structure'
  | 'fetching_files'
  | 'extracting_flow'
  | 'complete'
  | 'error';

export interface RepoAnalysisProgressEvent {
  userId: string;
  collectionId: string;
  repoId: string;
  stage: AnalysisStage;
  moduleCount?: number;
  languageCoverage?: number;
  errorMessage?: string;
}
