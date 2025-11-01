'use client';

import { useState, useEffect } from 'react';
import { ChessBoard } from '@/components/ChessBoard';
import { useContractWrite, useWaitForTransaction } from 'wagmi';
import { chessGameAddress, chessGameABI } from '@/lib/contracts';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { decodeEventLog } from 'viem';

export default function AIGamePage() {
  const [difficulty, setDifficulty] = useState(5);
  const [gameId, setGameId] = useState<string | null>(null);
  const [gameResult, setGameResult] = useState<{ status: string; winner: string } | null>(null);

  // Wagmi v2+ write contract hook
  const { data: txHash, isLoading: isCreating, write: writeContract } = useContractWrite({
    address: chessGameAddress,
    abi: chessGameABI,
    functionName: 'createAIGame',
  });
  // Transaction receipt
  const { data: receipt, isSuccess } = useWaitForTransaction({ hash: txHash?.hash });

  // Get gameId from event logs
  useEffect(() => {
    if (isSuccess && receipt) {
      for (const log of receipt.logs) {
        try {
          const decodedLog = decodeEventLog({
            abi: chessGameABI,
            data: log.data,
            topics: log.topics,
          });
          if (decodedLog.eventName === 'GameCreated') {
            const gameIdFromEvent = (decodedLog.args as { gameId: bigint }).gameId;
            setGameId(gameIdFromEvent.toString());
            break;
          }
        } catch {}
      }
    }
  }, [isSuccess, receipt, chessGameABI]);

  // Start the AI game
  const handleStartGame = () => {
    writeContract({
      args: [difficulty],
    });
  };

  // Reset for play again
  const handlePlayAgain = () => {
    setGameId(null);
    setGameResult(null);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-6">
      <div style={{ position: 'absolute', top: '1rem', right: '1rem' }}>
        <ConnectButton />
      </div>

      <h1 className="text-4xl font-bold text-white mb-8">♟️ Chess vs Stockfish</h1>

      {/* Start by selecting difficulty and launching the game */}
      {!gameId && !gameResult && (
        <div className="bg-white p-8 rounded-xl shadow-2xl max-w-md">
          <h2 className="text-2xl font-bold mb-6 text-center">Select Difficulty</h2>
          <div className="space-y-4 mb-6">
            {[3, 5, 10, 15, 20].map((level) => (
              <label
                key={level}
                className="flex items-center p-3 border-2 rounded-lg cursor-pointer hover:bg-gray-100"
                style={{ borderColor: difficulty === level ? '#3b82f6' : '#e5e7eb' }}
              >
                <input
                  type="radio"
                  name="difficulty"
                  value={level}
                  checked={difficulty === level}
                  onChange={() => setDifficulty(level)}
                  className="w-4 h-4"
                />
                <span className="ml-3 font-semibold">{`Level ${level}`}</span>
              </label>
            ))}
          </div>
          <button
            onClick={handleStartGame}
            disabled={isCreating}
            className="w-full px-6 py-3 bg-gradient-to-r from-purple-500 to-purple-700 text-white rounded-lg font-bold hover:scale-105 transition-transform disabled:opacity-50"
          >
            {isCreating ? 'Creating Game...' : 'Start Game'}
          </button>
        </div>
      )}

      {/* Show result when game over */}
      {gameResult && (
        <div className="bg-white p-8 rounded-xl shadow-2xl max-w-md text-center">
          <h2 className="text-3xl font-bold mb-4">
            {gameResult.winner === 'ai'
              ? '🎉 AI Won!'
              : gameResult.winner === 'player'
              ? '🏆 You Won!'
              : '🤝 Draw!'}
          </h2>
          <p className="text-gray-600 mb-6">Game ended in {gameResult.status}</p>
          <button
            onClick={handlePlayAgain}
            className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700"
          >
            Play Again
          </button>
        </div>
      )}

      {/* The chessboard: human is always white vs AI */}
      {gameId && !gameResult && (
        <div className="bg-white p-8 rounded-xl shadow-2xl">
          <h2 className="text-2xl font-bold mb-4 text-center">Game ID: {gameId}</h2>
          <ChessBoard
            gameId={gameId}
            gameType="ai"
            aiDifficulty={difficulty}
            playerColor="white" // <-- Added this line
            onGameEnd={(status, winner) => {
              setGameResult({ status, winner: winner || 'draw' });
            }}
          />
        </div>
      )}
    </div>
  );
}
