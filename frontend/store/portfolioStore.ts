import { create } from 'zustand';

interface PortfolioState {
  refreshKey: number;
  triggerRefresh: () => void;
}

export const usePortfolioStore = create<PortfolioState>((set) => ({
  refreshKey: 0,
  triggerRefresh: () => set((s) => ({ refreshKey: s.refreshKey + 1 }))
}));
