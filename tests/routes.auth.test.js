import request from 'supertest';
import { describe, test, beforeAll, expect } from '@jest/globals';
import { app } from '../index.js';
import { resetDb, seedMinimal } from './helpers.js';

describe('Authentication routes', () => {
  let data, agent;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await resetDb();
    data = await seedMinimal();
    agent = request.agent(app); // persists cookies across requests
  });

  test('POST /register creates account and redirects', async () => {
    const res = await request(app).post('/register').send({
      name: 'New User', email: 'newuser@test.local', password: 'password123', confirmPassword: 'password123',
    });
    expect([200, 302]).toContain(res.status);
  });

  test('POST /register rejects short password', async () => {
    const res = await request(app).post('/register').send({
      name: 'New User', email: 'short@test.local', password: 'short', confirmPassword: 'short',
    });
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/8 characters/i);
  });

  test('POST /register rejects mismatched passwords', async () => {
    const res = await request(app).post('/register').send({
      name: 'New User', email: 'mismatch@test.local', password: 'password123', confirmPassword: 'different',
    });
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/do not match/i);
  });

  test('POST /login with valid credentials redirects', async () => {
    const res = await agent.post('/login').send({ email: 'student@test.local', password: 'password123' });
    expect([302]).toContain(res.status);
  });

  test('POST /login with wrong password shows error', async () => {
    const res = await request(app).post('/login').send({ email: 'student@test.local', password: 'wrongpassword' });
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/Invalid email or password/i);
  });

  test('GET /my-bookings redirects to login when not authenticated', async () => {
    const res = await request(app).get('/my-bookings');
    expect(res.status).toBe(302);
    expect(res.headers.location).toMatch(/login/);
  });

  test('GET /organiser redirects to login when not authenticated', async () => {
    const res = await request(app).get('/organiser');
    expect(res.status).toBe(302);
  });
});
