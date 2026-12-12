import { Injectable } from '@nestjs/common';
import { QUOTE_TTL_SECONDS, type SwapQuoteRequest } from '@stakeflow/shared';
import { randomUUID } from 'node:crypto';

/** Covers the time between the browser receiving a quote and the request to execute it. */
const GRACE_MS = 5000;
const MAX_QUOTES = 1000;

export interface StoredQuote {
  request: SwapQuoteRequest;
  /** The provider quote, unchanged. */
  quote: unknown;
  expiresAt: number;
}

/**
 * Quotes in memory, so `/swap` gets the quote this server received and not one from a client.
 * One API instance only. A restart makes the client ask for a new quote.
 */
@Injectable()
export class QuoteStore {
  private readonly quotes = new Map<string, StoredQuote>();

  save(request: SwapQuoteRequest, quote: unknown): string {
    const now = Date.now();
    // Insertion order is expiry order, because every quote lives equally long.
    for (const [id, entry] of this.quotes) {
      if (entry.expiresAt > now && this.quotes.size < MAX_QUOTES) break;
      this.quotes.delete(id);
    }

    const id = randomUUID();
    this.quotes.set(id, { request, quote, expiresAt: now + QUOTE_TTL_SECONDS * 1000 + GRACE_MS });
    return id;
  }

  /** Undefined for an unknown or expired quote. */
  find(id: string): StoredQuote | undefined {
    const entry = this.quotes.get(id);
    return entry && entry.expiresAt > Date.now() ? entry : undefined;
  }
}
