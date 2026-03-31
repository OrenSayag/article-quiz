import { AppRail } from '@/components/app-rail';
import { MobileTabBar } from '@/components/mobile-tab-bar';
import { TopBar } from '@/components/top-bar';
import { CollectionSidebar } from '@/components/collection-sidebar';
import { DeleteCollectionDialog } from '@/components/delete-collection-dialog';
import { MoveCollectionDialog } from '@/components/move-collection-dialog';
import { useIsMobile } from '@/hooks/use-mobile';
import { useOnlineStatus } from '@/hooks/use-online-status';
import { useProjects, useCreateProject, useUpdateProject, useDeleteProject } from '@/services/projects';
import { useDeleteCollection, useMoveCollection } from '@/services/collections';
import type { Collection } from '@/services/collections';
import { useUpdatePreferences } from '@/services/user';
import { useAuthUser } from '@/layouts/authenticated-layout';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Outlet, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { WifiOff } from 'lucide-react';
import { GuestSignupBanner } from '@/components/guest-signup-banner';

export default function AppShell() {
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { projectId, collectionId } = useParams<{ projectId: string; collectionId: string }>();
  const { user, handleLogout } = useAuthUser();
  const isOnline = useOnlineStatus();
  const {
    projects,
    handleCreateProject,
    handleRenameProject,
    handleDeleteProject,
  } = useAppShellProjects(projectId ?? null);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { collectionToDelete, collectionToMove, dialogHandlers } =
    useCollectionDialogs(projectId ?? null, collectionId ?? null);

  useSyncPreferences(projectId ?? null, collectionId ?? null);

  // Toast on reconnect
  const prevOnlineRef = useRef(isOnline);
  useEffect(() => {
    if (isOnline && !prevOnlineRef.current) {
      toast.success(t('offline.reconnected'));
    }
    prevOnlineRef.current = isOnline;
  }, [isOnline, t]);

  const handleProjectSelect = useCallback((id: string) => {
    navigate(`/projects/${id}`);
  }, [navigate]);

  const sidebarContent = projectId ? (
    <CollectionSidebar
      projectId={projectId}
      onDeleteCollection={dialogHandlers.openDeleteDialog}
      onMoveCollection={dialogHandlers.openMoveDialog}
    />
  ) : null;

  return (
    <div className="flex min-h-screen">
      {!isMobile && <AppRail />}

      <div className="flex min-w-0 flex-1 flex-col">
        {!isOnline && (
          <div className="flex items-center justify-center gap-2 border-b border-yellow-500/30 bg-yellow-500/10 px-4 py-2 text-sm text-yellow-700 dark:text-yellow-400">
            <WifiOff className="h-4 w-4 shrink-0" />
            {t('offline.banner')}
          </div>
        )}
        {user.isGuest && <GuestSignupBanner />}
        <TopBar
          user={user}
          projects={projects}
          activeProjectId={projectId ?? null}
          isMobile={isMobile}
          onProjectSelect={handleProjectSelect}
          onCreateProject={handleCreateProject}
          onRenameProject={handleRenameProject}
          onDeleteProject={handleDeleteProject}
          onLogout={handleLogout}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        />

        <div className="flex min-h-0 flex-1">
          {!isMobile && projectId && (
            <aside className="hidden w-60 shrink-0 border-r border-border bg-muted/40 md:flex md:flex-col">
              {sidebarContent}
            </aside>
          )}
          <main className={`flex-1 overflow-y-auto bg-background p-6 ${isMobile ? 'pb-20' : ''}`}>
            <Outlet />
          </main>
        </div>
      </div>

      {isMobile && (
        <>
          <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
            <SheetContent side="left" className="w-72 p-0">
              {sidebarContent}
            </SheetContent>
          </Sheet>
          <MobileTabBar />
        </>
      )}

      <DeleteCollectionDialog
        collection={collectionToDelete}
        onConfirm={dialogHandlers.confirmDelete}
        onCancel={dialogHandlers.cancelDelete}
      />

      <MoveCollectionDialog
        collection={collectionToMove}
        projects={projects}
        currentProjectId={projectId ?? null}
        onConfirm={dialogHandlers.confirmMove}
        onCancel={dialogHandlers.cancelMove}
      />
    </div>
  );
}

function useSyncPreferences(projectId: string | null, collectionId: string | null) {
  const updatePreferences = useUpdatePreferences();
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (!projectId) return;

    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      updatePreferences.mutate({
        lastProjectId: projectId,
        lastCollectionId: collectionId ?? null,
      });
    }, 500);

    return () => clearTimeout(timeoutRef.current);
  }, [projectId, collectionId]); // eslint-disable-line react-hooks/exhaustive-deps
}

function useAppShellProjects(_activeProjectId: string | null) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: projects = [] } = useProjects();
  const createProject = useCreateProject();
  const updateProject = useUpdateProject();
  const deleteProject = useDeleteProject();

  const handleCreateProject = useCallback(async (name: string) => {
    try {
      const project = await createProject.mutateAsync({ name });
      navigate(`/projects/${project.id}`);
      toast.success(t('project.created'));
    } catch {
      // Global mutation error handler shows toast
    }
  }, [createProject, t, navigate]);

  const handleRenameProject = useCallback(async (id: string, name: string) => {
    try {
      await updateProject.mutateAsync({ id, name });
      toast.success(t('project.renamed'));
    } catch {
      // Global mutation error handler shows toast
    }
  }, [updateProject, t]);

  const handleDeleteProject = useCallback(async (id: string) => {
    try {
      await deleteProject.mutateAsync(id);
      toast.success(t('project.deleted'));

      const remaining = projects.filter((p) => p.id !== id);
      if (remaining.length > 0) {
        navigate(`/projects/${remaining[0].id}`);
      }
    } catch {
      // Global mutation error handler shows toast
    }
  }, [deleteProject, t, projects, navigate]);

  return { projects, handleCreateProject, handleRenameProject, handleDeleteProject };
}

function useCollectionDialogs(projectId: string | null, activeCollectionId: string | null) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [collectionToDelete, setCollectionToDelete] = useState<Collection | null>(null);
  const [collectionToMove, setCollectionToMove] = useState<Collection | null>(null);

  const deleteCollectionMutation = useDeleteCollection();
  const moveCollectionMutation = useMoveCollection();

  const confirmDelete = useCallback(async () => {
    if (!collectionToDelete) return;
    try {
      await deleteCollectionMutation.mutateAsync(collectionToDelete.id);
      toast.success(t('collection.deleted'));

      if (activeCollectionId === collectionToDelete.id && projectId) {
        navigate(`/projects/${projectId}`);
      }
    } catch {
      // Global mutation error handler shows toast
    }
    setCollectionToDelete(null);
  }, [collectionToDelete, deleteCollectionMutation, t, navigate, activeCollectionId, projectId]);

  const confirmMove = useCallback(async (targetProjectId: string) => {
    if (!collectionToMove || !projectId) return;
    try {
      await moveCollectionMutation.mutateAsync({
        id: collectionToMove.id,
        targetProjectId,
        sourceProjectId: projectId,
      });
      toast.success(t('collection.moved'));

      if (activeCollectionId === collectionToMove.id) {
        navigate(`/projects/${projectId}`);
      }
    } catch {
      // Global mutation error handler shows toast
    }
    setCollectionToMove(null);
  }, [collectionToMove, moveCollectionMutation, t, navigate, activeCollectionId, projectId]);

  return {
    collectionToDelete,
    collectionToMove,
    dialogHandlers: {
      openDeleteDialog: setCollectionToDelete,
      cancelDelete: () => setCollectionToDelete(null),
      confirmDelete,
      openMoveDialog: setCollectionToMove,
      cancelMove: () => setCollectionToMove(null),
      confirmMove,
    },
  };
}
