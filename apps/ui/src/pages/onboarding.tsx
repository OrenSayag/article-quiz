import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useProjects } from '@/services/projects';
import { useCreateCollection } from '@/services/collections';
import { useDismissOnboarding } from '@/services/onboarding';
import { useAuthUser } from '@/layouts/authenticated-layout';

export default function OnboardingPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuthUser();
  const { data: projects = [] } = useProjects();
  const createCollection = useCreateCollection();
  const dismissOnboarding = useDismissOnboarding();

  const [step, setStep] = useState(0);
  const [collectionName, setCollectionName] = useState('');

  const defaultProject = projects[0];

  const handleCreateCollection = useCallback(async () => {
    if (!defaultProject) return;
    const name = collectionName.trim() || t('collection.defaultName');
    try {
      const collection = await createCollection.mutateAsync({
        projectId: defaultProject.id,
        name,
      });
      navigate(`/projects/${defaultProject.id}/collections/${collection.id}`);
    } catch {
      // Global error handler
    }
  }, [defaultProject, collectionName, createCollection, navigate, t]);

  const handleSkip = () => {
    dismissOnboarding.mutate();
    if (defaultProject) {
      navigate(`/projects/${defaultProject.id}`);
    } else {
      navigate('/app');
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-6 py-12">
      {step === 0 && (
        <Card className="w-full">
          <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
            <Sparkles className="h-10 w-10 text-primary" />
            <h1 className="text-2xl font-bold text-foreground">
              {t('onboarding.welcomeTitle', { name: user.firstName || user.email?.split('@')[0] || '' })}
            </h1>
            <p className="text-sm text-muted-foreground">
              {t('onboarding.welcomeDescription')}
            </p>
            <Button className="mt-2 gap-2" onClick={() => setStep(1)}>
              {t('onboarding.getStarted')}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      )}

      {step === 1 && (
        <Card className="w-full">
          <CardContent className="flex flex-col gap-4 py-8">
            <h2 className="text-lg font-semibold text-foreground">
              {t('onboarding.createCollectionTitle')}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t('onboarding.createCollectionDescription')}
            </p>
            <Input
              placeholder={t('collection.namePlaceholder')}
              value={collectionName}
              onChange={(e) => setCollectionName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreateCollection()}
              autoFocus
            />
            <div className="flex gap-2">
              <Button
                onClick={handleCreateCollection}
                disabled={createCollection.isPending}
                className="flex-1"
              >
                {createCollection.isPending
                  ? t('onboarding.creating')
                  : t('onboarding.createAndAddUrls')}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Button variant="ghost" size="sm" onClick={handleSkip} className="text-muted-foreground">
        {t('onboarding.skip')}
      </Button>
    </div>
  );
}
