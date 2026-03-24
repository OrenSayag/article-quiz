import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { Collection } from '@/services/collections';

interface DeleteCollectionDialogProps {
  collection: Collection | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteCollectionDialog({
  collection,
  onConfirm,
  onCancel,
}: DeleteCollectionDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog open={!!collection} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('collection.deleteTitle')}</DialogTitle>
          <DialogDescription>
            {t('collection.deleteConfirm', { name: collection?.name })}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            {t('collection.cancel')}
          </Button>
          <Button variant="destructive" onClick={onConfirm}>
            {t('collection.delete')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
