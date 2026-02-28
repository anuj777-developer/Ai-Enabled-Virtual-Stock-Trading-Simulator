import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { getOnboardingStatus, sendOnboardingOtp, testOnboardingProviders, verifyOnboardingOtp } from '../controllers/onboardingController';

const router = Router();

router.get('/status', authMiddleware, getOnboardingStatus);
router.post('/test-providers', authMiddleware, testOnboardingProviders);
router.post('/send-otp', authMiddleware, sendOnboardingOtp);
router.post('/verify-otp', authMiddleware, verifyOnboardingOtp);

export default router;
