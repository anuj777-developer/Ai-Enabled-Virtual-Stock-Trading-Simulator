import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { getAchievements, getGamificationProfile, getWeeklyLeaderboard } from '../controllers/gamificationController';

const router = Router();

router.get('/profile', authMiddleware, getGamificationProfile);
router.get('/achievements', authMiddleware, getAchievements);
router.get('/leaderboard/weekly', authMiddleware, getWeeklyLeaderboard);

export default router;
