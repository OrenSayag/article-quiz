import { useParams } from 'react-router';
import { useTranslation } from 'react-i18next';

export default function CollectionPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold text-foreground">{t('collection.title')}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {t('collection.placeholder', { id })}
      </p>
    </div>
  );
}
