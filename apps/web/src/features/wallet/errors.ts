import { ResourceUnavailableRpcError, UserRejectedRequestError } from 'viem';
import { NETWORK_NAME } from '@/lib/constants';

/** Raw error messages are never shown to users. */
function walletErrorMessage(error: Error, rejected: string, fallback: string): string {
  const code = 'code' in error ? error.code : undefined;

  if (code === UserRejectedRequestError.code) return rejected;
  // The code for a request that is already open in the wallet.
  if (code === ResourceUnavailableRpcError.code) {
    return 'A request is already open. Open your wallet to continue.';
  }
  return fallback;
}

export function connectErrorMessage(error: Error): string {
  return walletErrorMessage(
    error,
    'Connection request rejected.',
    error.name === 'ProviderNotFoundError'
      ? 'This wallet is not available in the browser.'
      : 'Could not connect to the wallet. Try again.',
  );
}

export function switchErrorMessage(error: Error): string {
  return walletErrorMessage(
    error,
    'Network switch rejected.',
    `Could not switch networks. Select ${NETWORK_NAME} in your wallet.`,
  );
}
