import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { getPortfolioAnalytics } from '../controllers/analyticsController';

const router = Router();

router.get('/portfolio', authMiddleware, getPortfolioAnalytics);

export default router;
