import { z } from 'zod';

export const indexerStateSchema = z.enum([
  'disabled',
  'starting',
  'syncing',
  'synced',
  'error',
  'halted',
]);

/** The fields of `GET /health/indexer` that a client reads. Block numbers are decimal strings. */
export const indexerStatusSchema = z.object({
  state: indexerStateSchema,
  confirmations: z.number(),
  lastProcessedBlock: z.string().regex(/^\d+$/).nullable(),
  /** Chain head minus the last processed block. */
  lagBlocks: z
    .string()
    .regex(/^-?\d+$/)
    .nullable(),
  lastSuccessAt: z.string().nullable(),
});

export type IndexerState = z.infer<typeof indexerStateSchema>;
export type IndexerStatus = z.infer<typeof indexerStatusSchema>;
