import express from 'express';
import * as paymentController from '../controllers/paymentController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();
const stkPushLimiter = createRateLimiter({
  limitEnv: 'STK_PUSH_RATE_LIMIT',
  defaultLimit: 5,
  message: 'Too many payment attempts. Please try again later.',
  field: 'payment',
});
const stkQueryLimiter = createRateLimiter({
  limitEnv: 'STK_QUERY_RATE_LIMIT',
  defaultLimit: 300,
  message: 'Too many payment status checks. Please try again later.',
  field: 'payment',
});

router.get('/fees', paymentController.getPropertyPaymentFees);
router.get('/unlocks', requireAuth, paymentController.listUnlockedPropertyIds);
router.post('/property', requireAuth, paymentController.createPropertyPayment);
router.get('/property/:propertyId', requireAuth, paymentController.getPropertyPayment);
router.get('/property-payments/:paymentId', requireAuth, paymentController.getPropertyPaymentById);
router.post('/property-payments/:paymentId/stk-push', requireAuth, stkPushLimiter, paymentController.initiateStkPush);
router.post('/property-payments/:paymentId/stk-query', requireAuth, stkQueryLimiter, paymentController.queryStkPushStatus);

// Public MPESA callback endpoint - not authenticated
router.post('/mpesa/callback', paymentController.mpesaCallback);

export default router;
