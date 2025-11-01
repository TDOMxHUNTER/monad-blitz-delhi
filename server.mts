import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

import { ethers, EventLog } from 'ethers';
import jce from 'js-chess-engine';
import { Chess } from 'chess.js';

import { chessGameAddress, chessGameABI } from './src/lib/contracts.js';
// --- Environment Variables ---
const RPC_URL = process.env.NEXT_PUBLIC_MONAD_RPC_URL;
const PRIVATE_KEY = process.env.RELAYER_PRIVATE_KEY;

if (!RPC_URL || !PRIVATE_KEY) {
  throw new Error('Missing environment variables for relayer (RPC_URL or PRIVATE_KEY)');
}

import express from 'express';
import cors from 'cors';

// --- Express Server Setup ---
const app = express();
const port = 3001;
app.use(cors());
app.use(express.json());

const domain = {
  name: 'Monad Chess',
  version: '1',
  chainId: 10143, // Monad Testnet
  verifyingContract: chessGameAddress,
} as const;

const types = {
  GaslessMoveAuth: [
    { name: 'gameId', type: 'uint256' },
    { name: 'deadline', type: 'uint256' },
  ],
};

app.post('/send-op', async (req, res) => {
    console.log('Received user operation:', req.body);

    const { gameId, player, authorization, move } = req.body;

    try {
        // This is a simplified verification. A real paymaster would do more.
        const deadline = BigInt(Math.floor(Date.now() / 1000) + 60 * 60);

        const recoveredAddress = ethers.verifyTypedData(
            domain,
            types,
            { gameId: BigInt(gameId), deadline },
            authorization
        );

        if (recoveredAddress.toLowerCase() !== player.toLowerCase()) {
            return res.status(401).json({ message: 'Invalid signature' });
        }

        console.log('Signature verified. Submitting move for player:', player);

        const tx = await contract.makeMove(gameId, move.san, move.fen);
        await tx.wait();

        console.log(`Move submitted successfully! Tx hash: ${tx.hash}`);
        res.status(200).json({ message: 'Move submitted', txHash: tx.hash });

    } catch (error) {
        console.error('Error processing user operation:', error);
        res.status(500).json({ message: 'Error processing operation' });
    }
});

// --- Ethers & Contract Setup ---
const provider = new ethers.JsonRpcProvider(RPC_URL);
const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
const contract = new ethers.Contract(chessGameAddress, chessGameABI, wallet);

async function main() {
    app.listen(port, () => {
        console.log(`Paymaster server listening on port ${port}`);
    });

    console.log('Backend Relayer started.');
    let lastPolledBlock = await provider.getBlockNumber();
    console.log('Starting to poll for moves from block: ' + lastPolledBlock);

    setInterval(async () => {
        try {
            const currentBlock = await provider.getBlockNumber();
            if (currentBlock <= lastPolledBlock) {
                return; // No new blocks
            }

            const events = await contract.queryFilter('MoveMade', lastPolledBlock + 1, currentBlock);

            for (const event of events) {
                const { gameId, player, moveNotation, newFEN } = (event as EventLog).args;

                console.log('\n--- Polled MoveMade Event ---');
                console.log('Game ID: ' + gameId.toString());
                console.log('Player: ' + player);
                console.log('New FEN: ' + newFEN);

                const game = await contract.getGame(gameId);

                if (game.gameType === 1 && player.toLowerCase() === game.player1.toLowerCase()) {
                    console.log('AI\'s turn to move...');

                    const chess = new Chess(newFEN);
                    if (chess.isGameOver()) {
                        console.log('Game is over, no move to make.');
                        continue; // Continue to next event
                    }

                    const difficulty = Math.min(4, Math.max(0, Math.floor(game.botDifficulty / 4)));
                    console.log('Calculating AI move with difficulty (level): ' + difficulty);

                    const game_engine = new jce.Game(newFEN);
                    const aiMove = game_engine.aiMove(difficulty);
                    const from = Object.keys(aiMove)[0];
                    const to = aiMove[from];

                    console.log('AI calculated move: ' + from + to);

                    const aiChess = new Chess(newFEN);
                    const moveResult = aiChess.move({ from, to, promotion: 'q' });

                    if (moveResult) {
                        const finalFEN = aiChess.fen();
                        console.log('Submitting AI move to the contract...');
                        
                        const tx = await contract.makeMove(gameId, moveResult.san, finalFEN);
                        await tx.wait();

                        console.log('AI move submitted successfully! Tx hash: ' + tx.hash);
                    } else {
                        console.error('js-chess-engine proposed an invalid move:', aiMove);
                    }
                }
            }

            lastPolledBlock = currentBlock;
        } catch (error) {
            console.error('Error during polling loop:', error);
        }
    }, 2000); // Poll every 2 seconds
}

main().catch(error => {
    console.error("An error occurred during relayer startup:", error);
    process.exit(1);
});
