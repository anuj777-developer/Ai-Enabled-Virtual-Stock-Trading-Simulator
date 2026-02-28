import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'TradeSim',
  description: 'Virtual Stock Trading Simulator'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
