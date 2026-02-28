import { Request, Response } from 'express';
import { advancedOrderService } from '../services/modules/advancedOrderService';

export const placeAdvancedOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = String(req.user?._id || '');
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const order = await advancedOrderService.placeOrder({
      userId,
      symbol: String(req.body.symbol || '').toUpperCase(),
      side: req.body.side,
      orderType: req.body.orderType,
      quantity: Number(req.body.quantity || 0),
      limitPrice: req.body.limitPrice !== undefined ? Number(req.body.limitPrice) : undefined,
      stopPrice: req.body.stopPrice !== undefined ? Number(req.body.stopPrice) : undefined,
      trailPercent: req.body.trailPercent !== undefined ? Number(req.body.trailPercent) : undefined,
      partialClosePercent: req.body.partialClosePercent !== undefined ? Number(req.body.partialClosePercent) : undefined,
      maxSlippageBps: req.body.maxSlippageBps !== undefined ? Number(req.body.maxSlippageBps) : undefined,
      notes: req.body.notes
    });

    res.json({ success: true, message: 'Advanced order placed', data: order });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message || 'Unable to place advanced order' });
  }
};

export const getAdvancedOrders = async (req: Request, res: Response): Promise<void> => {
  const userId = String(req.user?._id || '');
  const status = String(req.query.status || '').trim();
  const rows = await advancedOrderService.getOrders(userId, status || undefined);
  res.json({ success: true, data: rows });
};

export const cancelAdvancedOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = String(req.user?._id || '');
    const order = await advancedOrderService.cancelOrder(userId, String(req.params.orderId));
    res.json({ success: true, message: 'Order cancelled', data: order });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message || 'Unable to cancel order' });
  }
};
