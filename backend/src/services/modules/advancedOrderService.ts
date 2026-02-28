import AdvancedOrder, { IAdvancedOrder } from '../../models/AdvancedOrder';
import { stockService } from '../stockService';
import { riskEngineService } from './riskEngineService';
import { tradeExecutionService } from './tradeExecutionService';
import { getSocket } from '../socketService';

export class AdvancedOrderService {
  async placeOrder(input: {
    userId: string;
    symbol: string;
    side: 'BUY' | 'SELL';
    orderType: 'MARKET' | 'LIMIT' | 'STOP_LOSS' | 'TRAILING_STOP';
    quantity: number;
    limitPrice?: number;
    stopPrice?: number;
    trailPercent?: number;
    partialClosePercent?: number;
    maxSlippageBps?: number;
    notes?: string;
  }) {
    const quote = await stockService.getQuote(input.symbol);
    const flags: string[] = [];

    if (input.orderType === 'LIMIT' && (!input.limitPrice || input.limitPrice <= 0)) {
      throw new Error('Limit price is required for LIMIT order');
    }

    if (input.orderType === 'STOP_LOSS' && (!input.stopPrice || input.stopPrice <= 0)) {
      throw new Error('Stop price is required for STOP_LOSS order');
    }

    if (input.orderType === 'TRAILING_STOP' && (!input.trailPercent || input.trailPercent <= 0)) {
      throw new Error('Trail percent is required for TRAILING_STOP order');
    }

    const risk = await riskEngineService.evaluateOrder({
      userId: input.userId,
      symbol: input.symbol,
      side: input.side,
      quantity: input.quantity,
      price: input.limitPrice || input.stopPrice || quote.price
    });

    if (!risk.allowed) {
      flags.push(...risk.flags);
    }

    const order = await AdvancedOrder.create({
      userId: input.userId,
      symbol: input.symbol.toUpperCase(),
      companyName: quote.companyName,
      side: input.side,
      orderType: input.orderType,
      quantity: input.quantity,
      remainingQuantity: input.quantity,
      limitPrice: input.limitPrice,
      stopPrice: input.stopPrice,
      trailPercent: input.trailPercent,
      trailPrice: input.trailPercent ? quote.price * (1 - input.trailPercent / 100) : undefined,
      peakPrice: input.trailPercent ? quote.price : undefined,
      partialClosePercent: input.partialClosePercent,
      maxSlippageBps: input.maxSlippageBps || 20,
      riskFlags: flags,
      notes: input.notes,
      status: flags.includes('INSUFFICIENT_BALANCE') ? 'REJECTED' : 'OPEN'
    });

    return order;
  }

  async getOrders(userId: string, status?: string) {
    const query: Record<string, unknown> = { userId };
    if (status) query.status = status;
    return AdvancedOrder.find(query).sort({ createdAt: -1 }).limit(200);
  }

  async cancelOrder(userId: string, orderId: string) {
    const order = await AdvancedOrder.findOne({ _id: orderId, userId });
    if (!order) throw new Error('Order not found');
    if (!['OPEN', 'TRIGGERED'].includes(order.status)) throw new Error('Order cannot be cancelled');

    order.status = 'CANCELLED';
    await order.save();
    return order;
  }

  async processOpenOrders() {
    const openOrders = await AdvancedOrder.find({ status: { $in: ['OPEN', 'TRIGGERED'] } }).sort({ createdAt: 1 }).limit(100);

    for (const order of openOrders) {
      try {
        await this.processOrder(order);
      } catch (error: any) {
        order.status = 'REJECTED';
        order.notes = error?.message || 'Order processing failed';
        await order.save();
      }
    }
  }

  private async processOrder(order: IAdvancedOrder) {
    if (['COMPLETED', 'CANCELLED', 'REJECTED', 'EXPIRED'].includes(order.status)) return;

    const quote = await stockService.getQuote(order.symbol);
    const trigger = this.shouldTrigger(order, quote.price);

    if (!trigger.triggered) {
      if (trigger.updatedTrail) {
        await order.save();
      }
      return;
    }

    const qty = this.resolveExecutionQty(order);
    if (qty <= 0) {
      order.status = 'REJECTED';
      order.notes = 'No executable quantity';
      await order.save();
      return;
    }

    order.status = 'TRIGGERED';
    order.triggeredAt = new Date();
    await order.save();

    const risk = await riskEngineService.evaluateOrder({
      userId: String(order.userId),
      symbol: order.symbol,
      side: order.side,
      quantity: qty,
      price: trigger.executionHintPrice || quote.price
    });

    if (!risk.allowed) {
      order.status = 'REJECTED';
      order.riskFlags = [...new Set([...(order.riskFlags || []), ...risk.flags])];
      await order.save();
      return;
    }

    const result = await tradeExecutionService.executeTrade({
      userId: String(order.userId),
      symbol: order.symbol,
      side: order.side,
      quantity: qty,
      orderType: order.orderType === 'MARKET' ? 'MARKET' : 'LIMIT',
      executionPrice: trigger.executionHintPrice || quote.price,
      maxSlippageBps: order.maxSlippageBps,
      metadata: {
        parentOrderId: String(order._id),
        triggerType: order.orderType,
        strategyTag: 'advanced-order'
      }
    });

    order.remainingQuantity = Math.max(0, Number(order.remainingQuantity || order.quantity) - qty);
    order.executedPrice = result.executedPrice;
    if (order.remainingQuantity <= 0 || !order.partialClosePercent) {
      order.status = 'COMPLETED';
    } else {
      order.status = 'OPEN';
    }
    await order.save();

    const io = getSocket();
    io?.to(`user:${String(order.userId)}`).emit('advanced_order_update', {
      orderId: String(order._id),
      status: order.status,
      executedPrice: order.executedPrice,
      remainingQuantity: order.remainingQuantity
    });
  }

  private resolveExecutionQty(order: IAdvancedOrder) {
    const remaining = Number(order.remainingQuantity || order.quantity || 0);
    if (order.side === 'SELL' && order.partialClosePercent && order.partialClosePercent > 0 && order.partialClosePercent < 100) {
      const q = Math.max(1, Math.floor((remaining * order.partialClosePercent) / 100));
      return Math.min(q, remaining);
    }
    return remaining;
  }

  private shouldTrigger(order: IAdvancedOrder, marketPrice: number): { triggered: boolean; executionHintPrice?: number; updatedTrail?: boolean } {
    if (order.orderType === 'MARKET') {
      return { triggered: true, executionHintPrice: marketPrice };
    }

    if (order.orderType === 'LIMIT') {
      if (order.side === 'BUY') return { triggered: marketPrice <= Number(order.limitPrice), executionHintPrice: Number(order.limitPrice || marketPrice) };
      return { triggered: marketPrice >= Number(order.limitPrice), executionHintPrice: Number(order.limitPrice || marketPrice) };
    }

    if (order.orderType === 'STOP_LOSS') {
      if (order.side === 'SELL') return { triggered: marketPrice <= Number(order.stopPrice), executionHintPrice: marketPrice };
      return { triggered: marketPrice >= Number(order.stopPrice), executionHintPrice: marketPrice };
    }

    if (order.orderType === 'TRAILING_STOP') {
      const trailPct = Number(order.trailPercent || 0);
      if (trailPct <= 0) return { triggered: false };

      let changed = false;
      const existingPeak = Number(order.peakPrice || marketPrice);
      const nextPeak = Math.max(existingPeak, marketPrice);
      if (nextPeak !== existingPeak) {
        order.peakPrice = nextPeak;
        changed = true;
      }

      const nextTrail = nextPeak * (1 - trailPct / 100);
      if (Number(order.trailPrice || 0) !== Number(nextTrail.toFixed(4))) {
        order.trailPrice = Number(nextTrail.toFixed(4));
        changed = true;
      }

      return { triggered: marketPrice <= Number(order.trailPrice || 0), executionHintPrice: marketPrice, updatedTrail: changed };
    }

    return { triggered: false };
  }
}

export const advancedOrderService = new AdvancedOrderService();
