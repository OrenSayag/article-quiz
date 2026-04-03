import { useQuery } from '@tanstack/react-query';
import { Loader2, CheckCircle2, AlertCircle, GitBranch, Code2, FolderTree } from 'lucide-react';
import type { AnalysisStage } from '@/services/repo/repo-types';

interface AnalysisProgressProps {
  collectionId: string;
}

interface ProgressData {
  stage: AnalysisStage;
  moduleCount?: number;
  languageCoverage?: number;
  errorMessage?: string;
}

const STAGE_CONFIG: Record<AnalysisStage, { label: string; icon: typeof Loader2 }> = {
  fetching_tree: { label: 'Fetching repository structure...', icon: FolderTree },
  analyzing_structure: { label: 'Analyzing code architecture...', icon: GitBranch },
  fetching_files: { label: 'Loading source files...', icon: Code2 },
  extracting_flow: { label: 'Extracting code flow...', icon: Code2 },
  complete: { label: 'Analysis complete', icon: CheckCircle2 },
  error: { label: 'Analysis failed', icon: AlertCircle },
};

export function AnalysisProgress({ collectionId }: AnalysisProgressProps) {
  // useQuery subscribes to cache changes — re-renders when SSE updates the key
  const { data: progress } = useQuery<ProgressData>({
    queryKey: ['repo-analysis-progress', collectionId],
    queryFn: () => Promise.resolve(undefined as unknown as ProgressData),
    enabled: false,
    staleTime: Infinity,
  });

  // No SSE data yet — show default spinner (parent only renders us when analyzing)
  if (!progress) {
    return (
      <div className="rounded-lg border bg-muted/50 p-4">
        <div className="flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <span className="text-sm font-medium">Analyzing repository...</span>
        </div>
      </div>
    );
  }

  const config = STAGE_CONFIG[progress.stage];
  const Icon = config.icon;
  const isActive = !['complete', 'error'].includes(progress.stage);

  return (
    <div className="rounded-lg border bg-muted/50 p-4 space-y-2">
      <div className="flex items-center gap-3">
        {isActive ? (
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        ) : (
          <Icon className={`h-5 w-5 ${progress.stage === 'error' ? 'text-destructive' : 'text-green-500'}`} />
        )}
        <span className="text-sm font-medium">{config.label}</span>
      </div>

      {progress.moduleCount != null && progress.stage === 'complete' && (
        <p className="text-sm text-muted-foreground pl-8">
          {progress.moduleCount} modules found
          {progress.languageCoverage != null && ` · ${progress.languageCoverage}% language coverage`}
        </p>
      )}

      {progress.stage === 'error' && progress.errorMessage && (
        <p className="text-sm text-destructive pl-8">{progress.errorMessage}</p>
      )}

      {progress.languageCoverage != null && progress.languageCoverage < 50 && progress.stage !== 'error' && (
        <p className="text-sm text-amber-500 pl-8">
          Low language coverage ({progress.languageCoverage}%). Quiz quality may be limited.
        </p>
      )}
    </div>
  );
}
