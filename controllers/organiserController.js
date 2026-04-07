import { CourseModel } from '../models/courseModel.js';
import { SessionModel } from '../models/sessionModel.js';
import { UserModel } from '../models/userModel.js';
import { BookingModel } from '../models/bookingModel.js';
import bcrypt from 'bcrypt';

const fmtDate = (iso) => iso ? new Date(iso).toLocaleString('en-GB', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
const fmtDateOnly = (iso) => iso ? new Date(iso).toLocaleDateString('en-GB', { year: 'numeric', month: 'short', day: 'numeric' }) : '';

// ── DASHBOARD ──────────────────────────────────────────────
export const dashboard = async (req, res, next) => {
  try {
    const courses = await CourseModel.list();
    const users = await UserModel.list();
    const students = users.filter(u => u.role === 'student').length;
    const organisers = users.filter(u => u.role === 'organiser').length;
    res.render('organiser/dashboard', {
      title: 'Organiser Dashboard',
      stats: { courses: courses.length, students, organisers },
    });
  } catch (err) { next(err); }
};

// ── COURSES ────────────────────────────────────────────────
export const listCourses = async (req, res, next) => {
  try {
    const courses = await CourseModel.list();
    const enriched = await Promise.all(courses.map(async (c) => {
      const sessions = await SessionModel.listByCourse(c._id);
      return { ...c, sessionsCount: sessions.length, startDate: fmtDateOnly(c.startDate), endDate: fmtDateOnly(c.endDate) };
    }));
    res.render('organiser/courses', { title: 'Manage Courses', courses: enriched, success: req.query.success });
  } catch (err) { next(err); }
};

export const getAddCourse = (req, res) => {
  res.render('organiser/course_form', { title: 'Add Course', course: {}, action: '/organiser/courses', errors: null });
};

export const postAddCourse = async (req, res, next) => {
  try {
    const { title, level, type, allowDropIn, startDate, endDate, description, price, location, instructorName } = req.body;
    const errors = [];
    if (!title) errors.push('Title is required.');
    if (!level) errors.push('Level is required.');
    if (!type) errors.push('Type is required.');
    if (!startDate) errors.push('Start date is required.');
    if (errors.length) {
      return res.render('organiser/course_form', {
        title: 'Add Course',
        course: {
          ...req.body,
          levelBeginner: level === 'beginner',
          levelIntermediate: level === 'intermediate',
          levelAdvanced: level === 'advanced',
          typeWeekly: type === 'WEEKLY_BLOCK',
          typeWeekend: type === 'WEEKEND_WORKSHOP',
        },
        action: '/organiser/courses',
        errors,
      });
    }
    await CourseModel.create({ title, level, type, allowDropIn: allowDropIn === 'on', startDate, endDate, description, price, location, instructorName });
    res.redirect('/organiser/courses?success=Course added successfully.');
  } catch (err) { next(err); }
};

export const getEditCourse = async (req, res, next) => {
  try {
    const course = await CourseModel.findById(req.params.id);
    if (!course) return res.status(404).render('error', { title: 'Not Found', message: 'Course not found.' });
    res.render('organiser/course_form', {
      title: 'Edit Course',
      course: {
        ...course,
        levelBeginner: course.level === 'beginner',
        levelIntermediate: course.level === 'intermediate',
        levelAdvanced: course.level === 'advanced',
        typeWeekly: course.type === 'WEEKLY_BLOCK',
        typeWeekend: course.type === 'WEEKEND_WORKSHOP',
      },
      action: '/organiser/courses/' + course._id,
      errors: null,
    });
  } catch (err) { next(err); }
};

export const postEditCourse = async (req, res, next) => {
  try {
    const { title, level, type, allowDropIn, startDate, endDate, description, price, location, instructorName } = req.body;
    const errors = [];
    if (!title) errors.push('Title is required.');
    if (!level) errors.push('Level is required.');
    if (!type) errors.push('Type is required.');
    if (errors.length) {
      const course = await CourseModel.findById(req.params.id);
      const merged = { ...course, ...req.body, allowDropIn: allowDropIn === 'on' };
      return res.render('organiser/course_form', {
        title: 'Edit Course',
        course: {
          ...merged,
          levelBeginner: merged.level === 'beginner',
          levelIntermediate: merged.level === 'intermediate',
          levelAdvanced: merged.level === 'advanced',
          typeWeekly: merged.type === 'WEEKLY_BLOCK',
          typeWeekend: merged.type === 'WEEKEND_WORKSHOP',
        },
        action: '/organiser/courses/' + req.params.id,
        errors,
      });
    }
    await CourseModel.update(req.params.id, { title, level, type, allowDropIn: allowDropIn === 'on', startDate, endDate, description, price, location, instructorName });
    res.redirect('/organiser/courses?success=Course updated successfully.');
  } catch (err) { next(err); }
};

export const deleteCourse = async (req, res, next) => {
  try {
    await SessionModel.deleteByCourse(req.params.id);
    await CourseModel.delete(req.params.id);
    res.redirect('/organiser/courses?success=Course deleted.');
  } catch (err) { next(err); }
};

// ── SESSIONS ───────────────────────────────────────────────
export const listSessions = async (req, res, next) => {
  try {
    const course = await CourseModel.findById(req.params.courseId);
    if (!course) return res.status(404).render('error', { title: 'Not Found', message: 'Course not found.' });
    const sessions = await SessionModel.listByCourse(course._id);
    const rows = sessions.map(s => ({
      ...s,
      start: fmtDate(s.startDateTime), end: fmtDate(s.endDateTime),
      remaining: Math.max(0, (s.capacity ?? 0) - (s.bookedCount ?? 0)),
    }));
    res.render('organiser/sessions', { title: 'Sessions — ' + course.title, course, sessions: rows, success: req.query.success });
  } catch (err) { next(err); }
};

export const getAddSession = async (req, res, next) => {
  try {
    const course = await CourseModel.findById(req.params.courseId);
    if (!course) return res.status(404).render('error', { title: 'Not Found', message: 'Course not found.' });
    res.render('organiser/session_form', { title: 'Add Session', course, session: {}, action: '/organiser/courses/' + course._id + '/sessions', errors: null });
  } catch (err) { next(err); }
};

export const postAddSession = async (req, res, next) => {
  try {
    const course = await CourseModel.findById(req.params.courseId);
    if (!course) return res.status(404).render('error', { title: 'Not Found', message: 'Course not found.' });
    const { startDateTime, endDateTime, capacity, location } = req.body;
    const errors = [];
    if (!startDateTime) errors.push('Start date/time is required.');
    if (!endDateTime) errors.push('End date/time is required.');
    if (!capacity || isNaN(capacity)) errors.push('Valid capacity is required.');
    if (errors.length) return res.render('organiser/session_form', { title: 'Add Session', course, session: req.body, action: '/organiser/courses/' + course._id + '/sessions', errors });

    await SessionModel.create({ courseId: course._id, startDateTime, endDateTime, capacity: parseInt(capacity), bookedCount: 0, location });
    res.redirect('/organiser/courses/' + course._id + '/sessions?success=Session added.');
  } catch (err) { next(err); }
};

export const getEditSession = async (req, res, next) => {
  try {
    const session = await SessionModel.findById(req.params.sessionId);
    const course = await CourseModel.findById(session?.courseId);
    if (!session || !course) return res.status(404).render('error', { title: 'Not Found', message: 'Session not found.' });
    const toLocal = (iso) => iso ? iso.slice(0, 16) : '';
    res.render('organiser/session_form', {
      title: 'Edit Session', course,
      session: { ...session, startDateTime: toLocal(session.startDateTime), endDateTime: toLocal(session.endDateTime) },
      action: '/organiser/sessions/' + session._id, errors: null,
    });
  } catch (err) { next(err); }
};

export const postEditSession = async (req, res, next) => {
  try {
    const session = await SessionModel.findById(req.params.sessionId);
    if (!session) return res.status(404).render('error', { title: 'Not Found', message: 'Session not found.' });
    const { startDateTime, endDateTime, capacity, location } = req.body;
    await SessionModel.update(req.params.sessionId, { startDateTime, endDateTime, capacity: parseInt(capacity), location });
    res.redirect('/organiser/courses/' + session.courseId + '/sessions?success=Session updated.');
  } catch (err) { next(err); }
};

export const deleteSession = async (req, res, next) => {
  try {
    const session = await SessionModel.findById(req.params.sessionId);
    if (!session) return res.status(404).render('error', { title: 'Not Found', message: 'Session not found.' });
    await SessionModel.delete(req.params.sessionId);
    res.redirect('/organiser/courses/' + session.courseId + '/sessions?success=Session deleted.');
  } catch (err) { next(err); }
};

// ── CLASS LIST ─────────────────────────────────────────────
export const classListPage = async (req, res, next) => {
  try {
    const session = await SessionModel.findById(req.params.sessionId);
    if (!session) return res.status(404).render('error', { title: 'Not Found', message: 'Session not found.' });
    const course = await CourseModel.findById(session.courseId);
    const bookings = await BookingModel.listBySession(session._id);
    const participants = await Promise.all(bookings.map(async (b) => {
      const user = await UserModel.findById(b.userId);
      return { name: user?.name || 'Unknown', email: user?.email || '', bookingId: b._id, status: b.status };
    }));
    res.render('organiser/class_list', {
      title: 'Class List',
      course: { title: course?.title || '' },
      session: { start: fmtDate(session.startDateTime), end: fmtDate(session.endDateTime), location: session.location || course?.location || 'Studio' },
      participants,
      count: participants.length,
    });
  } catch (err) { next(err); }
};

// ── USER MANAGEMENT ────────────────────────────────────────
export const listUsers = async (req, res, next) => {
  try {
    const users = await UserModel.list();
    const enriched = users.map(u => ({ ...u, passwordHash: undefined, isOrganiser: u.role === 'organiser', isStudent: u.role === 'student' }));
    res.render('organiser/users', { title: 'Manage Users', users: enriched, success: req.query.success });
  } catch (err) { next(err); }
};

export const getAddOrganiser = (req, res) => {
  res.render('organiser/organiser_form', { title: 'Add Organiser', errors: null, values: {} });
};

export const postAddOrganiser = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const errors = [];
    if (!name) errors.push('Name is required.');
    if (!email) errors.push('Email is required.');
    if (!password || password.length < 8) errors.push('Password must be at least 8 characters.');
    if (errors.length) return res.render('organiser/organiser_form', { title: 'Add Organiser', errors, values: req.body });

    const existing = await UserModel.findByEmail(email.trim().toLowerCase());
    if (existing) return res.render('organiser/organiser_form', { title: 'Add Organiser', errors: ['Email already in use.'], values: req.body });

    const passwordHash = await bcrypt.hash(password, 12);
    await UserModel.create({ name: name.trim(), email: email.trim().toLowerCase(), passwordHash, role: 'organiser' });
    res.redirect('/organiser/users?success=Organiser added.');
  } catch (err) { next(err); }
};

export const deleteUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id) return res.redirect('/organiser/users?success=Cannot delete yourself.');
    await UserModel.delete(req.params.id);
    res.redirect('/organiser/users?success=User removed.');
  } catch (err) { next(err); }
};