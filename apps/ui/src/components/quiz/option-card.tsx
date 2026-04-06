import { CheckCircle2, XCircle, WifiOff } from 'lucide-react';

export interface OptionCardProps {
  index: number;
  text: string;
  isSelected: boolean;
  isAnswered: boolean;
  isCorrect: boolean;
  wasSelected: boolean;
  isPendingOffline?: boolean;
  onClick: () => void;
}

export function OptionCard({ index, text, isSelected, isAnswered, isCorrect, wasSelected, isPendingOffline, onClick }: OptionCardProps) {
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
