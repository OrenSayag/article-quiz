import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Play } from 'lucide-react';
import { ModuleCard } from './module-card';
import type { RepoModule, RepoInfo } from '@/services/repo/repo-types';

interface UrlStatus {
  id: string;
  status: string;
}

interface ModuleReviewProps {
  repo: RepoInfo | null;
  modules: RepoModule[];
  urls: UrlStatus[];
  isLoading: boolean;
  isGenerating: boolean;
  onRemoveModule: (moduleId: string) => void;
  onGenerate: () => void;
  onPlay?: (collectionUrlId: string) => void;
}

export function ModuleReview({
  repo,
  modules,
  urls,
  isLoading,
  isGenerating,
  onRemoveModule,
  onGenerate,
  onPlay,
}: ModuleReviewProps) {
  // Build a map of moduleId -> url status for quiz generation progress
  const moduleStatusMap = useMemo(() => {
    const urlStatusById = new Map(urls.map((u) => [u.id, u.status]));
    const map = new Map<string, string>();
    for (const mod of modules) {
      if (mod.collectionUrlId) {
        const status = urlStatusById.get(mod.collectionUrlId);
        if (status) map.set(mod.id, status);
      }
    }
    return map;
  }, [urls, modules]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!repo) return null;

  const ungeneratedModules = modules.filter((m) => !m.collectionUrlId);
  const allGenerated = ungeneratedModules.length === 0 && modules.length > 0;
  const isAnyGenerating = urls.some((u) => ['processing', 'generating'].includes(u.status));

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

      {/* Module list */}
      {modules.length > 0 && (
        <div className="space-y-2">
          {modules.map((mod) => (
            <ModuleCard
              key={mod.id}
              module={mod}
              onRemove={onRemoveModule}
              onPlay={onPlay}
              disableDelete={isGenerating || isAnyGenerating}
              quizStatus={moduleStatusMap.get(mod.id)}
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

      {allGenerated && isAnyGenerating && (
        <p className="text-sm text-muted-foreground text-center py-2">
          Generating quizzes...
        </p>
      )}
    </div>
  );
}
