'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import './trading-world.css';

const W = 530;
const H = 230;
const CANDLES = 32;

type Candle = { open: number; close: number; high: number; low: number; vol: number };
type MarketStat = {
  key: 'nifty' | 'sensex' | 'reliance';
  label: string;
  value: number;
  mode: 'percent' | 'price';
};

const randomCandle = (open: number): Candle => {
  const move = (Math.random() - 0.46) * 22;
  const close = open + move;
  return {
    open,
    close,
    high: Math.max(open, close) + Math.random() * 10,
    low: Math.min(open, close) - Math.random() * 10,
    vol: 0.3 + Math.random() * 0.7
  };
};

const createSeries = (count: number, start: number): Candle[] => {
  const out: Candle[] = [];
  let p = start;
  for (let i = 0; i < count; i += 1) {
    const c = randomCandle(p);
    out.push(c);
    p = c.close;
  }
  return out;
};

export default function TradingWorldPage() {
  const router = useRouter();
  const { signup, login, loading, authError } = useAuthStore();
  const [price, setPrice] = useState(2847.6);
  const [marketStats, setMarketStats] = useState<MarketStat[]>([
    { key: 'nifty', label: 'NIFTY 50', value: 1.42, mode: 'percent' },
    { key: 'sensex', label: 'SENSEX', value: -0.38, mode: 'percent' },
    { key: 'reliance', label: 'RELIANCE', value: 2859.63, mode: 'price' }
  ]);
  const [candles, setCandles] = useState<Candle[]>(() => createSeries(CANDLES, 2779));
  const particlesRef = useRef<HTMLDivElement | null>(null);
  const flowCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const graphVideoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<SVGSVGElement | null>(null);
  const volRef = useRef<SVGSVGElement | null>(null);

  // -- NEW: fintech background canvas ref --
  const fintechBgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authStep, setAuthStep] = useState<'choice' | 'signup' | 'signin'>('choice');
  const [name, setName] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signinEmail, setSigninEmail] = useState('');
  const [signinPassword, setSigninPassword] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [mobileVerified, setMobileVerified] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [signingInOverlay, setSigningInOverlay] = useState(false);
  const currentYear = new Date().getFullYear();
  const birthYears = Array.from({ length: 75 }, (_, i) => String(currentYear - 18 - i));

  const openAuth = () => {
    setAuthStep('choice');
    setLocalError(null);
    setIsAuthOpen(true);
  };

  const sendOtp = () => {
    if (!/^\d{10}$/.test(mobile.trim())) {
      setLocalError('Enter a valid 10-digit mobile number.');
      return;
    }
    const otp = String(100000 + Math.floor(Math.random() * 900000));
    setGeneratedOtp(otp);
    setOtpSent(true);
    setLocalError(`Demo OTP sent: ${otp}`);
  };

  const verifyOtp = () => {
    if (otpInput.trim() !== generatedOtp) {
      setMobileVerified(false);
      setLocalError('Invalid OTP.');
      return;
    }
    setMobileVerified(true);
    setLocalError(null);
  };

  const onCreateAccount = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLocalError(null);
    if (!birthYear) {
      setLocalError('Select birth year.');
      return;
    }
    if (!mobileVerified) {
      setLocalError('Verify mobile via OTP first.');
      return;
    }
    const ok = await signup(name, email, password);
    if (!ok) return;
    setAuthStep('signin');
    setSigninEmail(email);
    setSigninPassword(password);
  };

  const onSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLocalError(null);
    setSigningInOverlay(true);
    const ok = await login(signinEmail, signinPassword);
    if (!ok) {
      setSigningInOverlay(false);
      return;
    }
    router.push('/dashboard');
  };

  // -- NEW: fintech bg animation --
  useEffect(() => {
    const canvas = fintechBgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let raf = 0;
    let tick = 0;

    // -- types --
    type BgCandle = {
      x: number;
      open: number;
      close: number;
      high: number;
      low: number;
      bull: boolean;
      flickerPhase: number;
      flickerSpeed: number;
    };

    type FloatNum = {
      x: number;
      y: number;
      text: string;
      color: string;
      life: number;
      maxLife: number;
      scale: number;
      targetScale: number;
      vy: number;
    };

    type GraphPoint = { x: number; y: number };

    // -- state --
    let bgCandles: BgCandle[] = [];
    const floatNums: FloatNum[] = [];
    let graphPoints: GraphPoint[] = [];
    let graphOffset = 0;
    const GRAPH_STEP = 18;
    const GRAPH_POINTS = 80;
    let parallaxX = 0;
    let parallaxTarget = 0;
    let parallaxDir = 1;

    // -- resize --
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildBgCandles();
      buildGraph();
    };

    // -- build bg candlestick board --
    const buildBgCandles = () => {
      bgCandles = [];
      const candleW = 28;
      const candleGap = 10;
      const total = Math.ceil(width / (candleW + candleGap)) + 6;
      let price = 1800 + Math.random() * 400;
      for (let i = 0; i < total; i++) {
        const move = (Math.random() - 0.47) * 60;
        const open = price;
        const close = open + move;
        const high = Math.max(open, close) + Math.random() * 30;
        const low = Math.min(open, close) - Math.random() * 30;
        price = close;
        bgCandles.push({
          x: i * (candleW + candleGap),
          open, close, high, low,
          bull: close >= open,
          flickerPhase: Math.random() * Math.PI * 2,
          flickerSpeed: 0.018 + Math.random() * 0.022,
        });
      }
    };

    // -- build smooth graph line --
    const buildGraph = () => {
      graphPoints = [];
      let y = height * 0.52 + (Math.random() - 0.5) * 80;
      for (let i = 0; i < GRAPH_POINTS; i++) {
        y += (Math.random() - 0.48) * 22;
        y = Math.max(height * 0.25, Math.min(height * 0.78, y));
        graphPoints.push({ x: i * GRAPH_STEP, y });
      }
    };

    // -- float number pool --
    const stockTexts = [
      () => `${(14000 + Math.random() * 3000).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`,
      () => `${(Math.random() > 0.5 ? '+' : '-')}${(Math.random() * 4.5).toFixed(2)}%`,
      () => `${(50000 + Math.random() * 8000).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`,
      () => `${Math.random() > 0.5 ? '+' : '-'}${(Math.random() * 400).toFixed(0)}`,
      () => `?${(1000 + Math.random() * 3000).toFixed(2)}`,
      () => `Vol ${(Math.random() * 9.9).toFixed(1)}M`,
      () => `NSE ${(Math.random() > 0.5 ? '?' : '?')}`,
    ];

    const spawnFloatNum = () => {
      const gen = stockTexts[Math.floor(Math.random() * stockTexts.length)];
      const text = gen();
      const isPositive = text.startsWith('+') || text.includes('?') ||
        (!text.startsWith('-') && !text.includes('?') && Math.random() > 0.45);
      floatNums.push({
        x: 60 + Math.random() * (width - 120),
        y: 60 + Math.random() * (height - 120),
        text,
        color: isPositive
          ? `rgba(0,${180 + Math.floor(Math.random() * 75)},${80 + Math.floor(Math.random() * 60)},1)`
          : `rgba(${220 + Math.floor(Math.random() * 35)},${60 + Math.floor(Math.random() * 30)},${60 + Math.floor(Math.random() * 30)},1)`,
        life: 0,
        maxLife: 130 + Math.random() * 140,
        scale: 0.7 + Math.random() * 0.4,
        targetScale: 1.05 + Math.random() * 0.25,
        vy: -0.12 - Math.random() * 0.18,
      });
    };

    // -- draw background candlestick board --
    const drawBgBoard = (px: number) => {
      const candleW = 28;
      const candleGap = 10;
      const chartH = height * 0.68;
      const chartTop = height * 0.14;

      const prices = bgCandles.flatMap(c => [c.high, c.low]);
      const minP = Math.min(...prices);
      const maxP = Math.max(...prices);
      const range = maxP - minP || 1;
      const scaleY = (v: number) => chartTop + chartH * (1 - (v - minP) / range);

      bgCandles.forEach((c) => {
        const rawX = c.x + px;
        const screenX = ((rawX % (width + (candleW + candleGap) * 4)) +
          (width + (candleW + candleGap) * 4)) %
          (width + (candleW + candleGap) * 4) - (candleW + candleGap) * 2;

        const flicker = 0.85 + 0.15 * Math.sin(c.flickerPhase);
        c.flickerPhase += c.flickerSpeed;

        const baseAlpha = 0.09 * flicker;
        const glowColor = c.bull
          ? `rgba(38,166,120,${baseAlpha})`
          : `rgba(220,60,60,${baseAlpha})`;
        const lineColor = c.bull
          ? `rgba(38,166,120,${baseAlpha * 2.2})`
          : `rgba(220,60,60,${baseAlpha * 2.2})`;

        const openY = scaleY(c.open);
        const closeY = scaleY(c.close);
        const highY = scaleY(c.high);
        const lowY = scaleY(c.low);
        const bodyY = Math.min(openY, closeY);
        const bodyH = Math.max(1.5, Math.abs(closeY - openY));

        // wick
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(screenX + candleW / 2, highY);
        ctx.lineTo(screenX + candleW / 2, lowY);
        ctx.stroke();

        // body
        ctx.fillStyle = glowColor;
        ctx.shadowColor = c.bull ? 'rgba(38,200,120,0.18)' : 'rgba(220,60,60,0.18)';
        ctx.shadowBlur = 6;
        ctx.fillRect(screenX, bodyY, candleW, bodyH);
        ctx.shadowBlur = 0;
      });
    };

    // -- draw smooth graph line --
    const drawGraph = (px: number) => {
      if (graphPoints.length < 2) return;

      const offsetX = (graphOffset + px * 0.3) % (GRAPH_STEP * GRAPH_POINTS);

      ctx.save();
      ctx.strokeStyle = 'rgba(255, 140, 0, 0.13)';
      ctx.lineWidth = 1.8;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      // glow pass
      ctx.shadowColor = 'rgba(255,140,0,0.18)';
      ctx.shadowBlur = 10;

      ctx.beginPath();
      let started = false;
      for (let i = 0; i < graphPoints.length; i++) {
        const x = graphPoints[i].x - offsetX + width * 0.08;
        const y = graphPoints[i].y;
        // smooth via quadratic
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          const prev = graphPoints[i - 1];
          const prevX = prev.x - offsetX + width * 0.08;
          const mx = (prevX + x) / 2;
          ctx.quadraticCurveTo(prevX, prev.y, mx, (prev.y + y) / 2);
        }
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.restore();

      // secondary faint line slightly offset
      ctx.save();
      ctx.strokeStyle = 'rgba(0,229,255,0.06)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      started = false;
      for (let i = 0; i < graphPoints.length; i++) {
        const x = graphPoints[i].x - offsetX + width * 0.08;
        const y = graphPoints[i].y + 30;
        if (!started) { ctx.moveTo(x, y); started = true; }
        else {
          const prev = graphPoints[i - 1];
          const prevX = prev.x - offsetX + width * 0.08;
          const mx = (prevX + x) / 2;
          ctx.quadraticCurveTo(prevX, prev.y + 30, mx, (prev.y + y + 30) / 2);
        }
      }
      ctx.stroke();
      ctx.restore();
    };

    // -- draw animated grid --
    const drawGrid = (px: number) => {
      const GRID_SIZE = 60;
      ctx.strokeStyle = 'rgba(255, 140, 0, 0.032)';
      ctx.lineWidth = 1;

      const offsetX = (px * 0.15) % GRID_SIZE;
      for (let x = -GRID_SIZE + offsetX; x < width + GRID_SIZE; x += GRID_SIZE) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      const offsetY = (tick * 0.4) % GRID_SIZE;
      for (let y = -GRID_SIZE + offsetY; y < height + GRID_SIZE; y += GRID_SIZE) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
    };

    // -- draw floating numbers --
    const drawFloatNums = () => {
      ctx.save();
      for (let i = floatNums.length - 1; i >= 0; i--) {
        const n = floatNums[i];
        n.life++;
        n.y += n.vy;
        n.scale += (n.targetScale - n.scale) * 0.04;

        const progress = n.life / n.maxLife;
        // fade in 0?0.2, hold 0.2?0.75, fade out 0.75?1
        let alpha = 0;
        if (progress < 0.2) alpha = progress / 0.2;
        else if (progress < 0.75) alpha = 1;
        else alpha = 1 - (progress - 0.75) / 0.25;
        alpha *= 0.5; // keep low opacity

        const colorWithAlpha = n.color.replace(',1)', `,${alpha})`);
        ctx.save();
        ctx.translate(n.x, n.y);
        ctx.scale(n.scale, n.scale);
        ctx.font = '600 13px Inter, sans-serif';
        ctx.fillStyle = colorWithAlpha;
        ctx.fillText(n.text, 0, 0);
        ctx.restore();

        if (n.life >= n.maxLife) floatNums.splice(i, 1);
      }
      ctx.restore();
    };

    // -- depth-of-field overlay --
    const drawDOF = () => {
      // top fade
      const topGrad = ctx.createLinearGradient(0, 0, 0, height * 0.22);
      topGrad.addColorStop(0, 'rgba(7,9,13,0.92)');
      topGrad.addColorStop(1, 'rgba(7,9,13,0)');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, width, height * 0.22);

      // bottom fade
      const botGrad = ctx.createLinearGradient(0, height * 0.78, 0, height);
      botGrad.addColorStop(0, 'rgba(7,9,13,0)');
      botGrad.addColorStop(1, 'rgba(7,9,13,0.95)');
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, height * 0.78, width, height * 0.22);

      // left vignette
      const leftGrad = ctx.createLinearGradient(0, 0, width * 0.18, 0);
      leftGrad.addColorStop(0, 'rgba(7,9,13,0.85)');
      leftGrad.addColorStop(1, 'rgba(7,9,13,0)');
      ctx.fillStyle = leftGrad;
      ctx.fillRect(0, 0, width * 0.18, height);

      // right vignette
      const rightGrad = ctx.createLinearGradient(width * 0.82, 0, width, 0);
      rightGrad.addColorStop(0, 'rgba(7,9,13,0)');
      rightGrad.addColorStop(1, 'rgba(7,9,13,0.85)');
      ctx.fillStyle = rightGrad;
      ctx.fillRect(width * 0.82, 0, width * 0.18, height);

      // center radial blur-effect (subtle dark center hole to push depth)
      const radial = ctx.createRadialGradient(
        width * 0.5, height * 0.5, height * 0.08,
        width * 0.5, height * 0.5, height * 0.7
      );
      radial.addColorStop(0, 'rgba(7,9,13,0)');
      radial.addColorStop(1, 'rgba(7,9,13,0.38)');
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, width, height);
    };

    // -- main draw loop --
    const draw = () => {
      tick++;
      ctx.clearRect(0, 0, width, height);

      // slow parallax drift
      parallaxTarget += 0.018 * parallaxDir;
      if (parallaxTarget > 60) parallaxDir = -1;
      if (parallaxTarget < -60) parallaxDir = 1;
      parallaxX += (parallaxTarget - parallaxX) * 0.008;

      // graph scroll
      graphOffset += 0.28;
      if (graphOffset > GRAPH_STEP * GRAPH_POINTS) graphOffset = 0;

      // spawn float numbers
      if (floatNums.length < 22 && tick % 28 === 0) spawnFloatNum();
      if (floatNums.length < 8) {
        for (let i = 0; i < 4; i++) spawnFloatNum();
      }

      drawGrid(parallaxX);
      drawBgBoard(parallaxX);
      drawGraph(parallaxX);
      drawDOF();
      drawFloatNums();

      raf = requestAnimationFrame(draw);
    };

    resize();
    // pre-spawn some numbers
    for (let i = 0; i < 10; i++) spawnFloatNum();
    draw();
    window.addEventListener('resize', resize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // -- your existing effects (unchanged) --

  useEffect(() => {
    const canvas = flowCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    type FlowBar = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      len: number;
      width: number;
      color: string;
      life: number;
      maxLife: number;
    };

    type TickNumber = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      value: string;
      color: string;
      life: number;
      maxLife: number;
    };

    let width = 0;
    let height = 0;
    let raf = 0;
    const bars: FlowBar[] = [];
    const numbers: TickNumber[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const randomFromSides = () => {
      const side = Math.floor(Math.random() * 4);
      const cx = width / 2;
      const cy = height / 2;
      let x = 0;
      let y = 0;
      if (side === 0) { x = Math.random() * width; y = -30; }
      if (side === 1) { x = width + 30; y = Math.random() * height; }
      if (side === 2) { x = Math.random() * width; y = height + 30; }
      if (side === 3) { x = -30; y = Math.random() * height; }
      const angle = Math.atan2(cy - y, cx - x) + (Math.random() - 0.5) * 0.45;
      return { x, y, angle };
    };

    const spawnBar = () => {
      const { x, y, angle } = randomFromSides();
      const speed = 0.4 + Math.random() * 1.15;
      bars.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        len: 24 + Math.random() * 70,
        width: 1 + Math.random() * 1.8,
        color: Math.random() > 0.5 ? 'rgba(0,255,170,1)' : 'rgba(255,74,74,1)',
        life: 0,
        maxLife: 240 + Math.random() * 260
      });
    };

    const spawnNumber = () => {
      const { x, y, angle } = randomFromSides();
      const pct = (Math.random() * 2.6).toFixed(2);
      const up = Math.random() > 0.5;
      numbers.push({
        x, y,
        vx: Math.cos(angle) * (0.2 + Math.random() * 0.55),
        vy: Math.sin(angle) * (0.2 + Math.random() * 0.55),
        value: `${up ? '+' : '-'}${pct}%`,
        color: up ? 'rgba(38,166,154,1)' : 'rgba(239,83,80,1)',
        life: 0,
        maxLife: 220 + Math.random() * 220
      });
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      if (bars.length < 85 && Math.random() > 0.45) spawnBar();
      if (numbers.length < 26 && Math.random() > 0.7) spawnNumber();

      ctx.save();
      for (let i = bars.length - 1; i >= 0; i -= 1) {
        const b = bars[i];
        b.life += 1;
        b.x += b.vx;
        b.y += b.vy;
        const alpha = Math.max(0, 1 - b.life / b.maxLife) * 0.22;
        ctx.strokeStyle = b.color.replace(',1)', `,${alpha})`);
        ctx.lineWidth = b.width;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x - b.vx * b.len, b.y - b.vy * b.len);
        ctx.stroke();
        if (b.life >= b.maxLife) bars.splice(i, 1);
      }
      ctx.restore();

      ctx.save();
      ctx.font = '600 12px Inter, sans-serif';
      for (let i = numbers.length - 1; i >= 0; i -= 1) {
        const n = numbers[i];
        n.life += 1;
        n.x += n.vx;
        n.y += n.vy;
        const alpha = Math.max(0, 1 - n.life / n.maxLife) * 0.5;
        ctx.fillStyle = n.color.replace(',1)', `,${alpha})`);
        ctx.fillText(n.value, n.x, n.y);
        if (n.life >= n.maxLife) numbers.splice(i, 1);
      }
      ctx.restore();

      raf = requestAnimationFrame(draw);
    };

    resize();
    for (let i = 0; i < 45; i += 1) spawnBar();
    for (let i = 0; i < 12; i += 1) spawnNumber();
    draw();
    window.addEventListener('resize', resize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  useEffect(() => {
    const canvas = graphVideoCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    type MiniGraph = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      w: number;
      h: number;
      rot: number;
      life: number;
      maxLife: number;
      lineColor: string;
      bars: number[];
      line: number[];
    };

    type MixNumber = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      txt: string;
      color: string;
      life: number;
      maxLife: number;
    };

    let width = 0;
    let height = 0;
    let raf = 0;
    const cards: MiniGraph[] = [];
    const nums: MixNumber[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const spawnCard = () => {
      const side = Math.floor(Math.random() * 4);
      let x = 0;
      let y = 0;
      if (side === 0) { x = Math.random() * width; y = -80; }
      if (side === 1) { x = width + 80; y = Math.random() * height; }
      if (side === 2) { x = Math.random() * width; y = height + 80; }
      if (side === 3) { x = -80; y = Math.random() * height; }

      const tx = width * (0.42 + Math.random() * 0.16);
      const ty = height * (0.38 + Math.random() * 0.2);
      const a = Math.atan2(ty - y, tx - x) + (Math.random() - 0.5) * 0.3;
      const speed = 0.25 + Math.random() * 0.65;

      const bars = Array.from({ length: 6 }, () => 4 + Math.random() * 10);
      const line = Array.from({ length: 8 }, () => 4 + Math.random() * 12);

      cards.push({
        x, y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        w: 46 + Math.random() * 30,
        h: 28 + Math.random() * 16,
        rot: (Math.random() - 0.5) * 0.5,
        life: 0,
        maxLife: 320 + Math.random() * 220,
        lineColor: Math.random() > 0.5 ? 'rgba(0,255,170,1)' : 'rgba(255,107,0,1)',
        bars,
        line
      });
    };

    const spawnNumber = (x: number, y: number) => {
      const up = Math.random() > 0.5;
      nums.push({
        x, y,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -0.15 - Math.random() * 0.35,
        txt: `${up ? '+' : '-'}${(Math.random() * 3).toFixed(2)}%`,
        color: up ? 'rgba(38,166,154,1)' : 'rgba(239,83,80,1)',
        life: 0,
        maxLife: 180 + Math.random() * 180
      });
    };

    const drawMiniGraph = (g: MiniGraph, alpha: number) => {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.rot);

      ctx.fillStyle = `rgba(8,12,18,${0.08 * alpha})`;
      ctx.strokeStyle = `rgba(255,255,255,${0.12 * alpha})`;
      ctx.lineWidth = 1;
      ctx.fillRect(-g.w / 2, -g.h / 2, g.w, g.h);
      ctx.strokeRect(-g.w / 2, -g.h / 2, g.w, g.h);

      const barsW = g.w * 0.46;
      const startX = -g.w / 2 + 4;
      const baseY = g.h / 2 - 4;
      g.bars.forEach((v, i) => {
        const bw = barsW / g.bars.length - 1;
        const bx = startX + i * (bw + 1);
        const bh = Math.min(g.h - 8, v);
        ctx.fillStyle = `rgba(255,107,0,${0.16 * alpha})`;
        ctx.fillRect(bx, baseY - bh, bw, bh);
      });

      const lx0 = -g.w / 2 + g.w * 0.5;
      const lw = g.w * 0.46;
      const step = lw / (g.line.length - 1);
      ctx.beginPath();
      g.line.forEach((v, i) => {
        const x = lx0 + i * step;
        const y = g.h / 2 - (v / 20) * (g.h - 8) - 2;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = g.lineColor.replace(',1)', `,${0.26 * alpha})`);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      if (cards.length < 44 && Math.random() > 0.55) spawnCard();
      ctx.save();
      for (let i = cards.length - 1; i >= 0; i -= 1) {
        const g = cards[i];
        g.life += 1;
        g.x += g.vx;
        g.y += g.vy;
        const alpha = Math.max(0, 1 - g.life / g.maxLife);
        drawMiniGraph(g, alpha);

        const cx = width / 2;
        const cy = height / 2;
        const nearCenter = Math.hypot(g.x - cx, g.y - cy) < 110;
        if (nearCenter && Math.random() > 0.96) {
          spawnNumber(g.x + (Math.random() - 0.5) * 24, g.y + (Math.random() - 0.5) * 16);
        }
        if (g.life >= g.maxLife) cards.splice(i, 1);
      }
      ctx.restore();

      ctx.save();
      ctx.font = '700 11px Inter, sans-serif';
      for (let i = nums.length - 1; i >= 0; i -= 1) {
        const n = nums[i];
        n.life += 1;
        n.x += n.vx;
        n.y += n.vy;
        const alpha = Math.max(0, 1 - n.life / n.maxLife) * 0.45;
        ctx.fillStyle = n.color.replace(',1)', `,${alpha})`);
        ctx.fillText(n.txt, n.x, n.y);
        if (n.life >= n.maxLife) nums.splice(i, 1);
      }
      ctx.restore();

      raf = requestAnimationFrame(draw);
    };

    resize();
    for (let i = 0; i < 22; i += 1) spawnCard();
    draw();
    window.addEventListener('resize', resize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  useEffect(() => {
    const container = particlesRef.current;
    if (!container) return;
    container.innerHTML = '';
    const colors = ['rgba(255,107,0,0.7)', 'rgba(255,140,0,0.5)', 'rgba(0,229,255,0.4)', 'rgba(255,255,255,0.3)'];
    for (let i = 0; i < 35; i += 1) {
      const p = document.createElement('div');
      p.className = 'particle';
      const size = Math.random() * 3 + 1;
      const color = colors[Math.floor(Math.random() * colors.length)];
      p.style.width = `${size}px`;
      p.style.height = `${size}px`;
      p.style.left = `${Math.random() * 100}%`;
      p.style.background = color;
      p.style.animationDuration = `${8 + Math.random() * 14}s`;
      p.style.animationDelay = `${Math.random() * 10}s`;
      container.appendChild(p);
    }
  }, []);

  useEffect(() => {
    const t1 = setInterval(() => {
      setPrice((p) => {
        const next = Math.max(2720, Math.min(2950, p + (Math.random() - 0.48) * 3.5));
        return Number(next.toFixed(2));
      });
    }, 1800);

    const t2 = setInterval(() => {
      setCandles((prev) => {
        const open = prev[prev.length - 1]?.close || 2779;
        const next = [...prev, randomCandle(open)];
        return next.slice(-CANDLES);
      });
    }, 2600);

    return () => {
      clearInterval(t1);
      clearInterval(t2);
    };
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    let active = true;

    const tick = () => {
      if (!active) return;
      setMarketStats((prev) => prev.map((item) => {
        if (item.mode === 'percent') {
          const drift = (Math.random() - 0.5) * 0.16;
          const next = Number((item.value + drift).toFixed(2));
          return { ...item, value: Math.max(-4.99, Math.min(4.99, next)) };
        }
        const drift = (Math.random() - 0.48) * 3.8;
        const next = Number((item.value + drift).toFixed(2));
        return { ...item, value: Math.max(2500, Math.min(3300, next)) };
      }));

      const delay = 3000 + Math.floor(Math.random() * 2000);
      timer = setTimeout(tick, delay);
    };

    timer = setTimeout(tick, 3200);
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    const svg = chartRef.current;
    const vol = volRef.current;
    if (!svg || !vol || candles.length === 0) return;

    const NS = 'http://www.w3.org/2000/svg';
    const pad = { l: 8, r: 8, t: 14, b: 10 };
    const cW = (W - pad.l - pad.r) / CANDLES;
    const prices = candles.flatMap((c) => [c.high, c.low]);
    const minP = Math.min(...prices) - 10;
    const maxP = Math.max(...prices) + 10;
    const scaleY = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - (v - minP) / (maxP - minP || 1));

    svg.innerHTML = '';
    vol.innerHTML = '';

    for (let i = 0; i <= 5; i += 1) {
      const y = pad.t + (H - pad.t - pad.b) * (i / 5);
      const line = document.createElementNS(NS, 'line');
      line.setAttribute('x1', String(pad.l));
      line.setAttribute('x2', String(W - pad.r));
      line.setAttribute('y1', String(y));
      line.setAttribute('y2', String(y));
      line.setAttribute('stroke', 'rgba(255,255,255,0.05)');
      line.setAttribute('stroke-dasharray', '4,6');
      svg.appendChild(line);
    }

    candles.forEach((c, i) => {
      const x = pad.l + i * cW + cW * 0.15;
      const bw = cW * 0.7;
      const openY = scaleY(c.open);
      const closeY = scaleY(c.close);
      const highY = scaleY(c.high);
      const lowY = scaleY(c.low);
      const bull = c.close >= c.open;
      const color = bull ? '#26a69a' : '#ef5350';

      const wick = document.createElementNS(NS, 'line');
      wick.setAttribute('x1', String(x + bw / 2));
      wick.setAttribute('x2', String(x + bw / 2));
      wick.setAttribute('y1', String(highY));
      wick.setAttribute('y2', String(lowY));
      wick.setAttribute('stroke', color);
      wick.setAttribute('stroke-width', '1.2');
      svg.appendChild(wick);

      const body = document.createElementNS(NS, 'rect');
      body.setAttribute('x', String(x));
      body.setAttribute('y', String(Math.min(openY, closeY)));
      body.setAttribute('width', String(bw));
      body.setAttribute('height', String(Math.max(1.5, Math.abs(closeY - openY))));
      body.setAttribute('fill', color);
      svg.appendChild(body);

      const vb = document.createElementNS(NS, 'rect');
      const barH = c.vol * 30;
      vb.setAttribute('x', String(x));
      vb.setAttribute('y', String(36 - barH));
      vb.setAttribute('width', String(bw));
      vb.setAttribute('height', String(barH));
      vb.setAttribute('fill', bull ? 'rgba(38,166,154,0.5)' : 'rgba(239,83,80,0.5)');
      vol.appendChild(vb);
    });
  }, [candles]);

  return (
    <div className="tradingWorldPage">
      <div className="bgLayer">
        <div className="bgGrid" />
        {/* -- NEW fintech bg canvas (lowest layer) -- */}
        <canvas ref={fintechBgCanvasRef} className="fintechBgCanvas" aria-hidden="true" />
        <canvas ref={graphVideoCanvasRef} className="graphVideoCanvas" aria-hidden="true" />
        <canvas ref={flowCanvasRef} className="marketVideoCanvas" aria-hidden="true" />
        <div className="bgGlowCenter" />
        <div className="auroraBlob orange" />
        <div className="auroraBlob cyan" />
        <div className="auroraBlob blue" />
        <div className="scanline" />
        <div className="floatingShape shapeA" />
        <div className="floatingShape shapeB" />
        <div className="floatingShape shapeC" />
        <div className="particles" ref={particlesRef} />
        <div className="vignette" />
      </div>

      <div className={`contentShell ${isAuthOpen ? 'uiBlur' : ''}`}>
        <header className="header">
          <div className="logo">
            <div className="logoIcon">TS</div>
            TradeSim
          </div>
        </header>

        <section className="hero">
        <div className="left">
          <div className="badge">
            <span className="badgeDot" />
            LIVE SIMULATION ACTIVE - NSE MARKET DATA
          </div>
          <h1 className="title">
            Welcome to<br />
            <span className="titleAccent">Trading World</span>
          </h1>
          <p className="sub">
            Learn, simulate, and master the stock market with real-time virtual trading and portfolio simulations.
          </p>
          <div className="ctaRow">
            <button className="primaryBtn" onClick={openAuth}>
              Get Started
            </button>
          </div>

          <div className="activityStripWrap" aria-label="Live activity">
            <div className="activityEdgeFade leftFade" />
            <div className="activityEdgeFade rightFade" />
            <div className="activityStrip">
              <div className="activityTrack">
                <span>User Anuj bought 12 RELIANCE @ Rs 2855</span>
                <span className="good">Portfolio +2.8% today</span>
                <span>Market Sentiment: <span className="good">Bullish</span></span>
                <span>1,254 active traders online</span>
                <span className="bad">SENSEX -0.38%</span>
              </div>
              <div className="activityTrack" aria-hidden="true">
                <span>User Anuj bought 12 RELIANCE @ Rs 2855</span>
                <span className="good">Portfolio +2.8% today</span>
                <span>Market Sentiment: <span className="good">Bullish</span></span>
                <span>1,254 active traders online</span>
                <span className="bad">SENSEX -0.38%</span>
              </div>
            </div>
            <div className="microNums" aria-hidden="true">
              <span>+2.3%</span>
              <span>-0.5%</span>
              <span>+14.8</span>
            </div>
          </div>
        </div>

        <div className="right">
          <div className="chartScene">
            <div className="cardHeader">
              <div>
                <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>RELIANCE NSE</div>
                <div style={{ fontSize: '0.72rem', opacity: 0.55 }}>
                  NATIONAL STOCK EXCHANGE - LIVE SIM
                </div>
              </div>
              <div className="livePrice">Rs {price.toFixed(2)}</div>
            </div>
            <div className="chartWrap">
              <svg
                ref={chartRef}
                className="chartSvg"
                viewBox="0 0 530 230"
                preserveAspectRatio="none"
              />
            </div>
            <div className="volWrap">
              <svg
                ref={volRef}
                className="volSvg"
                viewBox="0 0 530 36"
                preserveAspectRatio="none"
              />
            </div>
          </div>
        </div>

        <div className="marketWidget">
          {marketStats.map((item) => {
            const isPositive = item.value >= 0;
            const valueText = item.mode === 'percent'
              ? `${isPositive ? '+' : ''}${item.value.toFixed(2)}%`
              : `Rs ${item.value.toFixed(2)}`;

            return (
              <div key={item.key} className={`marketRow ${item.key === 'reliance' ? 'active' : ''}`}>
                <div className="marketLeft">
                  <span className={`marketDot ${isPositive ? 'up' : 'down'}`} />
                  <span>{item.label}</span>
                </div>
                <div className={`marketValue ${item.mode === 'price' ? 'price' : (isPositive ? 'up' : 'down')}`}>
                  {valueText}
                </div>
              </div>
            );
          })}
        </div>
        </section>
      </div>

      {isAuthOpen && (
        <div className="authLayer">
          <div className="authCard">
            <button className="authCloseBtn" onClick={() => setIsAuthOpen(false)}>x</button>

            {authStep === 'choice' && (
              <div className="authSection">
                <h3 className="authHeading">Get Started</h3>
                <button className="authPrimary" onClick={() => setAuthStep('signin')}>Sign In</button>
                <button className="authSecondary" onClick={() => setAuthStep('signup')}>Create Account</button>
              </div>
            )}

            {authStep === 'signup' && (
              <form className="authSection" onSubmit={onCreateAccount}>
                <h3 className="authHeading">Create Account</h3>
                <input className="authInput" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required />
                <select className="authInput" value={birthYear} onChange={(e) => setBirthYear(e.target.value)} required>
                  <option value="">Birth Year</option>
                  {birthYears.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
                <div className="otpRow">
                  <input className="authInput" placeholder="Mobile Number" value={mobile} onChange={(e) => setMobile(e.target.value)} required />
                  <button type="button" className="authMiniBtn" onClick={sendOtp}>Send OTP</button>
                </div>
                {otpSent && (
                  <div className="otpRow">
                    <input className="authInput" placeholder="Enter OTP" value={otpInput} onChange={(e) => setOtpInput(e.target.value)} required />
                    <button type="button" className="authMiniBtn" onClick={verifyOtp}>{mobileVerified ? 'Verified' : 'Verify'}</button>
                  </div>
                )}
                <input className="authInput" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                <input className="authInput" type="password" placeholder="Set Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                {(localError || authError) && <p className="authErrorTxt">{localError || authError}</p>}
                <button className="authPrimary" disabled={loading}>{loading ? 'Creating...' : 'Create Account'}</button>
              </form>
            )}

            {authStep === 'signin' && (
              <form className="authSection" onSubmit={onSignIn}>
                <h3 className="authHeading">Sign In</h3>
                <input className="authInput" type="email" placeholder="Email" value={signinEmail} onChange={(e) => setSigninEmail(e.target.value)} required />
                <input className="authInput" type="password" placeholder="Password" value={signinPassword} onChange={(e) => setSigninPassword(e.target.value)} required />
                {(localError || authError) && <p className="authErrorTxt">{localError || authError}</p>}
                <button className="authPrimary" disabled={loading}>{loading ? 'Signing in...' : 'Sign In'}</button>
              </form>
            )}
          </div>
        </div>
      )}

      {signingInOverlay && (
        <div className="signingOverlay">
          <div className="signingOverlayText">Signing-in, opening Dashboard...</div>
        </div>
      )}
    </div>
  );
}
