import { useTranslation } from 'react-i18next';

export default function OnboardingPage() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold text-foreground">{t('onboarding.title')}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t('onboarding.placeholder')}</p>
    </div>
  );
}
