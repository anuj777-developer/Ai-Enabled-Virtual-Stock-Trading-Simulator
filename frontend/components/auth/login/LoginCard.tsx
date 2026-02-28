'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';

type LoginCardProps = {
  email: string;
  password: string;
  loading: boolean;
  inProgress: boolean;
  signupSuccess: boolean;
  authError: string | null;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
};

export default function LoginCard({
  email,
  password,
  loading,
  inProgress,
  signupSuccess,
  authError,
  onEmailChange,
  onPasswordChange,
  onSubmit
}: LoginCardProps) {
  return (
    <motion.form
      onSubmit={onSubmit}
      initial={{ opacity: 0, y: 28, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.8, ease: 'easeOut' }}
      className="relative z-20 w-full max-w-md space-y-4 rounded-2xl border border-white/15 bg-white/[0.06] p-8 text-white shadow-2xl backdrop-blur-2xl"
    >
      <h1 className="bg-gradient-to-r from-cyan-300 via-blue-400 to-emerald-400 bg-clip-text text-center text-3xl font-extrabold text-transparent">
        TradeSim PRO
      </h1>

      <p className="text-center text-sm text-slate-300">
        Paper trade Indian stocks with virtual capital and live market simulation.
      </p>

      {signupSuccess && <p className="text-sm text-emerald-300">Account created successfully. Please sign in.</p>}
      {authError && <p className="text-sm text-red-300">{authError}</p>}

      <input
        id="login-email"
        name="email"
        autoComplete="email"
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => onEmailChange(e.target.value)}
        className="w-full rounded-lg border border-slate-500/60 bg-black/45 px-4 py-2.5 text-white outline-none transition focus:border-cyan-400 focus:shadow-[0_0_20px_rgba(34,211,238,0.35)]"
        required
      />

      <input
        id="login-password"
        name="password"
        autoComplete="current-password"
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => onPasswordChange(e.target.value)}
        className="w-full rounded-lg border border-slate-500/60 bg-black/45 px-4 py-2.5 text-white outline-none transition focus:border-emerald-400 focus:shadow-[0_0_20px_rgba(16,185,129,0.35)]"
        required
      />

      <button
        disabled={loading || inProgress}
        className="w-full rounded-lg bg-gradient-to-r from-blue-500 to-emerald-500 py-2.5 font-semibold text-white transition duration-200 hover:scale-[1.02] hover:shadow-[0_0_28px_rgba(59,130,246,0.45)] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {loading || inProgress ? 'Signing in...' : 'Login'}
      </button>

      <Link
        href="/signup"
        className="block w-full rounded-lg border border-slate-500/70 py-2.5 text-center text-sm transition hover:bg-white/10 hover:shadow-[0_0_22px_rgba(148,163,184,0.2)]"
      >
        Signup
      </Link>
    </motion.form>
  );
}
