import base from '@stakeflow/config/eslint/base';
import { defineConfig, globalIgnores } from 'eslint/config';

// Hardhat output and generated ABIs.
export default defineConfig(
  globalIgnores(['artifacts/**', 'cache/**', 'ignition/deployments/**', 'src/generated/**']),
  base,
);
