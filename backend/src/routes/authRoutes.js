import { Router } from 'express';
import {
  getAuthConfig,
  checkAccount,
  register,
  login,
  googleAuth,
  getMe,
  updateMe,
  setPassword,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/config', getAuthConfig);
router.post('/check', checkAccount);
router.post('/register', register);
router.post('/login', login);
router.post('/google', googleAuth);
router.get('/me', requireAuth, getMe);
router.patch('/me', requireAuth, updateMe);
router.post('/password', requireAuth, setPassword);

export default router;
