import { sepolia } from 'viem/chains';
import { deployment } from '@/lib/contracts';
import { SEPOLIA_EXPLORER_URL } from '@/lib/explorer';
import type { wagmiConfig } from '@/lib/wagmi';
import { buildRegistry, type AssetInput, type SupportedAsset } from './registry-schema';

/**
 * Supported Assets Registry. The only source of what the portfolio treats as supported.
 *
 * - Native assets take their metadata from the Viem chain definition.
 * - Token addresses come only from the deployment record. Never add an address by hand.
 * - Token name, symbol and decimals below are configured here. They were checked on Sepolia
 *   against the contracts, and they are compared with the contracts again at runtime. A
 *   difference is reported and the registry value stays canonical.
 * - A logo is not set, because there is no verified source. The UI shows a text fallback.
 *
 * To support another chain: add it to the Wagmi config, then add its entries here.
 */
function entries(): AssetInput[] {
  const { nativeCurrency } = sepolia;
  const list: AssetInput[] = [
    {
      chainId: sepolia.id,
      type: 'native',
      contractAddress: null,
      symbol: nativeCurrency.symbol,
      name: nativeCurrency.name,
      displayName: nativeCurrency.name,
      decimals: nativeCurrency.decimals,
      enabled: true,
      order: 0,
    },
  ];

  if (deployment) {
    list.push(
      {
        chainId: sepolia.id,
        type: 'erc20',
        contractAddress: deployment.stakingToken,
        symbol: 'sfSTK',
        name: 'StakeFlow Test Stake',
        displayName: 'StakeFlow Stake',
        decimals: 18,
        enabled: true,
        order: 1,
        explorerUrl: `${SEPOLIA_EXPLORER_URL}/token/${deployment.stakingToken}`,
      },
      {
        chainId: sepolia.id,
        type: 'erc20',
        contractAddress: deployment.rewardToken,
        symbol: 'sfRWD',
        name: 'StakeFlow Test Reward',
        displayName: 'StakeFlow Reward',
        decimals: 18,
        enabled: true,
        order: 2,
        explorerUrl: `${SEPOLIA_EXPLORER_URL}/token/${deployment.rewardToken}`,
      },
    );
  }

  return list;
}

/** Validated at load. An invalid or duplicate entry throws, so a bad registry never runs. */
export const SUPPORTED_ASSET_REGISTRY: readonly SupportedAsset[] = buildRegistry(entries());

/** Chain IDs known to the Wagmi config. It widens when a chain is added there. */
export type ConfiguredChainId = (typeof wagmiConfig)['chains'][number]['id'];

/** Enabled assets of a chain, in display order. Empty for an unsupported chain. */
export function supportedAssets(chainId: number): readonly SupportedAsset[] {
  return SUPPORTED_ASSET_REGISTRY.filter((asset) => asset.chainId === chainId && asset.enabled);
}

export function isSupportedChain(chainId: number | undefined): chainId is ConfiguredChainId {
  return chainId !== undefined && supportedAssets(chainId).length > 0;
}

export function getSupportedAsset(id: string): SupportedAsset | undefined {
  return SUPPORTED_ASSET_REGISTRY.find((asset) => asset.id === id && asset.enabled);
}

/** Looks up a token by address. An address that is not registered is not supported. */
export function findSupportedToken(chainId: number, address: string): SupportedAsset | undefined {
  const lower = address.toLowerCase();
  return supportedAssets(chainId).find((asset) => asset.contractAddress?.toLowerCase() === lower);
}

/** Text for an icon when there is no verified logo. */
export function assetFallbackLabel(asset: { symbol: string }): string {
  return (
    asset.symbol
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 3)
      .toUpperCase() || '?'
  );
}
