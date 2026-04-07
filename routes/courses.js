// routes/courses.js
import { Router } from 'express';
import { CourseModel } from '../models/courseModel.js';
import { SessionModel } from '../models/sessionModel.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try { res.json({ courses: await CourseModel.list() }); } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const course = await CourseModel.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    const sessions = await SessionModel.listByCourse(course._id);
    res.json({ course, sessions });
  } catch (err) { next(err); }
});

export default router;


