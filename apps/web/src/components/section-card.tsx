import type { ReactNode } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface SectionCardProps {
  id: string;
  title: string;
  description?: string;
  /** Shown opposite the title, for example a status badge or a button. */
  aside?: ReactNode;
  className?: string;
  /** For the outer element, for example to hide the whole section. */
  sectionClassName?: string;
  children?: ReactNode;
}

export function SectionCard({
  id,
  title,
  description,
  aside,
  className,
  sectionClassName,
  children,
}: SectionCardProps) {
  return (
    <section aria-labelledby={id} className={sectionClassName}>
      <Card className={cn('h-full gap-4', className)}>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 id={id} className="text-lg font-semibold">
              {title}
            </h2>
            {description ? <p className="text-muted-foreground text-sm">{description}</p> : null}
          </div>
          {aside}
        </CardContent>
        {children ? <CardContent className="flex flex-col gap-4">{children}</CardContent> : null}
      </Card>
    </section>
  );
}
