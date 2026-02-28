import Portfolio from '../../models/Portfolio';
import User from '../../models/User';

export class RiskEngineService {
  async evaluateOrder(params: { userId: string; symbol: string; side: 'BUY' | 'SELL'; quantity: number; price: number }) {
    const { userId, side, quantity, price, symbol } = params;
    const flags: string[] = [];

    const [user, portfolio] = await Promise.all([
      User.findById(userId),
      Portfolio.findOne({ userId })
    ]);

    if (!user) return { allowed: false, flags: ['USER_NOT_FOUND'], maxAllowedQty: 0 };

    const value = quantity * price;
    const maxOrderValue = Math.max(user.initialBalance * 0.25, 150000);

    if (value > maxOrderValue) {
      flags.push('ORDER_VALUE_LIMIT_EXCEEDED');
    }

    if (side === 'BUY' && user.virtualBalance < value) {
      flags.push('INSUFFICIENT_BALANCE');
    }

    if (side === 'SELL') {
      const holding = portfolio?.holdings.find((h) => h.symbol === symbol.toUpperCase());
      const maxQty = Number(holding?.quantity || 0);
      if (!holding || maxQty <= 0) flags.push('NO_HOLDING');
      if (quantity > maxQty) flags.push('INSUFFICIENT_HOLDING');
      return { allowed: flags.length === 0, flags, maxAllowedQty: maxQty };
    }

    const maxAllowedQty = price > 0 ? Math.floor(user.virtualBalance / price) : 0;
    return { allowed: flags.length === 0, flags, maxAllowedQty };
  }
}

export const riskEngineService = new RiskEngineService();
