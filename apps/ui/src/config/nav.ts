import type { LucideIcon } from 'lucide-react';
import { Home, Clock, Settings } from 'lucide-react';

export interface NavItem {
  titleKey: string;
  href: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  {
    titleKey: 'nav.home',
    href: '/',
    icon: Home,
  },
  {
    titleKey: 'nav.history',
    href: '/history',
    icon: Clock,
  },
  {
    titleKey: 'nav.settings',
    href: '/settings',
    icon: Settings,
  },
];
