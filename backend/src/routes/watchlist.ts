import { Router } from 'express';
import { addToWatchlist, getWatchlist, removeFromWatchlist, updateWatchlistAlert } from '../controllers/watchlistController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.get('/', authMiddleware, getWatchlist);
router.post('/add', authMiddleware, addToWatchlist);
router.patch('/:symbol/alert', authMiddleware, updateWatchlistAlert);
router.delete('/:symbol', authMiddleware, removeFromWatchlist);

export default router;
