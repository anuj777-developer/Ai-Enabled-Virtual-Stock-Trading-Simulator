import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  _id: string;
  name: string;
  email: string;
  virtualBalance: number;
  totalInvested: number;
  initialBalance: number;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  authError: string | null;
  setUser: (user: User) => void;
  hydrateUser: () => Promise<void>;
  logout: () => Promise<void>;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (name: string, email: string, password: string) => Promise<boolean>;
}

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const parseJsonSafe = async (res: Response): Promise<any | null> => {
  try {
    return await res.json();
  } catch {
    return null;
  }
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      loading: false,
      authError: null,

      setUser: (user) => set({ user, isAuthenticated: true, authError: null }),
      hydrateUser: async () => {
        try {
          const res = await fetch(`${API}/api/auth/me`, {
            method: 'GET',
            credentials: 'include'
          });
          const data = await parseJsonSafe(res);
          if (!data.success || !data.data) {
            set({ user: null, token: null, isAuthenticated: false });
            return;
          }
          set({ user: data.data, isAuthenticated: true });
        } catch {
          set({ user: null, token: null, isAuthenticated: false });
        }
      },

      login: async (email, password) => {
        set({ loading: true });
        try {
          const res = await fetch(`${API}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ email: email.trim(), password })
          });
          const data = await parseJsonSafe(res);
          if (!data.success) {
            set({ authError: data?.message || 'Invalid email or password.' });
            return false;
          }
          set({ user: data.data.user, token: data.data.token, isAuthenticated: true, authError: null });
          return true;
        } catch {
          set({ authError: `Unable to sign in. Check backend at ${API}.` });
          return false;
        } finally {
          set({ loading: false });
        }
      },

      signup: async (name, email, password) => {
        set({ loading: true });
        try {
          const res = await fetch(`${API}/api/auth/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ name: name.trim(), email: email.trim(), password })
          });
          const data = await parseJsonSafe(res);
          if (!data.success) {
            set({ authError: data?.message || 'Signup failed.' });
            return false;
          }
          set({ user: null, token: null, isAuthenticated: false, authError: null });
          return true;
        } catch {
          set({ authError: 'Unable to create account. Please try again.' });
          return false;
        } finally {
          set({ loading: false });
        }
      },

      logout: async () => {
        await fetch(`${API}/api/auth/logout`, { method: 'POST', credentials: 'include' });
        set({ user: null, token: null, isAuthenticated: false, authError: null });
      }
    }),
    { name: 'tradesim-auth', partialize: (s) => ({ user: s.user, token: s.token, isAuthenticated: s.isAuthenticated }) }
  )
);
