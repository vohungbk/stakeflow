/** Viem errors carry the request URL, which can hold an API key. Every URL is removed. */
export function describeError(error: unknown): string {
  if (!(error instanceof Error)) return 'Unknown error';

  const { shortMessage, details } = error as { shortMessage?: string; details?: string };
  const message = shortMessage ? [shortMessage, details].filter(Boolean).join(' ') : error.message;

  return `${error.name}: ${message}`.replace(/\b[a-z][a-z0-9+.-]*:\/\/\S+/gi, '[url]');
}
