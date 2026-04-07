// services/bookingService.js
import { CourseModel } from '../models/courseModel.js';
import { SessionModel } from '../models/sessionModel.js';
import { BookingModel } from '../models/bookingModel.js';

const canReserveAll = (sessions) =>
  sessions.every((s) => (s.bookedCount ?? 0) < (s.capacity ?? 0));

export async function bookCourseForUser(userId, courseId) {
  const course = await CourseModel.findById(courseId);
  if (!course) throw new Error('Course not found');
  const sessions = await SessionModel.listByCourse(courseId);
  if (sessions.length === 0) throw new Error('This course has no sessions yet.');

  // Check for duplicate booking
  const existing = await BookingModel.listByUser(userId);
  if (existing.some(b => b.courseId === courseId && b.status !== 'CANCELLED')) {
    throw new Error('You are already enrolled in this course.');
  }

  let status = 'CONFIRMED';
  if (!canReserveAll(sessions)) {
    status = 'WAITLISTED';
  } else {
    for (const s of sessions) await SessionModel.incrementBookedCount(s._id, 1);
  }

  return BookingModel.create({ userId, courseId, type: 'COURSE', sessionIds: sessions.map(s => s._id), status });
}

export async function bookSessionForUser(userId, sessionId) {
  const session = await SessionModel.findById(sessionId);
  if (!session) throw new Error('Session not found');
  const course = await CourseModel.findById(session.courseId);
  if (!course) throw new Error('Course not found');

  if (!course.allowDropIn) {
    const err = new Error('Drop-in bookings are not allowed for this course.');
    err.code = 'DROPIN_NOT_ALLOWED';
    throw err;
  }

  let status = 'CONFIRMED';
  if ((session.bookedCount ?? 0) >= (session.capacity ?? 0)) {
    status = 'WAITLISTED';
  } else {
    await SessionModel.incrementBookedCount(session._id, 1);
  }

  return BookingModel.create({ userId, courseId: course._id, type: 'SESSION', sessionIds: [session._id], status });
}
