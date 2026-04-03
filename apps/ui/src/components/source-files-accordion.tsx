import { ExternalLink, FileCode2, ChevronDown } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Button } from '@/components/ui/button';

interface SourceFile {
  path: string;
  githubUrl: string;
  supported?: boolean;
}

interface SourceFilesAccordionProps {
  sourceFiles: SourceFile[];
  label?: string;
}

export function SourceFilesAccordion({
  sourceFiles,
  label = 'Source Code',
}: SourceFilesAccordionProps) {
  if (!sourceFiles?.length) return null;

  return (
    <Collapsible>
      <CollapsibleTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground hover:text-foreground">
          <FileCode2 className="h-4 w-4" />
          {label} ({sourceFiles.length} files)
          <ChevronDown className="h-3.5 w-3.5" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="mt-2 space-y-1 pl-2 border-l-2 border-muted ml-2">
          {sourceFiles.map((file) => (
            <a
              key={file.path}
              href={file.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground py-1 px-2 rounded hover:bg-muted/50"
            >
              <FileCode2 className="h-3 w-3 shrink-0" />
              <span className="truncate font-mono">{file.path}</span>
              <ExternalLink className="h-3 w-3 shrink-0 ml-auto" />
            </a>
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
