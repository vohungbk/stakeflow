import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { TooltipProvider } from '@/components/ui/tooltip';
import { WalletProvider } from '@/features/wallet/wallet-provider';
import { APP_NAME } from '@/lib/constants';
import { env } from '@/lib/env';
import { HOME_TITLE, SITE_DESCRIPTION } from '@/lib/seo';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

// The defaults for routes without their own metadata, such as the not-found page.
export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: HOME_TITLE, template: `%s | ${APP_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: APP_NAME,
  // Proves ownership of the site to Google Search Console. The token is public.
  verification: { google: 'VX8xRil6Iu3A-KvUm2Sy2fW6dVBM9ghRnxD98AxwHS4' },
  openGraph: {
    type: 'website',
    siteName: APP_NAME,
    title: HOME_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: { card: 'summary_large_image', title: HOME_TITLE, description: SITE_DESCRIPTION },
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
