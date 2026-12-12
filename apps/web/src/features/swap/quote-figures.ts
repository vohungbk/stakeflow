import { formatUnits } from 'viem';
import type { SupportedAsset } from '@/features/portfolio';
import { formatTokenAmount } from '@/lib/format';
import type { SwapQuoteState } from './use-swap-quote';

export const FIGURES = [
  'Exchange rate',
  'Minimum received',
  'Price impact',
  'Network fee',
] as const;

export type Figure = (typeof FIGURES)[number];

/** Display text of the quoted figures. A figure the provider did not state is left out. */
export function quoteFigures(
  quote: SwapQuoteState,
  from: SupportedAsset | undefined,
  to: SupportedAsset | undefined,
): Partial<Record<Figure, string>> {
  if (quote.status !== 'ready' || !from || !to) return {};
  const { data } = quote;
  const figures: Partial<Record<Figure, string>> = {};

  // Output units for one input token, in integer arithmetic.
  const rate = (BigInt(data.amountOut) * 10n ** BigInt(from.decimals)) / BigInt(data.amountIn);
  figures['Exchange rate'] =
    `1 ${from.symbol} = ${formatTokenAmount(rate, to.decimals, 6)} ${to.symbol}`;

  if (data.minimumAmountOut !== null) {
    figures['Minimum received'] =
      `${formatTokenAmount(BigInt(data.minimumAmountOut), to.decimals, 6)} ${to.symbol}`;
  }
  if (data.priceImpact !== null) figures['Price impact'] = `${data.priceImpact.toFixed(2)}%`;
  if (data.gasFee !== null) {
    const usd = data.gasFeeUsd === null ? NaN : Number(data.gasFeeUsd);
    const eth = `≈ ${formatTokenAmount(BigInt(data.gasFee), 18, 6)} ETH`;
    figures['Network fee'] = Number.isFinite(usd) ? `${eth} ($${usd.toFixed(2)})` : eth;
  }
  return figures;
}

/** The estimated output as shown in the To field. Empty without a quote. */
export function outputText(quote: SwapQuoteState, to: SupportedAsset | undefined): string {
  if (quote.status !== 'ready' || !to) return '';
  // Cut, never rounded up, and short enough for the field.
  const [integer = '0', fraction = ''] = formatUnits(
    BigInt(quote.data.amountOut),
    to.decimals,
  ).split('.');
  const shown = fraction.slice(0, 6).replace(/0+$/, '');
  return shown ? `${integer}.${shown}` : integer;
}

export function quoteStateText(quote: SwapQuoteState, hasAmount: boolean): string {
  switch (quote.status) {
    case 'idle':
      return hasAmount
        ? 'Select both tokens and connect a Sepolia wallet to get a quote.'
        : 'Enter an amount to get a quote.';
    case 'loading':
      return 'Getting a quote…';
    case 'error':
      return quote.message;
    case 'ready':
      return quote.expired
        ? 'This quote expired. Refresh it before you swap.'
        : 'Live quote from Uniswap. It expires in 30 seconds.';
  }
}

export function quoteBadge(quote: SwapQuoteState): string {
  switch (quote.status) {
    case 'idle':
      return 'No quote';
    case 'loading':
      return 'Loading';
    case 'error':
      return 'Unavailable';
    case 'ready':
      return quote.expired ? 'Expired' : 'Live quote';
  }
}
