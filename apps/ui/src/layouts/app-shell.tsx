import { AppRail } from '@/components/app-rail';
import { MobileTabBar } from '@/components/mobile-tab-bar';
import { TopBar } from '@/components/top-bar';
import { useIsMobile } from '@/hooks/use-mobile';
import { useProjects, useCreateProject, useUpdateProject, useDeleteProject } from '@/services/projects';
import { useAuthUser } from '@/layouts/authenticated-layout';
import { useCallback, useState } from 'react';
import { Outlet } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Library } from 'lucide-react';

export default function AppShell() {
  const isMobile = useIsMobile();
  const { user, activeProjectId, setActiveProjectId, handleLogout } = useAuthUser();
  const {
    projects,
    handleCreateProject,
    handleRenameProject,
    handleDeleteProject,
  } = useAppShellProjects();

  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen">
      {!isMobile && <AppRail user={user} />}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar spans over sidebar + main content */}
        <TopBar
          user={user}
          projects={projects}
          activeProjectId={activeProjectId}
          isMobile={isMobile}
          onProjectSelect={setActiveProjectId}
          onCreateProject={handleCreateProject}
          onRenameProject={handleRenameProject}
          onDeleteProject={handleDeleteProject}
          onLogout={handleLogout}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        />

        <div className="flex min-h-0 flex-1">
          {!isMobile && (
            <aside className="hidden w-60 shrink-0 border-r border-border bg-muted/40 lg:flex lg:flex-col">
              <SidebarPlaceholder />
            </aside>
          )}
          <main className={`flex-1 overflow-y-auto bg-background p-6 ${isMobile ? 'pb-20' : ''}`}>
            <Outlet />
          </main>
        </div>
      </div>

      {isMobile && <MobileTabBar />}
    </div>
  );
}

function useAppShellProjects() {
  const { t } = useTranslation();
  const { setActiveProjectId } = useAuthUser();
  const { data: projects = [] } = useProjects();
  const createProject = useCreateProject();
  const updateProject = useUpdateProject();
  const deleteProject = useDeleteProject();

  const handleCreateProject = useCallback(async (name: string) => {
    try {
      const project = await createProject.mutateAsync({ name });
      setActiveProjectId(project.id);
      toast.success(t('project.created'));
    } catch {
      toast.error(t('project.createFailed'));
    }
  }, [createProject, t, setActiveProjectId]);

  const handleRenameProject = useCallback(async (id: string, name: string) => {
    try {
      await updateProject.mutateAsync({ id, name });
      toast.success(t('project.renamed'));
    } catch {
      toast.error(t('project.renameFailed'));
    }
  }, [updateProject, t]);

  const handleDeleteProject = useCallback(async (id: string) => {
    try {
      await deleteProject.mutateAsync(id);
      toast.success(t('project.deleted'));

      // Switch to another project or clear
      const remaining = projects.filter((p) => p.id !== id);
      if (remaining.length > 0) {
        setActiveProjectId(remaining[0].id);
      }
    } catch {
      toast.error(t('project.deleteFailed'));
    }
  }, [deleteProject, t, projects, setActiveProjectId]);

  return { projects, handleCreateProject, handleRenameProject, handleDeleteProject };
}

function SidebarPlaceholder() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 p-4 text-center">
      <Library className="h-8 w-8 text-muted-foreground/40" />
      <p className="text-sm text-muted-foreground">
        {t('sidebar.emptyCollections')}
      </p>
    </div>
  );
}
