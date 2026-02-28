import { Router } from 'express';
import { getLeaderboard } from '../controllers/leaderboardController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.get('/', authMiddleware, getLeaderboard);

export default router;
