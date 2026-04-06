import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { ChevronDown, ChevronRight, FileText } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useHistory } from '@/services/history';
import { useAuthUser } from '@/layouts/authenticated-layout';
import type { HistoryGroup } from '@/services/history';

export default function HistoryPage() {
  useDocumentTitle('Quiz History');
  const { t } = useTranslation();
  const [filterCollectionId, setFilterCollectionId] = useState<string>();

  const { data: historyData, isLoading } = useHistory(filterCollectionId);

  const allCollections = useMemo(() => {
    if (!historyData) return [];
    return historyData.groups.map((g) => ({
      id: g.collectionId,
      name: g.collectionName,
    }));
  }, [historyData]);

  if (isLoading) return <HistoryPageSkeleton />;

  const groups = historyData?.groups ?? [];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">{t('history.title')}</h1>
        {allCollections.length > 1 && (
          <Select
            value={filterCollectionId ?? 'all'}
            onValueChange={(v) => setFilterCollectionId(v === 'all' ? undefined : v)}
          >
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('history.filterAll')}</SelectItem>
              {allCollections.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {groups.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="space-y-3">
          {groups.map((group) => (
            <CollectionGroup key={group.collectionId} group={group} />
          ))}
        </div>
      )}
    </div>
  );
}

function CollectionGroup({ group }: { group: HistoryGroup }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(true);

  return (
    <Card>
      <button
        type="button"
        className="flex w-full items-center gap-2 px-4 py-3 text-left"
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? (
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        ) : (
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        )}
        <span className="flex-1 font-medium text-foreground">{group.collectionName}</span>
        <Badge variant="secondary">
          {t('history.attempts', { count: group.attempts.length })}
        </Badge>
      </button>

      {expanded && (
        <div className="border-t">
          {group.attempts.map((attempt) => (
            <div
              key={attempt.id}
              className="flex items-center gap-3 border-b px-4 py-2.5 last:border-b-0"
            >
              <ScoreBadge percentage={attempt.percentage} />
              <div className="flex-1">
                <span className="text-sm font-medium text-foreground">
                  {t('history.score', { score: attempt.score, total: attempt.total })}
                </span>
                {attempt.collectionUrlTitle && (
                  <p className="text-xs text-muted-foreground truncate">
                    {attempt.collectionUrlTitle}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  {formatDate(attempt.completedAt)}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate(
                  `/projects/${attempt.projectId}/collections/${attempt.collectionId}/quiz/review/${attempt.id}`
                )}
              >
                {t('history.review')}
              </Button>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function ScoreBadge({ percentage }: { percentage: number }) {
  const color =
    percentage >= 80
      ? 'text-green-600 bg-green-500/10'
      : percentage >= 50
        ? 'text-yellow-600 bg-yellow-500/10'
        : 'text-red-600 bg-red-500/10';

  return (
    <span className={`inline-flex min-w-[3rem] items-center justify-center rounded-md px-2 py-0.5 text-xs font-semibold ${color}`}>
      {percentage}%
    </span>
  );
}

function EmptyState() {
  const { t } = useTranslation();
  const { user } = useAuthUser();

  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
        <FileText className="h-10 w-10 text-muted-foreground/40" />
        <p className="text-sm text-muted-foreground">
          {user.isGuest ? t('history.emptyGuest') : t('history.empty')}
        </p>
        {user.isGuest && (
          <a
            href="/register"
            className="text-sm font-medium text-primary hover:underline"
          >
            {t('guest.historyCta')}
          </a>
        )}
      </CardContent>
    </Card>
  );
}

function HistoryPageSkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-24 w-full rounded-lg" />
      <Skeleton className="h-24 w-full rounded-lg" />
    </div>
  );
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
