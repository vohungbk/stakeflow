import { Module } from '@nestjs/common';
import { ChainModule } from './modules/chain/chain.module.js';
import { ConfigModule } from './modules/config/config.module.js';
import { DatabaseModule } from './modules/database/database.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { IndexerModule } from './modules/indexer/indexer.module.js';
import { MarketModule } from './modules/market/market.module.js';
import { PortfolioModule } from './modules/portfolio/portfolio.module.js';
import { SwapModule } from './modules/swap/swap.module.js';
import { TransactionsModule } from './modules/transactions/transactions.module.js';

@Module({
  imports: [
    ConfigModule,
    DatabaseModule,
    ChainModule,
    IndexerModule,
    TransactionsModule,
    MarketModule,
    PortfolioModule,
    SwapModule,
    HealthModule,
  ],
})
export class AppModule {}
