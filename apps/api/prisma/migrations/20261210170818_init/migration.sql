-- CreateTable
CREATE TABLE "indexed_events" (
    "id" BIGSERIAL NOT NULL,
    "chain_id" INTEGER NOT NULL,
    "contract_address" VARCHAR(42) NOT NULL,
    "event_type" TEXT NOT NULL,
    "account" VARCHAR(42),
    "amount" DECIMAL(78,0),
    "transaction_hash" VARCHAR(66) NOT NULL,
    "log_index" INTEGER NOT NULL,
    "block_number" BIGINT NOT NULL,
    "block_hash" VARCHAR(66) NOT NULL,
    "block_time" TIMESTAMPTZ(3) NOT NULL,
    "finalized" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "indexed_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "indexer_checkpoints" (
    "chain_id" INTEGER NOT NULL,
    "contract_address" VARCHAR(42) NOT NULL,
    "block_number" BIGINT NOT NULL,
    "block_hash" VARCHAR(66) NOT NULL,
    "last_finalized_block" BIGINT,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "indexer_checkpoints_pkey" PRIMARY KEY ("chain_id","contract_address")
);

-- CreateIndex
CREATE INDEX "indexed_events_chain_id_account_block_number_log_index_idx" ON "indexed_events"("chain_id", "account", "block_number", "log_index");

-- CreateIndex
CREATE INDEX "indexed_events_chain_id_contract_address_block_number_idx" ON "indexed_events"("chain_id", "contract_address", "block_number");

-- CreateIndex
CREATE UNIQUE INDEX "indexed_events_chain_id_transaction_hash_log_index_key" ON "indexed_events"("chain_id", "transaction_hash", "log_index");
