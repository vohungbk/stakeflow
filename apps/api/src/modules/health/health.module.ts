import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module.js';
import { IndexerModule } from '../indexer/indexer.module.js';
import { HealthController } from './health.controller.js';
import { HealthService } from './health.service.js';

@Module({
  imports: [DatabaseModule, IndexerModule],
  controllers: [HealthController],
  providers: [HealthService],
})
export class HealthModule {}
