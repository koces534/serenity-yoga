import { Router } from 'express';
import { getLogin, postLogin, getRegister, postRegister, postLogout } from '../controllers/authController.js';

const router = Router();

router.get('/login', getLogin);
router.post('/login', postLogin);
router.get('/register', getRegister);
router.post('/register', postRegister);
router.post('/logout', postLogout);

export default router;
