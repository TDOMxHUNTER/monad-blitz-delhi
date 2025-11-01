// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract ChessValidator {
    /**
     * @dev This is a placeholder for move validation.
     * In our architecture, the move validation is handled by chess.js on the frontend
     * and the backend relayer before submitting the transaction.
     * The result (the new FEN) is passed to the ChessGame contract.
     * This contract could be used for more complex on-chain validation in the future.
     */
    function validateMove(
        string memory fen,
        string memory move
    ) external pure returns (bool) {
        // For now, we trust the off-chain validation.
        return true;
    }
}
