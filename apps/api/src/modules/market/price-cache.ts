/** A price as the provider reported it, plus when StakeFlow read it. */
export interface CachedPrice {
  /** Decimal string. */
  price: string;
  /** Provider update time, epoch milliseconds. */
  updatedAt: number;
  /** Read time, epoch milliseconds. */
  retrievedAt: number;
}

/** Replaceable. Swap the in-process cache for a shared one when the API runs on many instances. */
export interface PriceCache {
  get(key: string): CachedPrice | undefined;
  set(key: string, value: CachedPrice): void;
}

export const PRICE_CACHE = Symbol('PRICE_CACHE');

/**
 * In-process. Entries are not removed when they expire, because an expired price is the fallback
 * when the provider fails. The size is bounded, and the oldest entry goes first.
 */
export class InMemoryPriceCache implements PriceCache {
  private readonly entries = new Map<string, CachedPrice>();

  constructor(private readonly maxEntries = 500) {}

  get(key: string): CachedPrice | undefined {
    return this.entries.get(key);
  }

  set(key: string, value: CachedPrice): void {
    this.entries.delete(key);
    this.entries.set(key, value);

    if (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next().value;
      if (oldest !== undefined) this.entries.delete(oldest);
    }
  }
}
