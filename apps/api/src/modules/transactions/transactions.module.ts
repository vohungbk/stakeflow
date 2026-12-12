import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module.js';
import { IndexerModule } from '../indexer/indexer.module.js';
import { TransactionsController } from './transactions.controller.js';
import { TransactionsService } from './transactions.service.js';

/** History queries over the indexed events and swaps, and registration of a submitted swap. */
@Module({
  imports: [DatabaseModule, IndexerModule],
  controllers: [TransactionsController],
  providers: [TransactionsService],
})
export class TransactionsModule {}
