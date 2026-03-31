import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router';

const DISMISSED_KEY = 'guest_banner_dismissed';

export function GuestSignupBanner() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [dismissed, setDismissed] = useState(
    () => sessionStorage.getItem(DISMISSED_KEY) === 'true',
  );

  if (dismissed) return null;

  return (
    <div className="flex items-center gap-3 border-b border-primary/20 bg-primary/5 px-4 py-2">
      <UserPlus className="h-4 w-4 shrink-0 text-primary" />
      <p className="flex-1 text-sm text-foreground">
        {t('guest.bannerText')}
      </p>
      <Button
        size="sm"
        variant="default"
        onClick={() => navigate('/register')}
        className="shrink-0"
      >
        {t('guest.signUp')}
      </Button>
      <Button
        size="icon"
        variant="ghost"
        className="h-6 w-6 shrink-0"
        onClick={() => {
          sessionStorage.setItem(DISMISSED_KEY, 'true');
          setDismissed(true);
        }}
      >
        <X className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
