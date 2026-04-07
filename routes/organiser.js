import { Router } from 'express';
import { requireOrganiser } from '../middlewares/auth.js';
import {
  dashboard, listCourses, getAddCourse, postAddCourse, getEditCourse, postEditCourse, deleteCourse,
  listSessions, getAddSession, postAddSession, getEditSession, postEditSession, deleteSession,
  classListPage, listUsers, getAddOrganiser, postAddOrganiser, deleteUser,
} from '../controllers/organiserController.js';

const router = Router();
router.use(requireOrganiser);

router.get('/', dashboard);
router.get('/courses', listCourses);
router.get('/courses/add', getAddCourse);
router.post('/courses', postAddCourse);
router.get('/courses/:id/edit', getEditCourse);
router.post('/courses/:id', postEditCourse);
router.post('/courses/:id/delete', deleteCourse);
router.get('/courses/:courseId/sessions', listSessions);
router.get('/courses/:courseId/sessions/add', getAddSession);
router.post('/courses/:courseId/sessions', postAddSession);
router.get('/sessions/:sessionId/edit', getEditSession);
router.post('/sessions/:sessionId', postEditSession);
router.post('/sessions/:sessionId/delete', deleteSession);
router.get('/sessions/:sessionId/classlist', classListPage);
router.get('/users', listUsers);
router.get('/users/add-organiser', getAddOrganiser);
router.post('/users/add-organiser', postAddOrganiser);
router.post('/users/:id/delete', deleteUser);

export default router;
