import { Router } from 'express';
import {
  register, login, refresh, logout, me, updateMe,
  otpRequest, otpVerify, passwordForgot, passwordReset,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { loginLimiter, registerLimiter, otpRequestLimiter, otpVerifyLimiter, refreshLimiter, passwordResetLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.post('/register', registerLimiter, register);
router.post('/login', loginLimiter, login);
router.post('/refresh', refreshLimiter, refresh);
router.post('/logout', requireAuth, logout);
router.get('/me', requireAuth, me);
router.patch('/me', requireAuth, updateMe);

router.post('/otp/request', otpRequestLimiter, otpRequest);
router.post('/otp/verify', otpVerifyLimiter, otpVerify);

router.post('/password/forgot', passwordResetLimiter, passwordForgot);
router.post('/password/reset', passwordResetLimiter, passwordReset);

export default router;
