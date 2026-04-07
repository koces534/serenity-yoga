import request from 'supertest';
import { describe, test, beforeAll, expect } from '@jest/globals';
import { app } from '../index.js';
import { resetDb } from './helpers.js';

describe('Health & 404', () => {
  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await resetDb();
  });

  test('GET /health returns { ok: true }', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  test('GET /no-such-route returns 404 with error page', async () => {
    const res = await request(app).get('/no-such-route-xyz');
    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toMatch(/html/);
    expect(res.text).toMatch(/not found/i);
  });
});
