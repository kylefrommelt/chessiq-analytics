class StockfishAnalyzer {
  constructor() {
    this.engine = null;
    this.isReady = false;
    this.analysisQueue = [];
    this.currentAnalysis = null;
    this.initEngine();
  }

  /**
   * Initialize Stockfish engine
   */
  async initEngine() {
    try {
      // For Node.js environment
      if (typeof window === 'undefined') {
        const Stockfish = require('stockfish');
        this.engine = Stockfish();
      } else {
        // For browser environment - we'll need to load Stockfish.js
        this.engine = new Worker('/stockfish.js');
      }

      this.engine.onmessage = (message) => {
        this.handleEngineMessage(message);
      };

      // Initialize engine
      this.sendCommand('uci');
      this.sendCommand('isready');
    } catch (error) {
      console.error('Failed to initialize Stockfish:', error);
    }
  }

  /**
   * Handle messages from Stockfish engine
   * @param {string} message - Engine message
   */
  handleEngineMessage(message) {
    console.log('Engine:', message);

    if (message === 'readyok') {
      this.isReady = true;
      this.processQueue();
    } else if (message.startsWith('bestmove')) {
      this.handleBestMove(message);
    } else if (message.startsWith('info')) {
      this.handleAnalysisInfo(message);
    }
  }

  /**
   * Send command to engine
   * @param {string} command - UCI command
   */
  sendCommand(command) {
    if (this.engine) {
      console.log('Sending:', command);
      this.engine.postMessage(command);
    }
  }

  /**
   * Analyze a position
   * @param {string} fen - FEN string of position
   * @param {Object} options - Analysis options
   * @returns {Promise} - Analysis result
   */
  analyzePosition(fen, options = {}) {
    return new Promise((resolve, reject) => {
      const analysis = {
        fen,
        depth: options.depth || 15,
        time: options.time || 3000,
        resolve,
        reject,
        result: {
          bestMove: null,
          evaluation: null,
          pv: [],
          depth: 0,
          nodes: 0,
          nps: 0,
          time: 0
        }
      };

      this.analysisQueue.push(analysis);
      
      if (this.isReady && !this.currentAnalysis) {
        this.processQueue();
      }
    });
  }

  /**
   * Process analysis queue
   */
  processQueue() {
    if (this.analysisQueue.length === 0 || this.currentAnalysis) {
      return;
    }

    this.currentAnalysis = this.analysisQueue.shift();
    this.startAnalysis(this.currentAnalysis);
  }

  /**
   * Start analysis for current position
   * @param {Object} analysis - Analysis object
   */
  startAnalysis(analysis) {
    this.sendCommand(`position fen ${analysis.fen}`);
    this.sendCommand(`go depth ${analysis.depth}`);
    
    // Set timeout for analysis
    setTimeout(() => {
      if (this.currentAnalysis === analysis) {
        this.sendCommand('stop');
      }
    }, analysis.time);
  }

  /**
   * Handle best move from engine
   * @param {string} message - Best move message
   */
  handleBestMove(message) {
    if (!this.currentAnalysis) return;

    const parts = message.split(' ');
    const bestMove = parts[1];
    
    this.currentAnalysis.result.bestMove = bestMove;
    this.currentAnalysis.resolve(this.currentAnalysis.result);
    
    this.currentAnalysis = null;
    this.processQueue();
  }

  /**
   * Handle analysis info from engine
   * @param {string} message - Info message
   */
  handleAnalysisInfo(message) {
    if (!this.currentAnalysis) return;

    const parts = message.split(' ');
    const result = this.currentAnalysis.result;

    for (let i = 0; i < parts.length; i++) {
      switch (parts[i]) {
        case 'depth':
          result.depth = parseInt(parts[i + 1]);
          break;
        case 'nodes':
          result.nodes = parseInt(parts[i + 1]);
          break;
        case 'nps':
          result.nps = parseInt(parts[i + 1]);
          break;
        case 'time':
          result.time = parseInt(parts[i + 1]);
          break;
        case 'score':
          if (parts[i + 1] === 'cp') {
            result.evaluation = parseInt(parts[i + 2]) / 100;
          } else if (parts[i + 1] === 'mate') {
            result.evaluation = parts[i + 2].startsWith('-') ? -999 : 999;
          }
          break;
        case 'pv':
          result.pv = parts.slice(i + 1);
          break;
      }
    }
  }

  /**
   * Get multiple best moves for a position
   * @param {string} fen - FEN string
   * @param {number} count - Number of moves to get
   * @returns {Promise} - Array of best moves
   */
  async getMultipleBestMoves(fen, count = 3) {
    this.sendCommand(`position fen ${fen}`);
    this.sendCommand(`setoption name MultiPV value ${count}`);
    
    return this.analyzePosition(fen);
  }

  /**
   * Classify move quality based on evaluation change
   * @param {number} beforeEval - Evaluation before move
   * @param {number} afterEval - Evaluation after move
   * @param {number} bestEval - Best possible evaluation
   * @returns {string} - Move classification
   */
  classifyMove(beforeEval, afterEval, bestEval) {
    const evalLoss = Math.abs((afterEval - bestEval));
    
    if (evalLoss <= 0.1) return 'brilliant';
    if (evalLoss <= 0.3) return 'great';
    if (evalLoss <= 0.5) return 'good';
    if (evalLoss <= 1.0) return 'inaccuracy';
    if (evalLoss <= 2.0) return 'mistake';
    return 'blunder';
  }

  /**
   * Calculate position accuracy
   * @param {Array} evaluations - Array of position evaluations
   * @returns {number} - Accuracy percentage
   */
  calculateAccuracy(evaluations) {
    if (evaluations.length < 2) return 100;

    let totalLoss = 0;
    let moveCount = 0;

    for (let i = 1; i < evaluations.length; i++) {
      const loss = Math.abs(evaluations[i].evaluation - evaluations[i].bestEvaluation);
      totalLoss += Math.min(loss, 5); // Cap loss at 5 points
      moveCount++;
    }

    const averageLoss = totalLoss / moveCount;
    const accuracy = Math.max(0, 100 - (averageLoss * 20));
    
    return Math.round(accuracy);
  }

  /**
   * Stop current analysis
   */
  stopAnalysis() {
    this.sendCommand('stop');
    if (this.currentAnalysis) {
      this.currentAnalysis.reject(new Error('Analysis stopped'));
      this.currentAnalysis = null;
    }
  }

  /**
   * Cleanup engine resources
   */
  destroy() {
    this.stopAnalysis();
    this.analysisQueue = [];
    if (this.engine) {
      this.sendCommand('quit');
      this.engine = null;
    }
  }
}

module.exports = { StockfishAnalyzer };
