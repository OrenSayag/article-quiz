import { useTranslation } from 'react-i18next';
import Markdown from 'react-markdown';
import { CheckCircle2, XCircle, Lightbulb, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface AnswerFeedbackProps {
  correct: boolean;
  explanation: string;
  sourceQuote: string;
  isCodeQuiz?: boolean;
  deepExplanation?: string;
  isExplaining?: boolean;
  onExplainMore?: () => void;
}

export function AnswerFeedback({
  correct,
  explanation,
  sourceQuote,
  isCodeQuiz,
  deepExplanation,
  isExplaining,
  onExplainMore,
}: AnswerFeedbackProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border p-4">
      <div className="flex items-center gap-2">
        {correct ? (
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
        <p className="mt-1 text-sm text-foreground">{explanation}</p>
      </div>

      {sourceQuote && (
        <div>
          <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{t('quiz.sourceQuote')}</h4>
          {isCodeQuiz ? (
            <pre className="mt-1 overflow-x-auto rounded-md bg-muted p-3 text-xs font-mono text-muted-foreground">
              <code>{sourceQuote}</code>
            </pre>
          ) : (
            <blockquote className="mt-1 border-l-2 border-muted-foreground/30 pl-3 text-sm italic text-muted-foreground">
              {sourceQuote}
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

      {onExplainMore && !correct && !deepExplanation && (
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
