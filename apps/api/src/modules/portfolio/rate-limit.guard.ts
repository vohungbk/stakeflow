import {
  HttpException,
  HttpStatus,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import type { ApiError } from '@stakeflow/shared';

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 10;
const MAX_CLIENTS = 10_000;

/**
 * Fixed window per client address, in memory. Behind a reverse proxy every client shares the proxy
 * address, so limit at the proxy there.
 */
@Injectable()
export class RateLimitGuard implements CanActivate {
  protected readonly maxRequests: number = MAX_REQUESTS;
  private readonly clients = new Map<string, { start: number; count: number }>();

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ ip?: string }>();
    const client = request.ip ?? 'unknown';
    const now = Date.now();
    let entry = this.clients.get(client);

    if (!entry || now - entry.start >= WINDOW_MS) {
      if (this.clients.size >= MAX_CLIENTS) this.clients.clear();
      entry = { start: now, count: 0 };
      this.clients.set(client, entry);
    }

    entry.count += 1;
    if (entry.count <= this.maxRequests) return true;

    throw new HttpException(
      {
        code: 'RATE_LIMITED',
        message: 'Too many requests. Try again in a minute.',
      } satisfies ApiError,
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
