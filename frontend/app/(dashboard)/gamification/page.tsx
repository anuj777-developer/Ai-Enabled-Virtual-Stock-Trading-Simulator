'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function GamificationPage() {
  const [profile, setProfile] = useState<any>(null);
  const [achievements, setAchievements] = useState<string[]>([]);
  const [weekly, setWeekly] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      api.get('/api/gamification/profile'),
      api.get('/api/gamification/achievements'),
      api.get('/api/gamification/leaderboard/weekly')
    ])
      .then(([p, a, w]) => {
        setProfile(p.data.data);
        setAchievements(a.data.data?.achievements || []);
        setWeekly(w.data.data || []);
      })
      .catch(() => undefined);
  }, []);

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Gamification Hub</h1>
        <p className="text-sm text-text-secondary mt-1">XP, achievements, rank tiers, and weekly reset leaderboard.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="card p-4"><p className="text-xs text-text-muted">XP</p><p className="mono text-lg">{profile?.xp ?? 0}</p></div>
        <div className="card p-4"><p className="text-xs text-text-muted">Level</p><p className="mono text-lg">{profile?.level ?? 1}</p></div>
        <div className="card p-4"><p className="text-xs text-text-muted">Tier</p><p className="mono text-lg">{profile?.rankTier ?? 'BRONZE'}</p></div>
        <div className="card p-4"><p className="text-xs text-text-muted">Weekly XP</p><p className="mono text-lg">{profile?.weeklyXp ?? 0}</p></div>
      </div>

      <div className="card p-4">
        <h2 className="font-semibold mb-2">Achievements</h2>
        <div className="flex flex-wrap gap-2">
          {achievements.length === 0 ? <span className="text-sm text-text-secondary">No achievements unlocked yet.</span> : achievements.map((a) => (
            <span key={a} className="px-2 py-1 rounded-md border border-accent-blue/40 bg-accent-blue/10 text-xs">{a}</span>
          ))}
        </div>
      </div>

      <div className="card p-4 overflow-x-auto">
        <h2 className="font-semibold mb-2">Weekly Leaderboard</h2>
        <table className="trading-table text-sm">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Name</th>
              <th className="text-right">Weekly XP</th>
              <th className="text-right">Level</th>
              <th className="text-right">Tier</th>
            </tr>
          </thead>
          <tbody>
            {weekly.map((row) => (
              <tr key={row.userId || row.rank}>
                <td>#{row.rank}</td>
                <td>{row.name}</td>
                <td className="text-right mono">{row.weeklyXp}</td>
                <td className="text-right mono">{row.level}</td>
                <td className="text-right mono">{row.rankTier}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
