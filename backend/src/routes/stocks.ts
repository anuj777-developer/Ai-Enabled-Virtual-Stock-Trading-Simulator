import { Router } from 'express';
import { clearManualPrice, getHistorical, getMarketOverview, getPopular, getQuote, getTopGainers, searchStocks, setManualPrice } from '../controllers/stockController';
import { authMiddleware } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { manualPriceSchema } from '../utils/validators';

const router = Router();

router.get('/quote/:symbol', authMiddleware, getQuote);
router.post('/manual-price', authMiddleware, validateBody(manualPriceSchema), setManualPrice);
router.delete('/manual-price/:symbol', authMiddleware, clearManualPrice);
router.get('/historical/:symbol', authMiddleware, getHistorical);
router.get('/search', authMiddleware, searchStocks);
router.get('/market-overview', authMiddleware, getMarketOverview);
router.get('/top-gainers', authMiddleware, getTopGainers);
router.get('/popular', authMiddleware, getPopular);

export default router;
