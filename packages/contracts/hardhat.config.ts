import hardhatToolboxViem from '@nomicfoundation/hardhat-toolbox-viem';
import { configVariable, defineConfig } from 'hardhat/config';

// Sepolia is the only deployment target. Do not add a mainnet network.
// configVariable reads an environment variable first, then the Hardhat keystore.
export default defineConfig({
  plugins: [hardhatToolboxViem],
  solidity: {
    version: '0.8.39',
    settings: {
      optimizer: { enabled: true, runs: 200 },
    },
  },
  test: {
    solidity: {
      // A fixed seed makes fuzz and invariant runs repeatable.
      fuzz: { runs: 1000, seed: '0x5ea1' },
      invariant: { runs: 256, depth: 100, failOnRevert: true },
    },
  },
  networks: {
    localhost: {
      type: 'http',
      chainType: 'l1',
      chainId: 31337,
      url: 'http://127.0.0.1:8545',
    },
    sepolia: {
      type: 'http',
      chainType: 'l1',
      chainId: 11155111,
      url: configVariable('SEPOLIA_RPC_URL'),
      accounts: [configVariable('SEPOLIA_DEPLOYER_PRIVATE_KEY')],
    },
  },
  // Etherscan only. Blockscout and Sourcify are enabled by default in Hardhat.
  verify: {
    etherscan: { apiKey: configVariable('ETHERSCAN_API_KEY') },
    blockscout: { enabled: false },
    sourcify: { enabled: false },
  },
});
