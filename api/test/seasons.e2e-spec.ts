// End-to-end test: boots the real app (in memory) against the local Postgres
// and calls the HTTP endpoints. Needs the database running: docker compose up -d
import { existsSync } from 'node:fs';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

const rootEnv = new URL('../../.env', import.meta.url);
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

const CPL_2025_26 = 11; // finished season: its table never changes

describe('Seasons API (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /seasons lists seasons, newest first', async () => {
    const res = await request(app.getHttpServer()).get('/seasons').expect(200);
    // CPL only: 2022, 2023/24, 2024/25, 2025/26, 2026/27
    expect(res.body.length).toBeGreaterThanOrEqual(5);
    expect(res.body.every((s: { competitionId: number }) => s.competitionId === 1)).toBe(true);
    expect(res.body[0].lastMatch >= res.body[1].lastMatch).toBe(true);
  });

  it('GET /seasons/11/standings matches the official final table', async () => {
    const res = await request(app.getHttpServer())
      .get(`/seasons/${CPL_2025_26}/standings`)
      .expect(200);
    const table = res.body as Array<{ position: number; shortName: string; points: number; played: number }>;
    expect(table).toHaveLength(11);
    // Official: PKR 66, PPC 56 (above AKT 56 on head-to-head), ..., Visakha 7th with 53 (bottom group)
    expect(table.slice(0, 3).map((r) => [r.position, r.shortName, r.points])).toEqual([
      [1, 'PKR', 66],
      [2, 'PPC', 56],
      [3, 'AKT', 56],
    ]);
    expect(table[6]).toMatchObject({ position: 7, shortName: 'VSK', points: 53, played: 28 });
    // Numbers must be real numbers, not strings (pg returns bigint as string)
    expect(typeof table[0]!.points).toBe('number');
  });

  it('GET /seasons/11/results is paginated, newest first, with dates as YYYY-MM-DD', async () => {
    const res = await request(app.getHttpServer())
      .get(`/seasons/${CPL_2025_26}/results?limit=5`)
      .expect(200);
    expect(res.body).toHaveLength(5);
    expect(res.body[0].date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(res.body[0].date >= res.body[4].date).toBe(true);
    expect(res.body[0].home).toHaveProperty('shortName');
    expect(res.body[0].home).toHaveProperty('nameKm');
  });

  it('caps limit at 100', async () => {
    const res = await request(app.getHttpServer())
      .get(`/seasons/${CPL_2025_26}/results?limit=100000`)
      .expect(200);
    expect(res.body).toHaveLength(100);
  });

  it('rejects a non-numeric id with 400', async () => {
    await request(app.getHttpServer()).get('/seasons/abc/standings').expect(400);
  });

  it('answers 404 for an unknown season', async () => {
    await request(app.getHttpServer()).get('/seasons/99999/standings').expect(404);
  });

  it('rejects SQL injection attempts in the id', async () => {
    await request(app.getHttpServer()).get('/seasons/1%20OR%201=1/standings').expect(400);
  });
});
