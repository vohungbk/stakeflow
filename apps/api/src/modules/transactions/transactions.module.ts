import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module.js';
import { TransactionsController } from './transactions.controller.js';
import { TransactionsService } from './transactions.service.js';

/** Read-only history queries over the indexed events. */
@Module({
  imports: [DatabaseModule],
  controllers: [TransactionsController],
  providers: [TransactionsService],
})
export class TransactionsModule {}
