// Pure module, no imports. Compares on-chain token metadata with the registry.

export type MetadataField = 'name' | 'symbol' | 'decimals';

/**
 * - `verified`: the contract metadata equals the registry.
 * - `mismatch`: the contract answers differently. The registry value stays canonical.
 * - `unavailable`: a call reverted or returned an invalid value, so it could not be compared.
 */
export type MetadataStatus = 'verified' | 'mismatch' | 'unavailable';

export interface MetadataCheck {
  status: MetadataStatus;
  /** Fields that differ from the registry. */
  mismatches: MetadataField[];
  /** Fields that could not be read or were invalid. */
  unreadable: MetadataField[];
  /** Valid on-chain values only. */
  onchain: { name?: string; symbol?: string; decimals?: number };
}

type CallResult = { status: 'success'; result: unknown } | { status: 'failure' };

const MAX_TEXT = 64;

function hasControlCharacter(value: string): boolean {
  return [...value].some((char) => {
    const code = char.charCodeAt(0);
    return code < 32 || code === 127;
  });
}

function validText(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim() !== '' &&
    value.length <= MAX_TEXT &&
    !hasControlCharacter(value)
  );
}

function validDecimals(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 255;
}

export function checkTokenMetadata(
  registry: { name: string; symbol: string; decimals: number },
  results: { name?: CallResult; symbol?: CallResult; decimals?: CallResult },
): MetadataCheck {
  const check: MetadataCheck = { status: 'verified', mismatches: [], unreadable: [], onchain: {} };

  const name = results.name?.status === 'success' ? results.name.result : undefined;
  if (validText(name)) check.onchain.name = name.trim();
  else check.unreadable.push('name');

  const symbol = results.symbol?.status === 'success' ? results.symbol.result : undefined;
  if (validText(symbol)) check.onchain.symbol = symbol.trim();
  else check.unreadable.push('symbol');

  const decimals = results.decimals?.status === 'success' ? results.decimals.result : undefined;
  if (validDecimals(decimals)) check.onchain.decimals = decimals;
  else check.unreadable.push('decimals');

  if (check.onchain.name !== undefined && check.onchain.name !== registry.name) {
    check.mismatches.push('name');
  }
  if (check.onchain.symbol !== undefined && check.onchain.symbol !== registry.symbol) {
    check.mismatches.push('symbol');
  }
  if (check.onchain.decimals !== undefined && check.onchain.decimals !== registry.decimals) {
    check.mismatches.push('decimals');
  }

  if (check.mismatches.length > 0) check.status = 'mismatch';
  else if (check.unreadable.length > 0) check.status = 'unavailable';
  return check;
}
