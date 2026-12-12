import { Module } from '@nestjs/common';
import { ChainModule } from '../chain/chain.module.js';
import { ENV } from '../config/config.module.js';
import type { Env } from '../config/env.js';
import { PrismaService } from '../database/prisma.service.js';
import { MarketModule } from '../market/market.module.js';
import { HistoryCollectorService } from './history-collector.service.js';
import { HistorySchedulerService } from './history-scheduler.service.js';
import { PortfolioHistoryService } from './portfolio-history.service.js';
import { PortfolioController } from './portfolio.controller.js';
import { RateLimitGuard } from './rate-limit.guard.js';

/** Portfolio history snapshots and their API. See README.md in this folder. */
@Module({
  imports: [ChainModule, MarketModule],
  controllers: [PortfolioController],
  providers: [
    // Its own connection with a UTC session, so stored snapshot times are true instants. The
    // indexer connection is left as it is, because its existing rows depend on it.
    {
      provide: PrismaService,
      useFactory: (env: Env) => new PrismaService(env, '-c timezone=UTC'),
      inject: [ENV],
    },
    HistoryCollectorService,
    HistorySchedulerService,
    PortfolioHistoryService,
    RateLimitGuard,
  ],
})
export class PortfolioModule {}
