'use client';

import { useEffect, type ReactNode } from 'react';
import { PageHeader } from '@/components/page-header';

/** A full screen of the mobile design. It takes the place of the form, below `lg` only. */
export function MobileScreen({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  // The new screen starts at its top, not where the previous one was scrolled to.
  // The braces matter: an effect may return only a cleanup function.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [title]);

  return (
    <div className="flex flex-col gap-4 lg:hidden [&_h1+p]:text-sm">
      <div role="status" className="-mb-2">
        <PageHeader title={title} description={description} />
      </div>
      {children}
    </div>
  );
}
