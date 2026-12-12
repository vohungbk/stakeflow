import deployment from '@stakeflow/contracts/deployments/11155111.json' with { type: 'json' };
import { createSupportedAssetRegistry } from '@stakeflow/shared';

const registry = createSupportedAssetRegistry({
  stakingToken: deployment.contracts.stakingToken.address,
  rewardToken: deployment.contracts.rewardToken.address,
});

/** Enabled assets of a chain. Empty for a chain that history does not support. */
export function historyAssets(chainId: number) {
  return registry.filter((asset) => asset.chainId === chainId && asset.enabled);
}
