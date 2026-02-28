import { create } from 'zustand';

interface MarketState {
  symbols: string[];
  setSymbols: (symbols: string[]) => void;
}

export const useMarketStore = create<MarketState>((set) => ({
  symbols: [],
  setSymbols: (symbols) => set({ symbols })
}));
