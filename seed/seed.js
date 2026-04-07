import { initDb, usersDb, coursesDb, sessionsDb, bookingsDb } from '../models/_db.js';
import { UserModel } from '../models/userModel.js';
import { CourseModel } from '../models/courseModel.js';
import { SessionModel } from '../models/sessionModel.js';
import bcrypt from 'bcrypt';

await initDb();

// Clear all
await Promise.all([
  usersDb.remove({}, { multi: true }),
  coursesDb.remove({}, { multi: true }),
  sessionsDb.remove({}, { multi: true }),
  bookingsDb.remove({}, { multi: true }),
]);

console.log('Seeding database...');

// Users
const hash = async (p) => bcrypt.hash(p, 12);

const organiser = await UserModel.create({ name: 'Admin Organiser', email: 'admin@yoga.com', passwordHash: await hash('password123'), role: 'organiser' });
const student1  = await UserModel.create({ name: 'Alice Smith',     email: 'alice@example.com', passwordHash: await hash('password123'), role: 'student' });
const student2  = await UserModel.create({ name: 'Bob Jones',       email: 'bob@example.com',   passwordHash: await hash('password123'), role: 'student' });

// Courses
const beginnerBlock = await CourseModel.create({
  title: 'Beginner Yoga Block', level: 'beginner', type: 'WEEKLY_BLOCK', allowDropIn: true,
  startDate: '2026-04-07', endDate: '2026-06-23',
  description: 'A gentle introduction to yoga postures, breathing techniques and relaxation. Perfect for complete beginners.',
  price: '£120 for the block / £15 drop-in', location: 'Main Studio', instructorName: 'Sarah Green',
});

const workshopCourse = await CourseModel.create({
  title: 'Spring Mindfulness Weekend', level: 'intermediate', type: 'WEEKEND_WORKSHOP', allowDropIn: false,
  startDate: '2026-05-09', endDate: '2026-05-10',
  description: 'An immersive two-day workshop exploring mindfulness meditation, breathwork and restorative yoga.',
  price: '£185 for the weekend', location: 'Retreat Room', instructorName: 'James Lowe',
});

const advancedBlock = await CourseModel.create({
  title: 'Advanced Vinyasa Flow', level: 'advanced', type: 'WEEKLY_BLOCK', allowDropIn: false,
  startDate: '2026-04-14', endDate: '2026-07-07',
  description: 'A dynamic, flowing sequence linking breath and movement. Strong foundational experience required.',
  price: '£140 for the block', location: 'Main Studio', instructorName: 'Maya Patel',
});

// Sessions for beginner block (12 weekly sessions)
const beginnerSessions = [];
for (let i = 0; i < 12; i++) {
  const date = new Date('2026-04-07T18:00:00');
  date.setDate(date.getDate() + i * 7);
  const end = new Date(date); end.setMinutes(end.getMinutes() + 75);
  const s = await SessionModel.create({ courseId: beginnerBlock._id, startDateTime: date.toISOString(), endDateTime: end.toISOString(), capacity: 16, bookedCount: 0, location: 'Main Studio' });
  beginnerSessions.push(s);
}

// Sessions for workshop (5 sessions over weekend)
const workshopTimes = [
  ['2026-05-09T09:30:00', '2026-05-09T11:30:00'],
  ['2026-05-09T14:00:00', '2026-05-09T16:00:00'],
  ['2026-05-09T17:00:00', '2026-05-09T18:00:00'],
  ['2026-05-10T09:30:00', '2026-05-10T12:00:00'],
  ['2026-05-10T14:00:00', '2026-05-10T16:30:00'],
];
const workshopSessions = [];
for (const [start, end] of workshopTimes) {
  const s = await SessionModel.create({ courseId: workshopCourse._id, startDateTime: new Date(start).toISOString(), endDateTime: new Date(end).toISOString(), capacity: 20, bookedCount: 0, location: 'Retreat Room' });
  workshopSessions.push(s);
}

// Sessions for advanced block (12 weekly)
for (let i = 0; i < 12; i++) {
  const date = new Date('2026-04-14T19:00:00');
  date.setDate(date.getDate() + i * 7);
  const end = new Date(date); end.setMinutes(end.getMinutes() + 90);
  await SessionModel.create({ courseId: advancedBlock._id, startDateTime: date.toISOString(), endDateTime: end.toISOString(), capacity: 12, bookedCount: 0, location: 'Main Studio' });
}

console.log('✅ Seed complete!');
console.log('');
console.log('Login credentials:');
console.log('  Organiser: admin@yoga.com       / password123');
console.log('  Student:   alice@example.com    / password123');
console.log('  Student:   bob@example.com      / password123');
