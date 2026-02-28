export interface User {
  _id: string;
  name: string;
  email: string;
  virtualBalance: number;
  totalInvested: number;
  initialBalance: number;
}

export interface Holding {
  symbol: string;
  companyName: string;
  quantity: number;
  averageBuyPrice: number;
  currentPrice: number;
  currentValue: number;
  profitLoss: number;
  profitLossPercent: number;
}
