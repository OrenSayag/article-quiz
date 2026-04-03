import { memo } from 'react';
import { ChevronDown, ExternalLink, FileCode2, Trash2, GripVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import type { RepoModule } from '@/services/repo/repo-types';

interface ModuleCardProps {
  module: RepoModule;
  onRemove: (moduleId: string) => void;
  dragHandleProps?: Record<string, unknown>;
}

export const ModuleCard = memo(function ModuleCard({
  module,
  onRemove,
  dragHandleProps,
}: ModuleCardProps) {
  const supportedCount = module.sourceFiles.filter((f) => f.supported).length;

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
              </div>
              <p className="text-xs text-muted-foreground mt-1 line-clamp-1 pl-6">
                {module.description}
              </p>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <CollapsibleTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7">
                  <ChevronDown className="h-3.5 w-3.5" />
                </Button>
              </CollapsibleTrigger>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                onClick={() => onRemove(module.id)}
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
    </div>
  );
});
