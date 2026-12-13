import type { MetadataRoute } from 'next';
import { env } from '@/lib/env';

// Nothing is disallowed: a crawler must be able to read a page to see its `noindex`.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: `${env.siteUrl}/sitemap.xml`,
  };
}
