-- CreateEnum
CREATE TYPE "snapshot_completeness" AS ENUM ('complete', 'partial', 'none');

-- CreateTable
CREATE TABLE "tracked_wallets" (
    "chain_id" INTEGER NOT NULL,
    "wallet_address" VARCHAR(42) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "next_attempt_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "failed_attempts" INTEGER NOT NULL DEFAULT 0,
    "last_attempt_at" TIMESTAMPTZ(3),
    "last_success_at" TIMESTAMPTZ(3),
    "last_error" TEXT,

    CONSTRAINT "tracked_wallets_pkey" PRIMARY KEY ("chain_id","wallet_address")
);

-- CreateTable
CREATE TABLE "portfolio_snapshots" (
    "id" BIGSERIAL NOT NULL,
    "chain_id" INTEGER NOT NULL,
    "wallet_address" VARCHAR(42) NOT NULL,
    "interval_start" TIMESTAMPTZ(3) NOT NULL,
    "taken_at" TIMESTAMPTZ(3) NOT NULL,
    "block_number" BIGINT NOT NULL,
    "total_value_usd" TEXT,
    "stale_value_usd" TEXT NOT NULL,
    "completeness" "snapshot_completeness" NOT NULL,
    "freshness" TEXT,
    "asset_count" INTEGER NOT NULL,
    "priced_count" INTEGER NOT NULL,
    "unpriced_count" INTEGER NOT NULL,
    "oldest_price_updated_at" TIMESTAMPTZ(3),

    CONSTRAINT "portfolio_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portfolio_snapshot_assets" (
    "snapshot_id" BIGINT NOT NULL,
    "asset_id" TEXT NOT NULL,
    "contract_address" VARCHAR(42),
    "symbol" TEXT NOT NULL,
    "decimals" INTEGER NOT NULL,
    "raw_balance" DECIMAL(78,0) NOT NULL,
    "price_usd" TEXT,
    "value_usd" TEXT,
    "status" TEXT NOT NULL,
    "reason" TEXT,
    "price_updated_at" TIMESTAMPTZ(3),

    CONSTRAINT "portfolio_snapshot_assets_pkey" PRIMARY KEY ("snapshot_id","asset_id")
);

-- CreateIndex
CREATE INDEX "tracked_wallets_chain_id_next_attempt_at_idx" ON "tracked_wallets"("chain_id", "next_attempt_at");

-- CreateIndex
CREATE INDEX "portfolio_snapshots_chain_id_wallet_address_taken_at_idx" ON "portfolio_snapshots"("chain_id", "wallet_address", "taken_at");

-- CreateIndex
CREATE UNIQUE INDEX "portfolio_snapshots_chain_id_wallet_address_interval_start_key" ON "portfolio_snapshots"("chain_id", "wallet_address", "interval_start");

-- AddForeignKey
ALTER TABLE "portfolio_snapshot_assets" ADD CONSTRAINT "portfolio_snapshot_assets_snapshot_id_fkey" FOREIGN KEY ("snapshot_id") REFERENCES "portfolio_snapshots"("id") ON DELETE CASCADE ON UPDATE CASCADE;
