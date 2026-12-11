import { buildModule } from '@nomicfoundation/hardhat-ignition/modules';

// Reward token units per second for the whole pool (18 decimals). Demo value: 0.01 per second.
// Override with --parameters. The rate cannot change after deployment.
const DEFAULT_REWARD_RATE = 10n ** 16n;

export default buildModule('StakeFlowModule', (m) => {
  const rewardRate = m.getParameter('rewardRate', DEFAULT_REWARD_RATE);
  const owner = m.getParameter('owner', m.getAccount(0));

  const stakingToken = m.contract('MockERC20', ['StakeFlow Test Stake', 'sfSTK'], {
    id: 'StakingToken',
  });
  const rewardToken = m.contract('MockERC20', ['StakeFlow Test Reward', 'sfRWD'], {
    id: 'RewardToken',
  });
  const staking = m.contract('StakeFlowStaking', [stakingToken, rewardToken, rewardRate, owner]);

  return { stakingToken, rewardToken, staking };
});
