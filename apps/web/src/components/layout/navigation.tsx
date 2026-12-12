'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NAV_ITEMS, SETTINGS_ITEM } from '@/lib/navigation';
import { cn } from '@/lib/utils';

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="flex flex-col gap-3">
      <p className="text-muted-foreground px-2 text-xs font-medium tracking-wide uppercase">
        Workspace
      </p>
      <ul className="flex flex-col gap-2">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;

          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-11 items-center gap-3 rounded-md px-3.5 text-sm font-semibold',
                  active ? 'bg-selected text-selected-foreground' : 'bg-background hover:bg-accent',
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="bg-card fixed inset-x-0 bottom-0 z-40 border-t py-2 lg:hidden"
    >
      {/* Columns follow their labels, because seven equal columns do not fit a phone. */}
      <ul className="flex justify-between px-1">
        {[...NAV_ITEMS, SETTINGS_ITEM].map(({ href, label, icon: Icon }) => {
          const active = pathname === href;

          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-12 flex-col items-center justify-center gap-1 rounded-md text-[0.6875rem] max-[359px]:text-[0.625rem] max-[359px]:tracking-tight',
                  active ? 'text-selected-foreground font-semibold' : 'text-muted-foreground',
                )}
              >
                <span
                  className={cn('rounded-md px-2 py-1 min-[360px]:px-3', active && 'bg-selected')}
                >
                  <Icon className="size-5" aria-hidden />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
