-- CreateEnum
CREATE TYPE "event_processing_status" AS ENUM ('PROCESSED');

-- AlterTable
ALTER TABLE "indexed_events" ADD COLUMN     "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "data" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "processing_status" "event_processing_status" NOT NULL DEFAULT 'PROCESSED',
ADD COLUMN     "transaction_index" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "indexer_checkpoints" ADD COLUMN     "last_finalized_block_hash" VARCHAR(66);
