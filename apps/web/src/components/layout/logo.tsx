import { ChartNoAxesColumnIncreasing } from 'lucide-react';
import Link from 'next/link';
import { APP_NAME } from '@/lib/constants';

export function Logo() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2 rounded-md text-lg font-bold">
      <span className="bg-action text-action-foreground flex size-9 items-center justify-center rounded-md">
        <ChartNoAxesColumnIncreasing className="size-5" strokeWidth={3} aria-hidden />
      </span>
      {APP_NAME}
    </Link>
  );
}
