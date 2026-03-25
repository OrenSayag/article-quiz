import { useParams, useNavigate } from 'react-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Link2, FileQuestion, RefreshCw } from 'lucide-react';
import { Spinner } from '@/components/ui/spinner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { InlineEdit } from '@/components/inline-edit';
import { UrlAddInput } from '@/components/url-add-input';
import { UrlList } from '@/components/url-list';
import { useCollections, useUpdateCollection } from '@/services/collections';
import {
  useCollectionUrls,
  useAddUrl,
  useRemoveUrl,
  useRetryUrl,
  useReorderUrls,
  useRegenerateAll,
  type CollectionUrl,
  type CollectionStatus,
} from '@/services/collection-urls';

export default function CollectionPage() {
  const { projectId, collectionId } = useParams<{ projectId: string; collectionId: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const { collection, urls, collectionStatus, handlers } = useCollectionView(
    projectId!,
    collectionId ?? null,
  );

  if (!collectionId) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
        <Link2 className="h-10 w-10 text-muted-foreground/40" />
        <p className="text-sm text-muted-foreground">
          {t('collection.selectOrCreate')}
        </p>
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="flex min-h-32 items-center justify-center">
        <Spinner className="h-6 w-6" />
      </div>
    );
  }

  const hasUrls = urls.length > 0;
  const canStartQuiz = collectionStatus === 'ready' || collectionStatus === 'partial';
  const totalQuestions = urls.reduce((sum, u) => sum + u.questionCount, 0);

  return (
    <div className="mx-auto max-w-3xl">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-4">
          <InlineEdit
            value={collection.name}
            onSave={handlers.handleRename}
            className="text-2xl font-bold text-foreground"
          />
          {hasUrls && (
            <CollectionStatusBadge status={collectionStatus} />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <Link2 className="h-4 w-4" />
            {t('collection.urlCount', { count: urls.length })}
          </span>
          <span className="flex items-center gap-1">
            <FileQuestion className="h-4 w-4" />
            {t('collection.questionCount', { count: totalQuestions })}
          </span>

          <div className="flex items-center gap-2">
            <span className="text-xs">{t('collection.questionsPerArticle')}:</span>
            <Select
              value={String(collection.questionsPerArticle)}
              onValueChange={(v) => handlers.handleQuestionsPerArticle(Number(v))}
            >
              <SelectTrigger className="h-7 w-16">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[3, 5, 7, 10].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs">{t('collection.difficulty')}:</span>
            <Select
              value={collection.difficulty}
              onValueChange={(v) => handlers.handleDifficulty(v as 'easy' | 'medium' | 'hard')}
            >
              <SelectTrigger className="h-7 w-24">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(['easy', 'medium', 'hard'] as const).map((d) => (
                  <SelectItem key={d} value={d}>
                    {t(`collection.difficulty_${d}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            disabled={!canStartQuiz}
            onClick={() => navigate(`/projects/${projectId}/collections/${collectionId}/quiz`)}
          >
            {t('collection.startQuiz')}
          </Button>
          {hasUrls && (
            <Button
              variant="outline"
              size="sm"
              onClick={handlers.handleRegenerateAll}
              className="gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {t('collection.regenerateAll')}
            </Button>
          )}
        </div>
      </div>

      {/* URL Input */}
      <div className="mt-6">
        <UrlAddInput
          existingUrls={urls.map((u) => u.url)}
          onAdd={handlers.handleAddUrl}
        />
      </div>

      {/* URL List */}
      <div className="mt-4">
        <UrlList
          urls={urls}
          onRetry={handlers.handleRetry}
          onRemove={handlers.handleRemove}
          onReorder={handlers.handleReorder}
        />
      </div>
    </div>
  );
}

function CollectionStatusBadge({ status }: { status: CollectionStatus }) {
  const { t } = useTranslation();
  const variants: Record<CollectionStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
    empty: 'outline',
    generating: 'secondary',
    ready: 'default',
    partial: 'secondary',
    error: 'destructive',
  };
  const labels: Record<CollectionStatus, string> = {
    empty: t('collection.statusEmpty'),
    generating: t('collection.statusGenerating'),
    ready: t('collection.statusReady'),
    partial: t('collection.statusPartial'),
    error: t('collection.statusError'),
  };

  return <Badge variant={variants[status]}>{labels[status]}</Badge>;
}

function deriveCollectionStatus(urls: CollectionUrl[]): CollectionStatus {
  if (urls.length === 0) return 'empty';
  const statuses = urls.map((u) => u.status);
  if (statuses.every((s) => s === 'generated')) return 'ready';
  if (statuses.some((s) => ['processing', 'fetching', 'generating'].includes(s))) return 'generating';
  if (statuses.some((s) => s === 'error') && statuses.some((s) => s === 'generated')) return 'partial';
  return 'error';
}

function useCollectionView(projectId: string, collectionId: string | null) {
  const { t } = useTranslation();
  const { data: collections = [] } = useCollections(projectId);
  const { data: urls = [] } = useCollectionUrls(collectionId ?? '');
  const updateCollection = useUpdateCollection();
  const addUrl = useAddUrl();
  const removeUrl = useRemoveUrl();
  const retryUrl = useRetryUrl();
  const reorderUrls = useReorderUrls();
  const regenerateAll = useRegenerateAll();

  const collection = collectionId
    ? collections.find((c) => c.id === collectionId)
    : null;

  const collectionStatus = deriveCollectionStatus(urls);

  const handleRename = useCallback(
    async (name: string) => {
      if (!collectionId) return;
      try {
        await updateCollection.mutateAsync({ id: collectionId, name });
        toast.success(t('collection.renamed'));
      } catch {
        // Global mutation error handler shows toast
      }
    },
    [collectionId, updateCollection, t],
  );

  const handleQuestionsPerArticle = useCallback(
    async (value: number) => {
      if (!collectionId) return;
      try {
        await updateCollection.mutateAsync({
          id: collectionId,
          questionsPerArticle: value,
        });
      } catch {
        // Global mutation error handler shows toast
      }
    },
    [collectionId, updateCollection],
  );

  const handleDifficulty = useCallback(
    async (value: 'easy' | 'medium' | 'hard') => {
      if (!collectionId) return;
      try {
        await updateCollection.mutateAsync({
          id: collectionId,
          difficulty: value,
        });
      } catch {
        // Global mutation error handler shows toast
      }
    },
    [collectionId, updateCollection],
  );

  const handleAddUrl = useCallback(
    (url: string) => {
      if (!collectionId) return;
      addUrl.mutate({ collectionId, url });
    },
    [collectionId, addUrl],
  );

  const handleRemove = useCallback(
    (urlId: string) => {
      if (!collectionId) return;
      const removedUrl = urls.find((u) => u.id === urlId);

      removeUrl.mutate(
        { urlId, collectionId },
        {
          onSuccess: () => {
            toast(t('collection.urlRemoved'), {
              action: {
                label: t('collection.undo'),
                onClick: () => {
                  if (removedUrl) {
                    addUrl.mutate({ collectionId, url: removedUrl.url });
                  }
                },
              },
              duration: 5000,
            });
          },
        },
      );
    },
    [collectionId, urls, removeUrl, addUrl, t],
  );

  const handleRetry = useCallback(
    (urlId: string) => {
      if (!collectionId) return;
      retryUrl.mutate({ urlId, collectionId });
    },
    [collectionId, retryUrl],
  );

  const handleReorder = useCallback(
    (orderedIds: string[]) => {
      if (!collectionId) return;
      reorderUrls.mutate({ collectionId, orderedIds });
    },
    [collectionId, reorderUrls],
  );

  const handleRegenerateAll = useCallback(() => {
    if (!collectionId) return;
    if (window.confirm(t('collection.regenerateConfirm'))) {
      regenerateAll.mutate(collectionId);
    }
  }, [collectionId, regenerateAll, t]);

  return {
    collection,
    urls,
    collectionStatus,
    handlers: {
      handleRename,
      handleQuestionsPerArticle,
      handleDifficulty,
      handleAddUrl,
      handleRemove,
      handleRetry,
      handleReorder,
      handleRegenerateAll,
    },
  };
}
