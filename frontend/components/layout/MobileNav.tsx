'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const items = [
  { href: '/dashboard', label: 'Home' },
  { href: '/pro-terminal', label: 'Terminal' },
  { href: '/markets', label: 'Market Place' },
  { href: '/advanced-trading', label: 'Advanced' },
  { href: '/ai-insights', label: 'AI' },
  { href: '/portfolio', label: 'Portfolio' },
  { href: '/watchlist', label: 'Watch' },
  { href: '/profile', label: 'Profile' }
];

export default function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 h-14 bg-bg-secondary border-t border-border-primary flex md:hidden">
      {items.map((item) => (
        <Link key={item.href} href={item.href} className={`flex-1 grid place-items-center text-xs ${pathname === item.href ? 'text-accent-blue' : 'text-text-secondary'}`}>
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
