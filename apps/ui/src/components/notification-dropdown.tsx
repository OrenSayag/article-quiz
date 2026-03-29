import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Bell, CheckCheck, Inbox } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { useNotifications, useMarkAllRead, useMarkOneRead } from '@/services/notifications';
import type { Notification } from '@/services/notifications';

export function NotificationDropdown() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data } = useNotifications();
  const markAllRead = useMarkAllRead();
  const markOneRead = useMarkOneRead();

  const notifications = data?.notifications ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  const handleClick = (notification: Notification) => {
    if (!notification.read) {
      markOneRead.mutate(notification.id);
    }
    navigate(notification.linkTo);
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayItems = notifications.filter((n) => new Date(n.createdAt) >= today);
  const earlierItems = notifications.filter((n) => new Date(n.createdAt) < today);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="relative flex h-10 w-10 items-center justify-center rounded-lg text-sidebar-foreground/60 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-medium text-destructive-foreground">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80" side="bottom" sideOffset={8}>
        {unreadCount > 0 && (
          <>
            <div className="flex justify-end px-3 py-1.5">
              <Button
                variant="ghost"
                size="sm"
                className="h-auto gap-1 px-2 py-1 text-xs"
                onClick={() => markAllRead.mutate()}
              >
                <CheckCheck className="h-3 w-3" />
                {t('notifications.markAllRead')}
              </Button>
            </div>
            <DropdownMenuSeparator />
          </>
        )}
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center gap-1 py-6 text-center">
            <Inbox className="h-6 w-6 text-muted-foreground/40" />
            <span className="text-xs text-muted-foreground">{t('notifications.empty')}</span>
          </div>
        ) : (
          <div className="max-h-80 overflow-y-auto">
            {todayItems.length > 0 && (
              <>
                <div className="px-3 py-1.5 text-xs font-medium text-muted-foreground">
                  {t('notifications.today')}
                </div>
                {todayItems.map((n) => (
                  <NotificationItem key={n.id} notification={n} onClick={handleClick} />
                ))}
              </>
            )}
            {earlierItems.length > 0 && (
              <>
                <div className="px-3 py-1.5 text-xs font-medium text-muted-foreground">
                  {t('notifications.earlier')}
                </div>
                {earlierItems.map((n) => (
                  <NotificationItem key={n.id} notification={n} onClick={handleClick} />
                ))}
              </>
            )}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function NotificationItem({
  notification,
  onClick,
}: {
  notification: Notification;
  onClick: (n: Notification) => void;
}) {
  return (
    <DropdownMenuItem
      className="flex cursor-pointer items-start gap-2 px-3 py-2"
      onClick={() => onClick(notification)}
    >
      {!notification.read && (
        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
      )}
      <div className={`flex-1 ${notification.read ? 'pl-4' : ''}`}>
        <p className="text-sm leading-snug">{notification.message}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {formatRelativeTime(notification.createdAt)}
        </p>
      </div>
    </DropdownMenuItem>
  );
}

function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
