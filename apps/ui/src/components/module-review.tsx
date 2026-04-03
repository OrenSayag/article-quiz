import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Play } from 'lucide-react';
import { ModuleCard } from './module-card';
import { AnalysisProgress } from './analysis-progress';
import type { RepoModule, RepoInfo } from '@/services/repo/repo-types';

interface ModuleReviewProps {
  collectionId: string;
  repo: RepoInfo | null;
  modules: RepoModule[];
  isLoading: boolean;
  isGenerating: boolean;
  onRemoveModule: (moduleId: string) => void;
  onGenerate: () => void;
}

export function ModuleReview({
  collectionId,
  repo,
  modules,
  isLoading,
  isGenerating,
  onRemoveModule,
  onGenerate,
}: ModuleReviewProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Show progress indicator if analysis is in flight but no modules yet
  if (!repo && modules.length === 0) {
    return <AnalysisProgress collectionId={collectionId} />;
  }

  if (!repo) return null;

  const ungeneratedModules = modules.filter((m) => !m.collectionUrlId);
  const allGenerated = ungeneratedModules.length === 0 && modules.length > 0;

  return (
    <div className="space-y-4">
      {/* Repo header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">
            {repo.owner}/{repo.name}
          </span>
          <Badge variant="outline" className="text-xs">
            {repo.commitSha.slice(0, 7)}
          </Badge>
          {repo.languageCoverage != null && (
            <Badge
              variant={repo.languageCoverage < 50 ? 'destructive' : 'secondary'}
              className="text-xs"
            >
              {repo.languageCoverage}% coverage
            </Badge>
          )}
        </div>
      </div>

      {/* Analysis progress (visible during analysis) */}
      <AnalysisProgress collectionId={collectionId} />

      {/* Module list */}
      {modules.length > 0 && (
        <div className="space-y-2">
          {modules.map((mod) => (
            <ModuleCard
              key={mod.id}
              module={mod}
              onRemove={onRemoveModule}
            />
          ))}
        </div>
      )}

      {/* Generate button */}
      {modules.length > 0 && !allGenerated && (
        <Button
          onClick={onGenerate}
          disabled={isGenerating || modules.length === 0}
          className="w-full"
        >
          {isGenerating ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Generating quizzes...
            </>
          ) : (
            <>
              <Play className="mr-2 h-4 w-4" />
              Generate Quizzes ({ungeneratedModules.length} modules)
            </>
          )}
        </Button>
      )}

      {allGenerated && (
        <p className="text-sm text-muted-foreground text-center py-2">
          All modules have been queued for quiz generation.
        </p>
      )}
    </div>
  );
}
