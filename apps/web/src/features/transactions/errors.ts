import {
  BaseError,
  ContractFunctionRevertedError,
  ExecutionRevertedError,
  HttpRequestError,
  InsufficientFundsError,
  ResourceUnavailableRpcError,
  TimeoutError,
  UserRejectedRequestError,
} from 'viem';
import { NETWORK_NAME } from '@/lib/constants';

/** Plain messages for the custom errors that the user and admin transactions can raise. */
const REVERT_MESSAGES: Record<string, string> = {
  EnforcedPause: 'The pool is paused, so new stakes are blocked.',
  ExpectedPause: 'The pool is not paused.',
  OwnableUnauthorizedAccount: 'This wallet is not the contract owner.',
  ZeroAmount: 'The amount must be greater than zero.',
  InsufficientStake: 'The amount is more than your staked balance.',
  NoRewards: 'There are no rewards to claim.',
  ERC20InsufficientAllowance: 'The approved amount is too low. Approve again.',
  ERC20InsufficientBalance: 'A token balance is too low for this transaction.',
  SafeERC20FailedOperation: 'The token transfer failed.',
};

function codeOf(error: unknown): unknown {
  return typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined;
}

function find(error: unknown, matches: (cause: unknown) => boolean): unknown {
  if (error instanceof BaseError) return error.walk(matches) ?? undefined;
  return matches(error) ? error : undefined;
}

export function isUserRejection(error: unknown): boolean {
  return Boolean(find(error, (cause) => codeOf(cause) === UserRejectedRequestError.code));
}

/** A check before sending failed. Its message is written for the user. */
export class TransactionCheckError extends Error {
  override name = 'TransactionCheckError';
}

/** Raw error messages are never shown to users. */
export function transactionErrorMessage(error: unknown): string {
  if (error instanceof TransactionCheckError) return error.message;
  const revert = find(error, (cause) => cause instanceof ContractFunctionRevertedError);
  if (revert instanceof ContractFunctionRevertedError) {
    const message = REVERT_MESSAGES[revert.data?.errorName ?? ''];
    return message ?? 'The contract rejected this transaction.';
  }
  if (find(error, (cause) => cause instanceof InsufficientFundsError)) {
    return 'Not enough Sepolia ETH to pay for gas.';
  }
  if (find(error, (cause) => cause instanceof ExecutionRevertedError)) {
    return 'The transaction would fail on-chain, so it was not sent. Refresh and try again.';
  }
  if (find(error, (cause) => cause instanceof HttpRequestError || cause instanceof TimeoutError)) {
    return `The ${NETWORK_NAME} RPC did not respond. Try again.`;
  }
  if (find(error, (cause) => codeOf(cause) === ResourceUnavailableRpcError.code)) {
    return 'A request is already open. Open your wallet to continue.';
  }
  if (error instanceof Error && /chain|account|connector/i.test(error.name)) {
    return `Check the connected account and select ${NETWORK_NAME} in your wallet.`;
  }
  return `The request failed. Check your wallet and the ${NETWORK_NAME} connection, then try again.`;
}
