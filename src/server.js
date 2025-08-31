const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const { SimpleAnalyzer } = require('./analysis/SimpleAnalyzer.js');

// __dirname is available in CommonJS

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, '../public')));

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

// Store active analyzers (in production, use Redis or database)
const activeAnalyzers = new Map();

// Routes

/**
 * Health check endpoint
 */
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

/**
 * Analyze a game from PGN
 */
app.post('/api/analyze', async (req, res) => {
  try {
    const { pgn, options = {} } = req.body;
    
    if (!pgn) {
      return res.status(400).json({ error: 'PGN is required' });
    }

    const analyzerId = Date.now().toString();
    const analyzer = new SimpleAnalyzer();
    activeAnalyzers.set(analyzerId, analyzer);

    // Set up progress tracking
    let progressCallback = null;
    if (options.trackProgress) {
      progressCallback = (progress) => {
        // In a real app, you'd use WebSockets or Server-Sent Events
        console.log(`Analysis progress: ${progress.percentage}%`);
      };
    }

    const analysisOptions = {
      depth: options.depth || 15,
      timePerMove: options.timePerMove || 3000,
      skipOpeningMoves: options.skipOpeningMoves || 10,
      analyzeOpening: options.analyzeOpening || false,
      onProgress: progressCallback
    };

    console.log('Starting game analysis...');
    const results = await analyzer.analyzeGame(pgn, analysisOptions);
    
    // Cleanup
    analyzer.destroy();
    activeAnalyzers.delete(analyzerId);

    res.json({
      success: true,
      analyzerId,
      results,
      summary: analyzer.generateSummary()
    });

  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({ 
      error: 'Analysis failed', 
      message: error.message 
    });
  }
});

/**
 * Upload and analyze PGN file
 */
app.post('/api/upload', upload.single('pgnFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const pgnContent = req.file.buffer.toString('utf-8');
    const options = req.body.options ? JSON.parse(req.body.options) : {};

    // Forward to analysis endpoint
    req.body = { pgn: pgnContent, options };
    return app.handle('post', '/api/analyze', req, res);

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ 
      error: 'File upload failed', 
      message: error.message 
    });
  }
});

/**
 * Get analysis progress (for long-running analyses)
 */
app.get('/api/analysis/:id/progress', (req, res) => {
  const analyzerId = req.params.id;
  const analyzer = activeAnalyzers.get(analyzerId);
  
  if (!analyzer) {
    return res.status(404).json({ error: 'Analysis not found' });
  }

  // Return current progress (would need to be implemented in GameAnalyzer)
  res.json({
    analyzerId,
    status: 'running',
    progress: 50 // Placeholder
  });
});

/**
 * Cancel an ongoing analysis
 */
app.delete('/api/analysis/:id', (req, res) => {
  const analyzerId = req.params.id;
  const analyzer = activeAnalyzers.get(analyzerId);
  
  if (analyzer) {
    analyzer.destroy();
    activeAnalyzers.delete(analyzerId);
    res.json({ success: true, message: 'Analysis cancelled' });
  } else {
    res.status(404).json({ error: 'Analysis not found' });
  }
});

/**
 * Analyze a single position
 */
app.post('/api/position', async (req, res) => {
  try {
    const { fen, depth = 15, time = 3000 } = req.body;
    
    if (!fen) {
      return res.status(400).json({ error: 'FEN is required' });
    }

    const analyzer = new SimpleAnalyzer();
    // For now, return a simple mock analysis
    const analysis = {
      evaluation: Math.random() * 4 - 2,
      bestMove: 'e2e4',
      depth: depth,
      nodes: 1000000
    };
    
    analyzer.destroy();

    res.json({
      success: true,
      fen,
      analysis
    });

  } catch (error) {
    console.error('Position analysis error:', error);
    res.status(500).json({ 
      error: 'Position analysis failed', 
      message: error.message 
    });
  }
});

/**
 * Get multiple best moves for a position
 */
app.post('/api/position/moves', async (req, res) => {
  try {
    const { fen, count = 3, depth = 15 } = req.body;
    
    if (!fen) {
      return res.status(400).json({ error: 'FEN is required' });
    }

    const analyzer = new SimpleAnalyzer();
    // For now, return mock best moves
    const moves = [
      { move: 'e2e4', evaluation: 0.3 },
      { move: 'd2d4', evaluation: 0.2 },
      { move: 'g1f3', evaluation: 0.1 }
    ].slice(0, count);
    
    analyzer.destroy();

    res.json({
      success: true,
      fen,
      moves
    });

  } catch (error) {
    console.error('Best moves analysis error:', error);
    res.status(500).json({ 
      error: 'Best moves analysis failed', 
      message: error.message 
    });
  }
});

/**
 * Serve the main application
 */
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Server error:', error);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  
  // Cleanup all active analyzers
  activeAnalyzers.forEach((analyzer, id) => {
    console.log(`Cleaning up analyzer ${id}`);
    analyzer.destroy();
  });
  
  process.exit(0);
});

app.listen(port, () => {
  console.log(`Chess Analyzer API running on port ${port}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;
