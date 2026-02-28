import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { getIndicators } from '../controllers/indicatorsController';

const router = Router();

router.get('/:symbol', authMiddleware, getIndicators);

export default router;
