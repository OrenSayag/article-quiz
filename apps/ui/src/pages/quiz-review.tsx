import Markdown from 'react-markdown';
import { useParams, useNavigate } from 'react-router';
import { useState, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  X,
  Lightbulb,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { useGetAttempt, useDeepExplain } from '@/services/quiz';
import { SourceFilesAccordion } from '@/components/source-files-accordion';

export default function QuizReviewPage() {
  const { attemptId } = useParams<{
    projectId: string;
    collectionId: string;
    attemptId: string;
  }>();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const {
    attempt,
    currentIndex,
    deepExplanations,
    isLoading,
    handlers,
  } = useQuizReview(attemptId!);

  const exitUrl = '/history';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') navigate(exitUrl);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate, exitUrl]);

  if (isLoading || !attempt) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Spinner className="h-8 w-8" />
          <p className="text-sm text-muted-foreground">{t('review.loading')}</p>
        </div>
      </div>
    );
  }

  const question = attempt.questionsSnapshot[currentIndex];
  const answer = attempt.answers.find((a) => a.questionId === question.id);
  const deepExplanation = deepExplanations.get(question.id) || question.deepExplanation;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Top Bar */}
      <div className="sticky top-0 z-10 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0"
            onClick={() => navigate(exitUrl)}
          >
            <X className="h-5 w-5" />
          </Button>

          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="text-sm text-muted-foreground">
              {t('quiz.questionOf', { current: currentIndex + 1, total: attempt.total })}
            </span>
            <Badge variant="secondary">
              {t('review.score', { score: attempt.score ?? 0, total: attempt.total })}
            </Badge>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6">
        <p className="text-lg font-medium text-foreground">{question.text}</p>

        <div className="flex flex-col gap-3">
          {question.options.map((option, i) => (
            <ReviewOptionCard
              key={i}
              index={i}
              text={option}
              isCorrect={question.correctIndex === i}
              wasSelected={answer?.selectedIndex === i}
            />
          ))}
        </div>

        {/* Explanation */}
        <div className="flex flex-col gap-3 rounded-lg border border-border p-4">
          <div className="flex items-center gap-2">
            {answer?.correct ? (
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
            <p className="mt-1 text-sm text-foreground">{question.explanation}</p>
          </div>

          {question.sourceQuote && (
            <div>
              <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{t('quiz.sourceQuote')}</h4>
              {question.sourceFiles ? (
                <pre className="mt-1 overflow-x-auto rounded-md bg-muted p-3 text-xs font-mono text-muted-foreground">
                  <code>{question.sourceQuote}</code>
                </pre>
              ) : (
                <blockquote className="mt-1 border-l-2 border-muted-foreground/30 pl-3 text-sm italic text-muted-foreground">
                  {question.sourceQuote}
                </blockquote>
              )}
            </div>
          )}

          {question.sourceFiles && question.sourceFiles.length > 0 && (
            <SourceFilesAccordion
              sourceFiles={question.sourceFiles}
              label={question.urlTitle || undefined}
            />
          )}

          {question.sourceUrl && !(question.sourceFiles?.length) && (
            <a
              href={question.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {t('quiz.openSource')}
            </a>
          )}

          {deepExplanation && (
            <div>
              <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{t('quiz.explainMore')}</h4>
              <div className="prose prose-sm dark:prose-invert mt-1 max-w-none text-foreground">
                <Markdown>{deepExplanation}</Markdown>
              </div>
            </div>
          )}

          {!answer?.correct && !deepExplanation && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlers.requestDeepExplain(question.id)}
              disabled={handlers.isExplaining}
              className="gap-1.5 self-start"
            >
              {handlers.isExplaining ? (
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

        {/* Navigation */}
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
          <Button
            variant="outline"
            onClick={handlers.goNext}
            disabled={currentIndex === attempt.total - 1}
            className="gap-1.5"
          >
            {t('quiz.next')}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function ReviewOptionCard({
  index,
  text,
  isCorrect,
  wasSelected,
}: {
  index: number;
  text: string;
  isCorrect: boolean;
  wasSelected: boolean;
}) {
  const labels = ['A', 'B', 'C', 'D'];
  let borderClass = 'border-border';
  let bgClass = '';

  if (isCorrect) {
    borderClass = 'border-green-500';
    bgClass = 'bg-green-500/10';
  } else if (wasSelected) {
    borderClass = 'border-destructive';
    bgClass = 'bg-destructive/10';
  }

  return (
    <div className={`flex items-start gap-3 rounded-lg border-2 px-4 py-3 ${borderClass} ${bgClass}`}>
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border text-xs font-medium text-muted-foreground">
        {labels[index]}
      </span>
      <span className="text-sm text-foreground">{text}</span>
      {isCorrect && <CheckCircle2 className="ml-auto h-5 w-5 shrink-0 text-green-500" />}
      {wasSelected && !isCorrect && <XCircle className="ml-auto h-5 w-5 shrink-0 text-destructive" />}
    </div>
  );
}

// ─── Hook ───────────────────────────────────────────────────────────────────

function useQuizReview(attemptId: string) {
  const { data: attempt, isLoading } = useGetAttempt(attemptId);
  const deepExplain = useDeepExplain();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [deepExplanations, setDeepExplanations] = useState<Map<string, string>>(new Map());

  const goNext = useCallback(() => {
    if (!attempt) return;
    if (currentIndex < attempt.total - 1) {
      setCurrentIndex((i) => i + 1);
    }
  }, [attempt, currentIndex]);

  const goPrev = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex((i) => i - 1);
    }
  }, [currentIndex]);

  const requestDeepExplain = useCallback(
    (questionId: string) => {
      if (!attempt || deepExplanations.has(questionId)) return;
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
    [attempt, deepExplanations, deepExplain],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrev();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev]);

  return {
    attempt,
    currentIndex,
    deepExplanations,
    isLoading,
    handlers: {
      goNext,
      goPrev,
      requestDeepExplain,
      isExplaining: deepExplain.isPending,
    },
  };
}
