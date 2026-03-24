import { useParams } from 'react-router';
import { useTranslation } from 'react-i18next';

export default function QuizPage() {
  const { collectionId } = useParams<{ projectId: string; collectionId: string }>();
  const { t } = useTranslation();

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-foreground">{t('quiz.title')}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t('quiz.placeholder', { id: collectionId })}
        </p>
      </div>
    </div>
  );
}
