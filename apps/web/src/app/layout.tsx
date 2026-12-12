import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { TooltipProvider } from '@/components/ui/tooltip';
import { WalletProvider } from '@/features/wallet/wallet-provider';
import { APP_NAME } from '@/lib/constants';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

const description =
  'Non-custodial staking, portfolio and token swaps on the Ethereum Sepolia testnet. Test tokens only.';

// On Vercel, Next.js resolves the image URL against the production domain.
export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s | ${APP_NAME}` },
  description,
  applicationName: APP_NAME,
  openGraph: { type: 'website', siteName: APP_NAME, title: APP_NAME, description },
  twitter: { card: 'summary_large_image', title: APP_NAME, description },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`dark ${inter.variable}`}>
      <body>
        <WalletProvider>
          <TooltipProvider>
            <AppShell>{children}</AppShell>
          </TooltipProvider>
        </WalletProvider>
      </body>
    </html>
  );
}
