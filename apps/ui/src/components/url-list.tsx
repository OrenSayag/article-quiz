import { useState, useRef, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Search, Link2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { UrlListItem } from '@/components/url-list-item';
import type { CollectionUrl } from '@/services/collection-urls';

interface UrlListProps {
  urls: CollectionUrl[];
  onRetry?: (urlId: string) => void;
  onRemove?: (urlId: string) => void;
  onReorder?: (orderedIds: string[]) => void;
  onPlay?: (urlId: string) => void;
}

const ROW_HEIGHT = 72;
const VIRTUAL_THRESHOLD = 30;

export function UrlList({ urls, onRetry, onRemove, onReorder, onPlay }: UrlListProps) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const isSearching = search.trim().length > 0;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor),
  );

  const filtered = useMemo(() => {
    if (!isSearching) return urls;
    const q = search.toLowerCase();
    return urls.filter(
      (u) =>
        u.url.toLowerCase().includes(q) ||
        u.title?.toLowerCase().includes(q),
    );
  }, [urls, search, isSearching]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = urls.findIndex((u) => u.id === active.id);
    const newIndex = urls.findIndex((u) => u.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = [...urls];
    const [moved] = reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, moved);
    onReorder?.(reordered.map((u) => u.id));
  };

  if (urls.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border p-8 text-center">
        <Link2 className="h-10 w-10 text-muted-foreground/40" />
        <p className="text-sm text-muted-foreground">
          {t('collection.emptyUrls')}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {urls.length > 5 && (
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('collection.urlSearch')}
              className="pl-9"
            />
          </div>
          {isSearching && (
            <span className="shrink-0 text-xs text-muted-foreground">
              {t('collection.urlsShowing', {
                shown: filtered.length,
                total: urls.length,
              })}
            </span>
          )}
        </div>
      )}

      {filtered.length >= VIRTUAL_THRESHOLD ? (
        <VirtualUrlList urls={filtered} onRetry={onRetry} onRemove={onRemove} onPlay={onPlay} />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={filtered.map((u) => u.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="flex flex-col gap-2">
              {filtered.map((url) => (
                <UrlListItem
                  key={url.id}
                  url={url}
                  onRetry={onRetry}
                  onRemove={onRemove}
                  onPlay={onPlay}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}

function VirtualUrlList({
  urls,
  onRetry,
  onRemove,
  onPlay,
}: Omit<UrlListProps, 'onReorder'>) {
  const parentRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: urls.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 5,
  });

  return (
    <div
      ref={parentRef}
      className="max-h-[600px] overflow-y-auto rounded-lg"
    >
      <div
        className="relative"
        style={{ height: `${virtualizer.getTotalSize()}px` }}
      >
        {virtualizer.getVirtualItems().map((virtualRow) => (
          <div
            key={virtualRow.index}
            className="absolute left-0 w-full px-0.5"
            style={{
              top: `${virtualRow.start}px`,
              height: `${virtualRow.size}px`,
            }}
          >
            <UrlListItem
              url={urls[virtualRow.index]}
              onRetry={onRetry}
              onRemove={onRemove}
              onPlay={onPlay}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
