import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { register, convertGuest, getMe, logout } from '@/services/auth/auth-api';
import { ApiError } from '@/services/api/api-client';
import { clearGuestId } from '@/services/auth/guest-id';
import { trackEvent } from '@/lib/analytics';

export default function RegisterPage() {
  useDocumentTitle('Create Account');
  const { t } = useTranslation();
  const { formData, isSubmitting, isGuest, handlers } = useRegisterForm();

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">{t('register.title')}</CardTitle>
          <CardDescription>
            {isGuest ? t('register.guestDescription') : t('register.description')}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <form onSubmit={handlers.handleSubmit} className="flex flex-col gap-4">
            <div className="flex gap-3">
              <div className="flex flex-1 flex-col gap-2">
                <Label htmlFor="firstName">{t('register.firstName')}</Label>
                <Input
                  id="firstName"
                  placeholder={t('register.firstNamePlaceholder')}
                  value={formData.firstName}
                  onChange={handlers.handleFirstNameChange}
                  required
                  autoFocus
                />
              </div>
              <div className="flex flex-1 flex-col gap-2">
                <Label htmlFor="lastName">{t('register.lastName')}</Label>
                <Input
                  id="lastName"
                  placeholder={t('register.lastNamePlaceholder')}
                  value={formData.lastName}
                  onChange={handlers.handleLastNameChange}
                  required
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">{t('register.email')}</Label>
              <Input
                id="email"
                type="email"
                placeholder={t('register.emailPlaceholder')}
                value={formData.email}
                onChange={handlers.handleEmailChange}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="password">{t('register.password')}</Label>
              <Input
                id="password"
                type="password"
                placeholder={t('register.passwordPlaceholder')}
                value={formData.password}
                onChange={handlers.handlePasswordChange}
                required
                minLength={6}
              />
            </div>
            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? (
                t('register.submitting')
              ) : (
                <>
                  <UserPlus className="mr-2 h-4 w-4" />
                  {t('register.submit')}
                </>
              )}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            {t('register.hasAccount')}{' '}
            <Link to="/login" className="text-primary underline-offset-4 hover:underline">
              {t('register.signIn')}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function useRegisterForm() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGuest, setIsGuest] = useState(false);

  useEffect(() => {
    getMe({ skipAuthRedirect: true })
      .then((res) => setIsGuest(res.user.isGuest))
      .catch(() => {/* no session — regular registration */});
  }, [t]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const data = { email, password, firstName, lastName };
      if (isGuest) {
        await convertGuest(data);
        clearGuestId();
        await logout();
      } else {
        await register(data);
      }
      trackEvent('user_registered', { converted_guest: isGuest });
      toast.success(t('register.success'));
      navigate('/login');
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : t('register.failed');
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    formData: { firstName, lastName, email, password },
    isSubmitting,
    isGuest,
    handlers: {
      handleSubmit,
      handleFirstNameChange: (e: React.ChangeEvent<HTMLInputElement>) =>
        setFirstName(e.target.value),
      handleLastNameChange: (e: React.ChangeEvent<HTMLInputElement>) =>
        setLastName(e.target.value),
      handleEmailChange: (e: React.ChangeEvent<HTMLInputElement>) =>
        setEmail(e.target.value),
      handlePasswordChange: (e: React.ChangeEvent<HTMLInputElement>) =>
        setPassword(e.target.value),
    },
  };
}
