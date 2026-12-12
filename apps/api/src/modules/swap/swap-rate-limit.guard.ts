import { Injectable } from '@nestjs/common';
import { RateLimitGuard } from '../portfolio/rate-limit.guard.js';

/** Quotes follow typing, so the limit is higher than for a wallet registration. */
@Injectable()
export class SwapRateLimitGuard extends RateLimitGuard {
  protected override readonly maxRequests = 60;
}
