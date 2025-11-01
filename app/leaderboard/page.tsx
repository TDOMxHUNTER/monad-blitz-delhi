'use client';

import { useState, useEffect } from 'react';
import { usePublicClient } from 'wagmi';
import { chessGameAddress, chessGameABI } from '@/lib/contracts';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import Link from 'next/link';

interface PlayerStats {
  player: string;
  wins: bigint;
  losses: bigint;
  score: bigint;
}

export default function LeaderboardPage() {
  const [stats, setStats] = useState<PlayerStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const publicClient = usePublicClient();

  const fetchLeaderboard = async () => {
    if (!publicClient) return;
    setIsLoading(true);

    const logs = await publicClient.getLogs({
      address: chessGameAddress,
      event: chessGameABI[4], // PlayerStatsUpdated event
      fromBlock: 'earliest',
      toBlock: 'latest',
    });

    // Process logs to get the latest stat for each player
    const latestStats = new Map<string, PlayerStats>();
    logs.forEach(log => {
      const { player, wins, losses, score } = (log as any).args;
      latestStats.set(player, { player, wins, losses, score });
    });

    const sortedStats = Array.from(latestStats.values()).sort((a, b) => Number(b.score) - Number(a.score));

    setStats(sortedStats);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchLeaderboard();
  }, [publicClient]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white">
      <div className="flex justify-between items-center mb-8">
        <Link href="/" className="text-blue-400 hover:text-blue-300">
          &larr; Back to Home
        </Link>
        <h1 className="text-4xl font-bold text-center">Leaderboard</h1>
        <ConnectButton />
      </div>

      <div className="max-w-4xl mx-auto bg-slate-800/50 rounded-xl shadow-lg p-6">
        <div className="overflow-x-auto">
          <table className="min-w-full table-auto">
            <thead className="bg-slate-700/50">
              <tr>
                <th className="px-4 py-2 text-left">Rank</th>
                <th className="px-4 py-2 text-left">Player</th>
                <th className="px-4 py-2 text-right">Score</th>
                <th className="px-4 py-2 text-right">Wins</th>
                <th className="px-4 py-2 text-right">Losses</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="text-center py-4">Loading...</td>
                </tr>
              ) : stats.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-4">No games have been completed yet.</td>
                </tr>
              ) : (
                stats.map((playerStat, index) => (
                  <tr key={playerStat.player} className="border-b border-slate-700 hover:bg-slate-700/50">
                    <td className="px-4 py-2">{index + 1}</td>
                    <td className="px-4 py-2 font-mono text-sm break-all">{playerStat.player}</td>
                    <td className="px-4 py-2 text-right font-bold">{playerStat.score.toString()}</td>
                    <td className="px-4 py-2 text-right text-green-400">{playerStat.wins.toString()}</td>
                    <td className="px-4 py-2 text-right text-red-400">{playerStat.losses.toString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
