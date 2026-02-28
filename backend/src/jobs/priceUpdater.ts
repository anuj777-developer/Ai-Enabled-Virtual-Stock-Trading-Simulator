import cron from 'node-cron';
import Portfolio from '../models/Portfolio';
import Watchlist from '../models/Watchlist';
import { stockService } from '../services/stockService';
import { getSocket } from '../services/socketService';
import { advancedOrderService } from '../services/modules/advancedOrderService';

export const startPriceUpdater = (): void => {
  cron.schedule('*/15 * * * * *', async () => {
    try {
      await advancedOrderService.processOpenOrders();
    } catch {
    }

    try {
      const symbols = ['^NSEI', '^BSESN', '^NSEBANK', 'RELIANCE.NS', 'TCS.NS', 'INFY.NS', 'HDFCBANK.NS'];
      const quotes = await stockService.getMultipleQuotes(symbols);
      const io = getSocket();
      for (const quote of quotes) {
        io?.to(`quote:${quote.symbol}`).emit('quote_tick', {
          symbol: quote.symbol,
          price: quote.price,
          changePercent: quote.changePercent,
          ts: Date.now()
        });
      }
    } catch {
    }

    const portfolios = await Portfolio.find({ 'holdings.0': { $exists: true } }).select('userId holdings');

    for (const portfolio of portfolios) {
      try {
        const symbols = portfolio.holdings.map((h) => h.symbol);
        const quotes = await stockService.getMultipleQuotes(symbols);
        const map = new Map(quotes.map((q) => [q.symbol, q]));

        portfolio.holdings = portfolio.holdings.map((h) => {
          const q = map.get(h.symbol);
          if (!q) return h;
          const currentValue = h.quantity * q.price;
          const profitLoss = currentValue - h.totalInvested;
          const profitLossPercent = h.totalInvested > 0 ? (profitLoss / h.totalInvested) * 100 : 0;
          return { ...h, currentPrice: q.price, currentValue, profitLoss, profitLossPercent, lastUpdated: new Date() };
        }) as any;

        portfolio.totalInvestedValue = portfolio.holdings.reduce((sum, h) => sum + h.totalInvested, 0);
        portfolio.totalCurrentValue = portfolio.holdings.reduce((sum, h) => sum + h.currentValue, 0);
        portfolio.totalProfitLoss = portfolio.totalCurrentValue - portfolio.totalInvestedValue;
        portfolio.totalProfitLossPercent = portfolio.totalInvestedValue > 0
          ? (portfolio.totalProfitLoss / portfolio.totalInvestedValue) * 100
          : 0;

        await portfolio.save();

        const io = getSocket();
        io?.to(`user:${String(portfolio.userId)}`).emit('portfolio_prices_update', {
          userId: portfolio.userId,
          holdings: portfolio.holdings,
          totals: {
            totalInvestedValue: portfolio.totalInvestedValue,
            totalCurrentValue: portfolio.totalCurrentValue,
            totalProfitLoss: portfolio.totalProfitLoss,
            totalProfitLossPercent: portfolio.totalProfitLossPercent
          }
        });
      } catch {
      }
    }

    const watchlists = await Watchlist.find({ 'stocks.alertPrice': { $gt: 0 } }).select('userId stocks');
    for (const watchlist of watchlists) {
      try {
        const alertStocks = watchlist.stocks.filter((s) => Number(s.alertPrice || 0) > 0);
        if (alertStocks.length === 0) continue;

        const quotes = await stockService.getMultipleQuotes(alertStocks.map((s) => s.symbol));
        const map = new Map(quotes.map((q) => [q.symbol, q]));
        let hasChanges = false;

        for (const stock of alertStocks) {
          const quote = map.get(stock.symbol);
          const alertPrice = Number(stock.alertPrice || 0);
          if (!quote || alertPrice <= 0) continue;

          const currentState: 'ABOVE' | 'BELOW' = quote.price >= alertPrice ? 'ABOVE' : 'BELOW';

          // Initialize state silently to prevent noisy alerts on startup or config changes.
          if (!stock.lastAlertState) {
            stock.lastAlertState = currentState;
            hasChanges = true;
            continue;
          }

          if (stock.lastAlertState !== currentState) {
            stock.lastAlertState = currentState;
            stock.lastAlertTriggeredAt = new Date();
            stock.lastAlertTriggeredPrice = quote.price;
            hasChanges = true;

            const io = getSocket();
            io?.to(`user:${String(watchlist.userId)}`).emit('watchlist_alert_triggered', {
              symbol: stock.symbol,
              companyName: stock.companyName,
              currentPrice: quote.price,
              alertPrice,
              direction: currentState === 'ABOVE' ? 'UP' : 'DOWN',
              triggeredAt: stock.lastAlertTriggeredAt
            });
          }
        }

        if (hasChanges) {
          await watchlist.save();
        }
      } catch {
      }
    }
  });
};
