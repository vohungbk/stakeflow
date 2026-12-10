import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ENV } from './modules/config/config.module.js';
import type { Env } from './modules/config/env.js';

// Must run before the application reads the environment.
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

const app = await NestFactory.create(AppModule);
const env = app.get<Env>(ENV);

app.enableCors({ origin: env.CORS_ORIGIN });
app.enableShutdownHooks();

await app.listen(env.PORT);
