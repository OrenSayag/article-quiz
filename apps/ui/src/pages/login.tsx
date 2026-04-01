import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { LogIn, UserRound } from 'lucide-react';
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
import { Separator } from '@/components/ui/separator';
import { login, guestLogin, getMe } from '@/services/auth/auth-api';
import { getOrCreateGuestId } from '@/services/auth/guest-id';
import { ApiError } from '@/services/api/api-client';

export default function LoginPage() {
  useDocumentTitle('Sign In');
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const { email, password, isSubmitting, isGuestLoading, handlers } = useLoginForm();

  useEffect(() => {
    getMe({ skipAuthRedirect: true })
      .then(() => navigate('/app', { replace: true }))
      .catch(() => {})
      .finally(() => setIsCheckingAuth(false));
  }, [navigate]);

  if (isCheckingAuth) {
    return null;
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">{t('login.title')}</CardTitle>
          <CardDescription>{t('login.description')}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <form onSubmit={handlers.handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">{t('login.email')}</Label>
              <Input
                id="email"
                type="email"
                placeholder={t('login.emailPlaceholder')}
                value={email}
                onChange={handlers.handleEmailChange}
                required
                autoFocus
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="password">{t('login.password')}</Label>
              <Input
                id="password"
                type="password"
                placeholder={t('login.passwordPlaceholder')}
                value={password}
                onChange={handlers.handlePasswordChange}
                required
              />
            </div>
            <Button type="submit" disabled={isSubmitting || isGuestLoading} className="w-full">
              {isSubmitting ? (
                t('login.loggingIn')
              ) : (
                <>
                  <LogIn className="mr-2 h-4 w-4" />
                  {t('login.submit')}
                </>
              )}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            {t('login.noAccount')}{' '}
            <Link to="/register" className="text-primary underline-offset-4 hover:underline">
              {t('login.signUp')}
            </Link>
          </p>

          <div className="flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="text-sm text-muted-foreground">{t('login.or')}</span>
            <Separator className="flex-1" />
          </div>

          <Button
            variant="outline"
            onClick={handlers.handleGuestLogin}
            disabled={isSubmitting || isGuestLoading}
            className="w-full"
          >
            <UserRound className="mr-2 h-4 w-4" />
            {t('login.continueAsGuest')}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function useLoginForm() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGuestLoading, setIsGuestLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      await login(email, password);
      navigate('/app');
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : t('login.failed');
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGuestLogin = async () => {
    setIsGuestLoading(true);

    try {
      const guestId = getOrCreateGuestId();
      await guestLogin(guestId);
      navigate('/app');
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : t('login.failed');
      toast.error(message);
    } finally {
      setIsGuestLoading(false);
    }
  };

  return {
    email,
    password,
    isSubmitting,
    isGuestLoading,
    handlers: {
      handleSubmit,
      handleGuestLogin,
      handleEmailChange: (e: React.ChangeEvent<HTMLInputElement>) =>
        setEmail(e.target.value),
      handlePasswordChange: (e: React.ChangeEvent<HTMLInputElement>) =>
        setPassword(e.target.value),
    },
  };
}
