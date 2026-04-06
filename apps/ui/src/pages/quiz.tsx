import { useParams, useNavigate, useSearchParams } from 'react-router';
import { useState, useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  HelpCircle,
  Maximize,
  Minimize,
  Trophy,
  WifiOff,
  X,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { OptionCard } from '@/components/quiz/option-card';
import { AnswerFeedback } from '@/components/quiz/answer-feedback';
import { QuestionHeader } from '@/components/quiz/question-header';
import {
  useStartQuiz,
  useSubmitAnswer,
  useCompleteQuiz,
  useDeepExplain,
  type QuizAttempt,
  type SubmitAnswerResponse,
  type CurrentAttemptResponse,
} from '@/services/quiz';
import { useCreateShare } from '@/services/shared-quiz';
import { apiClient, ApiError } from '@/services/api/api-client';
import { useCollections } from '@/services/collections';
import { useLocalQuizSync, saveOfflineAnswer, clearOfflineAnswers } from '@/hooks/use-local-quiz-sync';
import { useOnlineStatus } from '@/hooks/use-online-status';
import { useQuizKeyboard } from '@/hooks/use-quiz-keyboard';
import { trackEvent } from '@/lib/analytics';

export default function QuizPage() {
  const { projectId, collectionId } = useParams<{ projectId: string; collectionId: string }>();
  const [searchParams] = useSearchParams();
  const collectionUrlId = searchParams.get('urlId') ?? undefined;
  const navigate = useNavigate();
  const { t } = useTranslation();

  const { data: collections } = useCollections(projectId!);
  const collectionName = collections?.find((c) => c.id === collectionId)?.name ?? '';

  const {
    attempt,
    currentIndex,
    selectedIndex,
    answersMap,
    deepExplanations,
    pendingOfflineAnswers,
    showExitDialog,
    showShortcuts,
    quizContainerRef,
    isFullscreen,
    isComplete,
    isLoading,
    error,
    handlers,
  } = useQuizPage(projectId!, collectionId!, collectionUrlId);

  if (isLoading) {
    return <QuizLoading />;
  }

  if (error || !attempt) {
    return <QuizError message={error} onBack={() => navigate(`/projects/${projectId}/collections/${collectionId}`)} />;
  }

  if (isComplete) {
    return (
      <QuizComplete
        attempt={attempt}
        collectionId={collectionId!}
        collectionUrlId={collectionUrlId}
        collectionName={collectionName}
        onReview={() => navigate(`/projects/${projectId}/collections/${collectionId}/quiz/review/${attempt.id}`)}
        onBack={() => navigate(`/projects/${projectId}/collections/${collectionId}`)}
      />
    );
  }

  const question = attempt.questionsSnapshot[currentIndex];
  const existingAnswer = answersMap.get(question.id);
  const offlineSelectedIndex = pendingOfflineAnswers.get(question.id);
  const isOfflinePending = offlineSelectedIndex !== undefined;
  const isAnswered = !!existingAnswer || isOfflinePending;
  const offlinePendingCount = [...pendingOfflineAnswers.keys()].filter((id) => !answersMap.has(id)).length;
  const answeredCount = answersMap.size + offlinePendingCount;

  return (
    <div ref={quizContainerRef} className="flex min-h-screen flex-col bg-background">
      {/* Top Bar */}
      <QuizTopBar
        currentIndex={currentIndex}
        total={attempt.total}
        answeredCount={answeredCount}
        isFullscreen={isFullscreen}
        onExit={() => handlers.setShowExitDialog(true)}
        onToggleFullscreen={handlers.toggleFullscreen}
        onShowShortcuts={() => handlers.setShowShortcuts(true)}
      />

      {/* Main Content */}
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6">
        {/* Question */}
        <QuestionHeader
          text={question.text}
          sourceUrl={question.sourceUrl}
          sourceFiles={question.sourceFiles}
          urlTitle={question.urlTitle}
        />

        {/* Options */}
        <div className="flex flex-col gap-3">
          {question.options.map((option, i) => (
            <OptionCard
              key={i}
              index={i}
              text={option}
              isSelected={selectedIndex === i}
              isAnswered={!!existingAnswer}
              isCorrect={existingAnswer ? existingAnswer.correctIndex === i : false}
              wasSelected={existingAnswer ? existingAnswer.selectedIndex === i : false}
              isPendingOffline={isOfflinePending && offlineSelectedIndex === i}
              onClick={() => handlers.selectOption(i)}
            />
          ))}
        </div>

        {/* Offline pending indicator */}
        {isOfflinePending && !existingAnswer && (
          <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
            <WifiOff className="h-4 w-4 shrink-0" />
            {t('quiz.offlineSubmitQueued')}
          </div>
        )}

        {/* Answer Feedback */}
        {isAnswered && existingAnswer && (
          <AnswerFeedback
            correct={existingAnswer.correct}
            explanation={existingAnswer.explanation}
            sourceQuote={existingAnswer.sourceQuote}
            isCodeQuiz={!!question.sourceFiles?.length}
            deepExplanation={deepExplanations.get(question.id)}
            isExplaining={handlers.isExplaining}
            onExplainMore={() => handlers.requestDeepExplain(question.id)}
          />
        )}

        {/* Actions */}
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            onClick={handlers.goPrev}
            disabled={currentIndex === 0}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            {t('quiz.prev')}
          </Button>

          {!isAnswered ? (
            <Button
              onClick={handlers.submitAnswer}
              disabled={selectedIndex === null}
            >
              {t('quiz.submit')}
            </Button>
          ) : currentIndex < attempt.total - 1 ? (
            <Button onClick={handlers.goNext} className="gap-1.5">
              {t('quiz.next')}
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={handlers.completeQuiz}>
              {t('quiz.complete')}
            </Button>
          )}
        </div>
      </div>

      {/* Exit Confirmation Dialog */}
      <Dialog open={showExitDialog} onOpenChange={handlers.setShowExitDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('quiz.exitConfirmTitle')}</DialogTitle>
            <DialogDescription>{t('quiz.exitConfirm')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => handlers.setShowExitDialog(false)}>
              {t('quiz.exitStay')}
            </Button>
            <Button
              variant="destructive"
              onClick={() => navigate(`/projects/${projectId}/collections/${collectionId}`)}
            >
              {t('quiz.exitLeave')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Keyboard Shortcuts Overlay */}
      <Dialog open={showShortcuts} onOpenChange={handlers.setShowShortcuts}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('quiz.shortcutsTitle')}</DialogTitle>
          </DialogHeader>
          <ShortcutsList />
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── Sub-components ─────────────────────────────────────────────────────────

function QuizLoading() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <Spinner className="h-8 w-8" />
        <p className="text-sm text-muted-foreground">{t('quiz.loading')}</p>
      </div>
    </div>
  );
}

function QuizError({ message, onBack }: { message: string | null; onBack: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="flex flex-col items-center gap-4 text-center">
        <XCircle className="h-12 w-12 text-destructive" />
        <p className="text-lg font-medium text-foreground">{message || t('quiz.noQuestions')}</p>
        <Button onClick={onBack}>{t('quiz.backToCollection')}</Button>
      </div>
    </div>
  );
}

function QuizComplete({
  attempt,
  collectionId,
  collectionUrlId,
  collectionName,
  onReview,
  onBack,
}: {
  attempt: QuizAttempt;
  collectionId: string;
  collectionUrlId?: string;
  collectionName: string;
  onReview: () => void;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const createShare = useCreateShare();
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  const score = attempt.score ?? 0;
  const percentage = attempt.total > 0 ? Math.round((score / attempt.total) * 100) : 0;

  const shareText = t('quiz.shareText', { score, total: attempt.total, percentage, name: collectionName || 'a quiz' });

  function ensureShareUrl(callback: (url: string) => void) {
    if (shareUrl) {
      callback(shareUrl);
      return;
    }
    createShare.mutate({ collectionId, collectionUrlId }, {
      onSuccess: (data) => {
        setShareUrl(data.shareUrl);
        callback(data.shareUrl);
      },
    });
  }

  function handleCopyLink() {
    ensureShareUrl((url) => {
      navigator.clipboard.writeText(`${shareText}\n${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function handleShareOnX() {
    ensureShareUrl((url) => {
      window.open(
        `https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(url)}`,
        '_blank',
        'noopener,noreferrer',
      );
    });
  }

  function handleShareOnLinkedIn() {
    ensureShareUrl((url) => {
      window.open(
        `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
        '_blank',
        'noopener,noreferrer',
      );
    });
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="flex flex-col items-center gap-6 text-center">
        <Trophy className="h-16 w-16 text-yellow-500" />
        <h1 className="text-3xl font-bold text-foreground">{t('quiz.complete')}</h1>
        <p className="text-xl text-muted-foreground">
          {t('quiz.score', { score, total: attempt.total })}
        </p>
        <div className="text-5xl font-bold text-foreground">
          {t('quiz.percentage', { percentage })}
        </div>

        {/* Share */}
        <div className="flex flex-col items-center gap-3">
          <p className="text-sm text-muted-foreground">{t('quiz.challengeFriends')}</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleCopyLink} disabled={createShare.isPending} className="gap-1.5">
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? t('quiz.shareCopied') : t('quiz.shareCopyLink')}
            </Button>
            <Button variant="outline" size="sm" onClick={handleShareOnX} disabled={createShare.isPending} className="gap-1.5">
              <ExternalLink className="h-4 w-4" />
              {t('quiz.shareOnX')}
            </Button>
            <Button variant="outline" size="sm" onClick={handleShareOnLinkedIn} disabled={createShare.isPending} className="gap-1.5">
              <ExternalLink className="h-4 w-4" />
              LinkedIn
            </Button>
          </div>
        </div>

        <div className="flex gap-3">
          <Button variant="outline" onClick={onBack}>
            {t('quiz.backToCollection')}
          </Button>
          <Button onClick={onReview}>
            {t('quiz.reviewAnswers')}
          </Button>
        </div>
      </div>
    </div>
  );
}

function QuizTopBar({
  currentIndex,
  total,
  answeredCount,
  isFullscreen,
  onExit,
  onToggleFullscreen,
  onShowShortcuts,
}: {
  currentIndex: number;
  total: number;
  answeredCount: number;
  isFullscreen: boolean;
  onExit: () => void;
  onToggleFullscreen: () => void;
  onShowShortcuts: () => void;
}) {
  const { t } = useTranslation();
  const progressPercent = total > 0 ? (answeredCount / total) * 100 : 0;

  return (
    <div className="sticky top-0 z-10 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
        <Button variant="ghost" size="icon" onClick={onExit} className="shrink-0">
          <X className="h-5 w-5" />
        </Button>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{t('quiz.questionOf', { current: currentIndex + 1, total })}</span>
            <span>{t('quiz.progress', { answered: answeredCount, total })}</span>
          </div>
          <Progress value={progressPercent} className="h-1.5" />
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Button variant="ghost" size="icon" onClick={onToggleFullscreen} className="h-8 w-8">
            {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={onShowShortcuts} className="h-8 w-8">
            <HelpCircle className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}


function ShortcutsList() {
  const { t } = useTranslation();
  const shortcuts = [
    { key: '1–4', desc: t('quiz.shortcut1234') },
    { key: 'Enter', desc: t('quiz.shortcutEnter') },
    { key: '← →', desc: t('quiz.shortcutArrows') },
    { key: 'S', desc: t('quiz.shortcutS') },
    { key: 'F', desc: t('quiz.shortcutF') },
    { key: 'Esc', desc: t('quiz.shortcutEsc') },
    { key: '?', desc: t('quiz.shortcutQuestion') },
  ];

  return (
    <div className="flex flex-col gap-2">
      {shortcuts.map((s) => (
        <div key={s.key} className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">{s.desc}</span>
          <kbd className="rounded border border-border bg-muted px-2 py-0.5 text-xs font-mono text-foreground">
            {s.key}
          </kbd>
        </div>
      ))}
    </div>
  );
}

// ─── Hook ───────────────────────────────────────────────────────────────────

function useQuizPage(_projectId: string, collectionId: string, collectionUrlId?: string) {
  const { t } = useTranslation();
  const isOnline = useOnlineStatus();

  const startQuiz = useStartQuiz();
  const submitAnswer = useSubmitAnswer();
  const completeQuiz = useCompleteQuiz();
  const deepExplain = useDeepExplain();

  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [answersMap, setAnswersMap] = useState<Map<string, SubmitAnswerResponse & { selectedIndex: number }>>(new Map());
  const [deepExplanations, setDeepExplanations] = useState<Map<string, string>>(new Map());
  const [pendingOfflineAnswers, setPendingOfflineAnswers] = useState<Map<string, number>>(new Map());
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  // Offline sync hook — syncs buffered answers on reconnect
  useLocalQuizSync(
    attempt?.id ?? null,
    (response) => {
      setAnswersMap((prev) => {
        const next = new Map(prev);
        for (const ans of response.answers) {
          if (!next.has(ans.questionId)) {
            next.set(ans.questionId, {
              correct: ans.correct,
              correctIndex: ans.correctIndex,
              explanation: ans.explanation,
              sourceQuote: ans.sourceQuote,
              selectedIndex: ans.selectedIndex,
            });
          }
        }
        return next;
      });
      setPendingOfflineAnswers(new Map());
    },
  );

  const populateFromCurrentAttempt = useCallback((data: import('@/services/quiz').CurrentAttemptResponse) => {
    setAttempt({
      id: data.id,
      collectionId: data.collectionId,
      questionsSnapshot: data.questionsSnapshot,
      answers: [],
      score: null,
      total: data.total,
      status: 'in_progress',
      startedAt: data.startedAt,
      completedAt: null,
    });

    const map = new Map<string, SubmitAnswerResponse & { selectedIndex: number }>();
    for (const aq of data.answeredQuestions) {
      map.set(aq.questionId, {
        correct: aq.correct,
        correctIndex: aq.correctIndex,
        explanation: aq.explanation,
        sourceQuote: aq.sourceQuote,
        selectedIndex: aq.selectedIndex,
      });
    }
    setAnswersMap(map);

    const answeredIds = new Set(data.answeredQuestions.map((a) => a.questionId));
    const firstUnanswered = data.questionsSnapshot.findIndex((q) => !answeredIds.has(q.id));
    setCurrentIndex(firstUnanswered >= 0 ? firstUnanswered : 0);
  }, []);

  const startFreshQuiz = useCallback(() => {
    startQuiz.mutate({ collectionId: collectionId!, collectionUrlId }, {
      onSuccess: (data) => {
        if (data.total === 0) {
          setError(t('quiz.noQuestions'));
          return;
        }
        setAttempt(data);
        trackEvent('quiz_started', { collection: collectionId!, total: data.total });
      },
      onError: () => {
        setError(t('quiz.startFailed'));
      },
      onSettled: () => {
        setIsInitializing(false);
      },
    });
  }, [collectionId, collectionUrlId, startQuiz, t]);

  // On mount: always check for existing in-progress attempt, fall back to fresh start
  useEffect(() => {
    const urlIdParam = collectionUrlId ? `?collectionUrlId=${collectionUrlId}` : '';
    apiClient
      .get<CurrentAttemptResponse>(
        `/collections/${collectionId}/quiz/current${urlIdParam}`,
      )
      .then((data) => {
        populateFromCurrentAttempt(data);
        setIsInitializing(false);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 404) {
          // No in-progress attempt — start fresh
          startFreshQuiz();
        } else {
          setError(t('quiz.startFailed'));
          setIsInitializing(false);
        }
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collectionId]);

  const goNext = useCallback(() => {
    if (!attempt) return;
    if (currentIndex < attempt.total - 1) {
      setCurrentIndex((i) => i + 1);
      setSelectedIndex(null);
    }
  }, [attempt, currentIndex]);

  const goPrev = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex((i) => i - 1);
      setSelectedIndex(null);
    }
  }, [currentIndex]);

  const selectOption = useCallback(
    (index: number) => {
      if (!attempt) return;
      const question = attempt.questionsSnapshot[currentIndex];
      if (answersMap.has(question.id)) return;
      if (pendingOfflineAnswers.has(question.id)) return;
      setSelectedIndex(index);
    },
    [attempt, currentIndex, answersMap, pendingOfflineAnswers],
  );

  const handleSubmitAnswer = useCallback(() => {
    if (!attempt || selectedIndex === null) return;
    const question = attempt.questionsSnapshot[currentIndex];
    if (answersMap.has(question.id)) return;
    if (pendingOfflineAnswers.has(question.id)) return;

    if (!isOnline) {
      // Buffer offline — just questionId + selectedIndex
      saveOfflineAnswer(attempt.id, question.id, selectedIndex);
      setPendingOfflineAnswers((prev) => new Map(prev).set(question.id, selectedIndex));
      toast.info(t('quiz.offlineSubmitQueued'));
      return;
    }

    submitAnswer.mutate(
      { attemptId: attempt.id, questionId: question.id, selectedIndex },
      {
        onSuccess: (result) => {
          setAnswersMap((prev) => {
            const next = new Map(prev);
            next.set(question.id, { ...result, selectedIndex: selectedIndex! });
            return next;
          });
        },
      },
    );
  }, [attempt, currentIndex, selectedIndex, answersMap, pendingOfflineAnswers, isOnline, submitAnswer, t]);

  const handleCompleteQuiz = useCallback(() => {
    if (!attempt) return;
    completeQuiz.mutate(attempt.id, {
      onSuccess: (data) => {
        setAttempt(data);
        setIsComplete(true);
        clearOfflineAnswers(attempt.id);
        trackEvent('quiz_completed', { collection: collectionId!, score: data.score ?? 0, total: data.total });
      },
    });
  }, [attempt, completeQuiz]);

  const quizContainerRef = useRef<HTMLDivElement>(null);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement && !(document as any).webkitFullscreenElement) {
        const el = quizContainerRef.current ?? document.documentElement;
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        } else if ((el as any).webkitRequestFullscreen) {
          (el as any).webkitRequestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          (document as any).webkitExitFullscreen();
        }
      }
    } catch (err) {
      console.error('Fullscreen failed:', err);
    }
  }, []);

  useEffect(() => {
    const handler = () => setIsFullscreen(
      !!(document.fullscreenElement || (document as any).webkitFullscreenElement),
    );
    document.addEventListener('fullscreenchange', handler);
    document.addEventListener('webkitfullscreenchange', handler);
    return () => {
      document.removeEventListener('fullscreenchange', handler);
      document.removeEventListener('webkitfullscreenchange', handler);
    };
  }, []);

  const requestDeepExplain = useCallback(
    (questionId: string) => {
      if (!attempt || deepExplanations.has(questionId)) return;
      if (!isOnline) {
        toast.warning(t('quiz.offlineExplain'));
        return;
      }
      deepExplain.mutate(
        { attemptId: attempt.id, questionId },
        {
          onSuccess: (data) => {
            setDeepExplanations((prev) => {
              const next = new Map(prev);
              next.set(questionId, data.explanation);
              return next;
            });
          },
        },
      );
    },
    [attempt, deepExplanations, deepExplain, isOnline, t],
  );

  const currentQuestion = attempt?.questionsSnapshot[currentIndex];
  const currentAnswered = currentQuestion
    ? answersMap.has(currentQuestion.id) || pendingOfflineAnswers.has(currentQuestion.id)
    : false;

  useQuizKeyboard(
    {
      selectOption,
      submitAnswer: handleSubmitAnswer,
      goNext,
      goPrev,
      complete: handleCompleteQuiz,
      openSource: currentQuestion?.sourceUrl
        ? () => window.open(currentQuestion.sourceUrl, '_blank')
        : undefined,
      toggleFullscreen,
      onEscape: () => setShowExitDialog(true),
      onHelp: () => setShowShortcuts(true),
    },
    {
      isAnswered: currentAnswered,
      selectedIndex,
      isLastQuestion: currentIndex >= (attempt?.total ?? 0) - 1,
      disabled: showExitDialog || showShortcuts || isComplete,
    },
  );

  return {
    attempt,
    currentIndex,
    selectedIndex,
    answersMap,
    deepExplanations,
    pendingOfflineAnswers,
    showExitDialog,
    showShortcuts,
    isFullscreen,
    isComplete,
    quizContainerRef,
    isLoading: isInitializing,
    error,
    handlers: {
      goNext,
      goPrev,
      selectOption,
      submitAnswer: handleSubmitAnswer,
      completeQuiz: handleCompleteQuiz,
      toggleFullscreen,
      requestDeepExplain,
      isExplaining: deepExplain.isPending,
      setShowExitDialog,
      setShowShortcuts,
    },
  };
}
