import {
  ArrowLeftRight,
  Layers,
  LayoutGrid,
  PieChart,
  Repeat,
  Settings,
  ShieldCheck,
} from 'lucide-react';

export const NAV_ITEMS = [
  { href: '/trade', label: 'Trade', icon: Repeat },
  { href: '/dashboard', label: 'Dashboard', icon: LayoutGrid },
  { href: '/portfolio', label: 'Portfolio', icon: PieChart },
  { href: '/staking', label: 'Staking', icon: Layers },
  { href: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { href: '/admin', label: 'Admin', icon: ShieldCheck },
];

/** M2 shows Settings in the mobile bar only. On desktop it is in the wallet menu. */
export const SETTINGS_ITEM = { href: '/settings', label: 'Settings', icon: Settings };
