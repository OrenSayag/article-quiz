import { ExternalLink } from 'lucide-react';
import { SourceFilesAccordion } from '@/components/source-files-accordion';
import type { SourceFile } from '@/services/quiz/quiz-types';

export interface QuestionHeaderProps {
  text: string;
  sourceUrl?: string;
  sourceFiles?: SourceFile[];
  urlTitle?: string;
}

export function QuestionHeader({ text, sourceUrl, sourceFiles, urlTitle }: QuestionHeaderProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-lg font-medium text-foreground">{text}</p>
      {sourceFiles && sourceFiles.length > 0 ? (
        <SourceFilesAccordion sourceFiles={sourceFiles} label={urlTitle || 'Source'} />
      ) : sourceUrl ? (
        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 self-start text-xs text-muted-foreground hover:text-primary"
        >
          <ExternalLink className="h-3 w-3" />
          {new URL(sourceUrl).hostname}
        </a>
      ) : null}
    </div>
  );
}
