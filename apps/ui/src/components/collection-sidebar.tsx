import { useState, useMemo, useCallback, memo } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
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
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Plus, Search, Library, Upload, FlaskConical } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';
import { cn } from '@/lib/utils';
import {
  useCollections,
  useCreateCollection,
  useReorderCollections,
  useDuplicateCollection,
  useUpdateCollection,
} from '@/services/collections';
import type { Collection } from '@/services/collections';
import { useImportUrls } from '@/services/collection-urls';
import { ImportDialog } from '@/components/import-dialog';

interface CollectionSidebarProps {
  projectId: string;
  onDeleteCollection: (collection: Collection) => void;
  onMoveCollection: (collection: Collection) => void;
}

export function CollectionSidebar({
  projectId,
  onDeleteCollection,
  onMoveCollection,
}: CollectionSidebarProps) {
  const { t } = useTranslation();
  const {
    collections,
    searchQuery,
    setSearchQuery,
    isCreating,
    handlers,
  } = useCollectionSidebarLogic(projectId, onDeleteCollection, onMoveCollection);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const [createOpen, setCreateOpen] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createSourceType, setCreateSourceType] = useState<'article' | 'repo'>('article');
  const [importOpen, setImportOpen] = useState(false);
  const importUrls = useImportUrls();
  const createCollection = useCreateCollection();
  const navigate = useNavigate();

  const openCreateDialog = () => {
    setCreateName('');
    setCreateSourceType('article');
    setCreateOpen(true);
  };

  const handleCreateSubmit = () => {
    const name = createName.trim();
    if (!name) return;
    handlers.handleCreate(name, createSourceType);
    setCreateOpen(false);
  };

  const handleImport = useCallback(
    async (
      target: { type: 'new'; name: string } | { type: 'existing'; collectionId: string },
      urls: string[],
    ) => {
      let collectionId: string;
      if (target.type === 'new') {
        const created = await createCollection.mutateAsync({ projectId, name: target.name });
        collectionId = created.id;
      } else {
        collectionId = target.collectionId;
      }
      await importUrls.mutateAsync({ collectionId, urls });
      setImportOpen(false);
      navigate(`/projects/${projectId}/collections/${collectionId}`);
    },
    [projectId, createCollection, importUrls, navigate],
  );

  if (!collections.length && !searchQuery) {
    return (
      <div className="flex flex-1 flex-col">
        <SidebarActions onAdd={openCreateDialog} onImport={() => setImportOpen(true)} isCreating={isCreating} />
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-4 text-center">
          <Library className="h-8 w-8 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">
            {t('sidebar.emptyCollections')}
          </p>
        </div>
        <CreateCollectionDialog
          open={createOpen}
          name={createName}
          sourceType={createSourceType}
          onNameChange={setCreateName}
          onSourceTypeChange={setCreateSourceType}
          onConfirm={handleCreateSubmit}
          onCancel={() => setCreateOpen(false)}
        />
        <ImportDialog
          open={importOpen}
          onOpenChange={setImportOpen}
          collections={collections}
          currentCollectionId={null}
          onImport={handleImport}
          isPending={importUrls.isPending || createCollection.isPending}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-col gap-2 p-3">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('collection.search')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-8 pl-8 text-sm"
          />
        </div>
        <SidebarActions onAdd={openCreateDialog} onImport={() => setImportOpen(true)} isCreating={isCreating} />
      </div>

      <ScrollArea className="flex-1">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handlers.handleDragEnd}
        >
          <SortableContext
            items={collections.map((c) => c.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="flex flex-col gap-0.5 px-2 pb-2">
              {collections.map((collection) => (
                <SortableCollectionItem
                  key={collection.id}
                  collection={collection}
                  projectId={projectId}
                  onDuplicate={handlers.handleDuplicate}
                  onRename={handlers.handleRename}
                  onMove={onMoveCollection}
                  onDelete={onDeleteCollection}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </ScrollArea>

      <CreateCollectionDialog
        open={createOpen}
        name={createName}
        sourceType={createSourceType}
        onNameChange={setCreateName}
        onSourceTypeChange={setCreateSourceType}
        onConfirm={handleCreateSubmit}
        onCancel={() => setCreateOpen(false)}
      />
      <ImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        collections={collections}
        currentCollectionId={null}
        onImport={handleImport}
        isPending={importUrls.isPending || createCollection.isPending}
      />
    </div>
  );
}

function SidebarActions({
  onAdd,
  onImport,
  isCreating,
}: {
  onAdd: () => void;
  onImport: () => void;
  isCreating: boolean;
}) {
  const { t } = useTranslation();

  return (
    <div className="flex gap-1">
      <Button
        variant="ghost"
        size="sm"
        className="h-8 flex-1 justify-start gap-2 text-sm"
        onClick={onAdd}
        disabled={isCreating}
      >
        <Plus className="h-4 w-4" />
        {t('collection.new')}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 shrink-0"
        onClick={onImport}
        title={t('import.title')}
      >
        <Upload className="h-4 w-4" />
      </Button>
    </div>
  );
}

function CreateCollectionDialog({
  open,
  name,
  sourceType,
  onNameChange,
  onSourceTypeChange,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  name: string;
  sourceType: 'article' | 'repo';
  onNameChange: (name: string) => void;
  onSourceTypeChange: (type: 'article' | 'repo') => void;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('collection.createTitle')}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <Input
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder={t('collection.namePlaceholder')}
            onKeyDown={(e) => e.key === 'Enter' && onConfirm()}
            autoFocus
          />
          <div className="flex gap-2">
            <Button
              type="button"
              variant={sourceType === 'article' ? 'default' : 'outline'}
              size="sm"
              className="flex-1"
              onClick={() => onSourceTypeChange('article')}
            >
              Articles
            </Button>
            <Button
              type="button"
              variant={sourceType === 'repo' ? 'default' : 'outline'}
              size="sm"
              className="flex-1 gap-1.5"
              onClick={() => onSourceTypeChange('repo')}
            >
              Repository
              <FlaskConical className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            {t('collection.cancel')}
          </Button>
          <Button onClick={onConfirm} disabled={!name.trim()}>
            {t('collection.create')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const SortableCollectionItem = memo(function SortableCollectionItem({
  collection,
  projectId,
  onDuplicate,
  onRename,
  onMove,
  onDelete,
}: {
  collection: Collection;
  projectId: string;
  onDuplicate: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onMove: (collection: Collection) => void;
  onDelete: (collection: Collection) => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { collectionId: activeCollectionId } = useParams<{ collectionId: string }>();
  const isActive = activeCollectionId === collection.id;

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(collection.name);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: collection.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const handleClick = () => {
    if (!isEditing) {
      navigate(`/projects/${projectId}/collections/${collection.id}`);
    }
  };

  const handleRenameSubmit = () => {
    const trimmed = editName.trim();
    if (trimmed && trimmed !== collection.name) {
      onRename(collection.id, trimmed);
    }
    setIsEditing(false);
  };

  const handleRenameKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleRenameSubmit();
    } else if (e.key === 'Escape') {
      setEditName(collection.name);
      setIsEditing(false);
    }
  };

  const startRename = () => {
    setEditName(collection.name);
    setIsEditing(true);
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div
          ref={setNodeRef}
          style={style}
          className={cn(
            'group flex items-center gap-1 rounded-md px-2 py-1.5 text-sm transition-colors',
            isActive
              ? 'border-l-[3px] border-primary bg-accent text-accent-foreground'
              : 'border-l-[3px] border-transparent hover:bg-accent/50',
            isDragging && 'opacity-50',
          )}
          onClick={handleClick}
          role="button"
          tabIndex={0}
        >
          <span
            className="shrink-0 cursor-grab opacity-0 group-hover:opacity-100"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="h-4 w-4 text-muted-foreground" />
          </span>

          {isEditing ? (
            <Input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onBlur={handleRenameSubmit}
              onKeyDown={handleRenameKeyDown}
              className="h-6 text-sm"
              autoFocus
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <span className="min-w-0 flex-1 truncate">{collection.name}</span>
          )}
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem onClick={() => onDuplicate(collection.id)}>
          {t('collection.duplicate')}
        </ContextMenuItem>
        <ContextMenuItem onClick={startRename}>
          {t('collection.rename')}
        </ContextMenuItem>
        <ContextMenuItem onClick={() => onMove(collection)}>
          {t('collection.move')}
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem
          className="text-destructive focus:text-destructive"
          onClick={() => onDelete(collection)}
        >
          {t('collection.delete')}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
});

function useCollectionSidebarLogic(
  projectId: string,
  _onDeleteCollection: (collection: Collection) => void,
  _onMoveCollection: (collection: Collection) => void,
) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  const { data: rawCollections = [] } = useCollections(projectId);
  const createCollection = useCreateCollection();
  const reorderCollections = useReorderCollections();
  const duplicateCollection = useDuplicateCollection();
  const updateCollection = useUpdateCollection();

  const collections = useMemo(() => {
    if (!searchQuery) return rawCollections;
    const lower = searchQuery.toLowerCase();
    return rawCollections.filter((c) =>
      c.name.toLowerCase().includes(lower),
    );
  }, [rawCollections, searchQuery]);

  const handleCreate = useCallback(async (name: string, sourceType: 'article' | 'repo' = 'article') => {
    try {
      const collection = await createCollection.mutateAsync({
        projectId,
        name,
        sourceType,
      });
      navigate(`/projects/${projectId}/collections/${collection.id}`);
    } catch {
      // Global mutation error handler shows toast
    }
  }, [createCollection, projectId, navigate]);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;

      const oldIndex = rawCollections.findIndex((c) => c.id === active.id);
      const newIndex = rawCollections.findIndex((c) => c.id === over.id);
      const reordered = arrayMove(rawCollections, oldIndex, newIndex);

      reorderCollections.mutate({
        projectId,
        orderedIds: reordered.map((c) => c.id),
      });
    },
    [rawCollections, reorderCollections, projectId],
  );

  const handleDuplicate = useCallback(
    async (id: string) => {
      try {
        const duplicate = await duplicateCollection.mutateAsync(id);
        toast.success(t('collection.duplicated'));
        navigate(`/projects/${projectId}/collections/${duplicate.id}`);
      } catch {
        // Global mutation error handler shows toast
      }
    },
    [duplicateCollection, t, navigate, projectId],
  );

  const handleRename = useCallback(
    async (id: string, name: string) => {
      try {
        await updateCollection.mutateAsync({ id, name });
        toast.success(t('collection.renamed'));
      } catch {
        // Global mutation error handler shows toast
      }
    },
    [updateCollection, t],
  );

  return {
    collections,
    searchQuery,
    setSearchQuery,
    isCreating: createCollection.isPending,
    handlers: {
      handleCreate,
      handleDragEnd,
      handleDuplicate,
      handleRename,
    },
  };
}
