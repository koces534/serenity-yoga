import request from 'supertest';
import { describe, test, beforeAll, expect } from '@jest/globals';
import { app } from '../index.js';
import { resetDb, seedMinimal } from './helpers.js';

describe('SSR public routes', () => {
  let data;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await resetDb();
    data = await seedMinimal();
  });

  test('GET / renders home page with Upcoming Courses heading', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/html/);
    expect(res.text).toMatch(/Upcoming Courses|Serenity Yoga/i);
  });

  test('GET /courses renders course list and shows Test Course', async () => {
    const res = await request(app).get('/courses');
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/Test Course/);
  });

  test('GET /courses?level=beginner filters correctly', async () => {
    const res = await request(app).get('/courses?level=beginner');
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/Test Course/);
  });

  test('GET /courses/:id renders course detail with session table', async () => {
    const res = await request(app).get('/courses/' + data.course._id);
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/Test Course/);
    expect(res.text).toMatch(/Session Schedule/i);
  });

  test('GET /courses/nonexistent returns 404', async () => {
    const res = await request(app).get('/courses/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.text).toMatch(/not found/i);
  });

  test('GET /login renders login form', async () => {
    const res = await request(app).get('/login');
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/Sign In|email/i);
  });

  test('GET /register renders register form', async () => {
    const res = await request(app).get('/register');
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/Create|Register/i);
  });

  test('POST /courses/:id/book redirects to login when not authenticated', async () => {
    const res = await request(app).post('/courses/' + data.course._id + '/book');
    expect(res.status).toBe(302);
    expect(res.headers.location).toMatch(/login/);
  });

  test('POST /sessions/:id/book redirects to login when not authenticated', async () => {
    const res = await request(app).post('/sessions/' + data.sessions[0]._id + '/book');
    expect(res.status).toBe(302);
    expect(res.headers.location).toMatch(/login/);
  });
});
