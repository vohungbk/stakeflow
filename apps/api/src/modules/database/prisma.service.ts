import { Inject, Injectable, Optional, type OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.js';
import { ENV } from '../config/config.module.js';
import type { Env } from '../config/env.js';

const CONNECTION_TIMEOUT_MS = 3000;

/**
 * Connects on the first query, so the API also starts while PostgreSQL is down.
 * Readiness reports that state.
 *
 * The adapter sends timestamps as UTC without an offset, so PostgreSQL reads them in the session
 * time zone. `sessionOptions` sets that zone for code that needs true UTC instants.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor(@Inject(ENV) env: Env, @Optional() sessionOptions?: string) {
    super({
      adapter: new PrismaPg({
        connectionString: env.DATABASE_URL,
        options: sessionOptions,
        connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
      }),
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
