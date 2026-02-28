import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { createServer } from 'http';
import { Server } from 'socket.io';

import { connectDB } from './config/database';
import { connectRedis } from './config/redis';
import { env } from './config/env';
import { startPriceUpdater } from './jobs/priceUpdater';
import { initializeSocket } from './services/socketService';

import authRoutes from './routes/auth';
import stockRoutes from './routes/stocks';
import tradeRoutes from './routes/trade';
import portfolioRoutes from './routes/portfolio';
import watchlistRoutes from './routes/watchlist';
import leaderboardRoutes from './routes/leaderboard';
import advancedTradingRoutes from './routes/advancedTrading';
import analyticsRoutes from './routes/analytics';
import indicatorsRoutes from './routes/indicators';
import aiRoutes from './routes/ai';
import backtesterRoutes from './routes/backtester';
import socialRoutes from './routes/social';
import gamificationRoutes from './routes/gamification';
import onboardingRoutes from './routes/onboarding';

import { errorHandler } from './middleware/errorHandler';
import { apiRateLimit } from './middleware/rateLimit';

const app = express();
const httpServer = createServer(app);

const allowedOrigins = Array.from(
  new Set(
    [
      env.FRONTEND_URL,
      env.CLIENT_URL,
      'http://localhost:3000',
      'http://127.0.0.1:3000'
    ].filter(Boolean)
  )
);

const corsOptions: cors.CorsOptions = {
  credentials: true,
  origin(origin, callback) {
    const isDevLocalhostOrigin = Boolean(
      origin &&
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)
    );

    // Allow non-browser clients (no Origin) and configured web origins.
    if (!origin || allowedOrigins.includes(origin) || isDevLocalhostOrigin) {
      callback(null, true);
      return;
    }
    callback(new Error(`CORS blocked for origin: ${origin}`));
  }
};

export const io = new Server(httpServer, {
  cors: corsOptions
});

app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());
app.use('/api', apiRateLimit);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/stocks', stockRoutes);
app.use('/api/trade', tradeRoutes);
app.use('/api/portfolio', portfolioRoutes);
app.use('/api/watchlist', watchlistRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/advanced-trading', advancedTradingRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/indicators', indicatorsRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/backtester', backtesterRoutes);
app.use('/api/social', socialRoutes);
app.use('/api/gamification', gamificationRoutes);
app.use('/api/onboarding', onboardingRoutes);

app.use(errorHandler);

initializeSocket(io);

async function startServer(): Promise<void> {
  await connectDB();
  await connectRedis();
  startPriceUpdater();

  httpServer.listen(env.PORT, () => {
    console.log(`Server running on port ${env.PORT}`);
  });
}

startServer();

export default app;
