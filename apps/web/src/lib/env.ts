/** Public browser configuration. NEXT_PUBLIC_ values are fixed at build time and visible to users. */
function optionalHttpUrl(name: string, value: string | undefined): string | undefined {
  const url = value?.trim();
  if (!url) return undefined;

  if (!URL.canParse(url) || !['http:', 'https:'].includes(new URL(url).protocol)) {
    // The value is not printed, because an RPC URL can contain a key.
    throw new Error(`${name} must be an http or https URL.`);
  }

  return url;
}

export const env = {
  /** Public origin of this web app, for canonical URLs, the sitemap and social previews. */
  siteUrl: (
    optionalHttpUrl('NEXT_PUBLIC_SITE_URL', process.env.NEXT_PUBLIC_SITE_URL) ??
    'https://stakeflow-dapp.vercel.app'
  ).replace(/\/+$/, ''),
  /** Base URL of the StakeFlow API. */
  apiUrl: (
    optionalHttpUrl('NEXT_PUBLIC_API_URL', process.env.NEXT_PUBLIC_API_URL) ??
    'http://localhost:3001'
  ).replace(/\/+$/, ''),
  /** Unset means the public RPC from the Viem chain definition. Use it for development only. */
  sepoliaRpcUrl: optionalHttpUrl(
    'NEXT_PUBLIC_SEPOLIA_RPC_URL',
    process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL,
  ),
};
