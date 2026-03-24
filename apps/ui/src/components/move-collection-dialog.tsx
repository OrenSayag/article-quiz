import { useState } from 'react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Collection } from '@/services/collections';
import type { Project } from '@/services/projects';

interface MoveCollectionDialogProps {
  collection: Collection | null;
  projects: Project[];
  currentProjectId: string | null;
  onConfirm: (targetProjectId: string) => void;
  onCancel: () => void;
}

export function MoveCollectionDialog({
  collection,
  projects,
  currentProjectId,
  onConfirm,
  onCancel,
}: MoveCollectionDialogProps) {
  const { t } = useTranslation();
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');

  const otherProjects = projects.filter((p) => p.id !== currentProjectId);

  const handleConfirm = () => {
    if (selectedProjectId) {
      onConfirm(selectedProjectId);
      setSelectedProjectId('');
    }
  };

  const handleCancel = () => {
    setSelectedProjectId('');
    onCancel();
  };

  return (
    <Dialog open={!!collection} onOpenChange={(open) => !open && handleCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('collection.moveTitle')}</DialogTitle>
          <DialogDescription>
            {t('collection.moveDescription', { name: collection?.name })}
          </DialogDescription>
        </DialogHeader>

        <Select value={selectedProjectId} onValueChange={setSelectedProjectId}>
          <SelectTrigger>
            <SelectValue placeholder={t('collection.moveSelectProject')} />
          </SelectTrigger>
          <SelectContent>
            {otherProjects.map((project) => (
              <SelectItem key={project.id} value={project.id}>
                {project.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {otherProjects.length === 0 && (
          <p className="text-sm text-muted-foreground">
            {t('collection.moveNoProjects')}
          </p>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={handleCancel}>
            {t('collection.cancel')}
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!selectedProjectId || otherProjects.length === 0}
          >
            {t('collection.moveConfirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
