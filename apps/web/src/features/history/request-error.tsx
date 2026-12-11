import { ErrorState } from '@/components/states/error-state';
import { Button } from '@/components/ui/button';
import { ApiRequestError } from '@/lib/api';

function describe(error: Error): string {
  if (!(error instanceof ApiRequestError)) return 'Something went wrong. Try again.';
  if (error.failure === 'network') {
    return 'The history service did not respond. Check your connection and try again.';
  }
  if (error.failure === 'invalid-response') {
    return 'The history service sent a response this app does not understand.';
  }
  return 'The history service could not complete the request. Try again later.';
}

export function RequestError({
  title,
  error,
  isFetching,
  onRetry,
}: {
  title: string;
  error: Error;
  isFetching: boolean;
  onRetry: () => void;
}) {
  return (
    <ErrorState
      title={title}
      description={describe(error)}
      action={
        <Button variant="outline" disabled={isFetching} onClick={onRetry}>
          {isFetching ? 'Retrying…' : 'Retry'}
        </Button>
      }
    />
  );
}
