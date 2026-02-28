'use client';

import { useEffect, useRef } from 'react';

type Candle = {
  x: number;
  open: number;
  close: number;
  high: number;
  low: number;
  drift: number;
};

export default function AnimatedChart() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;
    let raf = 0;

    const candleWidth = 9;
    const gap = 4;
    const candles: Candle[] = [];
    let phase = 0;

    const randomAroundMid = (mid: number, spread: number) => mid + (Math.random() - 0.5) * spread;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.ceil(width / (candleWidth + gap)) + 6;
      candles.length = 0;
      const mid = height * 0.52;

      for (let i = 0; i < count; i += 1) {
        const open = randomAroundMid(mid, 130);
        const close = open + (Math.random() - 0.5) * 28;
        candles.push({
          x: i * (candleWidth + gap) - 30,
          open,
          close,
          high: Math.max(open, close) + Math.random() * 16,
          low: Math.min(open, close) - Math.random() * 16,
          drift: (Math.random() - 0.5) * 0.6
        });
      }
    };

    const drawDepthGrid = () => {
      const horizon = height * 0.24;
      const baseY = height + 120;
      const centerX = width / 2;

      ctx.save();
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.12)';
      ctx.lineWidth = 1;

      for (let i = -10; i <= 10; i += 1) {
        const x = centerX + i * 90;
        ctx.beginPath();
        ctx.moveTo(x, baseY);
        ctx.lineTo(centerX + i * 20, horizon);
        ctx.stroke();
      }

      for (let i = 0; i < 13; i += 1) {
        const t = i / 12;
        const y = horizon + (baseY - horizon) * t * t;
        ctx.beginPath();
        ctx.moveTo(0, y + (phase % 18));
        ctx.lineTo(width, y + (phase % 18));
        ctx.stroke();
      }

      ctx.restore();
    };

    const drawCandles = () => {
      const speed = 0.45;

      for (let i = 0; i < candles.length; i += 1) {
        const c = candles[i];
        c.x -= speed;

        if (c.x < -candleWidth - 20) {
          const prev = candles[(i - 1 + candles.length) % candles.length];
          c.x = width + gap;
          c.open = prev.close;
          c.close = c.open + (Math.random() - 0.5) * 30;
          c.high = Math.max(c.open, c.close) + Math.random() * 18;
          c.low = Math.min(c.open, c.close) - Math.random() * 18;
        }

        const nextClose = c.close + (Math.random() - 0.5 + c.drift) * 1.9;
        c.open += (c.close - c.open) * 0.08;
        c.close = nextClose;
        c.high = Math.max(c.high * 0.9, c.open, c.close) + Math.random() * 0.65;
        c.low = Math.min(c.low * 0.9, c.open, c.close) - Math.random() * 0.65;

        const up = c.close >= c.open;
        const color = up ? '#10b981' : '#ef4444';
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.65;

        ctx.beginPath();
        ctx.moveTo(c.x + candleWidth / 2, c.high);
        ctx.lineTo(c.x + candleWidth / 2, c.low);
        ctx.stroke();

        const bodyY = Math.min(c.open, c.close);
        const bodyH = Math.max(2, Math.abs(c.close - c.open));
        ctx.fillRect(c.x, bodyY, candleWidth, bodyH);
      }

      ctx.globalAlpha = 1;
    };

    const animate = () => {
      phase += 0.25;
      ctx.clearRect(0, 0, width, height);

      const glow = ctx.createRadialGradient(width * 0.74, height * 0.2, 90, width * 0.7, height * 0.35, width * 0.8);
      glow.addColorStop(0, 'rgba(16,185,129,0.16)');
      glow.addColorStop(1, 'rgba(2,6,23,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      drawDepthGrid();
      drawCandles();

      raf = requestAnimationFrame(animate);
    };

    resize();
    animate();
    window.addEventListener('resize', resize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 opacity-35 [transform:translateZ(0)] pointer-events-none" aria-hidden="true" />;
}
