// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

enum GameType { PlayerVsPlayer, PlayerVsAI }
enum GameStatus { Active, Checkmate, Stalemate, Draw, Abandoned }

struct Game {
    uint256 id;
    address player1;
    address player2; // address(0) for AI games
    GameType gameType;
    string boardStateFEN;
    GameStatus status;
    uint256 betAmount; // 0 for AI games (no stakes)
    address winner;
    uint256 createdAt;
    uint256 lastMoveAt;
    uint8 botDifficulty; // 1-20, ignored for PVP
}

struct PlayerStats {
    uint256 wins;
    uint256 losses;
    uint256 score;
}

contract ChessGame {
    mapping(uint256 => Game) public games;
    mapping(address => PlayerStats) public playerStats;
    uint256 public gameCounter;

    event GameCreated(uint256 indexed gameId, address indexed player1, GameType gameType, uint256 betAmount, uint8 difficulty);
    event MoveMade(uint256 indexed gameId, address indexed player, string moveNotation, string newFEN);
    event GameEnded(uint256 indexed gameId, address indexed winner, GameStatus status);
    event PlayerJoined(uint256 indexed gameId, address indexed player2);
    event PlayerStatsUpdated(address indexed player, uint256 wins, uint256 losses, uint256 score);

    // PVP: Create a new open game for anyone to join
    function createMultiplayerGame(uint256 betAmount) external payable returns (uint256) {
        require(betAmount > 0, "Bet amount must be greater than 0");
        require(msg.value == betAmount, "Must send ETH equal to the bet amount");

        uint256 gameId = gameCounter++;
        games[gameId] = Game(
            gameId,
            msg.sender,
            address(0), // Player 2 will join later
            GameType.PlayerVsPlayer,
            "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
            GameStatus.Active,
            betAmount,
            address(0),
            block.timestamp,
            block.timestamp,
            0
        );

        emit GameCreated(gameId, msg.sender, GameType.PlayerVsPlayer, betAmount, 0);
        return gameId;
    }

    // PVP: Join an existing open game
    function joinGame(uint256 gameId) external payable {
        Game storage game = games[gameId];
        require(game.player1 != address(0), "Game does not exist");
        require(game.gameType == GameType.PlayerVsPlayer, "Not a PVP game");
        require(game.player2 == address(0), "Game is already full");
        require(game.player1 != msg.sender, "You cannot join your own game");
        require(msg.value == game.betAmount, "Bet must match player 1");

        game.player2 = msg.sender;
        emit PlayerJoined(gameId, msg.sender);
    }

    // PVA: Create game against AI bot
    function createAIGame(uint8 botDifficulty) external returns (uint256) {
        require(botDifficulty >= 1 && botDifficulty <= 20, "Invalid difficulty");

        uint256 gameId = gameCounter++;
        games[gameId] = Game(
            gameId,
            msg.sender,
            address(0), // No player2 for AI games
            GameType.PlayerVsAI,
            "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
            GameStatus.Active,
            0, // No bet in AI games
            address(0),
            block.timestamp,
            block.timestamp,
            botDifficulty
        );

        emit GameCreated(gameId, msg.sender, GameType.PlayerVsAI, 0, botDifficulty);
        return gameId;
    }

    // Make move - works for both PVP and PVA
    function makeMove(uint256 gameId, string memory moveNotation, string memory newFEN) external {
        Game storage game = games[gameId];
        require(game.status == GameStatus.Active, "Game not active");
        require(game.player1 != address(0), "Game does not exist");

        if (game.gameType == GameType.PlayerVsPlayer) {
            require(msg.sender == game.player1 || msg.sender == game.player2, "Not a player");
        } else {
            // For PVA, a trusted relayer submits the AI's moves
        }

        game.boardStateFEN = newFEN;
        game.lastMoveAt = block.timestamp;

        emit MoveMade(gameId, msg.sender, moveNotation, newFEN);
    }

    function endGame(uint256 gameId, GameStatus endStatus, address winner) external {
        Game storage game = games[gameId];
        require(game.status == GameStatus.Active, "Game not active");
        // In a real system, this should be callable only by a trusted relayer or by the players themselves under certain conditions

        game.status = endStatus;
        game.winner = winner;

        if (endStatus == GameStatus.Checkmate) {
            address loser = (winner == game.player1) ? game.player2 : game.player1;
            _updatePlayerStats(winner, loser);
        }
        
        emit GameEnded(gameId, winner, endStatus);
    }

    function _updatePlayerStats(address winner, address loser) internal {
        playerStats[winner].wins++;
        playerStats[winner].score += 10;
        emit PlayerStatsUpdated(winner, playerStats[winner].wins, playerStats[winner].losses, playerStats[winner].score);

        if (loser != address(0)) {
            playerStats[loser].losses++;
            if (playerStats[loser].score >= 5) {
                playerStats[loser].score -= 5;
            }
            emit PlayerStatsUpdated(loser, playerStats[loser].wins, playerStats[loser].losses, playerStats[loser].score);
        }
    }


    function claimVictory(uint256 gameId) external {
        Game storage game = games[gameId];
        require(game.status != GameStatus.Active, "Game still active");
        require(game.winner == msg.sender, "Not the winner");
        require(game.betAmount > 0, "No prize to claim");

        uint256 prize = game.betAmount * 2; // Winner gets both bets
        game.betAmount = 0; // Prevent re-claiming

        (bool success, ) = msg.sender.call{value: prize}("");
        require(success, "Transfer failed");
    }

    function getGame(uint256 gameId) external view returns (Game memory) {
        return games[gameId];
    }
}
