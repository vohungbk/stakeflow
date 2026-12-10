export const SEPOLIA_EXPLORER_URL = 'https://sepolia.etherscan.io';

/** Returns no link unless the value has the shape of a transaction hash. */
export function explorerTxUrl(hash: string): string | undefined {
  return /^0x[0-9a-fA-F]{64}$/.test(hash) ? `${SEPOLIA_EXPLORER_URL}/tx/${hash}` : undefined;
}
