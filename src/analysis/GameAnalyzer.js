const { ChessEngine } = require('../chess/ChessEngine.js');
const { StockfishAnalyzer } = require('./StockfishAnalyzer.js');

class GameAnalyzer {
  constructor() {
    this.chessEngine = new ChessEngine();
    this.stockfish = new StockfishAnalyzer();
    this.analysisResults = [];
    this.gameMetrics = {
      whiteAccuracy: 0,
      blackAccuracy: 0,
      totalMoves: 0,
      whiteBlunders: 0,
      blackBlunders: 0,
      whiteMistakes: 0,
      blackMistakes: 0,
      whiteInaccuracies: 0,
      blackInaccuracies: 0,
      whiteBrilliant: 0,
      blackBrilliant: 0,
      whiteGreat: 0,
      blackGreat: 0,
      whiteGood: 0,
      blackGood: 0
    };
  }

  /**
   * Analyze a complete game from PGN
   * @param {string} pgn - PGN string of the game
   * @param {Object} options - Analysis options
   * @returns {Promise<Object>} - Complete analysis results
   */
  async analyzeGame(pgn, options = {}) {
    const { 
      depth = 15, 
      timePerMove = 3000,
      skipOpeningMoves = 10,
      onProgress = null 
    } = options;

    // Load the game
    if (!this.chessEngine.loadPGN(pgn)) {
      throw new Error('Invalid PGN format');
    }

    const moves = this.chessEngine.getMoves({ verbose: true });
    this.gameMetrics.totalMoves = moves.length;
    this.analysisResults = [];

    // Reset to starting position
    this.chessEngine.reset();

    console.log(`Starting analysis of ${moves.length} moves...`);

    // Analyze each position
    for (let i = 0; i < moves.length; i++) {
      if (onProgress) {
        onProgress({
          moveNumber: i + 1,
          totalMoves: moves.length,
          percentage: Math.round(((i + 1) / moves.length) * 100)
        });
      }

      const currentFEN = this.chessEngine.getFEN();
      const move = moves[i];
      const isWhite = move.color === 'w';

      // Skip opening moves if requested
      const shouldAnalyze = i >= skipOpeningMoves || options.analyzeOpening;

      let analysis = {
        moveNumber: i + 1,
        move: move.san,
        fen: currentFEN,
        isWhite,
        evaluation: null,
        bestMove: null,
        bestEvaluation: null,
        classification: 'book',
        evalChange: 0,
        isCapture: !!move.captured,
        isCheck: move.san.includes('+'),
        isCheckmate: move.san.includes('#'),
        isCastling: move.san.includes('O'),
        timeSpent: null
      };

      if (shouldAnalyze) {
        try {
          // Analyze position before the move
          const beforeAnalysis = await this.stockfish.analyzePosition(currentFEN, {
            depth,
            time: timePerMove
          });

          // Make the move
          this.chessEngine.makeMove(move);
          const afterFEN = this.chessEngine.getFEN();

          // Analyze position after the move (from opponent's perspective)
          const afterAnalysis = await this.stockfish.analyzePosition(afterFEN, {
            depth,
            time: timePerMove
          });

          // Calculate evaluation from current player's perspective
          analysis.evaluation = isWhite ? beforeAnalysis.evaluation : -beforeAnalysis.evaluation;
          analysis.bestMove = beforeAnalysis.bestMove;
          analysis.bestEvaluation = isWhite ? beforeAnalysis.evaluation : -beforeAnalysis.evaluation;

          // If there's a previous move, calculate the evaluation change
          if (i > 0 && this.analysisResults[i - 1].evaluation !== null) {
            const prevEval = this.analysisResults[i - 1].evaluation;
            analysis.evalChange = analysis.evaluation - prevEval;
          }

          // Classify the move
          if (beforeAnalysis.bestMove && beforeAnalysis.bestMove !== move.from + move.to) {
            analysis.classification = this.classifyMoveQuality(
              analysis.evaluation,
              analysis.bestEvaluation,
              analysis.evalChange
            );
          } else {
            analysis.classification = 'best';
          }

          // Update game metrics
          this.updateGameMetrics(analysis);

        } catch (error) {
          console.error(`Error analyzing move ${i + 1}:`, error);
          analysis.evaluation = null;
          analysis.classification = 'unknown';
        }
      } else {
        // For opening moves, just make the move without analysis
        this.chessEngine.makeMove(move);
      }

      this.analysisResults.push(analysis);
    }

    // Calculate final accuracy scores
    this.calculateAccuracyScores();

    return {
      gameMetrics: this.gameMetrics,
      moves: this.analysisResults,
      pgn: pgn,
      result: this.chessEngine.getResult(),
      headers: this.chessEngine.getHeaders()
    };
  }

  /**
   * Classify move quality based on evaluation
   * @param {number} actualEval - Actual evaluation after move
   * @param {number} bestEval - Best possible evaluation
   * @param {number} evalChange - Change in evaluation
   * @returns {string} - Move classification
   */
  classifyMoveQuality(actualEval, bestEval, evalChange) {
    const evalLoss = Math.abs(actualEval - bestEval);

    // Special cases
    if (evalChange > 2.0 && actualEval > bestEval) return 'brilliant';
    if (evalLoss <= 0.1) return 'excellent';
    if (evalLoss <= 0.3) return 'good';
    if (evalLoss <= 0.6) return 'inaccuracy';
    if (evalLoss <= 1.5) return 'mistake';
    return 'blunder';
  }

  /**
   * Update game metrics based on move analysis
   * @param {Object} analysis - Move analysis object
   */
  updateGameMetrics(analysis) {
    const color = analysis.isWhite ? 'white' : 'black';
    
    switch (analysis.classification) {
      case 'brilliant':
        this.gameMetrics[`${color}Brilliant`]++;
        break;
      case 'excellent':
      case 'great':
        this.gameMetrics[`${color}Great`]++;
        break;
      case 'good':
        this.gameMetrics[`${color}Good`]++;
        break;
      case 'inaccuracy':
        this.gameMetrics[`${color}Inaccuracies`]++;
        break;
      case 'mistake':
        this.gameMetrics[`${color}Mistakes`]++;
        break;
      case 'blunder':
        this.gameMetrics[`${color}Blunders`]++;
        break;
    }
  }

  /**
   * Calculate accuracy scores for both players
   */
  calculateAccuracyScores() {
    const whiteMoves = this.analysisResults.filter(m => m.isWhite && m.evaluation !== null);
    const blackMoves = this.analysisResults.filter(m => !m.isWhite && m.evaluation !== null);

    this.gameMetrics.whiteAccuracy = this.calculatePlayerAccuracy(whiteMoves);
    this.gameMetrics.blackAccuracy = this.calculatePlayerAccuracy(blackMoves);
  }

  /**
   * Calculate accuracy for a specific player
   * @param {Array} moves - Array of moves for the player
   * @returns {number} - Accuracy percentage
   */
  calculatePlayerAccuracy(moves) {
    if (moves.length === 0) return 100;

    let totalLoss = 0;
    let validMoves = 0;

    moves.forEach(move => {
      if (move.evaluation !== null && move.bestEvaluation !== null) {
        const loss = Math.abs(move.evaluation - move.bestEvaluation);
        totalLoss += Math.min(loss, 5); // Cap loss at 5 points
        validMoves++;
      }
    });

    if (validMoves === 0) return 100;

    const averageLoss = totalLoss / validMoves;
    const accuracy = Math.max(0, 100 - (averageLoss * 15));
    
    return Math.round(accuracy * 10) / 10; // Round to 1 decimal place
  }

  /**
   * Get critical moments in the game
   * @param {number} threshold - Evaluation change threshold
   * @returns {Array} - Array of critical moments
   */
  getCriticalMoments(threshold = 1.5) {
    return this.analysisResults.filter(move => 
      Math.abs(move.evalChange) >= threshold && move.evaluation !== null
    ).map(move => ({
      moveNumber: move.moveNumber,
      move: move.move,
      evalChange: move.evalChange,
      classification: move.classification,
      isWhite: move.isWhite
    }));
  }

  /**
   * Get opening analysis
   * @returns {Object} - Opening information
   */
  getOpeningAnalysis() {
    const openingMoves = this.analysisResults.slice(0, 15);
    return {
      moves: openingMoves.map(m => m.move),
      accuracy: {
        white: this.calculatePlayerAccuracy(openingMoves.filter(m => m.isWhite)),
        black: this.calculatePlayerAccuracy(openingMoves.filter(m => !m.isWhite))
      }
    };
  }

  /**
   * Get endgame analysis
   * @returns {Object} - Endgame information
   */
  getEndgameAnalysis() {
    const totalMoves = this.analysisResults.length;
    const endgameStart = Math.max(0, totalMoves - 20);
    const endgameMoves = this.analysisResults.slice(endgameStart);
    
    return {
      moves: endgameMoves,
      accuracy: {
        white: this.calculatePlayerAccuracy(endgameMoves.filter(m => m.isWhite)),
        black: this.calculatePlayerAccuracy(endgameMoves.filter(m => !m.isWhite))
      }
    };
  }

  /**
   * Generate analysis summary
   * @returns {Object} - Analysis summary
   */
  generateSummary() {
    const criticalMoments = this.getCriticalMoments();
    const openingAnalysis = this.getOpeningAnalysis();
    const endgameAnalysis = this.getEndgameAnalysis();

    return {
      gameMetrics: this.gameMetrics,
      criticalMoments,
      phases: {
        opening: openingAnalysis,
        endgame: endgameAnalysis
      },
      recommendations: this.generateRecommendations()
    };
  }

  /**
   * Generate improvement recommendations
   * @returns {Array} - Array of recommendations
   */
  generateRecommendations() {
    const recommendations = [];
    const { whiteBlunders, blackBlunders, whiteMistakes, blackMistakes } = this.gameMetrics;

    if (whiteBlunders > 2 || blackBlunders > 2) {
      recommendations.push({
        type: 'tactical',
        message: 'Focus on tactical training to reduce blunders',
        priority: 'high'
      });
    }

    if (whiteMistakes > 3 || blackMistakes > 3) {
      recommendations.push({
        type: 'calculation',
        message: 'Improve calculation skills to avoid mistakes',
        priority: 'medium'
      });
    }

    const openingAccuracy = this.getOpeningAnalysis().accuracy;
    if (openingAccuracy.white < 85 || openingAccuracy.black < 85) {
      recommendations.push({
        type: 'opening',
        message: 'Study opening principles and common patterns',
        priority: 'medium'
      });
    }

    return recommendations;
  }

  /**
   * Cleanup resources
   */
  destroy() {
    if (this.stockfish) {
      this.stockfish.destroy();
    }
  }
}

module.exports = { GameAnalyzer };
