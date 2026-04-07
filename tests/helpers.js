import { initDb, usersDb, coursesDb, sessionsDb, bookingsDb } from '../models/_db.js';
import { UserModel } from '../models/userModel.js';
import { CourseModel } from '../models/courseModel.js';
import { SessionModel } from '../models/sessionModel.js';
import bcrypt from 'bcrypt';

export async function resetDb() {
  await initDb();
  await Promise.all([
    usersDb.remove({}, { multi: true }),
    coursesDb.remove({}, { multi: true }),
    sessionsDb.remove({}, { multi: true }),
    bookingsDb.remove({}, { multi: true }),
  ]);
}

export async function seedMinimal() {
  const passwordHash = await bcrypt.hash('password123', 1); // fast hash for tests
  const student = await UserModel.create({ name: 'Test Student', email: 'student@test.local', passwordHash, role: 'student' });
  const organiser = await UserModel.create({ name: 'Test Organiser', email: 'organiser@test.local', passwordHash, role: 'organiser' });

  const course = await CourseModel.create({
    title: 'Test Course', level: 'beginner', type: 'WEEKLY_BLOCK', allowDropIn: true,
    startDate: '2026-04-07', endDate: '2026-06-23',
    description: 'A test course.', price: '£10', location: 'Test Studio', instructorName: 'Test Instructor',
  });

  const s1 = await SessionModel.create({ courseId: course._id, startDateTime: new Date('2026-04-07T18:00:00').toISOString(), endDateTime: new Date('2026-04-07T19:15:00').toISOString(), capacity: 18, bookedCount: 0 });
  const s2 = await SessionModel.create({ courseId: course._id, startDateTime: new Date('2026-04-14T18:00:00').toISOString(), endDateTime: new Date('2026-04-14T19:15:00').toISOString(), capacity: 18, bookedCount: 0 });

  const workshopCourse = await CourseModel.create({
    title: 'Workshop Course', level: 'intermediate', type: 'WEEKEND_WORKSHOP', allowDropIn: false,
    startDate: '2026-05-09', endDate: '2026-05-10',
    description: 'A workshop.', price: '£50', location: 'Test Studio', instructorName: 'Test Instructor',
  });
  const ws1 = await SessionModel.create({ courseId: workshopCourse._id, startDateTime: new Date('2026-05-09T09:00:00').toISOString(), endDateTime: new Date('2026-05-09T11:00:00').toISOString(), capacity: 20, bookedCount: 0 });

  return { student, organiser, course, sessions: [s1, s2], workshopCourse, workshopSession: ws1 };
}
