import { TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

interface ErrorStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function ErrorState({ title, description, action }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="border-destructive flex flex-col items-center gap-2 rounded-xl border p-6 lg:p-8 text-center"
    >
      <TriangleAlert className="text-destructive size-8" aria-hidden />
      <p className="font-semibold">{title}</p>
      <p className="text-muted-foreground max-w-sm text-sm">{description}</p>
      {action}
    </div>
  );
}
