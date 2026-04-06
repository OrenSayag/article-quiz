import { memo, useState } from 'react';
import { ChevronDown, ExternalLink, FileCode2, Loader2, Trash2, GripVertical, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import type { RepoModule } from '@/services/repo/repo-types';

interface ModuleCardProps {
  module: RepoModule;
  onRemove: (moduleId: string) => void;
  onPlay?: (collectionUrlId: string) => void;
  disableDelete?: boolean;
  quizStatus?: string;
  dragHandleProps?: Record<string, unknown>;
}

export const ModuleCard = memo(function ModuleCard({
  module,
  onRemove,
  onPlay,
  disableDelete,
  quizStatus,
  dragHandleProps,
}: ModuleCardProps) {
  const supportedCount = module.sourceFiles.filter((f) => f.supported).length;
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div className="rounded-lg border bg-card">
      <div className="flex items-center gap-2 p-3">
        {dragHandleProps && (
          <div {...dragHandleProps} className="cursor-grab text-muted-foreground hover:text-foreground">
            <GripVertical className="h-4 w-4" />
          </div>
        )}

        <Collapsible className="flex-1">
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <FileCode2 className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="font-medium text-sm truncate">{module.name}</span>
                <Badge variant="secondary" className="text-xs shrink-0">
                  {module.sourceFiles.length} files
                </Badge>
                {supportedCount < module.sourceFiles.length && (
                  <Badge variant="outline" className="text-xs shrink-0">
                    {supportedCount} analyzed
                  </Badge>
                )}
                {quizStatus === 'generating' && (
                  <Badge variant="secondary" className="text-xs shrink-0 gap-1">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Generating
                  </Badge>
                )}
                {quizStatus === 'generated' && (
                  <Badge variant="default" className="text-xs shrink-0">
                    Ready
                  </Badge>
                )}
                {quizStatus === 'error' && (
                  <Badge variant="destructive" className="text-xs shrink-0">
                    Error
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1 line-clamp-1 pl-6">
                {module.description}
              </p>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {quizStatus === 'generated' && onPlay && module.collectionUrlId && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-primary"
                  onClick={() => onPlay(module.collectionUrlId!)}
                >
                  <Play className="h-3.5 w-3.5" />
                </Button>
              )}
              <CollapsibleTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7">
                  <ChevronDown className="h-3.5 w-3.5" />
                </Button>
              </CollapsibleTrigger>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                disabled={disableDelete}
                onClick={() => setConfirmOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          <CollapsibleContent>
            <div className="mt-2 pl-6 space-y-1 border-t pt-2">
              {module.sourceFiles.map((file) => (
                <a
                  key={file.path}
                  href={file.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground py-0.5"
                >
                  <FileCode2 className="h-3 w-3 shrink-0" />
                  <span className="truncate">{file.path}</span>
                  <ExternalLink className="h-3 w-3 shrink-0 ml-auto" />
                </a>
              ))}
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete module</AlertDialogTitle>
            <AlertDialogDescription>
              Remove "{module.name}" and its generated quizzes? This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => onRemove(module.id)}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
});
