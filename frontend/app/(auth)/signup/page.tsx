'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';

export default function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { signup, loading, authError } = useAuthStore();
  const router = useRouter();

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await signup(name, email, password);
    if (!ok) {
      return;
    }
    router.push('/trading-world');
  };

  return (
    <div className="min-h-screen grid place-items-center p-6">
      <form onSubmit={onSubmit} className="card p-6 w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold">Signup</h1>
        {authError && <p className="text-loss text-sm">{authError}</p>}
        <input id="signup-name" name="name" autoComplete="name" className="trading-input" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required />
        <input id="signup-email" name="email" autoComplete="email" className="trading-input" placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input id="signup-password" name="password" autoComplete="new-password" className="trading-input" placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button disabled={loading} className="w-full py-2 rounded-lg bg-accent-blue text-white">{loading ? 'Creating...' : 'Create Account'}</button>
        <p className="text-sm text-text-secondary">Back to <Link className="text-accent-blue" href="/trading-world">Trading World</Link></p>
      </form>
    </div>
  );
}
