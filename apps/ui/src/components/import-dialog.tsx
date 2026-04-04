import { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Collection } from '@/services/collections';

interface ImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  collections: Collection[];
  currentCollectionId: string | null;
  onImport: (target: { type: 'new'; name: string } | { type: 'existing'; collectionId: string }, urls: string[]) => void;
  isPending: boolean;
}

export function ImportDialog({
  open,
  onOpenChange,
  collections,
  currentCollectionId,
  onImport,
  isPending,
}: ImportDialogProps) {
  const { t } = useTranslation();
  const [target, setTarget] = useState<'new' | 'existing'>(
    currentCollectionId ? 'existing' : 'new',
  );
  const [newName, setNewName] = useState('');
  const [selectedCollectionId, setSelectedCollectionId] = useState(currentCollectionId ?? '');
  const [urlText, setUrlText] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);

  const parsedUrls = parseUrls(urlText);

  const handleSubmit = useCallback(() => {
    if (parsedUrls.length === 0) return;
    if (target === 'new') {
      const name = newName.trim() || t('collection.defaultName');
      onImport({ type: 'new', name }, parsedUrls);
    } else {
      if (!selectedCollectionId) return;
      onImport({ type: 'existing', collectionId: selectedCollectionId }, parsedUrls);
    }
  }, [target, newName, selectedCollectionId, parsedUrls, onImport, t]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const text = e.dataTransfer.getData('text/plain');
    if (text) {
      setUrlText((prev) => (prev ? `${prev}\n${text}` : text));
      return;
    }
    const files = Array.from(e.dataTransfer.files);
    for (const file of files) {
      if (file.type === 'text/plain' || file.name.endsWith('.txt') || file.name.endsWith('.csv')) {
        file.text().then((content) => {
          setUrlText((prev) => (prev ? `${prev}\n${content}` : content));
        });
      }
    }
  }, []);

  const canSubmit = parsedUrls.length > 0 && (target === 'new' || selectedCollectionId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('import.title')}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <RadioGroup value={target} onValueChange={(v) => setTarget(v as 'new' | 'existing')}>
            <div className="flex items-center gap-2">
              <RadioGroupItem value="new" id="import-new" />
              <Label htmlFor="import-new">{t('import.newCollection')}</Label>
            </div>
            {target === 'new' && (
              <Input
                placeholder={t('collection.namePlaceholder')}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="ml-6"
              />
            )}
            <div className="flex items-center gap-2">
              <RadioGroupItem value="existing" id="import-existing" />
              <Label htmlFor="import-existing">{t('import.existingCollection')}</Label>
            </div>
            {target === 'existing' && (
              <Select value={selectedCollectionId} onValueChange={setSelectedCollectionId}>
                <SelectTrigger className="ml-6">
                  <SelectValue placeholder={t('import.selectCollection')} />
                </SelectTrigger>
                <SelectContent>
                  {collections.filter((c) => c.sourceType !== 'repo').map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </RadioGroup>

          <div
            onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
          >
            <Label>{t('import.urls')}</Label>
            <Textarea
              placeholder={t('import.urlsPlaceholder')}
              value={urlText}
              onChange={(e) => setUrlText(e.target.value)}
              rows={6}
              className={`mt-1.5 transition-colors ${isDragOver ? 'border-primary bg-primary/5' : ''}`}
            />
            <p className="mt-1 text-xs text-muted-foreground">
              {urlText
                ? t('import.urlCount', { count: parsedUrls.length })
                : t('import.dragDrop')}
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('collection.cancel')}
          </Button>
          <Button onClick={handleSubmit} disabled={!canSubmit || isPending}>
            {isPending ? t('import.importing') : t('import.submit')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function parseUrls(text: string): string[] {
  return text
    .split(/[\n,\s]+/)
    .map((s) => s.trim())
    .filter((s) => {
      try {
        const url = new URL(s);
        return url.protocol === 'http:' || url.protocol === 'https:';
      } catch {
        return false;
      }
    });
}
