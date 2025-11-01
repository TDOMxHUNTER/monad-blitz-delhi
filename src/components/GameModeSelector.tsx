'use client';

import { useRouter } from 'next/navigation';

export const GameModeSelector = () => {
  const router = useRouter();

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 gap-8 p-6">
      <h1 className="text-5xl font-bold text-white mb-4">♟️ Monad Chess</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl">
        {/* Player vs Player */}
        <button
          onClick={() => router.push('/lobby/pvp')}
          className="p-8 bg-gradient-to-br from-blue-500 to-blue-700 rounded-xl hover:scale-105 transition-transform shadow-lg"
        >
          <div className="text-4xl mb-3">👥</div>
          <h2 className="text-2xl font-bold text-white mb-2">Player vs Player</h2>
          <p className="text-blue-100">Play against another player on-chain with smart accounts</p>
          <p className="text-xs text-blue-200 mt-3">💰 Earn bet amounts • ⚡ Gasless moves</p>
        </button>

        {/* Player vs AI */}
        <button
          onClick={() => router.push('/game/ai')}
          className="p-8 bg-gradient-to-br from-purple-500 to-purple-700 rounded-xl hover:scale-105 transition-transform shadow-lg"
        >
          <div className="text-4xl mb-3">🤖</div>
          <h2 className="text-2xl font-bold text-white mb-2">Player vs AI</h2>
          <p className="text-purple-100">Challenge Stockfish AI with adjustable difficulty</p>
          <p className="text-xs text-purple-200 mt-3">🎯 Practice & Learn • ⚡ Instant moves</p>
        </button>
      </div>

      <div className="text-slate-300 text-sm mt-4">
        <p>Built on Monad Testnet • Powered by Stockfish.js</p>
      </div>
    </div>
  );
};
