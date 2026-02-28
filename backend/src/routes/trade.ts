import { Router } from 'express';
import { buyStock, exportTradeHistoryCsv, getTradeHistory, sellStock } from '../controllers/tradeController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.post('/buy', authMiddleware, buyStock);
router.post('/sell', authMiddleware, sellStock);
router.get('/history', authMiddleware, getTradeHistory);
router.get('/history/export', authMiddleware, exportTradeHistoryCsv);

export default router;
