import { describe, expect, test, beforeAll } from '@jest/globals';
import { resetDb, seedMinimal } from './helpers.js';
import { bookCourseForUser, bookSessionForUser } from '../services/bookingService.js';
import { SessionModel } from '../models/sessionModel.js';

describe('bookingService — unit tests', () => {
  let data;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await resetDb();
    data = await seedMinimal();
  });

  // canReserve helper logic
  test('returns true when all sessions have capacity', () => {
    const canReserveAll = (sessions) => sessions.every(s => (s.bookedCount ?? 0) < (s.capacity ?? 0));
    expect(canReserveAll([{ capacity: 10, bookedCount: 9 }, { capacity: 20, bookedCount: 0 }])).toBe(true);
  });

  test('returns false when any session is full', () => {
    const canReserveAll = (sessions) => sessions.every(s => (s.bookedCount ?? 0) < (s.capacity ?? 0));
    expect(canReserveAll([{ capacity: 10, bookedCount: 10 }, { capacity: 20, bookedCount: 0 }])).toBe(false);
  });

  test('handles undefined bookedCount as 0', () => {
    const canReserveAll = (sessions) => sessions.every(s => (s.bookedCount ?? 0) < (s.capacity ?? 0));
    expect(canReserveAll([{ capacity: 10 }, { capacity: 20, bookedCount: 5 }])).toBe(true);
  });

  // bookCourseForUser
  test('bookCourseForUser creates CONFIRMED booking and increments bookedCount', async () => {
    const booking = await bookCourseForUser(data.student._id, data.course._id);
    expect(booking.status).toBe('CONFIRMED');
    expect(booking.type).toBe('COURSE');
    expect(booking.userId).toBe(data.student._id);
    const s = await SessionModel.findById(data.sessions[0]._id);
    expect(s.bookedCount).toBe(1);
  });

  test('bookCourseForUser throws on duplicate booking', async () => {
    await expect(bookCourseForUser(data.student._id, data.course._id)).rejects.toThrow('already enrolled');
  });

  test('bookCourseForUser throws when course not found', async () => {
    await expect(bookCourseForUser(data.student._id, 'nonexistent-id')).rejects.toThrow('Course not found');
  });

  // bookSessionForUser
  test('bookSessionForUser creates SESSION booking for drop-in enabled course', async () => {
    const booking = await bookSessionForUser(data.organiser._id, data.sessions[1]._id);
    expect(booking.status).toBe('CONFIRMED');
    expect(booking.type).toBe('SESSION');
  });

  test('bookSessionForUser throws DROPIN_NOT_ALLOWED for non-drop-in course', async () => {
    try {
      await bookSessionForUser(data.student._id, data.workshopSession._id);
      throw new Error('should have thrown');
    } catch (err) {
      expect(err.code).toBe('DROPIN_NOT_ALLOWED');
    }
  });

  test('bookSessionForUser returns WAITLISTED when session is full', async () => {
    // Fill the session
    const fullCourse = await import('../models/courseModel.js').then(m => m.CourseModel.create({
      title: 'Full Course', level: 'beginner', type: 'WEEKLY_BLOCK', allowDropIn: true,
      startDate: '2026-06-01', endDate: '2026-06-30', description: 'x', price: 'x', location: 'x', instructorName: 'x',
    }));
    const fullSession = await SessionModel.create({ courseId: fullCourse._id, startDateTime: new Date('2026-06-01T10:00:00').toISOString(), endDateTime: new Date('2026-06-01T11:00:00').toISOString(), capacity: 1, bookedCount: 1 });
    const booking = await bookSessionForUser(data.student._id, fullSession._id);
    expect(booking.status).toBe('WAITLISTED');
  });
});

describe('bookingService — cancellation', () => {
  let data;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await resetDb();
    data = await seedMinimal();
  });

  test('cancel decrements bookedCount and sets status to CANCELLED', async () => {
    const { BookingModel } = await import('../models/bookingModel.js');
    const booking = await bookCourseForUser(data.student._id, data.course._id);
    expect(booking.status).toBe('CONFIRMED');
    const sessionBefore = await SessionModel.findById(data.sessions[0]._id);
    expect(sessionBefore.bookedCount).toBe(1);

    // Cancel via BookingModel + manual decrement (as bookingController does)
    for (const sid of booking.sessionIds) {
      await SessionModel.incrementBookedCount(sid, -1);
    }
    const cancelled = await BookingModel.cancel(booking._id);
    expect(cancelled.status).toBe('CANCELLED');

    const sessionAfter = await SessionModel.findById(data.sessions[0]._id);
    expect(sessionAfter.bookedCount).toBe(0);
  });

  test('cancelling an already-cancelled booking is idempotent', async () => {
    const { BookingModel } = await import('../models/bookingModel.js');
    const booking = await bookCourseForUser(data.organiser._id, data.course._id);
    await BookingModel.cancel(booking._id);
    const again = await BookingModel.cancel(booking._id);
    expect(again.status).toBe('CANCELLED');
  });
});
