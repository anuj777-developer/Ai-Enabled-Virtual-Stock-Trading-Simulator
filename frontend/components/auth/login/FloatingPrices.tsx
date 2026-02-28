'use client';

import { motion } from 'framer-motion';

const stocks = [
  { symbol: 'RELIANCE', dir: 'up', value: '+1.22%' },
  { symbol: 'TCS', dir: 'down', value: '-0.48%' },
  { symbol: 'INFY', dir: 'up', value: '+0.92%' },
  { symbol: 'HDFCBANK', dir: 'down', value: '-0.37%' },
  { symbol: 'NIFTY 50', dir: 'up', value: '+0.66%' }
] as const;

export default function FloatingPrices() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {stocks.map((stock, i) => {
        const up = stock.dir === 'up';

        return (
          <motion.div
            key={stock.symbol}
            initial={{ y: 180, opacity: 0 }}
            animate={{
              y: -220,
              opacity: [0, 0.95, 0.95, 0]
            }}
            transition={{
              duration: 8.5,
              repeat: Number.POSITIVE_INFINITY,
              ease: 'linear',
              delay: i * 1.35
            }}
            className={`absolute rounded-md border px-3 py-1 text-xs font-semibold tracking-wide backdrop-blur-md ${
              up
                ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.25)]'
                : 'border-red-400/40 bg-red-400/10 text-red-300 shadow-[0_0_20px_rgba(239,68,68,0.2)]'
            }`}
            style={{ left: `${14 + i * 16}%`, top: '74%' }}
          >
            {stock.symbol} {up ? '?' : '?'} {stock.value}
          </motion.div>
        );
      })}
    </div>
  );
}
