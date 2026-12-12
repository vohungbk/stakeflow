import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { ENV } from './modules/config/config.module.js';
import type { Env } from './modules/config/env.js';

// Must run before the application reads the environment.
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

const app = await NestFactory.create<NestExpressApplication>(AppModule);
const env = app.get<Env>(ENV);

app.disable('x-powered-by');
app.set('trust proxy', env.TRUST_PROXY_HOPS);
app.enableCors({ origin: env.CORS_ORIGIN ?? 'http://localhost:3000' });
app.enableShutdownHooks();

await app.listen(env.PORT);
