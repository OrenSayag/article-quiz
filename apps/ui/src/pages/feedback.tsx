import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useFeedbackList,
  useSubmitFeedback,
  useUpdateFeedbackStatus,
} from '@/services/feedback';
import type { FeedbackItem, CreateFeedbackRequest } from '@/services/feedback';
import { useAuthUser } from '@/layouts/authenticated-layout';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { toast } from 'sonner';
import {
  MessageSquareText,
  Plus,
  Bug,
  Lightbulb,
  MessageCircle,
} from 'lucide-react';

const STATUS_COLORS: Record<string, string> = {
  open: 'bg-blue-500/10 text-blue-700 dark:text-blue-400',
  acknowledged: 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400',
  resolved: 'bg-green-500/10 text-green-700 dark:text-green-400',
  closed: 'bg-muted text-muted-foreground',
};

const TYPE_ICONS: Record<string, typeof Bug> = {
  bug: Bug,
  feature: Lightbulb,
  general: MessageCircle,
};

const STATUSES = ['open', 'acknowledged', 'resolved', 'closed'] as const;

function FeedbackCard({
  item,
  onStatusChange,
}: {
  item: FeedbackItem;
  onStatusChange: (id: string, status: string) => void;
}) {
  const { t } = useTranslation();
  const TypeIcon = TYPE_ICONS[item.type] ?? MessageCircle;

  return (
    <Card className="flex flex-col gap-2 p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <TypeIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className="truncate font-medium">{item.title}</span>
          <Badge variant="secondary">{t(`feedback.type.${item.type}`)}</Badge>
        </div>
        <Select
          value={item.status}
          onValueChange={(value) => onStatusChange(item.id, value)}
        >
          <SelectTrigger
            className={`h-7 w-auto gap-1 rounded-full border px-3 text-xs font-medium ${STATUS_COLORS[item.status] ?? ''}`}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {t(`feedback.status.${s}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {item.body && (
        <p className="line-clamp-2 text-sm text-muted-foreground">
          {item.body}
        </p>
      )}

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        {item.userName && <span>{item.userName}</span>}
        {item.userEmail && (
          <span className="opacity-60">{item.userEmail}</span>
        )}
        <span>{new Date(item.createdAt).toLocaleDateString()}</span>
      </div>
    </Card>
  );
}

function NewFeedbackDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const submitFeedback = useSubmitFeedback();
  const [type, setType] = useState<CreateFeedbackRequest['type']>('general');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    await submitFeedback.mutateAsync({
      type,
      title: title.trim(),
      body: body.trim() || undefined,
      pageUrl: window.location.pathname,
    });

    toast.success(t('feedback.submitted'));
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="space-y-2">
        <Label>{t('feedback.typeLabel')}</Label>
        <Select
          value={type}
          onValueChange={(v) =>
            setType(v as CreateFeedbackRequest['type'])
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="bug">
              {t('feedback.type.bug')}
            </SelectItem>
            <SelectItem value="feature">
              {t('feedback.type.feature')}
            </SelectItem>
            <SelectItem value="general">
              {t('feedback.type.general')}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>{t('feedback.titleLabel')}</Label>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t('feedback.titlePlaceholder')}
          maxLength={200}
          required
        />
      </div>

      <div className="space-y-2">
        <Label>{t('feedback.bodyLabel')}</Label>
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={t('feedback.bodyPlaceholder')}
          maxLength={2000}
          rows={4}
        />
      </div>

      <Button
        type="submit"
        disabled={!title.trim() || submitFeedback.isPending}
      >
        {submitFeedback.isPending
          ? t('feedback.submitting')
          : t('feedback.submit')}
      </Button>
    </form>
  );
}

export default function FeedbackPage() {
  const { user } = useAuthUser();

  if (user.isAdmin) {
    return <AdminFeedbackInbox />;
  }

  return <UserFeedbackView />;
}

function UserFeedbackView() {
  const { t } = useTranslation();
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-2xl font-bold">{t('feedback.title')}</h1>
      <p className="text-muted-foreground">{t('feedback.userDescription')}</p>
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogTrigger asChild>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            {t('feedback.new')}
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('feedback.new')}</DialogTitle>
          </DialogHeader>
          <NewFeedbackDialog onClose={() => setDialogOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AdminFeedbackInbox() {
  const { t } = useTranslation();
  const [statusFilter, setStatusFilter] = useState<string | undefined>();
  const { data, isLoading, error } = useFeedbackList(statusFilter);
  const updateStatus = useUpdateFeedbackStatus();

  const handleStatusChange = async (id: string, status: string) => {
    await updateStatus.mutateAsync({ id, status });
    toast.success(t('feedback.statusUpdated'));
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold">{t('feedback.title')}</h1>

      <div className="flex flex-wrap gap-2">
        {['all', 'open', 'acknowledged', 'resolved', 'closed'].map((s) => (
          <Button
            key={s}
            variant={
              (s === 'all' && !statusFilter) || statusFilter === s
                ? 'default'
                : 'outline'
            }
            size="sm"
            onClick={() =>
              setStatusFilter(s === 'all' ? undefined : s)
            }
          >
            {t(`feedback.filter.${s}`)}
          </Button>
        ))}
      </div>

      {isLoading && (
        <div className="flex justify-center py-12">
          <Spinner className="h-6 w-6" />
        </div>
      )}

      {error && (
        <p className="text-sm text-destructive">{t('feedback.loadError')}</p>
      )}

      {data && data.feedback.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
          <MessageSquareText className="h-10 w-10" />
          <p>{t('feedback.empty')}</p>
        </div>
      )}

      {data && data.feedback.length > 0 && (
        <div className="flex flex-col gap-3">
          {data.feedback.map((item) => (
            <FeedbackCard
              key={item.id}
              item={item}
              onStatusChange={handleStatusChange}
            />
          ))}
        </div>
      )}
    </div>
  );
}
