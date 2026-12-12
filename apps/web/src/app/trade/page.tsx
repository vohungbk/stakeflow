import type { Metadata } from 'next';
import { TradeSwap } from '@/features/swap/trade-swap';

export const metadata: Metadata = { title: 'Trade' };

export default function TradePage() {
  return <TradeSwap />;
}
