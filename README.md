# TradeSim - Virtual Stock Trading Simulator

Full-stack paper trading platform with Next.js 14 + Express + MongoDB + Redis + Socket.io.

## Quick Start

1. Copy env:
   - `cp .env.example backend/.env`
   - `cp .env.example frontend/.env.local`

2. Run infra:
   - `docker compose up -d mongodb redis`

3. Backend:
   - `cd backend`
   - `npm install`
   - `npm run dev`

4. Frontend:
   - `cd frontend`
   - `npm install`
   - `npm run dev`

## Features
- JWT auth with HTTP-only cookies
- Buy/sell simulation with brokerage + taxes
- Portfolio + transaction history + watchlist
- Leaderboard by returns
- Live market data via yahoo-finance2
- Redis cache (15s quote TTL)
- Real-time updates through Socket.io
