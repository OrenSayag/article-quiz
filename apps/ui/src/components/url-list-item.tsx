import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Loader2, CheckCircle2, XCircle, Trash2, RotateCw, GripVertical, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { CollectionUrl } from '@/services/collection-urls';

interface UrlListItemProps {
  url: CollectionUrl;
  onRetry?: (urlId: string) => void;
  onRemove?: (urlId: string) => void;
  onPlay?: (urlId: string) => void;
}

export const UrlListItem = memo(function UrlListItem({
  url,
  onRetry,
  onRemove,
  onPlay,
}: UrlListItemProps) {
  const { t } = useTranslation();
  const isProcessing = ['processing', 'fetching', 'generating'].includes(url.status);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: url.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-3 rounded-lg border border-border px-3 py-2 ${
        isDragging ? 'z-10 opacity-50' : ''
      }`}
    >
      <button
        type="button"
        className="shrink-0 cursor-grab touch-none text-muted-foreground/50 hover:text-muted-foreground"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-4 w-4" />
      </button>

      <StatusIcon status={url.status} questionCount={url.questionCount} />

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">
          {url.title || new URL(url.url).hostname}
        </p>
        <p className="truncate text-xs text-muted-foreground">{url.url}</p>
        {url.status === 'error' && url.errorMessage && (
          <p className="mt-0.5 text-xs text-destructive">{url.errorMessage}</p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {url.status === 'generated' && url.questionCount > 0 && onPlay && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-primary"
            onClick={() => onPlay(url.id)}
          >
            <Play className="h-3.5 w-3.5" />
          </Button>
        )}
        {url.status === 'error' && onRetry && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onRetry(url.id)}
            className="h-7 gap-1 px-2 text-xs"
          >
            <RotateCw className="h-3 w-3" />
            {t('collection.retryGeneration')}
          </Button>
        )}
        {!isProcessing && onRemove && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-destructive"
            onClick={() => onRemove(url.id)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
});

function StatusIcon({ status, questionCount }: { status: string; questionCount: number }) {
  if (['processing', 'fetching', 'generating'].includes(status)) {
    return <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" />;
  }
  if (status === 'generated') {
    return (
      <div className="flex shrink-0 items-center gap-1">
        <CheckCircle2 className="h-4 w-4 text-green-500" />
        {questionCount > 0 && (
          <Badge variant="secondary" className="px-1.5 py-0 text-xs">
            {questionCount}
          </Badge>
        )}
      </div>
    );
  }
  if (status === 'error') {
    return <XCircle className="h-4 w-4 shrink-0 text-destructive" />;
  }
  return null;
}
