import { useParams } from 'react-router';
import { useState, useCallback } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Trophy,
  XCircle,
  Play,
  FileQuestion,
  Target,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Badge } from '@/components/ui/badge';
import { OptionCard } from '@/components/quiz/option-card';
import { AnswerFeedback } from '@/components/quiz/answer-feedback';
import { QuestionHeader } from '@/components/quiz/question-header';
import { QuizProgressBar } from '@/components/quiz/quiz-progress-bar';
import { useQuizKeyboard } from '@/hooks/use-quiz-keyboard';
import { useGetSharedQuiz, type SharedQuestion } from '@/services/shared-quiz';

type Phase = 'landing' | 'playing' | 'review';

interface AnswerResult {
  selectedIndex: number;
  correct: boolean;
}

export default function SharedQuizPage() {
  const { token } = useParams<{ token: string }>();
  const { data: quiz, isLoading, error } = useGetSharedQuiz(token!);

  const [phase, setPhase] = useState<Phase>('landing');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Map<number, AnswerResult>>(new Map());

  const handleStart = useCallback(() => {
    setPhase('playing');
    setCurrentIndex(0);
    setSelectedIndex(null);
    setAnswers(new Map());
  }, []);

  const handleSubmitAnswer = useCallback(() => {
    if (selectedIndex === null || !quiz) return;
    const question = quiz.questions[currentIndex];
    const correct = selectedIndex === question.correctIndex;
    setAnswers((prev) => new Map(prev).set(currentIndex, { selectedIndex, correct }));
  }, [selectedIndex, currentIndex, quiz]);

  const handleNext = useCallback(() => {
    if (!quiz) return;
    setSelectedIndex(null);
    if (currentIndex < quiz.questions.length - 1) {
      setCurrentIndex((i) => i + 1);
    }
  }, [currentIndex, quiz]);

  const handlePrev = useCallback(() => {
    setSelectedIndex(null);
    setCurrentIndex((i) => Math.max(0, i - 1));
  }, []);

  const handleComplete = useCallback(() => {
    setPhase('review');
  }, []);

  const currentQuestion = quiz?.questions[currentIndex];
  const currentAnswer = answers.get(currentIndex);

  useQuizKeyboard(
    {
      selectOption: (i) => !currentAnswer && setSelectedIndex(i),
      submitAnswer: handleSubmitAnswer,
      goNext: handleNext,
      goPrev: handlePrev,
      complete: handleComplete,
      openSource: currentQuestion?.sourceUrl
        ? () => window.open(currentQuestion.sourceUrl, '_blank')
        : undefined,
    },
    {
      isAnswered: !!currentAnswer,
      selectedIndex,
      isLastQuestion: !!quiz && currentIndex >= quiz.questions.length - 1,
      disabled: phase !== 'playing',
    },
  );

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Spinner className="h-8 w-8" />
          <p className="text-sm text-muted-foreground">Loading quiz...</p>
        </div>
      </div>
    );
  }

  if (error || !quiz) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4 text-center px-4">
          <XCircle className="h-12 w-12 text-destructive" />
          <p className="text-lg font-medium text-foreground">Quiz not found</p>
          <p className="text-sm text-muted-foreground">This link may have expired or been revoked.</p>
        </div>
      </div>
    );
  }

  if (phase === 'landing') {
    return <SharedQuizLanding quiz={quiz} onStart={handleStart} />;
  }

  if (phase === 'review') {
    return <SharedQuizReview quiz={quiz} answers={answers} onRetake={handleStart} />;
  }

  const question = quiz.questions[currentIndex];
  const existingAnswer = answers.get(currentIndex);
  const isAnswered = !!existingAnswer;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <QuizProgressBar
        currentIndex={currentIndex}
        total={quiz.questions.length}
        answeredCount={answers.size}
        title={quiz.title}
      />

      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6">
        <QuestionHeader
          text={question.text}
          sourceUrl={question.sourceUrl}
          sourceFiles={question.sourceFiles}
          urlTitle={question.urlTitle}
        />

        <div className="flex flex-col gap-3">
          {question.options.map((option, i) => (
            <OptionCard
              key={i}
              index={i}
              text={option}
              isSelected={selectedIndex === i}
              isAnswered={isAnswered}
              isCorrect={isAnswered && question.correctIndex === i}
              wasSelected={isAnswered && existingAnswer.selectedIndex === i}
              onClick={() => !isAnswered && setSelectedIndex(i)}
            />
          ))}
        </div>

        {isAnswered && (
          <AnswerFeedback
            correct={existingAnswer.correct}
            explanation={question.explanation}
            sourceQuote={question.sourceQuote}
            isCodeQuiz={!!question.sourceFiles?.length}
          />
        )}

        <div className="flex items-center justify-between">
          <Button variant="outline" onClick={handlePrev} disabled={currentIndex === 0} className="gap-1.5">
            <ArrowLeft className="h-4 w-4" />
            Prev
          </Button>

          {!isAnswered ? (
            <Button onClick={handleSubmitAnswer} disabled={selectedIndex === null}>
              Submit
            </Button>
          ) : currentIndex < quiz.questions.length - 1 ? (
            <Button onClick={handleNext} className="gap-1.5">
              Next
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={handleComplete}>
              See Results
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function SharedQuizLanding({
  quiz,
  onStart,
}: {
  quiz: { title: string; difficulty: string; questions: SharedQuestion[] };
  onStart: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="flex flex-col items-center gap-6 text-center max-w-md">
        <FileQuestion className="h-16 w-16 text-primary" />
        <h1 className="text-3xl font-bold text-foreground">{quiz.title}</h1>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <Target className="h-4 w-4" />
            {quiz.questions.length} questions
          </span>
          <Badge variant="secondary">{quiz.difficulty}</Badge>
        </div>
        <Button size="lg" onClick={onStart} className="gap-2">
          <Play className="h-5 w-5" />
          Start Quiz
        </Button>
      </div>
    </div>
  );
}

function SharedQuizReview({
  quiz,
  answers,
  onRetake,
}: {
  quiz: { title: string; questions: SharedQuestion[] };
  answers: Map<number, AnswerResult>;
  onRetake: () => void;
}) {
  const score = [...answers.values()].filter((a) => a.correct).length;
  const total = quiz.questions.length;
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8">
        <div className="flex flex-col items-center gap-4 text-center">
          <Trophy className="h-16 w-16 text-yellow-500" />
          <h1 className="text-3xl font-bold text-foreground">{quiz.title}</h1>
          <p className="text-xl text-muted-foreground">
            {score} / {total} correct
          </p>
          <div className="text-5xl font-bold text-foreground">{percentage}%</div>
          <Button variant="outline" onClick={onRetake}>
            Retake Quiz
          </Button>
        </div>

        <div className="flex flex-col gap-4">
          {quiz.questions.map((question, i) => {
            const answer = answers.get(i);
            return (
              <div key={question.id} className="rounded-lg border p-4">
                <div className="flex items-start gap-2">
                  {answer?.correct ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-500" />
                  ) : (
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
                  )}
                  <div className="flex-1">
                    <p className="font-medium text-foreground">{question.text}</p>
                    {answer && !answer.correct && (
                      <p className="mt-1 text-sm text-muted-foreground">
                        Your answer: {question.options[answer.selectedIndex]} &middot;
                        Correct: {question.options[question.correctIndex]}
                      </p>
                    )}
                    <p className="mt-2 text-sm text-muted-foreground">{question.explanation}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
