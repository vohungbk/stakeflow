import { buildModule } from '@nomicfoundation/hardhat-ignition/modules';

export default buildModule('StakeFlowModule', (m) => {
  // Reward token wei per second for the whole pool. It cannot change after deployment,
  // so there is no default. Pass it with --parameters, see ignition/parameters/.
  const rewardRate = m.getParameter('rewardRate');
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
