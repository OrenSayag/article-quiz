import { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Copy, Check, LinkIcon, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { useGetShareInfo, useCreateShare, useRevokeShare } from '@/services/shared-quiz';

interface ShareQuizDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  collectionId: string;
  collectionName: string;
  canShare: boolean;
}

export function ShareQuizDialog({
  open,
  onOpenChange,
  collectionId,
  collectionName,
  canShare,
}: ShareQuizDialogProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const { data: shareInfo, isLoading: isLoadingInfo } = useGetShareInfo(collectionId, open);
  const createShare = useCreateShare();
  const revokeShare = useRevokeShare();

  const handleCreateLink = useCallback(() => {
    createShare.mutate({ collectionId }, {
      onSuccess: (data) => {
        navigator.clipboard.writeText(data.shareUrl);
        toast.success(t('share.linkCopied'));
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      },
    });
  }, [collectionId, createShare, t]);

  const handleCopy = useCallback(() => {
    if (!shareInfo) return;
    const url = `${window.location.origin}/quiz/s/${shareInfo.shareToken}`;
    navigator.clipboard.writeText(url);
    toast.success(t('share.linkCopied'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [shareInfo, t]);

  const handleRevoke = useCallback(() => {
    revokeShare.mutate(collectionId);
  }, [collectionId, revokeShare]);

  const shareUrl = shareInfo
    ? `${window.location.origin}/quiz/s/${shareInfo.shareToken}`
    : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('share.title')}</DialogTitle>
          <DialogDescription>
            {t('share.description', { name: collectionName })}
          </DialogDescription>
        </DialogHeader>

        {isLoadingInfo ? (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : shareInfo ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2 rounded-md border bg-muted/50 px-3 py-2">
              <LinkIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="flex-1 truncate text-sm">{shareUrl}</span>
              <Button size="icon" variant="ghost" className="h-8 w-8 shrink-0" onClick={handleCopy}>
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>{shareInfo.questionCount} {t('share.questions')} &middot; {shareInfo.difficulty}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRevoke}
              disabled={revokeShare.isPending}
              className="w-full"
            >
              {t('share.revokeLink')}
            </Button>
          </div>
        ) : (
          <div className="space-y-4 py-2">
            {!canShare ? (
              <p className="text-sm text-muted-foreground">
                {t('share.noQuestions')}
              </p>
            ) : (
              <Button
                onClick={handleCreateLink}
                disabled={createShare.isPending}
                className="w-full"
              >
                {createShare.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <LinkIcon className="mr-2 h-4 w-4" />
                )}
                {t('share.createLink')}
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
