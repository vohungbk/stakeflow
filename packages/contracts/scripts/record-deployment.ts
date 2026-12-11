// Copies the public addresses, deployment blocks and transaction hashes from the Ignition records
// to deployments/<chainId>.json.
import { readFile, writeFile } from 'node:fs/promises';
import { network } from 'hardhat';

const { viem } = await network.create();
const chainId = await (await viem.getPublicClient()).getChainId();

const root = new URL('../', import.meta.url);
const records = new URL(`ignition/deployments/chain-${chainId}/`, root);

const addresses = JSON.parse(
  await readFile(new URL('deployed_addresses.json', records), 'utf8'),
) as Record<string, string>;

const journal = (await readFile(new URL('journal.jsonl', records), 'utf8'))
  .split('\n')
  .filter(Boolean)
  .map(
    (line) =>
      JSON.parse(line) as {
        type?: string;
        futureId?: string;
        hash?: string;
        receipt?: { blockNumber: number };
      },
  );

function record(futureId: string) {
  const address = addresses[futureId];
  const confirmed = journal.find(
    (entry) => entry.type === 'TRANSACTION_CONFIRM' && entry.futureId === futureId,
  );
  if (!address || !confirmed?.receipt || !confirmed.hash) {
    throw new Error(`No confirmed deployment for ${futureId}`);
  }
  return {
    address,
    deploymentBlock: confirmed.receipt.blockNumber,
    transactionHash: confirmed.hash,
  };
}

const deployment = {
  chainId,
  contracts: {
    stakingToken: record('StakeFlowModule#StakingToken'),
    rewardToken: record('StakeFlowModule#RewardToken'),
    staking: record('StakeFlowModule#StakeFlowStaking'),
  },
};

await writeFile(
  new URL(`deployments/${chainId}.json`, root),
  `${JSON.stringify(deployment, null, 2)}\n`,
);
console.log(`Wrote deployments/${chainId}.json`);
for (const [name, contract] of Object.entries(deployment.contracts)) {
  console.log(`${name}: ${contract.address} (tx ${contract.transactionHash})`);
}
