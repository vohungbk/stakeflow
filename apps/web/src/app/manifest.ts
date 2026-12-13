import type { MetadataRoute } from 'next';
import { APP_NAME } from '@/lib/constants';
import { SITE_DESCRIPTION } from '@/lib/seo';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_NAME,
    short_name: APP_NAME,
    description: SITE_DESCRIPTION,
    start_url: '/dashboard',
    // The site stays in the browser, where the wallet extension is.
    display: 'browser',
    background_color: '#101827',
    theme_color: '#101827',
    icons: [192, 512].map((size) => ({
      src: `/icons/android-chrome-${size}x${size}.png`,
      sizes: `${size}x${size}`,
      type: 'image/png',
    })),
  };
}
