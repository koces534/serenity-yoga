import request from 'supertest';
import { describe, test, beforeAll, expect } from '@jest/globals';
import { app } from '../index.js';
import { resetDb, seedMinimal } from './helpers.js';

describe('API routes', () => {
  let data;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await resetDb();
    data = await seedMinimal();
  });

  test('GET /api/courses returns array of courses', async () => {
    const res = await request(app).get('/api/courses');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.courses)).toBe(true);
    expect(res.body.courses.some(c => c.title === 'Test Course')).toBe(true);
  });

  test('GET /api/courses/:id returns course with sessions', async () => {
    const res = await request(app).get('/api/courses/' + data.course._id);
    expect(res.status).toBe(200);
    expect(res.body.course._id).toBe(data.course._id);
    expect(Array.isArray(res.body.sessions)).toBe(true);
    expect(res.body.sessions.length).toBe(2);
  });

  test('GET /api/courses/nonexistent returns 404', async () => {
    const res = await request(app).get('/api/courses/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
  });
});
