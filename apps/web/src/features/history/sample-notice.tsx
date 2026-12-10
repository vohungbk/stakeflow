import { Badge } from '@/components/ui/badge';

export function SampleNotice() {
  return (
    <p className="flex flex-wrap items-center gap-2 text-sm">
      <Badge variant="warning">Sample data</Badge>
      <span className="text-muted-foreground">Illustrative rows. Not on-chain records.</span>
    </p>
  );
}
