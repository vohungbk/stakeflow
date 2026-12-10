import nextPlugin from '@next/eslint-plugin-next';
import { defineConfig } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import base from './base.js';

export default defineConfig(
  base,
  nextPlugin.configs['core-web-vitals'],
  reactHooks.configs.flat.recommended,
);
