import { Module } from '@nestjs/common';

/** Boundary only. Later: the one place that creates RPC clients, with addresses and ABIs. */
@Module({})
export class ChainModule {}
