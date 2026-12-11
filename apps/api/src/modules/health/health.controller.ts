import { Controller, Get, Header, ServiceUnavailableException } from '@nestjs/common';
import { IndexerService } from '../indexer/indexer.service.js';
import { HealthService } from './health.service.js';

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthService,
    private readonly indexer: IndexerService,
  ) {}

  /** The process answers. No dependency is checked. */
  @Get('live')
  @Header('Cache-Control', 'no-store')
  live() {
    return { status: 'ok' };
  }

  /** The API can reach PostgreSQL. */
  @Get('ready')
  @Header('Cache-Control', 'no-store')
  async ready() {
    if (await this.health.isDatabaseReachable()) {
      return { status: 'ok', database: 'up' };
    }

    throw new ServiceUnavailableException({
      status: 'unavailable',
      database: 'down',
      code: 'DATABASE_UNAVAILABLE',
      message: 'The database is not reachable.',
    });
  }

  /** Indexer progress. 503 only when the indexer stopped and needs a person. */
  @Get('indexer')
  @Header('Cache-Control', 'no-store')
  indexerStatus() {
    const status = this.indexer.status();
    if (status.state === 'halted') throw new ServiceUnavailableException(status);
    return status;
  }
}
