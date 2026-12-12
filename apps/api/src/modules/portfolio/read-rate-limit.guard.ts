import { Injectable } from '@nestjs/common';
import { RateLimitGuard } from './rate-limit.guard.js';

/** For the public endpoints of one controller. High enough for the polling of the web app. */
@Injectable()
export class ReadRateLimitGuard extends RateLimitGuard {
  protected override readonly maxRequests = 120;
}
