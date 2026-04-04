import { useParams, useNavigate } from 'react-router';
import { useState, useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  HelpCircle,
  Lightbulb,
  Loader2,
  Maximize,
  Minimize,
  Trophy,
  WifiOff,
  X,
  XCircle,
} from 'lucide-react';
import Markdown from 'react-markdown';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import {
  useStartQuiz,
  useSubmitAnswer,
  useCompleteQuiz,
  useDeepExplain,
  type QuizAttempt,
  type SubmitAnswerResponse,
  type CurrentAttemptResponse,
} from '@/services/quiz';
import { apiClient, ApiError } from '@/services/api/api-client';
import { useCollections } from '@/services/collections';
import { useLocalQuizSync, saveOfflineAnswer, clearOfflineAnswers } from '@/hooks/use-local-quiz-sync';
import { useOnlineStatus } from '@/hooks/use-online-status';
import { trackEvent } from '@/lib/analytics';
import { SourceFilesAccordion } from '@/components/source-files-accordion';

export default function QuizPage() {
  const { projectId, collectionId } = useParams<{ projectId: string; collectionId: string }>();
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
  } = useQuizPage(projectId!, collectionId!);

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
        <div className="flex flex-col gap-1.5">
          <p className="text-lg font-medium text-foreground">{question.text}</p>
          {question.sourceFiles && question.sourceFiles.length > 0 ? (
            <SourceFilesAccordion sourceFiles={question.sourceFiles} label={question.urlTitle || 'Source'} />
          ) : question.sourceUrl ? (
            <a
              href={question.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 self-start text-xs text-muted-foreground hover:text-primary"
            >
              <ExternalLink className="h-3 w-3" />
              {new URL(question.sourceUrl).hostname}
            </a>
          ) : null}
        </div>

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
            result={existingAnswer}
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
  collectionName,
  onReview,
  onBack,
}: {
  attempt: QuizAttempt;
  collectionName: string;
  onReview: () => void;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const score = attempt.score ?? 0;
  const percentage = attempt.total > 0 ? Math.round((score / attempt.total) * 100) : 0;

  const shareText = t('quiz.shareText', { score, total: attempt.total, percentage, name: collectionName || 'a quiz' });
  const shareUrl = window.location.origin;

  function handleCopyLink() {
    navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleShareOnX() {
    const url = `https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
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
            <Button variant="outline" size="sm" onClick={handleCopyLink} className="gap-1.5">
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? t('quiz.shareCopied') : t('quiz.shareCopyLink')}
            </Button>
            <Button variant="outline" size="sm" onClick={handleShareOnX} className="gap-1.5">
              <ExternalLink className="h-4 w-4" />
              {t('quiz.shareOnX')}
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

interface OptionCardProps {
  index: number;
  text: string;
  isSelected: boolean;
  isAnswered: boolean;
  isCorrect: boolean;
  wasSelected: boolean;
  isPendingOffline?: boolean;
  onClick: () => void;
}

function OptionCard({ index, text, isSelected, isAnswered, isCorrect, wasSelected, isPendingOffline, onClick }: OptionCardProps) {
  const labels = ['A', 'B', 'C', 'D'];
  let borderClass = 'border-border';
  let bgClass = '';
  const disabled = isAnswered || !!isPendingOffline;

  if (isAnswered) {
    if (isCorrect) {
      borderClass = 'border-green-500';
      bgClass = 'bg-green-500/10';
    } else if (wasSelected) {
      borderClass = 'border-destructive';
      bgClass = 'bg-destructive/10';
    }
  } else if (isPendingOffline) {
    borderClass = 'border-yellow-500';
    bgClass = 'bg-yellow-500/10';
  } else if (isSelected) {
    borderClass = 'border-primary';
    bgClass = 'bg-primary/5';
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex items-start gap-3 rounded-lg border-2 px-4 py-3 text-left transition-colors ${borderClass} ${bgClass} ${
        !disabled ? 'cursor-pointer hover:border-primary/50 hover:bg-muted/50' : 'cursor-default'
      }`}
    >
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border text-xs font-medium text-muted-foreground">
        {labels[index]}
      </span>
      <span className="text-sm text-foreground">{text}</span>
      {isAnswered && isCorrect && <CheckCircle2 className="ml-auto h-5 w-5 shrink-0 text-green-500" />}
      {isAnswered && wasSelected && !isCorrect && <XCircle className="ml-auto h-5 w-5 shrink-0 text-destructive" />}
      {isPendingOffline && <WifiOff className="ml-auto h-4 w-4 shrink-0 text-yellow-500" />}
    </button>
  );
}

interface AnswerFeedbackProps {
  result: SubmitAnswerResponse & { selectedIndex: number };
  isCodeQuiz?: boolean;
  deepExplanation?: string;
  isExplaining: boolean;
  onExplainMore: () => void;
}

function AnswerFeedback({ result, isCodeQuiz, deepExplanation, isExplaining, onExplainMore }: AnswerFeedbackProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border p-4">
      <div className="flex items-center gap-2">
        {result.correct ? (
          <>
            <CheckCircle2 className="h-5 w-5 text-green-500" />
            <span className="font-medium text-green-600">{t('quiz.correct')}</span>
          </>
        ) : (
          <>
            <XCircle className="h-5 w-5 text-destructive" />
            <span className="font-medium text-destructive">{t('quiz.incorrect')}</span>
          </>
        )}
      </div>

      <div>
        <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{t('quiz.explanation')}</h4>
        <p className="mt-1 text-sm text-foreground">{result.explanation}</p>
      </div>

      {result.sourceQuote && (
        <div>
          <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{t('quiz.sourceQuote')}</h4>
          {isCodeQuiz ? (
            <pre className="mt-1 overflow-x-auto rounded-md bg-muted p-3 text-xs font-mono text-muted-foreground">
              <code>{result.sourceQuote}</code>
            </pre>
          ) : (
            <blockquote className="mt-1 border-l-2 border-muted-foreground/30 pl-3 text-sm italic text-muted-foreground">
              {result.sourceQuote}
            </blockquote>
          )}
        </div>
      )}

      {deepExplanation && (
        <div>
          <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{t('quiz.explainMore')}</h4>
          <div className="prose prose-sm dark:prose-invert mt-1 max-w-none text-foreground">
            <Markdown>{deepExplanation}</Markdown>
          </div>
        </div>
      )}

      {!result.correct && !deepExplanation && (
        <Button
          variant="outline"
          size="sm"
          onClick={onExplainMore}
          disabled={isExplaining}
          className="gap-1.5 self-start"
        >
          {isExplaining ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {t('quiz.explaining')}
            </>
          ) : (
            <>
              <Lightbulb className="h-3.5 w-3.5" />
              {t('quiz.explainMore')}
            </>
          )}
        </Button>
      )}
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

function useQuizPage(_projectId: string, collectionId: string) {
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
    startQuiz.mutate(collectionId, {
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
  }, [collectionId, startQuiz, t]);

  // On mount: always check for existing in-progress attempt, fall back to fresh start
  useEffect(() => {
    apiClient
      .get<CurrentAttemptResponse>(
        `/collections/${collectionId}/quiz/current`,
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

  // Keyboard shortcuts — use ref so listener is stable but always calls latest state
  const keyHandlerRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyHandlerRef.current = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
      return;
    }

    // Don't handle shortcuts when a dialog is open or quiz is complete
    if (showExitDialog || showShortcuts || isComplete) return;

    // Don't handle when modifier keys are held (let browser handle Cmd+1 etc.)
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    switch (e.code) {
      case 'Digit1':
      case 'Digit2':
      case 'Digit3':
      case 'Digit4': {
        if (!currentAnswered) {
          e.preventDefault();
          selectOption(Number(e.code.slice(-1)) - 1);
        }
        break;
      }
      case 'Enter': {
        e.preventDefault();
        if (!currentAnswered && selectedIndex !== null) {
          handleSubmitAnswer();
        } else if (currentAnswered && currentIndex >= (attempt?.total ?? 0) - 1) {
          handleCompleteQuiz();
        } else if (currentAnswered) {
          goNext();
        }
        break;
      }
      case 'ArrowRight': {
        e.preventDefault();
        goNext();
        break;
      }
      case 'ArrowLeft': {
        e.preventDefault();
        goPrev();
        break;
      }
      case 'KeyS': {
        if (currentQuestion?.sourceUrl) {
          e.preventDefault();
          window.open(currentQuestion.sourceUrl, '_blank');
        }
        break;
      }
      case 'KeyF': {
        e.preventDefault();
        toggleFullscreen();
        break;
      }
      case 'Escape': {
        e.preventDefault();
        setShowExitDialog(true);
        break;
      }
    }

    // '?' needs shift detection via e.key since e.code would be a different key per layout
    if (e.key === '?') {
      e.preventDefault();
      setShowShortcuts(true);
    }
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent) => keyHandlerRef.current(e);
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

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
