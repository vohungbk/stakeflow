import { Module } from '@nestjs/common';
import { QuoteStore } from './quote-store.js';
import { SwapController } from './swap.controller.js';
import { SwapService } from './swap.service.js';
import { UniswapClient } from './uniswap.client.js';

/** Swap quotes and unsigned transactions from the Uniswap API. No key can sign anything. */
@Module({
  controllers: [SwapController],
  providers: [SwapService, UniswapClient, QuoteStore],
})
export class SwapModule {}
