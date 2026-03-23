import { ErrorPage } from '@/components/error-page';
import { Spinner } from '@/components/ui/spinner';
import { ApiError } from '@/services/api/api-client';
import { getMe, logout } from '@/services/auth/auth-api';
import type { User } from '@/services/auth/auth-types';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

interface AuthContextValue {
  user: User;
  setUser: (user: User) => void;
  activeProjectId: string | null;
  setActiveProjectId: (id: string) => void;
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
  const { user, setUser, error, isLoading, retry, handleLogout, activeProjectId, setActiveProjectId } =
    useAuthCheck();

  const contextValue = useMemo<AuthContextValue | null>(
    () =>
      user
        ? { user, setUser, activeProjectId, setActiveProjectId, handleLogout }
        : null,
    [user, setUser, activeProjectId, setActiveProjectId, handleLogout],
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
      <Outlet />
    </AuthContext>
  );
}

function useAuthCheck() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeProjectId, setActiveProjectIdState] = useState<string | null>(
    () => localStorage.getItem('article-quiz-active-project'),
  );

  const activeProjectIdRef = useRef(activeProjectId);
  activeProjectIdRef.current = activeProjectId;

  const setActiveProjectId = useCallback((id: string) => {
    setActiveProjectIdState(id);
    localStorage.setItem('article-quiz-active-project', id);
  }, []);

  const fetchUser = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await getMe();
      setUser(response.user);

      if (!activeProjectIdRef.current && response.user.defaultProjectId) {
        setActiveProjectId(response.user.defaultProjectId);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      setError(
        err instanceof ApiError ? err.message : t('error.failedToLoadUser'),
      );
    } finally {
      setIsLoading(false);
    }
  }, [t, setActiveProjectId]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const handleLogout = useCallback(async () => {
    try {
      await logout();
    } catch {
      toast.error(t('auth.logoutFailed'));
    }
    localStorage.removeItem('article-quiz-active-project');
    navigate('/login');
  }, [navigate, t]);

  return {
    user,
    setUser,
    error,
    isLoading,
    retry: fetchUser,
    handleLogout,
    activeProjectId,
    setActiveProjectId,
  };
}
