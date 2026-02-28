import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}'
  ],
  theme: {
    extend: {
      colors: {
        bg: { primary: '#0a0a0f', secondary: '#0f0f1a', card: '#12121f', elevated: '#16213e' },
        border: { primary: '#1e1e3a', secondary: '#252545', accent: '#3d3d7a' },
        text: { primary: '#e8e8f0', secondary: '#9090b0', muted: '#5a5a7a' },
        accent: { blue: '#4f8ef7', purple: '#7c3aed', cyan: '#06b6d4' },
        profit: '#22c55e',
        loss: '#ef4444',
        warning: '#f59e0b'
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace']
      },
      boxShadow: {
        'glow-blue': '0 0 20px rgba(79, 142, 247, 0.3)',
        'glow-green': '0 0 20px rgba(34, 197, 94, 0.3)',
        'glow-red': '0 0 20px rgba(239, 68, 68, 0.3)'
      },
      animation: {
        ticker: 'ticker 30s linear infinite',
        'pulse-dot': 'pulse-dot 2s infinite',
        marquee: 'marquee 25s linear infinite'
      },
      keyframes: {
        ticker: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' }
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' }
        },
        'pulse-dot': {
          '0%, 100%': { transform: 'scale(1)', opacity: '1' },
          '50%': { transform: 'scale(1.4)', opacity: '0.45' }
        }
      }
    }
  },
  plugins: []
};

export default config;
