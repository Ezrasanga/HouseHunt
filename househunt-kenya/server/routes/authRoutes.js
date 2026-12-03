import express from 'express';
import * as authController from '../controllers/authController.js';
import { authenticate } from '../middleware/authenticate.js';
import { createRateLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();
const loginLimiter = createRateLimiter({
	limitEnv: 'LOGIN_RATE_LIMIT',
	defaultLimit: 10,
	message: 'Too many login attempts. Please try again later.',
	field: 'email',
});
const registrationLimiter = createRateLimiter({
	limitEnv: 'REGISTER_RATE_LIMIT',
	defaultLimit: 5,
	message: 'Too many registration attempts. Please try again later.',
	field: 'email',
});
const passwordResetLimiter = createRateLimiter({
	limitEnv: 'PASSWORD_RESET_RATE_LIMIT',
	defaultLimit: 5,
	message: 'Too many password reset attempts. Please try again later.',
	field: 'email',
});

router.post('/login', loginLimiter, authController.login);
router.post('/register', registrationLimiter, authController.register);
router.post('/logout', authenticate, authController.logout);
router.post('/password-reset/request', passwordResetLimiter, authController.requestPasswordResetLink);
router.post('/password-reset/complete', passwordResetLimiter, authController.completePasswordReset);
router.get('/profile', authenticate, authController.profile);

export default router;
