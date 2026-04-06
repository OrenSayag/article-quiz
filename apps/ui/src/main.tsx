import { StrictMode, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router';
import { QueryClient, QueryClientProvider, MutationCache } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/sonner';
import { ThemeProvider } from '@/components/theme-provider';
import { TooltipProvider } from '@/components/ui/tooltip';
import { DirProvider } from '@/components/dir-provider';
import { Spinner } from '@/components/ui/spinner';
import { ApiError } from '@/services/api/api-client';
import { toast } from 'sonner';
import '@/i18n';
import { initAnalytics } from '@/lib/analytics';

initAnalytics();

const queryClient = new QueryClient({
  mutationCache: new MutationCache({
    onError: (error) => {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Something went wrong';
      toast.error(message);
    },
  }),
});

// Eager-loaded (primary flows)
import LandingPage from '@/pages/landing';
import LoginPage from '@/pages/login';
import RegisterPage from '@/pages/register';
import DashboardPage from '@/pages/dashboard';
import NotFoundPage from '@/pages/not-found';
import AuthenticatedLayout from '@/layouts/authenticated-layout';
import AppShell from '@/layouts/app-shell';

// Lazy-loaded (secondary flows)
const SettingsPage = lazy(() => import('@/pages/settings'));
const FeedbackPage = lazy(() => import('@/pages/feedback'));
const CollectionPage = lazy(() => import('@/pages/collection'));
const HistoryPage = lazy(() => import('@/pages/history'));
const OnboardingPage = lazy(() => import('@/pages/onboarding'));
const QuizPage = lazy(() => import('@/pages/quiz'));
const QuizReviewPage = lazy(() => import('@/pages/quiz-review'));
const QuizLayout = lazy(() => import('@/layouts/quiz-layout'));
const SharedQuizPage = lazy(() => import('@/pages/shared-quiz'));

import './index.css';

function PageFallback() {
  return (
    <div className="flex min-h-32 items-center justify-center">
      <Spinner className="h-6 w-6" />
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        <TooltipProvider>
          <DirProvider>
          <BrowserRouter>
            <Routes>
              <Route index element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/quiz/s/:token" element={<Suspense fallback={<PageFallback />}><SharedQuizPage /></Suspense>} />

              {/* All authenticated routes — single auth check */}
              <Route element={<AuthenticatedLayout />}>

                {/* Routes with app shell (nav, sidebar, top bar) */}
                <Route element={<AppShell />}>
                  <Route path="app" element={<DashboardPage />} />
                  <Route path="projects/:projectId" element={<Suspense fallback={<PageFallback />}><CollectionPage /></Suspense>} />
                  <Route path="projects/:projectId/collections/:collectionId" element={<Suspense fallback={<PageFallback />}><CollectionPage /></Suspense>} />
                  <Route path="history" element={<Suspense fallback={<PageFallback />}><HistoryPage /></Suspense>} />
                  <Route path="feedback" element={<Suspense fallback={<PageFallback />}><FeedbackPage /></Suspense>} />
                  <Route path="settings" element={<Suspense fallback={<PageFallback />}><SettingsPage /></Suspense>} />
                  <Route path="onboarding" element={<Suspense fallback={<PageFallback />}><OnboardingPage /></Suspense>} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>

                {/* Full-screen routes (no shell chrome) */}
                <Route element={<Suspense fallback={<PageFallback />}><QuizLayout /></Suspense>}>
                  <Route path="projects/:projectId/collections/:collectionId/quiz" element={<Suspense fallback={<PageFallback />}><QuizPage /></Suspense>} />
                  <Route path="projects/:projectId/collections/:collectionId/quiz/review/:attemptId" element={<Suspense fallback={<PageFallback />}><QuizReviewPage /></Suspense>} />
                </Route>

              </Route>
            </Routes>
          </BrowserRouter>
          <Toaster />
          </DirProvider>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>,
);
