import { apiErrorSchema, type ApiErrorCode } from '@stakeflow/shared';
import type { z } from 'zod';
import { env } from './env';

export type ApiFailure =
  /** No response, for example the API is down or CORS blocks it. */
  | 'network'
  /** An error status. */
  | 'http'
  /** A success status with a body that does not match the shared schema. */
  | 'invalid-response';

export class ApiRequestError extends Error {
  constructor(
    readonly failure: ApiFailure,
    readonly status?: number,
    readonly code?: ApiErrorCode,
  ) {
    super(`API request failed: ${failure} ${status ?? ''}`);
    this.name = 'ApiRequestError';
  }
}

/** A GET request whose body must match `schema`. */
export function apiGet<T extends z.ZodType>(
  path: string,
  schema: T,
  signal?: AbortSignal,
): Promise<z.output<T>> {
  return request(path, schema, {}, signal);
}

/** A POST request with a JSON body, whose answer must match `schema`. */
export function apiPost<T extends z.ZodType>(
  path: string,
  body: unknown,
  schema: T,
  signal?: AbortSignal,
): Promise<z.output<T>> {
  const init = {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  };
  return request(path, schema, init, signal);
}

async function request<T extends z.ZodType>(
  path: string,
  schema: T,
  init: RequestInit,
  signal?: AbortSignal,
): Promise<z.output<T>> {
  // A free-tier API that was asleep needs about a minute to answer the first request.
  const timeout = AbortSignal.timeout(45_000);
  let response: Response;

  try {
    response = await fetch(`${env.apiUrl}${path}`, {
      ...init,
      cache: 'no-store',
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  } catch (error) {
    // A cancelled request is not a failure.
    if (signal?.aborted) throw error;
    throw new ApiRequestError('network');
  }

  const body: unknown = await response.json().catch(() => undefined);

  if (!response.ok) {
    const apiError = apiErrorSchema.safeParse(body);
    throw new ApiRequestError('http', response.status, apiError.data?.code);
  }

  const result = schema.safeParse(body);
  if (!result.success) throw new ApiRequestError('invalid-response', response.status);

  return result.data;
}
