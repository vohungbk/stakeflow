import { Card, CardContent } from '@/components/ui/card';
import { UNAVAILABLE } from '@/lib/constants';

interface StatCardProps {
  label: string;
  /** Omit when the value is not known. Never pass zero as a stand-in. */
  value?: string;
  /** Shown as text, so it is also readable on touch screens. */
  hint?: string;
}

export function StatCard({ label, value, hint }: StatCardProps) {
  return (
    <Card className="bg-secondary gap-2 py-4">
      <CardContent className="flex flex-col gap-2 px-4">
        <p className="text-muted-foreground text-sm font-semibold">{label}</p>
        <p className="text-2xl font-semibold tabular-nums">{value ?? UNAVAILABLE}</p>
        {hint ? <p className="text-muted-foreground text-xs">{hint}</p> : null}
      </CardContent>
    </Card>
  );
}
