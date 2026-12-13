import type { Metadata } from 'next';
import { APP_NAME } from '@/lib/constants';

export const HOME_TITLE = `${APP_NAME} – DeFi Staking, Portfolio & Token Swapping`;

export const SITE_DESCRIPTION =
  'Explore StakeFlow, a non-custodial DeFi app on Ethereum Sepolia: staking and rewards, portfolio tracking, token swaps and transaction history. Test tokens only.';

interface PageSeo {
  /** Gets the "| StakeFlow" suffix. Leave it out on the home page. */
  title?: string;
  description: string;
  path: `/${string}`;
  /** False for pages that show nothing useful without a wallet or an owner account. */
  index: boolean;
}

/**
 * Metadata of one page. Next.js replaces the parent `openGraph` and `twitter` objects instead of
 * merging them, so each page states them in full, including the image from `opengraph-image.tsx`.
 */
export function pageMetadata({ title, description, path, index }: PageSeo): Metadata {
  const fullTitle = title ? `${title} | ${APP_NAME}` : HOME_TITLE;
  const image = {
    url: '/opengraph-image',
    width: 1200,
    height: 630,
    alt: `${APP_NAME}: staking, portfolio and swaps on Ethereum Sepolia`,
  };

  return {
    title: title ?? { absolute: HOME_TITLE },
    description,
    ...(index ? { alternates: { canonical: path } } : { robots: { index: false, follow: true } }),
    openGraph: {
      type: 'website',
      siteName: APP_NAME,
      title: fullTitle,
      description,
      url: path,
      images: [image],
    },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images: [image] },
  };
}
