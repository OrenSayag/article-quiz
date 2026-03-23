import { Link, useLocation } from 'react-router';
import { Home, Clock, MessageSquare, Settings, Bell } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { isFeatureEnabled } from '@/lib/feature-flags';
import type { User } from '@/services/auth/auth-types';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

interface AppRailProps {
  user: User;
  unreadCount?: number;
}

const railItems = [
  { href: '/', icon: Home, titleKey: 'nav.home' },
  { href: '/history', icon: Clock, titleKey: 'nav.history' },
  ...(isFeatureEnabled('chat')
    ? [{ href: '/chat', icon: MessageSquare, titleKey: 'nav.chat' }]
    : []),
  { href: '/settings', icon: Settings, titleKey: 'nav.settings' },
];

export function AppRail({ user, unreadCount = 0 }: AppRailProps) {
  const location = useLocation();
  const { t } = useTranslation();

  return (
    <nav className="flex w-12 shrink-0 flex-col items-center gap-1 bg-sidebar py-3">
      {railItems.map((item) => {
        const isActive =
          item.href === '/'
            ? location.pathname === '/'
            : location.pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            to={item.href}
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-lg transition-colors',
              isActive
                ? 'bg-primary text-primary-foreground'
                : 'text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground',
            )}
            aria-label={t(item.titleKey)}
          >
            <item.icon className="h-5 w-5" />
          </Link>
        );
      })}

      <div className="flex-1" />

      <div className="relative flex h-10 w-10 items-center justify-center">
        <Bell className="h-5 w-5 text-sidebar-foreground/60" />
        {unreadCount > 0 && (
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-destructive" />
        )}
      </div>

      <Avatar className="h-7 w-7">
        {user.image && <AvatarImage src={user.image} />}
        <AvatarFallback className="bg-sidebar-accent text-xs text-sidebar-foreground">
          {user.isGuest
            ? 'G'
            : `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase()}
        </AvatarFallback>
      </Avatar>
    </nav>
  );
}
