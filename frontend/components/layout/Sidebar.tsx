'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, Bot, Briefcase, BrainCircuit, History, LayoutDashboard, Sparkles, Star, TerminalSquare, Trophy, TrendingUp, User, Users } from 'lucide-react';

const items = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/markets', label: 'Market Place', icon: TrendingUp },
  { href: '/portfolio', label: 'Portfolio', icon: Briefcase },
  { href: '/watchlist', label: 'Watchlist', icon: Star },
  { href: '/pro-terminal', label: 'Pro Terminal', icon: TerminalSquare },
  { href: '/advanced-trading', label: 'Advanced Orders', icon: BrainCircuit },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/ai-insights', label: 'AI Insights', icon: Bot },
  { href: '/strategy-lab', label: 'Strategy Lab', icon: TrendingUp },
  { href: '/social', label: 'Social', icon: Users },
  { href: '/gamification', label: 'Gamification', icon: Sparkles },
  { href: '/transactions', label: 'Transactions', icon: History },
  { href: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { href: '/profile', label: 'Profile', icon: User }
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 h-screen sticky top-0 border-r border-border-primary bg-bg-secondary hidden md:flex flex-col min-h-0">
      <Link href="/dashboard" className="h-16 border-b border-border-primary flex items-center px-4 hover:bg-bg-card transition">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent-blue to-accent-purple grid place-items-center text-white font-bold">TS</div>
        <div className="ml-3">
          <p className="font-bold">TradeSim</p>
          <p className="text-xs text-text-muted">Paper Trading</p>
        </div>
      </Link>
      <nav className="p-3 space-y-1 overflow-y-auto">
        {items.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm ${active ? 'bg-accent-blue/15 text-accent-blue border border-accent-blue/30' : 'text-text-secondary hover:bg-bg-card hover:text-text-primary'}`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
