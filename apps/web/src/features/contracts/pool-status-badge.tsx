import { Badge } from '@/components/ui/badge';
import type { Read } from './read';

export function PoolStatusBadge({ paused }: { paused: Read<boolean> }) {
  if (paused.status === 'loading') return <Badge variant="neutral">Loading status</Badge>;
  if (paused.status === 'unavailable') return <Badge variant="neutral">Status unavailable</Badge>;
  return paused.value ? (
    <Badge variant="warning">Paused</Badge>
  ) : (
    <Badge variant="success">Active</Badge>
  );
}
