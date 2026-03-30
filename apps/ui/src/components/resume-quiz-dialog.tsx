import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';

interface ResumeQuizDialogProps {
  open: boolean;
  answeredCount: number;
  totalCount: number;
  onContinue: () => void;
  onStartOver: () => void;
  onCancel: () => void;
}

export function ResumeQuizDialog({
  open,
  answeredCount,
  totalCount,
  onContinue,
  onStartOver,
  onCancel,
}: ResumeQuizDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('quiz.resumeTitle')}</DialogTitle>
          <DialogDescription>
            {t('quiz.resumeDescription', { answered: answeredCount, total: totalCount })}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onStartOver}>
            {t('quiz.resumeStartOver')}
          </Button>
          <Button onClick={onContinue}>
            {t('quiz.resumeContinue')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
