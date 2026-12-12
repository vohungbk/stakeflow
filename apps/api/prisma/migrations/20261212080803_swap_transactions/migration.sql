-- CreateEnum
CREATE TYPE "swap_status" AS ENUM ('pending', 'confirmed', 'failed');

-- CreateTable
CREATE TABLE "swap_transactions" (
    "id" BIGSERIAL NOT NULL,
    "chain_id" INTEGER NOT NULL,
    "transaction_hash" VARCHAR(66) NOT NULL,
    "wallet_address" VARCHAR(42) NOT NULL,
    "from_address" VARCHAR(42) NOT NULL,
    "to_address" VARCHAR(42) NOT NULL,
    "token_in" TEXT NOT NULL,
    "token_out" TEXT,
    "amount_in" DECIMAL(78,0),
    "amount_out" DECIMAL(78,0),
    "fee" DECIMAL(78,0),
    "status" "swap_status" NOT NULL DEFAULT 'pending',
    "finalized" BOOLEAN NOT NULL DEFAULT false,
    "nonce" INTEGER NOT NULL,
    "block_number" BIGINT,
    "block_hash" VARCHAR(66),
    "block_time" TIMESTAMPTZ(3),
    "transaction_index" INTEGER,
    "submitted_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "checked_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "swap_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "swap_transactions_chain_id_wallet_address_block_number_idx" ON "swap_transactions"("chain_id", "wallet_address", "block_number");

-- CreateIndex
CREATE INDEX "swap_transactions_chain_id_finalized_checked_at_idx" ON "swap_transactions"("chain_id", "finalized", "checked_at");

-- CreateIndex
CREATE UNIQUE INDEX "swap_transactions_chain_id_transaction_hash_key" ON "swap_transactions"("chain_id", "transaction_hash");
