import { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface UrlAddInputProps {
  existingUrls: string[];
  onAdd: (url: string) => void;
}

export function UrlAddInput({ existingUrls, onAdd }: UrlAddInputProps) {
  const { t } = useTranslation();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  const validate = useCallback(
    (input: string): string | null => {
      if (!input.trim()) return null;
      try {
        const parsed = new URL(input.trim());
        if (!['http:', 'https:'].includes(parsed.protocol)) {
          return t('collection.invalidUrl');
        }
      } catch {
        return t('collection.invalidUrl');
      }
      if (existingUrls.some((u) => u === input.trim())) {
        return t('collection.duplicateUrl');
      }
      return null;
    },
    [existingUrls, t],
  );

  const handleSubmit = useCallback(() => {
    const trimmed = value.trim();
    if (!trimmed) return;

    const validationError = validate(trimmed);
    if (validationError) {
      setError(validationError);
      return;
    }

    onAdd(trimmed);
    setValue('');
    setError(null);
  }, [value, validate, onAdd]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      }
    },
    [handleSubmit],
  );

  return (
    <div className="flex flex-col gap-1">
      <div className="flex gap-2">
        <Input
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(null);
          }}
          onKeyDown={handleKeyDown}
          placeholder={t('collection.addUrlPlaceholder')}
          className={error ? 'border-destructive' : ''}
        />
        <Button
          size="icon"
          variant="outline"
          onClick={handleSubmit}
          disabled={!value.trim()}
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>
      {error && (
        <p className="text-xs text-destructive">{error}</p>
      )}
    </div>
  );
}
