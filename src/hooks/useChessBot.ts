'use client';

import { useEffect, useRef, useState } from 'react';

export const useChessBot = () => {
  const workerRef = useRef<Worker | null>(null);
  const [botMove, setBotMove] = useState<string | null>(null);
  const [isThinking, setIsThinking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Create Web Worker for Stockfish
    workerRef.current = new Worker(
      new URL('../../lib/stockfishWorker.ts', import.meta.url),
      { type: 'module' }
    );

    workerRef.current.onmessage = (event: MessageEvent) => {
      const { id, bestMove, status, info } = event.data;

      if (status === 'thinking') {
        // Optional: Update UI with engine analysis (depth, eval score)
        // console.log('Engine:', info);
      } else if (status === 'complete') {
        setBotMove(bestMove);
        setIsThinking(false);
      }
    };

    workerRef.current.onerror = (err) => {
      setError(`Stockfish error: ${err.message}`);
      setIsThinking(false);
    };

    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
      }
    };
  }, []);

  const requestBotMove = (fen: string, difficulty: number = 5) => {
    if (!workerRef.current) {
      setError('Stockfish engine not initialized');
      return;
    }

    setBotMove(null);
    setIsThinking(true);
    setError(null);

    const depth = Math.max(1, Math.min(20, difficulty));

    workerRef.current.postMessage({ command: 'position', fen, id: Date.now() });
    workerRef.current.postMessage({ command: 'go', depth, id: Date.now() });
  };

  return { botMove, isThinking, error, requestBotMove };
};
