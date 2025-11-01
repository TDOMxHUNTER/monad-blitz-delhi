'use client';

import { useState, useEffect } from 'react';
import { useContractRead, useContractWrite, useWaitForTransaction } from 'wagmi';
import { chessGameABI, chessGameAddress } from '@/lib/contracts';

export const useChessGame = (initialGameId: string | null = null) => {
  const [gameId, setGameId] = useState<string | null>(initialGameId);

  // Read game state
  const { data: gameState, refetch: refetchGameState } = useContractRead({
    address: chessGameAddress,
    abi: chessGameABI,
    functionName: 'getGame',
    args: [gameId ? BigInt(gameId) : BigInt(0)],
    query: { 
      enabled: !!gameId, 
    },
  });

  // Write to makeMove
  const { data: makeMoveData, write: writeContract } = useContractWrite({
    address: chessGameAddress,
    abi: chessGameABI,
    functionName: 'makeMove',
  });

  const makeMove = (gameId: string, san: string, fen: string) => {
    writeContract({
        args: [BigInt(gameId), san, fen],
    });
  }

  const { data: makeMoveReceipt, isLoading: isMoveLoading, isSuccess: isMoveSuccess } = useWaitForTransaction({
    hash: makeMoveData?.hash,
  });

  useEffect(() => {
    if (isMoveSuccess && makeMoveReceipt) {
      refetchGameState();
    }
  }, [isMoveSuccess, makeMoveReceipt, refetchGameState]);

  return {
    gameId,
    setGameId,
    gameState,
    makeMove,
    isMoveLoading,
    isMoveSuccess,
  };
};
