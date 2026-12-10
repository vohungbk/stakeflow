'use client';

import { ErrorState } from '@/components/states/error-state';
import { Button } from '@/components/ui/button';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <ErrorState
      title="Something went wrong"
      description="The page could not be displayed."
      action={<Button onClick={reset}>Try again</Button>}
    />
  );
}
