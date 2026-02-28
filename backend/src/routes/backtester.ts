import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { runBacktest } from '../controllers/backtesterController';

const router = Router();

router.post('/run', authMiddleware, runBacktest);

export default router;
