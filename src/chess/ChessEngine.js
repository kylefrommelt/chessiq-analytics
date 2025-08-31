const { Chess } = require('chess.js');

class ChessEngine {
  constructor() {
    this.game = new Chess();
    this.moveHistory = [];
    this.evaluationHistory = [];
  }

  /**
   * Load a game from PGN string
   * @param {string} pgn - PGN notation of the game
   * @returns {boolean} - Success status
   */
  loadPGN(pgn) {
    try {
      this.game = new Chess();
      this.game.loadPgn(pgn);
      this.moveHistory = this.game.history({ verbose: true });
      this.evaluationHistory = [];
      return true;
    } catch (error) {
      console.error('Error loading PGN:', error);
      return false;
    }
  }

  /**
   * Load a game from FEN string
   * @param {string} fen - FEN notation of the position
   * @returns {boolean} - Success status
   */
  loadFEN(fen) {
    try {
      this.game = new Chess(fen);
      return true;
    } catch (error) {
      console.error('Error loading FEN:', error);
      return false;
    }
  }

  /**
   * Get current board position as FEN
   * @returns {string} - FEN string
   */
  getFEN() {
    return this.game.fen();
  }

  /**
   * Get game moves in various formats
   * @param {Object} options - Options for move format
   * @returns {Array} - Array of moves
   */
  getMoves(options = {}) {
    return this.game.history(options);
  }

  /**
   * Get current board state
   * @returns {Array} - 8x8 board array
   */
  getBoard() {
    return this.game.board();
  }

  /**
   * Check if game is over
   * @returns {boolean} - Game over status
   */
  isGameOver() {
    return this.game.isGameOver();
  }

  /**
   * Get game result
   * @returns {string} - Game result (1-0, 0-1, 1/2-1/2, or *)
   */
  getResult() {
    if (this.game.isCheckmate()) {
      return this.game.turn() === 'w' ? '0-1' : '1-0';
    } else if (this.game.isDraw()) {
      return '1/2-1/2';
    }
    return '*';
  }

  /**
   * Get legal moves for current position
   * @returns {Array} - Array of legal moves
   */
  getLegalMoves() {
    return this.game.moves({ verbose: true });
  }

  /**
   * Make a move
   * @param {string|Object} move - Move in SAN or move object
   * @returns {Object|null} - Move object or null if invalid
   */
  makeMove(move) {
    try {
      const moveObj = this.game.move(move);
      if (moveObj) {
        this.moveHistory = this.game.history({ verbose: true });
      }
      return moveObj;
    } catch (error) {
      console.error('Invalid move:', error);
      return null;
    }
  }

  /**
   * Undo last move
   * @returns {Object|null} - Undone move object
   */
  undoMove() {
    const move = this.game.undo();
    if (move) {
      this.moveHistory = this.game.history({ verbose: true });
    }
    return move;
  }

  /**
   * Reset game to starting position
   */
  reset() {
    this.game = new Chess();
    this.moveHistory = [];
    this.evaluationHistory = [];
  }

  /**
   * Get game metadata (headers)
   * @returns {Object} - Game headers
   */
  getHeaders() {
    return this.game.header();
  }

  /**
   * Get current turn
   * @returns {string} - 'w' for white, 'b' for black
   */
  getTurn() {
    return this.game.turn();
  }

  /**
   * Check if position is check
   * @returns {boolean} - Check status
   */
  isCheck() {
    return this.game.isCheck();
  }

  /**
   * Check if position is checkmate
   * @returns {boolean} - Checkmate status
   */
  isCheckmate() {
    return this.game.isCheckmate();
  }

  /**
   * Check if position is stalemate
   * @returns {boolean} - Stalemate status
   */
  isStalemate() {
    return this.game.isStalemate();
  }

  /**
   * Get PGN string of current game
   * @returns {string} - PGN notation
   */
  getPGN() {
    return this.game.pgn();
  }

  /**
   * Navigate to specific move number
   * @param {number} moveNumber - Move number to navigate to
   * @returns {boolean} - Success status
   */
  goToMove(moveNumber) {
    try {
      // Reset and replay moves up to the specified move
      const pgn = this.getPGN();
      this.game = new Chess();
      this.game.loadPgn(pgn);
      
      // Undo moves to get to the desired position
      const currentMoveCount = this.moveHistory.length;
      const movesToUndo = currentMoveCount - moveNumber;
      
      for (let i = 0; i < movesToUndo; i++) {
        this.game.undo();
      }
      
      return true;
    } catch (error) {
      console.error('Error navigating to move:', error);
      return false;
    }
  }
}

module.exports = { ChessEngine };
