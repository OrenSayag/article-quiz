import { Progress } from '@/components/ui/progress';

export interface QuizProgressBarProps {
  currentIndex: number;
  total: number;
  answeredCount: number;
  title?: string;
}

export function QuizProgressBar({ currentIndex, total, answeredCount, title }: QuizProgressBarProps) {
  const progress = total > 0 ? (answeredCount / total) * 100 : 0;

  return (
    <div className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
        {title && <span className="text-sm font-medium text-foreground truncate max-w-[200px]">{title}</span>}
        <span className="text-sm text-muted-foreground">
          {currentIndex + 1} / {total} &middot; {answeredCount} answered
        </span>
      </div>
      <Progress value={progress} className="h-1" />
    </div>
  );
}
