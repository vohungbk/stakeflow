import { Module } from '@nestjs/common';
import { ChainModule } from '../chain/chain.module.js';
import { DatabaseModule } from '../database/database.module.js';
import { EventFetcherService } from './event-fetcher.service.js';
import { EventProcessorService } from './event-processor.service.js';
import { IndexerStoreService } from './indexer-store.service.js';
import { IndexerService } from './indexer.service.js';
import { ReorgService } from './reorg.service.js';
import { SwapIndexerService } from './swap-indexer.service.js';

/** See README.md in this folder. */
@Module({
  imports: [ChainModule, DatabaseModule],
  providers: [
    EventFetcherService,
    EventProcessorService,
    IndexerStoreService,
    ReorgService,
    SwapIndexerService,
    IndexerService,
  ],
  exports: [IndexerService, SwapIndexerService],
})
export class IndexerModule {}
