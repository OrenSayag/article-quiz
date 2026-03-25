import { ErrorPage } from '@/components/error-page';
import { Spinner } from '@/components/ui/spinner';
import { ApiError } from '@/services/api/api-client';
import { getMe, logout } from '@/services/auth/auth-api';
import type { User } from '@/services/auth/auth-types';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Outlet, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useSSESync } from '@/services/events/use-sse-sync';

interface AuthContextValue {
  user: User;
  setUser: (user: User) => void;
  handleLogout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuthUser(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuthUser must be used within AuthenticatedLayout');
  return ctx;
}

export default function AuthenticatedLayout() {
  const { t } = useTranslation();
  const { user, setUser, error, isLoading, retry, handleLogout } =
    useAuthCheck();

  const contextValue = useMemo<AuthContextValue | null>(
    () =>
      user
        ? { user, setUser, handleLogout }
        : null,
    [user, setUser, handleLogout],
  );

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (error) {
    return (
      <ErrorPage
        title={t('error.failedToLoad')}
        message={error}
        onRetry={retry}
      />
    );
  }

  if (!contextValue) return null;

  return (
    <AuthContext value={contextValue}>
      <SSESyncBridge />
      <Outlet />
    </AuthContext>
  );
}

function SSESyncBridge() {
  useSSESync();
  return null;
}

function useAuthCheck() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchUser = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await getMe();
      setUser(response.user);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      setError(
        err instanceof ApiError ? err.message : t('error.failedToLoadUser'),
      );
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const handleLogout = useCallback(async () => {
    try {
      await logout();
    } catch {
      toast.error(t('auth.logoutFailed'));
    }
    navigate('/login');
  }, [navigate, t]);

  return {
    user,
    setUser,
    error,
    isLoading,
    retry: fetchUser,
    handleLogout,
  };
}
