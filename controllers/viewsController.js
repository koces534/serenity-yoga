import { CourseModel } from '../models/courseModel.js';
import { SessionModel } from '../models/sessionModel.js';
import { BookingModel } from '../models/bookingModel.js';
import { bookCourseForUser, bookSessionForUser } from '../services/bookingService.js';

const fmtDate = (iso) => iso ? new Date(iso).toLocaleString('en-GB', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
const fmtDateOnly = (iso) => iso ? new Date(iso).toLocaleDateString('en-GB', { year: 'numeric', month: 'short', day: 'numeric' }) : '';

export const homePage = async (req, res, next) => {
  try {
    const courses = await CourseModel.list();
    const cards = await Promise.all(courses.map(async (c) => {
      const sessions = await SessionModel.listByCourse(c._id);
      return {
        id: c._id, title: c.title, level: c.level, type: c.type,
        typeLabel: c.type === 'WEEKLY_BLOCK' ? 'Weekly Block' : 'Weekend Workshop',
        allowDropIn: c.allowDropIn,
        startDate: fmtDateOnly(c.startDate), endDate: fmtDateOnly(c.endDate),
        nextSession: sessions[0] ? fmtDate(sessions[0].startDateTime) : 'TBA',
        sessionsCount: sessions.length, description: c.description,
        price: c.price || 'Contact us', location: c.location || 'Studio',
        instructorName: c.instructorName || '',
      };
    }));
    res.render('home', { title: 'Yoga & Mindfulness Studio', courses: cards });
  } catch (err) { next(err); }
};

export const coursesListPage = async (req, res, next) => {
  try {
    const { level, type, dropin, q, page = '1', pageSize = '9' } = req.query;
    const filter = {};
    if (level) filter.level = level;
    if (type) filter.type = type;
    if (dropin === 'yes') filter.allowDropIn = true;
    if (dropin === 'no') filter.allowDropIn = false;

    let courses = await CourseModel.list(filter);
    const needle = (q || '').trim().toLowerCase();
    if (needle) courses = courses.filter(c => c.title?.toLowerCase().includes(needle) || c.description?.toLowerCase().includes(needle));

    const p = Math.max(1, parseInt(page) || 1);
    const ps = Math.max(1, parseInt(pageSize) || 9);
    const total = courses.length;
    const totalPages = Math.max(1, Math.ceil(total / ps));
    const pageItems = courses.slice((p - 1) * ps, p * ps);

    const cards = await Promise.all(pageItems.map(async (c) => {
      const sessions = await SessionModel.listByCourse(c._id);
      return {
        id: c._id, title: c.title, level: c.level, type: c.type,
        typeLabel: c.type === 'WEEKLY_BLOCK' ? 'Weekly Block' : 'Weekend Workshop',
        levelLabel: c.level.charAt(0).toUpperCase() + c.level.slice(1),
        allowDropIn: c.allowDropIn,
        startDate: fmtDateOnly(c.startDate), endDate: fmtDateOnly(c.endDate),
        nextSession: sessions[0] ? fmtDate(sessions[0].startDateTime) : 'TBA',
        sessionsCount: sessions.length, description: c.description,
        price: c.price || 'Contact us', location: c.location || 'Studio',
      };
    }));

    const buildLink = (pg) => {
      const params = new URLSearchParams({ ...req.query, page: pg, pageSize: ps });
      return '/courses?' + params.toString();
    };

    res.render('courses', {
      title: 'All Courses', courses: cards,
      filters: { level, type, dropin, q, isLevel: !!level, isType: !!type },
      pagination: { page: p, totalPages, total, hasPrev: p > 1, hasNext: p < totalPages, prevLink: buildLink(p - 1), nextLink: buildLink(p + 1) },
      filterActive: !!(level || type || dropin || q),
    });
  } catch (err) { next(err); }
};

export const courseDetailPage = async (req, res, next) => {
  try {
    const course = await CourseModel.findById(req.params.id);
    if (!course) return res.status(404).render('error', { title: 'Not Found', message: 'Course not found.' });
    const sessions = await SessionModel.listByCourse(course._id);

    // Check if user already booked this course
    let alreadyBooked = false;
    if (req.user) {
      const bookings = await BookingModel.listByUser(req.user._id);
      alreadyBooked = bookings.some(b => b.courseId === course._id && b.status !== 'CANCELLED');
    }

    const rows = sessions.map((s) => ({
      id: s._id, start: fmtDate(s.startDateTime), end: fmtDate(s.endDateTime),
      capacity: s.capacity, booked: s.bookedCount ?? 0,
      remaining: Math.max(0, (s.capacity ?? 0) - (s.bookedCount ?? 0)),
      isFull: (s.bookedCount ?? 0) >= (s.capacity ?? 0),
      location: s.location || course.location || 'Studio',
    }));

    res.render('course', {
      title: course.title,
      course: {
        id: course._id, title: course.title, level: course.level, type: course.type,
        typeLabel: course.type === 'WEEKLY_BLOCK' ? 'Weekly Block' : 'Weekend Workshop',
        levelLabel: course.level.charAt(0).toUpperCase() + course.level.slice(1),
        allowDropIn: course.allowDropIn,
        startDate: fmtDateOnly(course.startDate), endDate: fmtDateOnly(course.endDate),
        description: course.description, price: course.price || 'Contact us',
        location: course.location || 'Studio', instructorName: course.instructorName || 'TBA',
        sessionsCount: rows.length,
      },
      sessions: rows, alreadyBooked,
    });
  } catch (err) { next(err); }
};

export const postBookCourse = async (req, res, next) => {
  try {
    const booking = await bookCourseForUser(req.user._id, req.params.id);
    res.redirect('/bookings/' + booking._id + '?status=' + booking.status);
  } catch (err) {
    res.status(400).render('error', { title: 'Booking Failed', message: err.message });
  }
};

export const postBookSession = async (req, res, next) => {
  try {
    const booking = await bookSessionForUser(req.user._id, req.params.id);
    res.redirect('/bookings/' + booking._id + '?status=' + booking.status);
  } catch (err) {
    const message = err.code === 'DROPIN_NOT_ALLOWED' ? 'Drop-ins are not allowed for this course.' : err.message;
    res.status(400).render('error', { title: 'Booking Failed', message });
  }
};

export const bookingConfirmationPage = async (req, res, next) => {
  try {
    const booking = await BookingModel.findById(req.params.bookingId);
    if (!booking) return res.status(404).render('error', { title: 'Not Found', message: 'Booking not found.' });
    if (booking.userId !== req.user._id) return res.status(403).render('error', { title: 'Access Denied', message: 'This is not your booking.' });
    const course = await CourseModel.findById(booking.courseId);
    res.render('booking_confirmation', {
      title: 'Booking Confirmed',
      booking: {
        id: booking._id, type: booking.type,
        status: req.query.status || booking.status,
        createdAt: fmtDate(booking.createdAt),
        isConfirmed: booking.status === 'CONFIRMED',
        isWaitlisted: booking.status === 'WAITLISTED',
      },
      courseTitle: course?.title || '',
    });
  } catch (err) { next(err); }
};

export const myBookingsPage = async (req, res, next) => {
  try {
    const bookings = await BookingModel.listByUser(req.user._id);
    const enriched = await Promise.all(bookings.map(async (b) => {
      const course = await CourseModel.findById(b.courseId);
      return {
        id: b._id, type: b.type, status: b.status,
        createdAt: fmtDate(b.createdAt),
        courseTitle: course?.title || 'Unknown',
        courseId: b.courseId,
        isConfirmed: b.status === 'CONFIRMED',
        isCancelled: b.status === 'CANCELLED',
        isWaitlisted: b.status === 'WAITLISTED',
      };
    }));
    res.render('my_bookings', { title: 'My Bookings', bookings: enriched });
  } catch (err) { next(err); }
};
