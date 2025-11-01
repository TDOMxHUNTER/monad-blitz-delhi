'use client';

import { useEffect, useState } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { useChessGame } from '@/hooks/useChessGame';

interface ChessBoardProps {
  gameId: string;
  gameType: 'pvp' | 'ai';
  playerColor?: 'white' | 'black';
  aiDifficulty?: number;
  onGameEnd?: (status: string, winner?: string) => void;
}

export const ChessBoard = ({
  gameId,
  gameType,
  playerColor = 'white',
  aiDifficulty = 5,
  onGameEnd,
}: ChessBoardProps) => {
  const [game, setGame] = useState(new Chess());
  const { makeMove, gameState } = useChessGame(gameId);

  // Update the local game state when the on-chain gameState changes
  useEffect(() => {
    if (gameState) {
      setGame(new Chess(gameState.boardStateFEN));
    }
  }, [gameState]);

  const handlePieceDrop = (sourceSquare: string, targetSquare: string) => {
    // Prevent moves if it's not the player's turn
    if (game.turn() !== playerColor[0]) {
      return false;
    }

    const gameCopy = new Chess(game.fen());
    const move = gameCopy.move({
      from: sourceSquare,
      to: targetSquare,
      promotion: 'q',
    });

    if (move === null) return false; // Illegal move

    const newFEN = gameCopy.fen();

    // Optimistically update the board
    setGame(gameCopy);

    // For all game types, we now send the move to the blockchain.
    // The AI's move is handled by the backend relayer.
    makeMove(gameId, move.san, newFEN);

    if (gameCopy.isGameOver()) {
        let status = 'draw';
        let winner = 'none';
        if (gameCopy.isCheckmate()) {
            status = 'checkmate';
            winner = gameCopy.turn() === 'w' ? 'black' : 'white';
        }
        onGameEnd?.(status, winner);
    }

    return true;
  };

  const AnyChessboard = Chessboard as any;

  return (
    <div className="w-full max-w-[400px]">
      <div className="text-center text-black font-bold mb-2">
        {game.turn() === 'w' ? "White's Turn" : "Black's Turn"}
      </div>
      <AnyChessboard
        position={game.fen()}
        onPieceDrop={handlePieceDrop}
        boardOrientation={playerColor}
        arePiecesDraggable={!game.isGameOver()}
      />
    </div>
  );
};
