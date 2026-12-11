// Read-only checks before a deployment. This script sends no transaction.
import { existsSync } from 'node:fs';
import hre, { network } from 'hardhat';
import { encodeDeployData, formatEther, getAddress, parseEther, type Abi, type Hex } from 'viem';
import {
  checkSepoliaSecrets,
  loadParameters,
  LOCAL_CHAIN_ID,
  run,
  SEPOLIA_CHAIN_ID,
} from './deployment-config.ts';

// MockERC20.MAX_MINT_PER_CALL
const MAX_MINT_PER_CALL = parseEther('1000');
// Upper estimates for each funding transaction.
const GAS_PER_MINT = 75_000n;
const GAS_APPROVE_AND_FUND = 200_000n;
const GAS_SAFETY_FACTOR = 2n;

await run(async () => {
  if (process.env.HARDHAT_IGNITION_CONFIRM_DEPLOYMENT !== undefined) {
    throw new Error('Unset HARDHAT_IGNITION_CONFIRM_DEPLOYMENT. It skips the deploy confirmation.');
  }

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
  const [wallet] = await viem.getWalletClients();
  if (!wallet) throw new Error('No deployer account.');
  const deployer = getAddress(wallet.account.address);
  const owner = parameters.owner ?? deployer;

  const { rewardRate, rewardBudget } = parameters;
  if (rewardBudget < rewardRate) {
    throw new Error('rewardBudget is below one second of rewards.');
  }
  const mintCalls = (rewardBudget + MAX_MINT_PER_CALL - 1n) / MAX_MINT_PER_CALL;

  // Gas estimates. The token addresses are placeholders: the constructor only compares them.
  const token = await hre.artifacts.readArtifact('MockERC20');
  const staking = await hre.artifacts.readArtifact('StakeFlowStaking');
  const placeholderA = '0x0000000000000000000000000000000000000001';
  const placeholderB = '0x0000000000000000000000000000000000000002';
  const deployments = [
    encodeDeployData({
      abi: token.abi as Abi,
      bytecode: token.bytecode as Hex,
      args: ['StakeFlow Test Stake', 'sfSTK'],
    }),
    encodeDeployData({
      abi: token.abi as Abi,
      bytecode: token.bytecode as Hex,
      args: ['StakeFlow Test Reward', 'sfRWD'],
    }),
    encodeDeployData({
      abi: staking.abi as Abi,
      bytecode: staking.bytecode as Hex,
      args: [placeholderA, placeholderB, rewardRate, owner],
    }),
  ];
  let gas = mintCalls * GAS_PER_MINT + GAS_APPROVE_AND_FUND;
  for (const data of deployments) {
    gas += await publicClient.estimateGas({ account: deployer, data });
  }
  const required = gas * (await publicClient.getGasPrice()) * GAS_SAFETY_FACTOR;
  const balance = await publicClient.getBalance({ address: deployer });
  const resumes = existsSync(new URL(`../ignition/deployments/chain-${chainId}/`, import.meta.url));

  console.log(`Network:       ${networkName} (${chainId})`);
  console.log(`Parameters:    ${parameters.file}`);
  console.log(`Deployer:      ${deployer}`);
  console.log(`Owner:         ${owner}`);
  console.log(`Reward rate:   ${formatEther(rewardRate)} per second (${rewardRate} wei)`);
  console.log(`Reward budget: ${formatEther(rewardBudget)} (${mintCalls} mint calls)`);
  console.log(`Budget lasts:  ${rewardBudget / rewardRate} seconds of staked time`);
  console.log(`Balance:       ${formatEther(balance)} ETH`);
  console.log(`Needed:        ${formatEther(required)} ETH (estimate with margin)`);
  if (resumes && chainId === SEPOLIA_CHAIN_ID) {
    console.log('Note: a deployment record exists. Ignition resumes it.');
  }

  if (owner !== deployer) {
    throw new Error('Owner differs from the deployer. The funding script needs the owner key.');
  }
  if (balance < required) throw new Error('The deployer balance is too low.');
  console.log('Preflight passed. No transaction was sent.');
});
