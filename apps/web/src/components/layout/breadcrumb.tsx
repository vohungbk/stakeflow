'use client';

import { usePathname } from 'next/navigation';
import { NAV_ITEMS, SETTINGS_ITEM } from '@/lib/navigation';

export function Breadcrumb() {
  const pathname = usePathname();
  const current = [...NAV_ITEMS, SETTINGS_ITEM].find((item) => item.href === pathname);

  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex items-center gap-2 text-sm">
        <li className="text-muted-foreground">Workspace</li>
        {current ? (
          <>
            <li aria-hidden className="text-muted-foreground">
              /
            </li>
            <li aria-current="page" className="font-semibold">
              {current.label}
            </li>
          </>
        ) : null}
      </ol>
    </nav>
  );
}
