'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Sidebar from '@/components/layout/Sidebar';
import Navbar from '@/components/layout/Navbar';
import MobileNav from '@/components/layout/MobileNav';
import { useAuthStore } from '@/store/authStore';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const hydrateUser = useAuthStore((s) => s.hydrateUser);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    let active = true;
    const run = async () => {
      setCheckingAuth(true);
      await hydrateUser().catch(() => undefined);
      if (!active) return;

      const authenticated = useAuthStore.getState().isAuthenticated;
      if (!authenticated) {
        router.replace('/trading-world');
        return;
      }

      setCheckingAuth(false);
    };
    run();
    return () => {
      active = false;
    };
  }, [hydrateUser, pathname, router]);

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-bg-primary text-text-primary grid place-items-center">
        <div className="flex items-center gap-3 text-sm text-text-secondary">
          <LoadingSpinner />
          <span>Signing in...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-primary text-text-primary">
      <div className="hidden md:flex">
        <Sidebar />
        <main className="flex-1 min-h-screen">
          <Navbar />
          <AnimatePresence mode="wait">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <div className="md:hidden pb-16">
        <Navbar />
        <AnimatePresence mode="wait">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
        <MobileNav />
      </div>
    </div>
  );
}
