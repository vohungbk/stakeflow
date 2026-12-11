// Initial reward funding: mint, approve, fundRewards.
// Without CONFIRM_FUNDING=<chainId> it only prints the plan and sends nothing.
import { readFile } from 'node:fs/promises';
import hre, { network } from 'hardhat';
import { formatEther, getAddress, type Address, type Hash } from 'viem';
import { mockErc20Abi, stakeFlowStakingAbi } from '../src/generated/abis.ts';
import {
  checkSepoliaSecrets,
  loadParameters,
  LOCAL_CHAIN_ID,
  run,
  SEPOLIA_CHAIN_ID,
} from './deployment-config.ts';

await run(async () => {
  // Before network.create, which fails on missing secrets with a less helpful message.
  if (hre.globalOptions.network === 'sepolia') await checkSepoliaSecrets();
  const { viem, networkName } = await network.create();
  const publicClient = await viem.getPublicClient();

  const chainId = await publicClient.getChainId();
  const expected = networkName === 'sepolia' ? SEPOLIA_CHAIN_ID : LOCAL_CHAIN_ID;
  if (chainId !== expected) {
    throw new Error(`Wrong chain: ${networkName} reports ${chainId}, expected ${expected}.`);
  }

  const parameters = await loadParameters(chainId);
  const { contracts } = JSON.parse(
    await readFile(new URL(`../deployments/${chainId}.json`, import.meta.url), 'utf8'),
  ) as { contracts: { rewardToken: { address: Address }; staking: { address: Address } } };

  const staking = { address: contracts.staking.address, abi: stakeFlowStakingAbi } as const;
  const token = { address: contracts.rewardToken.address, abi: mockErc20Abi } as const;

  const [wallet] = await viem.getWalletClients();
  if (!wallet) throw new Error('No signer account.');
  const signer = getAddress(wallet.account.address);

  const read = publicClient.readContract;
  if (getAddress(await read({ ...staking, functionName: 'owner' })) !== signer) {
    throw new Error('The signer is not the contract owner.');
  }
  if (
    getAddress(await read({ ...staking, functionName: 'rewardToken' })) !==
    getAddress(token.address)
  ) {
    throw new Error('The reward token on chain differs from the deployment record.');
  }
  if ((await read({ ...staking, functionName: 'rewardRate' })) !== parameters.rewardRate) {
    throw new Error('rewardRate on chain differs from the parameters file.');
  }
  // fundRewards adds to the budget each time. Do not fund twice by accident.
  if ((await read({ ...staking, functionName: 'availableRewards' })) > 0n) {
    throw new Error(
      'The pool already has a reward budget. This script does the initial funding only.',
    );
  }

  const budget = parameters.rewardBudget;
  const maxMint = await read({ ...token, functionName: 'MAX_MINT_PER_CALL' });
  const held = await read({ ...token, functionName: 'balanceOf', args: [signer] });
  let missing = budget > held ? budget - held : 0n;

  console.log(`Network:  ${networkName} (${chainId})`);
  console.log(`Staking:  ${staking.address}`);
  console.log(`Owner:    ${signer}`);
  console.log(`Fund:     ${formatEther(budget)} reward tokens`);
  console.log(`To mint:  ${formatEther(missing)} (${(missing + maxMint - 1n) / maxMint} calls)`);

  if (process.env.CONFIRM_FUNDING !== String(chainId)) {
    console.log(`Dry run. No transaction was sent. Set CONFIRM_FUNDING=${chainId} to send.`);
    return;
  }

  async function confirm(label: string, hash: Hash): Promise<void> {
    console.log(`${label}: tx ${hash}`);
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    if (receipt.status !== 'success') throw new Error(`${label} reverted.`);
  }

  while (missing > 0n) {
    const value = missing < maxMint ? missing : maxMint;
    await confirm(
      'mint',
      await wallet.writeContract({ ...token, functionName: 'mint', args: [signer, value] }),
    );
    missing -= value;
  }
  await confirm(
    'approve',
    await wallet.writeContract({
      ...token,
      functionName: 'approve',
      args: [staking.address, budget],
    }),
  );
  await confirm(
    'fundRewards',
    await wallet.writeContract({ ...staking, functionName: 'fundRewards', args: [budget] }),
  );
  const available = await read({ ...staking, functionName: 'availableRewards' });
  console.log(`Available rewards: ${formatEther(available)}`);
});
