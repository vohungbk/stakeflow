import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { loadEnv } from './config/env.js';

if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

const env = loadEnv();
const app = await NestFactory.create(AppModule);

app.enableCors({ origin: env.CORS_ORIGIN });
app.enableShutdownHooks();

await app.listen(env.PORT);
