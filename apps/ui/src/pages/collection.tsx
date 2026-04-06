import { useParams, useNavigate } from 'react-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Link2, FileQuestion, RefreshCw, BookOpen, Target, FolderOpen, Check, Circle, X, Share2 } from 'lucide-react';
import { ShareQuizDialog } from '@/components/share-quiz-dialog';
import { Spinner } from '@/components/ui/spinner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { InlineEdit } from '@/components/inline-edit';
import { UrlAddInput } from '@/components/url-add-input';
import { UrlList } from '@/components/url-list';
import { useCollections, useUpdateCollection } from '@/services/collections';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useCollectionUrls,
  useAddUrl,
  useRemoveUrl,
  useRetryUrl,
  useReorderUrls,
  useRegenerateAll,
  type CollectionUrl,
  type CollectionStatus,
} from '@/services/collection-urls';
import { useStartQuiz, type CurrentAttemptResponse } from '@/services/quiz';
import { useStats } from '@/services/history';
import { useTemplates, useCloneTemplate } from '@/services/templates';
import { useOnboardingStatus, useDismissOnboarding } from '@/services/onboarding';
import { useAuthUser } from '@/layouts/authenticated-layout';
import { ResumeQuizDialog } from '@/components/resume-quiz-dialog';
import { RepoAnalyzeInput } from '@/components/repo-analyze-input';
import { ModuleReview } from '@/components/module-review';
import { AnalysisProgress } from '@/components/analysis-progress';
import { useAnalyzeRepo, useModules, useDeleteModule, useGenerateModuleQuizzes } from '@/services/repo/repo-queries';
import { apiClient, ApiError } from '@/services/api/api-client';

export default function CollectionPage() {
  const { projectId, collectionId } = useParams<{ projectId: string; collectionId: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const { user } = useAuthUser();
  const { collection, urls, collectionStatus, handlers } = useCollectionView(
    projectId!,
    collectionId ?? null,
  );

  const startQuizMutation = useStartQuiz();
  const [isChecking, setIsChecking] = useState(false);
  const [resumeDialog, setResumeDialog] = useState<{
    open: boolean;
    answeredCount: number;
    totalCount: number;
  }>({ open: false, answeredCount: 0, totalCount: 0 });
  const [shareDialogOpen, setShareDialogOpen] = useState(false);

  const [playingUrlId, setPlayingUrlId] = useState<string | null>(null);

  const quizPath = useCallback((collectionUrlId?: string) => {
    const base = `/projects/${projectId}/collections/${collectionId}/quiz`;
    return collectionUrlId ? `${base}?urlId=${collectionUrlId}` : base;
  }, [projectId, collectionId]);

  const handleStartQuiz = useCallback((collectionUrlId?: string) => {
    if (!collectionId || isChecking) return;
    setIsChecking(true);
    if (collectionUrlId) setPlayingUrlId(collectionUrlId);

    const queryParam = collectionUrlId ? `?collectionUrlId=${collectionUrlId}` : '';
    apiClient
      .get<CurrentAttemptResponse>(`/collections/${collectionId}/quiz/current${queryParam}`)
      .then((data) => {
        if (data.answeredQuestions.length === 0) {
          navigate(quizPath(collectionUrlId));
          return;
        }
        setResumeDialog({
          open: true,
          answeredCount: data.answeredQuestions.length,
          totalCount: data.total,
        });
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 404) {
          navigate(quizPath(collectionUrlId));
        }
      })
      .finally(() => setIsChecking(false));
  }, [collectionId, isChecking, navigate, quizPath]);

  if (!collectionId) {
    return <ProjectOverview />;
  }

  if (!collection) {
    return (
      <div className="flex min-h-32 items-center justify-center">
        <Spinner className="h-6 w-6" />
      </div>
    );
  }

  const hasUrls = urls.length > 0;
  const canStartQuiz = collectionStatus === 'ready' || collectionStatus === 'partial';
  const totalQuestions = urls.reduce((sum, u) => sum + u.questionCount, 0);

  return (
    <div className="mx-auto max-w-3xl">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-4">
          {user.isGuest ? (
            <h1 className="text-2xl font-bold text-foreground">{collection.name}</h1>
          ) : (
            <InlineEdit
              value={collection.name}
              onSave={handlers.handleRename}
              className="text-2xl font-bold text-foreground"
            />
          )}
          {hasUrls && (
            <CollectionStatusBadge status={collectionStatus} />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <Link2 className="h-4 w-4" />
            {t('collection.urlCount', { count: urls.length })}
          </span>
          <span className="flex items-center gap-1">
            <FileQuestion className="h-4 w-4" />
            {t('collection.questionCount', { count: totalQuestions })}
          </span>

          {!user.isGuest && (
            <>
              <div className="flex items-center gap-2">
                <span className="text-xs">{t('collection.questionsPerArticle')}:</span>
                <Select
                  value={String(collection.questionsPerArticle)}
                  onValueChange={(v) => handlers.handleQuestionsPerArticle(Number(v))}
                >
                  <SelectTrigger className="h-7 w-16">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[3, 5, 7, 10].map((n) => (
                      <SelectItem key={n} value={String(n)}>
                        {n}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs">{t('collection.difficulty')}:</span>
                <Select
                  value={collection.difficulty}
                  onValueChange={(v) => handlers.handleDifficulty(v as 'easy' | 'medium' | 'hard')}
                >
                  <SelectTrigger className="h-7 w-24">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(['easy', 'medium', 'hard'] as const).map((d) => (
                      <SelectItem key={d} value={d}>
                        {t(`collection.difficulty_${d}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            disabled={!canStartQuiz || isChecking}
            onClick={() => handleStartQuiz()}
          >
            {t('collection.startQuiz')}
          </Button>
          {hasUrls && !user.isGuest && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShareDialogOpen(true)}
              disabled={!canStartQuiz}
              className="gap-1.5"
            >
              <Share2 className="h-3.5 w-3.5" />
              {t('share.shareButton')}
            </Button>
          )}
          {hasUrls && !user.isGuest && collection.sourceType !== 'repo' && (
            <Button
              variant="outline"
              size="sm"
              onClick={handlers.handleRegenerateAll}
              className="gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {t('collection.regenerateAll')}
            </Button>
          )}
        </div>
      </div>

      {collection.sourceType === 'repo' ? (
        <RepoCollectionContent
          collectionId={collectionId!}
          collection={collection}
          urls={urls}
          isGuest={user.isGuest}
          onPlay={(urlId) => handleStartQuiz(urlId)}
        />
      ) : (
        <>
          {/* URL Input — registered users only */}
          {!user.isGuest && (
            <div className="mt-6">
              <UrlAddInput
                existingUrls={urls.map((u) => u.url)}
                onAdd={handlers.handleAddUrl}
              />
            </div>
          )}

          {/* URL List */}
          <div className="mt-4">
            <UrlList
              urls={urls}
              onRetry={user.isGuest ? undefined : handlers.handleRetry}
              onRemove={user.isGuest ? undefined : handlers.handleRemove}
              onReorder={user.isGuest ? undefined : handlers.handleReorder}
              onPlay={(urlId) => handleStartQuiz(urlId)}
            />
          </div>
        </>
      )}

      <ResumeQuizDialog
        open={resumeDialog.open}
        answeredCount={resumeDialog.answeredCount}
        totalCount={resumeDialog.totalCount}
        onContinue={() => {
          setResumeDialog((d) => ({ ...d, open: false }));
          navigate(quizPath(playingUrlId ?? undefined));
          setPlayingUrlId(null);
        }}
        onStartOver={() => {
          setResumeDialog((d) => ({ ...d, open: false }));
          startQuizMutation.mutate(
            { collectionId: collectionId!, collectionUrlId: playingUrlId ?? undefined },
            {
              onSuccess: () => {
                navigate(quizPath(playingUrlId ?? undefined));
                setPlayingUrlId(null);
              },
            },
          );
        }}
        onCancel={() => {
          setResumeDialog((d) => ({ ...d, open: false }));
          setPlayingUrlId(null);
        }}
      />

      <ShareQuizDialog
        open={shareDialogOpen}
        onOpenChange={setShareDialogOpen}
        collectionId={collectionId!}
        collectionName={collection.name}
        canShare={canStartQuiz}
      />
    </div>
  );
}

function RepoCollectionContent({
  collectionId,
  collection,
  urls,
  isGuest,
  onPlay,
}: {
  collectionId: string;
  collection: { analysisStatus: string | null; analysisError: string | null };
  urls: CollectionUrl[];
  isGuest: boolean;
  onPlay?: (collectionUrlId: string) => void;
}) {
  const analyzeRepo = useAnalyzeRepo();
  const { data: modulesData, isLoading } = useModules(collectionId);
  const deleteModule = useDeleteModule();
  const generateQuizzes = useGenerateModuleQuizzes();

  // Server-driven status OR mutation in-flight / just-succeeded (before invalidation lands)
  const isAnalyzing = collection.analysisStatus === 'analyzing'
    || analyzeRepo.isPending
    || (analyzeRepo.isSuccess && collection.analysisStatus !== 'complete' && collection.analysisStatus !== 'error');
  const analysisError = collection.analysisStatus === 'error' ? collection.analysisError : null;

  const handleAnalyze = (repoUrl: string) => {
    analyzeRepo.mutate({ collectionId, repoUrl });
  };

  const handleRemoveModule = (moduleId: string) => {
    deleteModule.mutate({ collectionId, moduleId });
  };

  const handleGenerate = () => {
    generateQuizzes.mutate({ collectionId });
  };

  const hasRepo = !!modulesData?.repo;

  return (
    <div className="mt-6 space-y-4">
      {/* Repo URL input — show when not analyzing and no repo linked */}
      {!isGuest && !hasRepo && !isAnalyzing && (
        <RepoAnalyzeInput
          onAnalyze={handleAnalyze}
          isAnalyzing={analyzeRepo.isPending}
        />
      )}

      {/* Analysis error */}
      {analysisError && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 space-y-2">
          <p className="text-sm font-medium text-destructive">Analysis failed</p>
          <p className="text-sm text-destructive/80">{analysisError}</p>
          {!isGuest && (
            <RepoAnalyzeInput onAnalyze={handleAnalyze} isAnalyzing={analyzeRepo.isPending} />
          )}
        </div>
      )}

      {/* Analysis in progress — driven by SSE stage events */}
      {isAnalyzing && <AnalysisProgress collectionId={collectionId} />}

      {/* Module review */}
      {!isAnalyzing && (
        <ModuleReview
          repo={modulesData?.repo ?? null}
          modules={modulesData?.modules ?? []}
          urls={urls}
          isLoading={isLoading}
          isGenerating={generateQuizzes.isPending}
          onRemoveModule={handleRemoveModule}
          onGenerate={handleGenerate}
          onPlay={onPlay}
        />
      )}
    </div>
  );
}

function CollectionStatusBadge({ status }: { status: CollectionStatus }) {
  const { t } = useTranslation();
  const variants: Record<CollectionStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
    empty: 'outline',
    generating: 'secondary',
    ready: 'default',
    partial: 'secondary',
    error: 'destructive',
  };
  const labels: Record<CollectionStatus, string> = {
    empty: t('collection.statusEmpty'),
    generating: t('collection.statusGenerating'),
    ready: t('collection.statusReady'),
    partial: t('collection.statusPartial'),
    error: t('collection.statusError'),
  };

  return <Badge variant={variants[status]}>{labels[status]}</Badge>;
}

function ProjectOverview() {
  const { t } = useTranslation();
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { data: stats, isLoading: statsLoading } = useStats();
  const { data: templates = [] } = useTemplates();
  const cloneTemplate = useCloneTemplate();
  const { data: onboarding } = useOnboardingStatus();
  const dismissOnboarding = useDismissOnboarding();

  const handleClone = useCallback(
    async (templateId: string) => {
      if (!projectId) return;
      try {
        const result = await cloneTemplate.mutateAsync({ templateId, projectId });
        toast.success(t('templates.cloned'));
        navigate(`/projects/${projectId}/collections/${result.id}`);
      } catch {
        // Global mutation error handler shows toast
      }
    },
    [projectId, cloneTemplate, navigate, t],
  );

  const statCards = [
    {
      label: t('dashboard.stats.quizzesTaken'),
      value: stats?.quizzesTaken.toString() ?? '0',
      icon: BookOpen,
    },
    {
      label: t('dashboard.stats.averageScore'),
      value: stats?.averageScore !== null && stats?.averageScore !== undefined
        ? `${stats.averageScore}%`
        : t('dashboard.stats.noData'),
      icon: Target,
    },
    {
      label: t('dashboard.stats.collections'),
      value: stats?.collectionCount.toString() ?? '0',
      icon: FolderOpen,
    },
  ];

  return (
    <div className="mx-auto max-w-lg space-y-6 py-8">
      <div className="grid grid-cols-3 gap-4">
        {statCards.map((card) => (
          <Card key={card.label}>
            <CardContent className="flex flex-col items-center gap-1 py-4">
              <card.icon className="h-5 w-5 text-muted-foreground" />
              {statsLoading ? (
                <Skeleton className="h-7 w-12" />
              ) : (
                <span className="text-xl font-bold text-foreground">{card.value}</span>
              )}
              <span className="text-center text-xs text-muted-foreground">{card.label}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      {onboarding && !onboarding.dismissed && !onboarding.allCompleted && (
        <Card>
          <CardContent className="flex flex-col gap-3 py-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-foreground">{t('onboarding.checklistTitle')}</h2>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={() => dismissOnboarding.mutate()}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
            {onboarding.steps.map((step) => (
              <div key={step.key} className="flex items-center gap-2">
                {step.completed ? (
                  <Check className="h-4 w-4 text-green-500" />
                ) : (
                  <Circle className="h-4 w-4 text-muted-foreground/40" />
                )}
                <span className={`text-sm ${step.completed ? 'text-muted-foreground line-through' : 'text-foreground'}`}>
                  {t(`onboarding.step.${step.key}`)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {templates.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground">{t('templates.title')}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {templates.map((tmpl) => (
              <Card key={tmpl.id}>
                <CardContent className="flex flex-col gap-2 py-4">
                  <span className="font-medium text-foreground">{tmpl.name}</span>
                  <div className="flex gap-3 text-xs text-muted-foreground">
                    <span>{t('templates.articles', { count: tmpl.articleCount })}</span>
                    <span>{t('templates.questions', { count: tmpl.questionCount })}</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-1 self-start"
                    onClick={() => handleClone(tmpl.id)}
                    disabled={cloneTemplate.isPending}
                  >
                    {t('templates.use')}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      <p className="text-center text-sm text-muted-foreground">
        {t('collection.selectOrCreate')}
      </p>
    </div>
  );
}

function deriveCollectionStatus(urls: CollectionUrl[]): CollectionStatus {
  if (urls.length === 0) return 'empty';
  const statuses = urls.map((u) => u.status);
  if (statuses.every((s) => s === 'generated')) return 'ready';
  if (statuses.some((s) => ['processing', 'fetching', 'generating'].includes(s))) return 'generating';
  if (statuses.some((s) => s === 'error') && statuses.some((s) => s === 'generated')) return 'partial';
  return 'error';
}

function useCollectionView(projectId: string, collectionId: string | null) {
  const { t } = useTranslation();
  const { data: collections = [] } = useCollections(projectId);
  const { data: urls = [] } = useCollectionUrls(collectionId ?? '');
  const updateCollection = useUpdateCollection();
  const addUrl = useAddUrl();
  const removeUrl = useRemoveUrl();
  const retryUrl = useRetryUrl();
  const reorderUrls = useReorderUrls();
  const regenerateAll = useRegenerateAll();

  const collection = collectionId
    ? collections.find((c) => c.id === collectionId)
    : null;

  const collectionStatus = deriveCollectionStatus(urls);

  const handleRename = useCallback(
    async (name: string) => {
      if (!collectionId) return;
      try {
        await updateCollection.mutateAsync({ id: collectionId, name });
        toast.success(t('collection.renamed'));
      } catch {
        // Global mutation error handler shows toast
      }
    },
    [collectionId, updateCollection, t],
  );

  const handleQuestionsPerArticle = useCallback(
    async (value: number) => {
      if (!collectionId) return;
      try {
        await updateCollection.mutateAsync({
          id: collectionId,
          questionsPerArticle: value,
        });
      } catch {
        // Global mutation error handler shows toast
      }
    },
    [collectionId, updateCollection],
  );

  const handleDifficulty = useCallback(
    async (value: 'easy' | 'medium' | 'hard') => {
      if (!collectionId) return;
      try {
        await updateCollection.mutateAsync({
          id: collectionId,
          difficulty: value,
        });
      } catch {
        // Global mutation error handler shows toast
      }
    },
    [collectionId, updateCollection],
  );

  const handleAddUrl = useCallback(
    (url: string) => {
      if (!collectionId) return;
      addUrl.mutate({ collectionId, url });
    },
    [collectionId, addUrl],
  );

  const handleRemove = useCallback(
    (urlId: string) => {
      if (!collectionId) return;
      const removedUrl = urls.find((u) => u.id === urlId);

      removeUrl.mutate(
        { urlId, collectionId },
        {
          onSuccess: () => {
            toast(t('collection.urlRemoved'), {
              action: {
                label: t('collection.undo'),
                onClick: () => {
                  if (removedUrl) {
                    addUrl.mutate({ collectionId, url: removedUrl.url });
                  }
                },
              },
              duration: 5000,
            });
          },
        },
      );
    },
    [collectionId, urls, removeUrl, addUrl, t],
  );

  const handleRetry = useCallback(
    (urlId: string) => {
      if (!collectionId) return;
      retryUrl.mutate({ urlId, collectionId });
    },
    [collectionId, retryUrl],
  );

  const handleReorder = useCallback(
    (orderedIds: string[]) => {
      if (!collectionId) return;
      reorderUrls.mutate({ collectionId, orderedIds });
    },
    [collectionId, reorderUrls],
  );

  const handleRegenerateAll = useCallback(() => {
    if (!collectionId) return;
    if (window.confirm(t('collection.regenerateConfirm'))) {
      regenerateAll.mutate(collectionId);
    }
  }, [collectionId, regenerateAll, t]);

  return {
    collection,
    urls,
    collectionStatus,
    handlers: {
      handleRename,
      handleQuestionsPerArticle,
      handleDifficulty,
      handleAddUrl,
      handleRemove,
      handleRetry,
      handleReorder,
      handleRegenerateAll,
    },
  };
}
