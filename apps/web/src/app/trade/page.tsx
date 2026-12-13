import type { Metadata } from 'next';
import { TradeSwap } from '@/features/swap/trade-swap';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Swap Tokens',
  description:
    'Swap supported test tokens on Ethereum Sepolia through Uniswap, with a live quote and slippage control. You sign every transaction in your wallet.',
  path: '/trade',
  index: true,
});

export default function TradePage() {
  return <TradeSwap />;
}
