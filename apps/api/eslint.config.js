import base from '@stakeflow/config/eslint/base';
import { defineConfig, globalIgnores } from 'eslint/config';

// The Prisma client is generated code.
export default defineConfig(globalIgnores(['src/generated/**']), base);
