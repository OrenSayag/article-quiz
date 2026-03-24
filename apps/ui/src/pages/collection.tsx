import { useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Link2, FileQuestion } from 'lucide-react';
import { Spinner } from '@/components/ui/spinner';
import { Button } from '@/components/ui/button';
import { InlineEdit } from '@/components/inline-edit';
import { useCollections, useUpdateCollection } from '@/services/collections';

export default function CollectionPage() {
  const { projectId, collectionId } = useParams<{ projectId: string; collectionId: string }>();
  const { t } = useTranslation();

  const { collection, handlers } = useCollectionView(projectId!, collectionId ?? null);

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

  return (
    <div className="mx-auto max-w-3xl">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <InlineEdit
          value={collection.name}
          onSave={handlers.handleRename}
          className="text-2xl font-bold text-foreground"
        />

        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <Link2 className="h-4 w-4" />
            {t('collection.urlCount', { count: 0 })}
          </span>
          <span className="flex items-center gap-1">
            <FileQuestion className="h-4 w-4" />
            {t('collection.questionCount', { count: 0 })}
          </span>
        </div>

        <Button disabled className="w-fit">
          {t('collection.startQuiz')}
        </Button>
      </div>

      {/* URL list placeholder */}
      <div className="mt-8 flex flex-col items-center gap-3 rounded-lg border border-dashed border-border p-8 text-center">
        <Link2 className="h-10 w-10 text-muted-foreground/40" />
        <p className="text-sm text-muted-foreground">
          {t('collection.emptyUrls')}
        </p>
      </div>
    </div>
  );
}

function useCollectionView(projectId: string, collectionId: string | null) {
  const { t } = useTranslation();
  const { data: collections = [] } = useCollections(projectId);
  const updateCollection = useUpdateCollection();

  const collection = collectionId
    ? collections.find((c) => c.id === collectionId)
    : null;

  const handleRename = async (name: string) => {
    if (!collectionId) return;
    try {
      await updateCollection.mutateAsync({ id: collectionId, name });
      toast.success(t('collection.renamed'));
    } catch {
      // Global mutation error handler shows toast
    }
  };

  return {
    collection,
    handlers: { handleRename },
  };
}
