import GamificationProfile from '../../models/GamificationProfile';

const deriveTier = (level: number): 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'DIAMOND' => {
  if (level >= 35) return 'DIAMOND';
  if (level >= 25) return 'PLATINUM';
  if (level >= 15) return 'GOLD';
  if (level >= 8) return 'SILVER';
  return 'BRONZE';
};

const unlocksFor = (p: { totalTrades: number; winningTrades: number; streakDays: number; achievements: string[] }): string[] => {
  const unlocked = new Set(p.achievements);
  if (p.totalTrades >= 1) unlocked.add('FIRST_TRADE');
  if (p.totalTrades >= 25) unlocked.add('ACTIVE_TRADER');
  if (p.winningTrades >= 10) unlocked.add('WINNER_10');
  if (p.streakDays >= 7) unlocked.add('STREAK_7D');
  return [...unlocked];
};

export class GamificationService {
  async getOrCreate(userId: string) {
    let profile = await GamificationProfile.findOne({ userId });
    if (!profile) {
      profile = await GamificationProfile.create({ userId });
    }

    if (this.shouldResetWeekly(profile.lastWeeklyResetAt)) {
      profile.weeklyXp = 0;
      profile.lastWeeklyResetAt = new Date();
      await profile.save();
    }

    return profile;
  }

  async onTradeExecuted(params: { userId: string; realizedPnL?: number }) {
    const { userId, realizedPnL = 0 } = params;
    const profile = await this.getOrCreate(userId);

    const baseXp = 15;
    const pnlBonus = realizedPnL > 0 ? Math.min(25, Math.floor(realizedPnL / 500)) : 0;
    const xpGain = baseXp + pnlBonus;

    profile.xp += xpGain;
    profile.weeklyXp += xpGain;
    profile.totalTrades += 1;
    if (realizedPnL > 0) {
      profile.winningTrades += 1;
      profile.streakDays += 1;
    } else {
      profile.streakDays = Math.max(0, profile.streakDays - 1);
    }

    profile.level = Math.max(1, Math.floor(profile.xp / 120) + 1);
    profile.rankTier = deriveTier(profile.level);
    profile.achievements = unlocksFor(profile);
    await profile.save();

    return profile;
  }

  async getWeeklyLeaderboard(limit = 50) {
    return GamificationProfile.find({}).sort({ weeklyXp: -1 }).limit(limit).populate('userId', 'name email');
  }

  private shouldResetWeekly(lastResetAt: Date) {
    const now = new Date();
    const diffMs = now.getTime() - new Date(lastResetAt).getTime();
    return diffMs >= 7 * 24 * 60 * 60 * 1000;
  }
}

export const gamificationService = new GamificationService();
