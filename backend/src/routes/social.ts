import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import {
  copyTrade,
  followTrader,
  getDiscoverTraders,
  getPublicPortfolio,
  getSentiment,
  setPublicPortfolio,
  unfollowTrader,
  voteSentiment
} from '../controllers/socialController';

const router = Router();

router.get('/discover', authMiddleware, getDiscoverTraders);
router.post('/follow/:traderId', authMiddleware, followTrader);
router.delete('/follow/:traderId', authMiddleware, unfollowTrader);
router.patch('/public-portfolio', authMiddleware, setPublicPortfolio);
router.get('/public/:userId', authMiddleware, getPublicPortfolio);
router.post('/copy-trade', authMiddleware, copyTrade);
router.get('/sentiment/:symbol', authMiddleware, getSentiment);
router.post('/sentiment/:symbol', authMiddleware, voteSentiment);

export default router;
