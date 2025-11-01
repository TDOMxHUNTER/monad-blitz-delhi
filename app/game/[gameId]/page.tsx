'use client';

import { ChessBoard } from '@/components/ChessBoard';
import { useChessGame } from '@/hooks/useChessGame';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount } from 'wagmi';
import { formatEther } from 'viem';

const GameStatus = {
  0: 'Active',
  1: 'Checkmate',
  2: 'Stalemate',
  3: 'Draw',
  4: 'Abandoned',
};

export default function GamePage({ params }: { params: { gameId: string } }) {
  const { gameState } = useChessGame(params.gameId);
  const { address } = useAccount();

  if (!gameState) {
    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 text-white">
            <p>Loading game data...</p>
        </div>
    );
  }

  const playerColor = address?.toLowerCase() === gameState.player1.toLowerCase() ? 'white' : 'black';
  const opponentAddress = playerColor === 'white' ? gameState.player2 : gameState.player1;

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-6">
      <div style={{ position: 'absolute', top: '1rem', right: '1rem' }}>
        <ConnectButton />
      </div>

      <div className="bg-white p-8 rounded-xl shadow-2xl flex flex-col md:flex-row gap-8">
        <div className="flex-grow">
          <ChessBoard
            gameId={params.gameId}
            gameType="pvp"
            playerColor={playerColor}
          />
        </div>
        <div className="w-full md:w-64 bg-slate-100 p-4 rounded-lg">
          <h2 className="text-xl font-bold mb-4">Game Info</h2>
          <div className="space-y-2 text-sm">
            <p><strong>Game ID:</strong> {params.gameId}</p>
            <p><strong>Bet Amount:</strong> {formatEther(gameState.betAmount)} MON</p>
            <p><strong>Your Color:</strong> {playerColor}</p>
            <p><strong>Opponent:</strong></p>
            <p className="break-all">{opponentAddress}</p>
            <hr className="my-2"/>
            <p><strong>Status:</strong> {GameStatus[gameState.status as keyof typeof GameStatus]}</p>
            <p><strong>Turn:</strong> {gameState.boardStateFEN.split(' ')[1] === 'w' ? 'White' : 'Black'}</p>
          </div>
        </div>
      </div>
    </div>
  );
}