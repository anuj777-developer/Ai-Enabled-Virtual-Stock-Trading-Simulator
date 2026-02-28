import Portfolio from '../../models/Portfolio';
import SocialProfile from '../../models/SocialProfile';
import CommunitySentiment from '../../models/CommunitySentiment';
import User from '../../models/User';
import { tradeExecutionService } from './tradeExecutionService';

export class SocialService {
  async getOrCreateProfile(userId: string) {
    let profile = await SocialProfile.findOne({ userId });
    if (!profile) {
      profile = await SocialProfile.create({ userId });
    }
    return profile;
  }

  async followTrader(userId: string, traderId: string) {
    if (userId === traderId) throw new Error('Cannot follow yourself');

    const [profile, target] = await Promise.all([
      this.getOrCreateProfile(userId),
      this.getOrCreateProfile(traderId)
    ]);

    const exists = profile.following.some((id) => String(id) === traderId);
    if (!exists) {
      profile.following.push(target.userId);
      target.followerCount += 1;
      await Promise.all([profile.save(), target.save()]);
    }

    return profile;
  }

  async unfollowTrader(userId: string, traderId: string) {
    const [profile, target] = await Promise.all([
      this.getOrCreateProfile(userId),
      this.getOrCreateProfile(traderId)
    ]);

    const before = profile.following.length;
    profile.following = profile.following.filter((id) => String(id) !== traderId);
    if (profile.following.length < before) {
      target.followerCount = Math.max(0, target.followerCount - 1);
      await Promise.all([profile.save(), target.save()]);
    }

    return profile;
  }

  async setPublicPortfolio(userId: string, enabled: boolean) {
    const profile = await this.getOrCreateProfile(userId);
    profile.isPublicPortfolio = enabled;
    await profile.save();
    return profile;
  }

  async getPublicPortfolio(targetUserId: string) {
    const profile = await this.getOrCreateProfile(targetUserId);
    if (!profile.isPublicPortfolio) {
      throw new Error('Portfolio is private');
    }

    const [user, portfolio] = await Promise.all([
      User.findById(targetUserId).select('name email'),
      Portfolio.findOne({ userId: targetUserId })
    ]);

    return {
      user,
      profile: {
        followerCount: profile.followerCount,
        reputationScore: profile.reputationScore,
        copyTradeCount: profile.copyTradeCount
      },
      holdings: portfolio?.holdings || []
    };
  }

  async copyTrade(userId: string, leaderId: string, symbol: string, quantity: number) {
    const targetProfile = await this.getOrCreateProfile(leaderId);
    const leaderPortfolio = await Portfolio.findOne({ userId: leaderId });
    if (!leaderPortfolio) throw new Error('Leader portfolio unavailable');

    const leaderHolding = leaderPortfolio.holdings.find((h) => h.symbol === symbol.toUpperCase());
    if (!leaderHolding) throw new Error('Leader does not hold this symbol');

    const qty = Math.max(1, Math.min(quantity, Number(leaderHolding.quantity || quantity)));
    const result = await tradeExecutionService.executeTrade({
      userId,
      symbol,
      quantity: qty,
      side: 'BUY',
      orderType: 'MARKET',
      metadata: {
        strategyTag: `copy:${leaderId}`
      }
    });

    targetProfile.copyTradeCount += 1;
    await targetProfile.save();
    return result;
  }

  async voteSentiment(userId: string, symbol: string, vote: 'BULLISH' | 'BEARISH') {
    const normSymbol = symbol.toUpperCase();
    let sentiment = await CommunitySentiment.findOne({ symbol: normSymbol });
    if (!sentiment) {
      sentiment = await CommunitySentiment.create({ symbol: normSymbol, upVotes: 0, downVotes: 0, voters: [] });
    }

    const existing = sentiment.voters.find((v) => String(v.userId) === userId);
    if (existing) {
      if (existing.vote === vote) return sentiment;
      if (existing.vote === 'BULLISH') sentiment.upVotes = Math.max(0, sentiment.upVotes - 1);
      if (existing.vote === 'BEARISH') sentiment.downVotes = Math.max(0, sentiment.downVotes - 1);
      existing.vote = vote;
      existing.updatedAt = new Date();
    } else {
      sentiment.voters.push({ userId: (userId as any), vote, updatedAt: new Date() } as any);
    }

    if (vote === 'BULLISH') sentiment.upVotes += 1;
    else sentiment.downVotes += 1;

    await sentiment.save();
    return sentiment;
  }

  async getSentiment(symbol: string) {
    const normSymbol = symbol.toUpperCase();
    const sentiment = await CommunitySentiment.findOne({ symbol: normSymbol });
    if (!sentiment) {
      return { symbol: normSymbol, upVotes: 0, downVotes: 0, bullishPercent: 0, bearishPercent: 0 };
    }

    const total = sentiment.upVotes + sentiment.downVotes;
    return {
      symbol: normSymbol,
      upVotes: sentiment.upVotes,
      downVotes: sentiment.downVotes,
      bullishPercent: total > 0 ? Number(((sentiment.upVotes / total) * 100).toFixed(2)) : 0,
      bearishPercent: total > 0 ? Number(((sentiment.downVotes / total) * 100).toFixed(2)) : 0
    };
  }
}

export const socialService = new SocialService();
