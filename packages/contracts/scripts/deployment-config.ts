// Shared by preflight and funding: parameter loading and secret-safe error output.
import { readFile } from 'node:fs/promises';
import hre from 'hardhat';
import { getAddress, isAddress, zeroAddress, type Address } from 'viem';

export const SEPOLIA_CHAIN_ID = 11155111;
export const LOCAL_CHAIN_ID = 31337;

const secrets = new Set<string>();

export function redact(text: string): string {
  let safe = text;
  for (const secret of secrets) safe = safe.replaceAll(secret, '[redacted]');
  // RPC URLs often carry an API key in the path.
  return safe.replace(/(https?|wss?):\/\/[^\s"']+/g, '[redacted url]');
}

export async function run(main: () => Promise<void>): Promise<void> {
  try {
    await main();
  } catch (error) {
    // Print only the message. The full error object can hold the RPC URL.
    const { shortMessage, message } = error as { shortMessage?: string; message?: string };
    console.error(redact(shortMessage ?? message ?? 'Unknown error'));
    process.exitCode = 1;
  }
}

async function readSecret(name: string, read: () => Promise<string>): Promise<string> {
  let value: string;
  try {
    value = await read();
  } catch {
    throw new Error(
      `${name} is missing or invalid. Set it with "hardhat keystore set ${name}" or export it.`,
    );
  }
  if (!value.trim()) throw new Error(`${name} is empty.`);
  secrets.add(value);
  return value;
}

/** Checks the Sepolia secrets. Values are never printed. */
export async function checkSepoliaSecrets(): Promise<void> {
  const { sepolia } = hre.config.networks;
  if (sepolia?.type !== 'http' || !Array.isArray(sepolia.accounts)) {
    throw new Error('The sepolia network is not configured in hardhat.config.ts.');
  }
  await readSecret('SEPOLIA_RPC_URL', () => sepolia.url.getUrl());

  const account = sepolia.accounts[0];
  if (!account) throw new Error('The sepolia network has no deployer account.');
  const key = await readSecret('SEPOLIA_DEPLOYER_PRIVATE_KEY', () => account.getHexString());
  secrets.add(key.replace(/^0x/, ''));
  if (!/^0x[0-9a-fA-F]{64}$/.test(key)) {
    throw new Error('SEPOLIA_DEPLOYER_PRIVATE_KEY must be 32 bytes of hex.');
  }

  const { apiKey } = hre.config.verify.etherscan;
  await readSecret('ETHERSCAN_API_KEY', () => apiKey.get());
}

export type Parameters = {
  file: string;
  rewardRate: bigint;
  rewardBudget: bigint;
  owner: Address | undefined;
};

function amount(value: unknown, name: string): bigint {
  if (typeof value !== 'string' || !/^[1-9][0-9]*n$/.test(value)) {
    throw new Error(`${name} must be a positive integer in wei with an n suffix.`);
  }
  return BigInt(value.slice(0, -1));
}

export async function loadParameters(chainId: number): Promise<Parameters> {
  const sepolia = chainId === SEPOLIA_CHAIN_ID;
  const file = `ignition/parameters/${sepolia ? 'sepolia' : 'local'}.json`;
  let text: string;
  try {
    text = await readFile(new URL(`../${file}`, import.meta.url), 'utf8');
  } catch {
    throw new Error(
      `${file} not found. Copy ignition/parameters/sepolia.example.json after D1, D2 and D5 are approved.`,
    );
  }
  const json = JSON.parse(text) as {
    StakeFlowModule?: { rewardRate?: unknown; owner?: unknown };
    StakeFlowFunding?: { rewardBudget?: unknown };
  };

  const owner = json.StakeFlowModule?.owner;
  if (owner === undefined && sepolia) throw new Error(`${file}: owner is required.`);
  if (
    owner !== undefined &&
    (typeof owner !== 'string' || !isAddress(owner) || owner === zeroAddress)
  ) {
    throw new Error(`${file}: owner must be a non-zero address with a valid checksum.`);
  }

  const rewardRate = amount(json.StakeFlowModule?.rewardRate, `${file}: rewardRate`);
  // The same upper bound as the contract constructor.
  if (rewardRate > 2n ** 128n - 1n) throw new Error(`${file}: rewardRate is above uint128.`);

  return {
    file,
    rewardRate,
    rewardBudget: amount(json.StakeFlowFunding?.rewardBudget, `${file}: rewardBudget`),
    owner: owner === undefined ? undefined : getAddress(owner),
  };
}
