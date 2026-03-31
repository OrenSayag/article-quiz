import { ChevronDown, Plus, LogOut, Settings, Menu, Lock } from 'lucide-react';
import { NotificationDropdown } from '@/components/notification-dropdown';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Project } from '@/services/projects/project-types';
import type { User } from '@/services/auth/auth-types';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface TopBarProps {
  user: User;
  projects: Project[];
  activeProjectId: string | null;
  isMobile: boolean;
  onProjectSelect: (projectId: string) => void;
  onCreateProject: (name: string) => void;
  onRenameProject: (id: string, name: string) => void;
  onDeleteProject: (id: string) => void;
  onLogout: () => void;
  onToggleSidebar?: () => void;
}

export function TopBar({
  user,
  projects,
  activeProjectId,
  isMobile,
  onProjectSelect,
  onCreateProject,
  onRenameProject,
  onDeleteProject,
  onLogout,
  onToggleSidebar,
}: TopBarProps) {
  const { t } = useTranslation();
  const activeProject = projects.find((p) => p.id === activeProjectId);

  const [createOpen, setCreateOpen] = useState(false);
  const [createName, setCreateName] = useState('');

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editName, setEditName] = useState('');

  const [deleteOpen, setDeleteOpen] = useState(false);

  const handleOpenCreate = () => {
    setCreateName('');
    setCreateOpen(true);
  };

  const handleCreate = () => {
    const name = createName.trim();
    if (!name) return;
    onCreateProject(name);
    setCreateOpen(false);
  };

  const handleOpenSettings = () => {
    setEditName(activeProject?.name ?? '');
    setSettingsOpen(true);
  };

  const handleRename = () => {
    const name = editName.trim();
    if (!name || !activeProjectId) return;
    onRenameProject(activeProjectId, name);
    setSettingsOpen(false);
  };

  const handleDelete = () => {
    if (!activeProjectId) return;
    onDeleteProject(activeProjectId);
    setDeleteOpen(false);
    setSettingsOpen(false);
  };

  return (
    <>
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-background px-4">
        <div className="flex items-center gap-2">
          {isMobile && onToggleSidebar && activeProjectId && (
            <Button variant="ghost" size="icon" onClick={onToggleSidebar}>
              <Menu className="h-5 w-5" />
            </Button>
          )}

          {activeProjectId && (
            user.isGuest ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex" tabIndex={0}>
                    <Button variant="ghost" className="pointer-events-none gap-1.5 text-sm font-medium opacity-70">
                      {activeProject?.name ?? t('project.select')}
                      <Lock className="h-3 w-3 text-muted-foreground" />
                    </Button>
                  </span>
                </TooltipTrigger>
                <TooltipContent>{t('project.guestTooltip')}</TooltipContent>
              </Tooltip>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-1.5 text-sm font-medium">
                    {activeProject?.name ?? t('project.select')}
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56">
                  {projects.map((project) => (
                    <DropdownMenuItem
                      key={project.id}
                      onClick={() => onProjectSelect(project.id)}
                      className={cn(
                        activeProjectId === project.id && 'font-medium',
                      )}
                    >
                      {activeProjectId === project.id && (
                        <span className="mr-2 text-primary">✓</span>
                      )}
                      {project.name}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleOpenCreate}>
                    <Plus className="mr-2 h-4 w-4" />
                    {t('project.new')}
                  </DropdownMenuItem>
                  {activeProject && (
                    <DropdownMenuItem onClick={handleOpenSettings}>
                      <Settings className="mr-2 h-4 w-4" />
                      {t('project.settings')}
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )
          )}
        </div>

        <div className="flex items-center gap-1">
          {!user.isGuest && <NotificationDropdown />}
          <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="rounded-full">
              <Avatar className="h-8 w-8">
                {user.image && <AvatarImage src={user.image} />}
                <AvatarFallback className="text-xs">
                  {user.isGuest
                    ? 'G'
                    : `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              {t('auth.logout')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        </div>
      </header>

      {/* Create Project Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('project.createTitle')}</DialogTitle>
          </DialogHeader>
          <Input
            value={createName}
            onChange={(e) => setCreateName(e.target.value)}
            placeholder={t('project.namePlaceholder')}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            autoFocus
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              {t('project.cancel')}
            </Button>
            <Button onClick={handleCreate} disabled={!createName.trim()}>
              {t('project.new')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Project Settings Dialog */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('project.settings')}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex gap-2">
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder={t('project.renamePlaceholder')}
                onKeyDown={(e) => e.key === 'Enter' && handleRename()}
              />
              <Button onClick={handleRename} disabled={!editName.trim() || editName === activeProject?.name}>
                {t('project.save')}
              </Button>
            </div>
            <DropdownMenuSeparator />
            <Button
              variant="destructive"
              onClick={() => setDeleteOpen(true)}
              className="w-full"
              disabled={projects.length <= 1}
            >
              {t('project.delete')}
            </Button>
            {projects.length <= 1 && (
              <p className="text-xs text-muted-foreground">
                {t('project.deleteLastWarning')}
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('project.delete')}</DialogTitle>
            <DialogDescription>{t('project.deleteConfirm')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              {t('project.cancel')}
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              {t('project.delete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
