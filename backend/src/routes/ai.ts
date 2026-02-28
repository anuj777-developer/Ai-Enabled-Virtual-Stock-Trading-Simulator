import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { getDailySummary, getDiversificationSuggestions, getPricePrediction, getTradeRiskAnalysis } from '../controllers/aiController';

const router = Router();

router.get('/prediction/:symbol', authMiddleware, getPricePrediction);
router.post('/risk-analysis', authMiddleware, getTradeRiskAnalysis);
router.get('/diversification', authMiddleware, getDiversificationSuggestions);
router.get('/daily-summary', authMiddleware, getDailySummary);

export default router;
