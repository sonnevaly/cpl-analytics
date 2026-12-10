import { existsSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

// Local dev: read the repo-root .env (DATABASE_URL etc.).
// In production the variables come from the server's environment instead, so it's optional.
const rootEnv = new URL('../../.env', import.meta.url);
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // CORS: only our own web app may call this API from a browser.
  app.enableCors({
    origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000',
    methods: ['GET'],
  });

  const port = Number(process.env.API_PORT ?? 4000);
  // 127.0.0.1 = only reachable from this machine (not from the network).
  await app.listen(port, '127.0.0.1');
  console.log(`API listening on http://127.0.0.1:${port}`);
}
await bootstrap();
