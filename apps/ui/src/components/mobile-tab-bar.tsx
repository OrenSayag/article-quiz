import { Link, useLocation } from 'react-router';
import { Home, Clock, MessageSquare, MessageSquareText, Settings, User } from 'lucide-react';
import { isFeatureEnabled } from '@/lib/feature-flags';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

const tabItems = [
  { href: '/app', icon: Home, titleKey: 'nav.home' },
  { href: '/history', icon: Clock, titleKey: 'nav.history' },
  ...(isFeatureEnabled('chat')
    ? [{ href: '/chat', icon: MessageSquare, titleKey: 'nav.chat' }]
    : []),
  { href: '/feedback', icon: MessageSquareText, titleKey: 'nav.feedback' },
  { href: '/settings', icon: Settings, titleKey: 'nav.settings' },
  { href: '/profile', icon: User, titleKey: 'nav.you' },
];

export function MobileTabBar() {
  const location = useLocation();
  const { t } = useTranslation();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 flex h-14 items-center justify-around border-t border-border bg-background">
      {tabItems.map((item) => {
        const isActive =
          item.href === '/app'
            ? location.pathname === '/app' || location.pathname.startsWith('/projects/')
            : location.pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            to={item.href}
            className={cn(
              'flex flex-col items-center gap-0.5',
              isActive ? 'text-primary' : 'text-muted-foreground',
            )}
          >
            <item.icon className="h-5 w-5" />
            <span className="text-[10px] font-medium">{t(item.titleKey)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
