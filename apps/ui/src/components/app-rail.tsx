import { Link, useLocation } from 'react-router';
import { Home, Clock, MessageSquare, MessageSquareText, Settings } from 'lucide-react';
import { isFeatureEnabled } from '@/lib/feature-flags';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

const railItems = [
  { href: '/app', icon: Home, titleKey: 'nav.home' },
  { href: '/history', icon: Clock, titleKey: 'nav.history' },
  ...(isFeatureEnabled('chat')
    ? [{ href: '/chat', icon: MessageSquare, titleKey: 'nav.chat' }]
    : []),
  { href: '/feedback', icon: MessageSquareText, titleKey: 'nav.feedback' },
  { href: '/settings', icon: Settings, titleKey: 'nav.settings' },
];

export function AppRail() {
  const location = useLocation();
  const { t } = useTranslation();

  return (
    <nav className="flex w-12 shrink-0 flex-col items-center gap-1 bg-sidebar py-3">
      {railItems.map((item) => {
        const isActive =
          item.href === '/'
            ? location.pathname === '/' || location.pathname.startsWith('/projects/')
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
    </nav>
  );
}
