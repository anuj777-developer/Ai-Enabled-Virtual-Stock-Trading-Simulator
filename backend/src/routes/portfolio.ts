import { Router } from 'express';
import { getPortfolio, getPortfolioHistory, getPortfolioSummary } from '../controllers/portfolioController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.get('/', authMiddleware, getPortfolio);
router.get('/history', authMiddleware, getPortfolioHistory);
router.get('/summary', authMiddleware, getPortfolioSummary);

export default router;
