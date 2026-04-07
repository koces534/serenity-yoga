import request from 'supertest';
import { describe, test, beforeAll, expect } from '@jest/globals';
import { app } from '../index.js';
import { resetDb, seedMinimal } from './helpers.js';

describe('Organiser access control', () => {
  let data, organiserAgent, studentAgent;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await resetDb();
    data = await seedMinimal();

    organiserAgent = request.agent(app);
    await organiserAgent.post('/login').send({ email: 'organiser@test.local', password: 'password123' });

    studentAgent = request.agent(app);
    await studentAgent.post('/login').send({ email: 'student@test.local', password: 'password123' });
  });

  test('organiser can access dashboard', async () => {
    const res = await organiserAgent.get('/organiser');
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/Dashboard/i);
  });

  test('student is denied access to organiser dashboard', async () => {
    const res = await studentAgent.get('/organiser');
    expect([302, 403]).toContain(res.status);
  });

  test('organiser can view course list', async () => {
    const res = await organiserAgent.get('/organiser/courses');
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/Test Course/);
  });

  test('organiser can add a course', async () => {
    const res = await organiserAgent.post('/organiser/courses').send({
      title: 'New Test Course', level: 'intermediate', type: 'WEEKEND_WORKSHOP',
      startDate: '2026-07-01', endDate: '2026-07-02',
      description: 'A new course', price: '£50', location: 'Room B', instructorName: 'Test',
    });
    expect([302]).toContain(res.status);
  });

  test('organiser can view session list for a course', async () => {
    const res = await organiserAgent.get('/organiser/courses/' + data.course._id + '/sessions');
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/Sessions/i);
  });

  test('organiser can view class list for a session', async () => {
    const res = await organiserAgent.get('/organiser/sessions/' + data.sessions[0]._id + '/classlist');
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/Class List/i);
  });

  test('organiser can view user list', async () => {
    const res = await organiserAgent.get('/organiser/users');
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/Manage Users/i);
  });
});
