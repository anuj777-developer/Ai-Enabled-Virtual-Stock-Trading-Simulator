import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { cancelAdvancedOrder, getAdvancedOrders, placeAdvancedOrder } from '../controllers/advancedTradingController';

const router = Router();

router.post('/orders', authMiddleware, placeAdvancedOrder);
router.get('/orders', authMiddleware, getAdvancedOrders);
router.delete('/orders/:orderId', authMiddleware, cancelAdvancedOrder);

export default router;
