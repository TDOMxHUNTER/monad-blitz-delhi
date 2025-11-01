'use client';

import { useState, useEffect } from 'react';
import { useContractWrite, useWaitForTransaction, usePublicClient } from 'wagmi';
import { chessGameAddress, chessGameABI } from '@/lib/contracts';
import { parseEther, formatEther, decodeEventLog } from 'viem';
import { useRouter } from 'next/navigation';
import { ConnectButton } from '@rainbow-me/rainbowkit';

export default function PVPLobbyPage() {
  const [betAmount, setBetAmount] = useState('0.1');
  const [availableGames, setAvailableGames] = useState<any[]>([]);
  const router = useRouter();
  const publicClient = usePublicClient();

  // --- Contract Interactions ---

  // 1. Create Game
  const { data: createGameData, write: createMultiplayerGame } = useContractWrite({
    address: chessGameAddress,
    abi: chessGameABI,
    functionName: 'createMultiplayerGame',
  });

  const { data: createGameReceipt, isLoading: isCreateGameLoading, isSuccess: isCreateGameSuccess } = useWaitForTransaction({
    hash: createGameData?.hash,
  });

  useEffect(() => {
    if (isCreateGameSuccess && createGameReceipt) {
      const gameId = findGameIdInLogs(createGameReceipt.logs);
      if (gameId) {
        router.push(`/game/${gameId}`);
      }
    }
  }, [isCreateGameSuccess, createGameReceipt, router]);

  // 2. Join Game
  const { data: joinGameData, write: joinGame } = useContractWrite({
    address: chessGameAddress,
    abi: chessGameABI,
    functionName: 'joinGame',
  });

  const { data: joinGameReceipt, isLoading: isJoinGameLoading, isSuccess: isJoinGameSuccess } = useWaitForTransaction({
    hash: joinGameData?.hash,
  });

  useEffect(() => {
    if (isJoinGameSuccess && joinGameReceipt) {
      alert('Successfully joined game! The page will now refresh.');
      fetchAvailableGames();
    }
  }, [isJoinGameSuccess, joinGameReceipt]);

  // --- Logic --- 

  const handleCreateGame = () => {
    const bet = parseEther(betAmount);
    createMultiplayerGame({ 
        args: [bet], 
        value: bet 
    });
  };

  const handleJoinGame = (game: any) => {
    joinGame({ 
        args: [game.gameId], 
        value: game.betAmount 
    });
  };

  const findGameIdInLogs = (logs: any[]) => {
    for (const log of logs) {
      try {
        const decodedLog = decodeEventLog({ abi: chessGameABI, data: log.data, topics: log.topics });
        if (decodedLog.eventName === 'GameCreated') {
          return (decodedLog.args as { gameId: bigint }).gameId.toString();
        }
      } catch {}
    }
    return null;
  };

  const fetchAvailableGames = async () => {
    if (!publicClient) return;

    // Get all games that have been created
    const createdLogs = await publicClient.getLogs({
      address: chessGameAddress,
      event: chessGameABI[0], // GameCreated Event
      fromBlock: 'earliest',
      toBlock: 'latest',
    });

    // Get all games that have been joined
    const joinedLogs = await publicClient.getLogs({
      address: chessGameAddress,
      event: chessGameABI[3], // PlayerJoined Event
      fromBlock: 'earliest',
      toBlock: 'latest',
    });

    const joinedGameIds = new Set(joinedLogs.map(log => (log as any).args.gameId.toString()));

    const openGames = createdLogs
      .filter(log => (log as any).args.gameType === 0) // Filter for PVP games
      .filter(log => !joinedGameIds.has((log as any).args.gameId.toString()))
      .map(log => ({
        gameId: (log as any).args.gameId,
        player1: (log as any).args.player1,
        betAmount: (log as any).args.betAmount,
      }));

    setAvailableGames(openGames);
  };

  useEffect(() => {
    fetchAvailableGames();
  }, [publicClient]);


  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-6">
      <div style={{ position: 'absolute', top: '1rem', right: '1rem' }}>
        <ConnectButton />
      </div>
      <h1 className="text-4xl font-bold text-white mb-8 text-center">Create or Join a Game</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
        {/* Create Game */}
        <div className="bg-white p-6 rounded-xl shadow-lg">
          <h2 className="text-2xl font-bold mb-4">New Game</h2>
          <input
            type="number"
            value={betAmount}
            onChange={(e) => setBetAmount(e.target.value)}
            placeholder="Bet amount (MON)"
            className="w-full p-3 border-2 rounded-lg mb-4"
            step="0.01"
          />
          <button
            onClick={handleCreateGame}
            disabled={isCreateGameLoading}
            className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 disabled:opacity-50"
          >
            {isCreateGameLoading ? 'Creating Game...' : 'Create Game'}
          </button>
        </div>

        {/* Available Games */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-lg">
          <h2 className="text-2xl font-bold mb-4">Available Games</h2>
          <button onClick={fetchAvailableGames} className="mb-4 px-4 py-2 bg-gray-200 rounded-lg">Refresh</button>
          <div className="space-y-2">
            {availableGames.length === 0 ? (
              <p className="text-gray-500">No games available. Create one or refresh the list!</p>
            ) : (
              availableGames.map(game => (
                <div key={game.gameId.toString()} className="border-b p-3 flex justify-between items-center">
                  <div>
                    <p><strong>Game ID:</strong> {game.gameId.toString()}</p>
                    <p><strong>Bet:</strong> {formatEther(game.betAmount)} MON</p>
                    <p className="text-xs break-all"><strong>Creator:</strong> {game.player1}</p>
                  </div>
                  <button 
                    onClick={() => handleJoinGame(game)}
                    disabled={isJoinGameLoading}
                    className="px-4 py-2 bg-green-600 text-white rounded disabled:opacity-50"
                  >
                    Join
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
