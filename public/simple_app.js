// Simple version without external dependencies
class SimpleChessAnalyzer {
    constructor() {
        this.analyzeButton = document.getElementById('analyzeButton');
        this.pgnInput = document.getElementById('pgnInput');
        this.inputSection = document.getElementById('inputSection');
        this.loadingSection = document.getElementById('loadingSection');
        this.resultsSection = document.getElementById('resultsSection');
        
        // Chess board and game state
        this.board = null;
        this.game = null;
        this.currentGamePGN = '';
        
        this.setupEventListeners();
        this.setupTabSwitching();
        this.setupManualBoardInit();
        this.initializeChessBoard();
        console.log('Simple Chess Analyzer initialized');
    }
    
    setupEventListeners() {
        if (this.analyzeButton) {
            this.analyzeButton.addEventListener('click', (e) => {
                console.log('Analyze button clicked!');
                e.preventDefault();
                this.startAnalysis();
            });
        } else {
            console.error('Analyze button not found!');
        }
    }
    
    async startAnalysis() {
        console.log('Starting analysis...');
        
        const pgn = this.pgnInput?.value?.trim();
        if (!pgn) {
            alert('Please enter a PGN');
            return;
        }
        
        console.log('PGN:', pgn);
        
        // Show loading
        this.showSection('loading');
        
        try {
            const response = await fetch('/api/analyze', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ pgn })
            });
            
            console.log('Response status:', response.status);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const result = await response.json();
            console.log('Analysis result:', result);
            
            // Show basic results
            this.displayBasicResults(result);
            this.showSection('results');
            
        } catch (error) {
            console.error('Analysis failed:', error);
            alert('Analysis failed: ' + error.message);
            this.showSection('input');
        }
    }
    
    displayBasicResults(result) {
        const { gameMetrics, moves, headers, result: gameResult } = result.results;
        
        // Update player names with clear side indicators
        const whitePlayer = document.getElementById('whitePlayer');
        const blackPlayer = document.getElementById('blackPlayer');
        if (whitePlayer) {
            whitePlayer.innerHTML = `<span style="color: #fff; background: #444; padding: 4px 8px; border-radius: 4px; font-weight: bold;">⚪ WHITE</span><br>${headers?.White || 'White Player'}`;
        }
        if (blackPlayer) {
            blackPlayer.innerHTML = `<span style="color: #fff; background: #222; padding: 4px 8px; border-radius: 4px; font-weight: bold;">⚫ BLACK</span><br>${headers?.Black || 'Black Player'}`;
        }
        
        // Update game result
        const gameResultElement = document.getElementById('gameResult');
        if (gameResultElement) gameResultElement.textContent = `Result: ${gameResult}`;
        
        // Update accuracy displays
        const whiteAccuracy = document.getElementById('whiteAccuracy');
        const blackAccuracy = document.getElementById('blackAccuracy');
        
        if (whiteAccuracy) whiteAccuracy.textContent = `${gameMetrics.whiteAccuracy}%`;
        if (blackAccuracy) blackAccuracy.textContent = `${gameMetrics.blackAccuracy}%`;
        
        // Update mistake counts
        const whiteMistakes = document.getElementById('whiteMistakes');
        const blackMistakes = document.getElementById('blackMistakes');
        
        if (whiteMistakes) {
            whiteMistakes.innerHTML = `
                <span class="blunders">${gameMetrics.whiteBlunders} blunders</span>
                <span class="mistakes">${gameMetrics.whiteMistakes} mistakes</span>
                <span class="inaccuracies">${gameMetrics.whiteInaccuracies} inaccuracies</span>
            `;
        }
        
        if (blackMistakes) {
            blackMistakes.innerHTML = `
                <span class="blunders">${gameMetrics.blackBlunders} blunders</span>
                <span class="mistakes">${gameMetrics.blackMistakes} mistakes</span>
                <span class="inaccuracies">${gameMetrics.blackInaccuracies} inaccuracies</span>
            `;
        }
        
        // Store moves for navigation
        this.currentMoves = moves;
        this.currentMoveIndex = 0;
        this.currentGamePGN = result.pgn;
        
        // Reset chess game to starting position
        this.resetGameToStart();
        
        // Display moves list
        this.displayMovesList(moves);
        
        // Setup move navigation
        this.setupMoveNavigation();
        
        // Display critical moments
        this.displayCriticalMoments(moves);
        
        // Display recommendations
        this.displayRecommendations();
        
        console.log('Results displayed successfully');
    }
    
    displayMovesList(moves) {
        const movesList = document.getElementById('movesList');
        if (!movesList) return;
        
        movesList.innerHTML = '<h4>Game Moves - Click to Analyze</h4>';
        
        moves.forEach((move, index) => {
            const moveItem = document.createElement('div');
            moveItem.className = 'move-item';
            moveItem.dataset.moveIndex = index;
            
            // Color coding for player sides
            const sideColor = move.isWhite ? '#444' : '#222';
            const sideIcon = move.isWhite ? '⚪' : '⚫';
            const sideText = move.isWhite ? 'WHITE' : 'BLACK';
            
            moveItem.style.cssText = `
                padding: 12px;
                margin: 4px 0;
                border-radius: 8px;
                cursor: pointer;
                display: flex;
                justify-content: space-between;
                align-items: center;
                background: #f8f9fa;
                border-left: 4px solid ${this.getClassificationColor(move.classification)};
                transition: all 0.2s ease;
                border: 2px solid transparent;
            `;
            
            moveItem.innerHTML = `
                <div style="flex: 1;">
                    <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
                        <span style="color: #fff; background: ${sideColor}; padding: 2px 6px; border-radius: 3px; font-size: 10px; font-weight: bold;">
                            ${sideIcon} ${sideText}
                        </span>
                        <strong style="font-size: 16px;">${move.moveNumber}. ${move.move}</strong>
                    </div>
                    ${move.isCapture ? '<span style="color: #dc3545; font-size: 12px;">⚔️ Capture</span>' : ''}
                    ${move.isCheck ? '<span style="color: #ffc107; font-size: 12px;">⚠️ Check</span>' : ''}
                    ${move.isCastling ? '<span style="color: #6f42c1; font-size: 12px;">🏰 Castling</span>' : ''}
                </div>
                <div style="text-align: right;">
                    <div>
                        <span class="classification" style="
                            background: ${this.getClassificationColor(move.classification)};
                            color: white;
                            padding: 4px 8px;
                            border-radius: 12px;
                            font-size: 11px;
                            text-transform: uppercase;
                            font-weight: bold;
                        ">${move.classification}</span>
                    </div>
                    ${move.evaluation !== null ? 
                        `<div style="margin-top: 4px; font-family: monospace; font-size: 12px; color: #666;">
                            Eval: ${move.evaluation > 0 ? '+' : ''}${move.evaluation.toFixed(2)}
                        </div>` : ''
                    }
                </div>
            `;
            
            // Add click handler for move analysis
            moveItem.addEventListener('click', () => this.showMoveAnalysis(index));
            moveItem.addEventListener('mouseenter', () => {
                moveItem.style.transform = 'scale(1.02)';
                moveItem.style.borderColor = this.getClassificationColor(move.classification);
                moveItem.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
            });
            moveItem.addEventListener('mouseleave', () => {
                moveItem.style.transform = 'scale(1)';
                moveItem.style.borderColor = 'transparent';
                moveItem.style.boxShadow = 'none';
            });
            
            movesList.appendChild(moveItem);
        });
    }

    showMoveAnalysis(moveIndex) {
        const move = this.currentMoves[moveIndex];
        if (!move) return;
        
        this.currentMoveIndex = moveIndex;
        
        // Update move details section
        const moveDetails = document.getElementById('moveDetails');
        if (!moveDetails) return;
        
        // Highlight selected move
        document.querySelectorAll('.move-item').forEach(item => {
            item.style.backgroundColor = '#f8f9fa';
            item.style.fontWeight = 'normal';
        });
        const selectedItem = document.querySelector(`[data-move-index="${moveIndex}"]`);
        if (selectedItem) {
            selectedItem.style.backgroundColor = '#e3f2fd';
            selectedItem.style.fontWeight = 'bold';
        }
        
        const sideColor = move.isWhite ? '#444' : '#222';
        const sideIcon = move.isWhite ? '⚪' : '⚫';
        const sideText = move.isWhite ? 'WHITE' : 'BLACK';
        const classification = move.classification;
        
        // Generate analysis text
        let analysisText = '';
        let suggestionText = '';
        
        switch(classification) {
            case 'brilliant':
                analysisText = 'Outstanding move! This is a brilliant tactical shot that gains a significant advantage.';
                suggestionText = 'Keep looking for these tactical opportunities in your games!';
                break;
            case 'great':
                analysisText = 'Excellent move! This maintains or improves your position effectively.';
                suggestionText = 'Well played - this is exactly what you want to be doing.';
                break;
            case 'good':
                analysisText = 'Solid move that follows good chess principles.';
                suggestionText = 'Nothing wrong with this - a reasonable choice in the position.';
                break;
            case 'inaccuracy':
                analysisText = 'A minor inaccuracy. This move is playable but not the most precise.';
                suggestionText = 'Consider looking for more forcing moves like checks, captures, or threats.';
                break;
            case 'mistake':
                analysisText = 'This is a mistake that gives your opponent a clear advantage.';
                suggestionText = 'Take more time to calculate the consequences of your moves, especially in critical positions.';
                break;
            case 'blunder':
                analysisText = 'This is a serious blunder that likely loses the game or significant material.';
                suggestionText = 'Always double-check your moves for tactical threats. Practice tactical puzzles to improve pattern recognition.';
                break;
            default:
                analysisText = 'This move follows opening theory or is a standard continuation.';
                suggestionText = 'Study opening principles to understand why certain moves are played.';
        }
        
        moveDetails.innerHTML = `
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
                <h3 style="margin: 0 0 8px 0; display: flex; align-items: center; gap: 8px;">
                    <span style="background: ${sideColor}; padding: 4px 8px; border-radius: 4px; font-size: 12px;">
                        ${sideIcon} ${sideText}
                    </span>
                    Move ${move.moveNumber}: ${move.move}
                </h3>
                <div style="display: flex; align-items: center; gap: 12px;">
                    <span style="background: ${this.getClassificationColor(classification)}; padding: 4px 12px; border-radius: 16px; font-size: 12px; text-transform: uppercase; font-weight: bold;">
                        ${classification}
                    </span>
                    ${move.evaluation !== null ? 
                        `<span style="font-family: monospace; background: rgba(255,255,255,0.2); padding: 4px 8px; border-radius: 4px;">
                            Position: ${move.evaluation > 0 ? '+' : ''}${move.evaluation.toFixed(2)}
                        </span>` : ''
                    }
                </div>
            </div>
            
            <div style="background: #f8f9fa; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
                <h4 style="color: #333; margin: 0 0 8px 0;">📊 Analysis</h4>
                <p style="margin: 0; line-height: 1.5; color: #555;">${analysisText}</p>
            </div>
            
            <div style="background: #e8f5e8; border-left: 4px solid #28a745; padding: 16px; border-radius: 8px;">
                <h4 style="color: #155724; margin: 0 0 8px 0;">💡 Suggestion</h4>
                <p style="margin: 0 0 12px 0; line-height: 1.5; color: #155724;">${suggestionText}</p>
                ${move.bestMove ? `
                    <div style="background: rgba(40, 167, 69, 0.1); padding: 12px; border-radius: 8px; margin-top: 8px;">
                        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
                            <span style="background: #28a745; color: white; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold;">
                                ⭐ BETTER MOVE
                            </span>
                            <span style="font-family: monospace; font-size: 16px; font-weight: bold; color: #155724;">
                                ${move.bestMove}
                            </span>
                        </div>
                        <button onclick="window.analyzer.showBetterMove('${move.bestMove}', ${moveIndex})" 
                                style="background: #28a745; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-size: 12px;">
                            🔍 Show This Move on Board
                        </button>
                    </div>
                ` : ''}
            </div>
            
            ${move.evalChange !== 0 ? `
                <div style="background: ${move.evalChange < 0 ? '#f8d7da' : '#d4edda'}; border-left: 4px solid ${move.evalChange < 0 ? '#dc3545' : '#28a745'}; padding: 12px; border-radius: 8px; margin-top: 12px;">
                    <h5 style="margin: 0 0 4px 0; color: ${move.evalChange < 0 ? '#721c24' : '#155724'};">
                        ${move.evalChange < 0 ? '📉 Position Worsened' : '📈 Position Improved'}
                    </h5>
                    <p style="margin: 0; color: ${move.evalChange < 0 ? '#721c24' : '#155724'};">
                        Evaluation changed by ${move.evalChange > 0 ? '+' : ''}${move.evalChange.toFixed(2)} points
                    </p>
                </div>
            ` : ''}
        `;
        
        // Update chess board to show position after this move
        this.showPositionAtMove(moveIndex);
        
        // Make this analyzer available globally for button callbacks
        window.analyzer = this;
        
        console.log(`Showing analysis for move ${moveIndex + 1}: ${move.move}`);
    }
    
    resetGameToStart() {
        if (this.game && this.board) {
            this.game = new Chess();
            this.board.position('start');
        }
    }
    
    showPositionAtMove(moveIndex) {
        if (!this.game || !this.board || !this.currentMoves) return;
        
        try {
            // Reset game to start
            this.game = new Chess();
            
            // Play moves up to the selected move
            for (let i = 0; i <= moveIndex; i++) {
                const move = this.currentMoves[i];
                if (move) {
                    this.game.move(move.move);
                }
            }
            
            // Update board position
            this.board.position(this.game.fen());
            
            console.log(`Board updated to position after move ${moveIndex + 1}`);
        } catch (error) {
            console.error('Error updating board position:', error);
        }
    }
    
    showBetterMove(betterMove, moveIndex) {
        if (!this.game || !this.board || !this.currentMoves) return;
        
        try {
            // Reset game to the position before the move
            this.game = new Chess();
            
            // Play moves up to (but not including) the selected move
            for (let i = 0; i < moveIndex; i++) {
                const move = this.currentMoves[i];
                if (move) {
                    this.game.move(move.move);
                }
            }
            
            // Now make the better move instead
            const betterMoveResult = this.game.move(betterMove);
            
            if (betterMoveResult) {
                // Update board to show the better move
                this.board.position(this.game.fen());
                
                // Highlight the better move
                this.highlightMove(betterMoveResult.from, betterMoveResult.to);
                
                // Show comparison
                this.showMoveComparison(moveIndex, betterMove);
            } else {
                console.error('Invalid better move:', betterMove);
            }
            
        } catch (error) {
            console.error('Error showing better move:', error);
        }
    }
    
    highlightMove(from, to) {
        // Remove previous highlights
        this.board.removeGreySquares();
        
        // Add highlighting (using the chessboard.js highlighting method)
        const $board = document.querySelector('#chessboard');
        if ($board) {
            // Add custom highlighting
            const fromSquare = $board.querySelector(`[data-square="${from}"]`);
            const toSquare = $board.querySelector(`[data-square="${to}"]`);
            
            if (fromSquare) fromSquare.style.backgroundColor = '#ffeb3b';
            if (toSquare) toSquare.style.backgroundColor = '#4caf50';
            
            // Remove highlights after 3 seconds
            setTimeout(() => {
                if (fromSquare) fromSquare.style.backgroundColor = '';
                if (toSquare) toSquare.style.backgroundColor = '';
            }, 3000);
        }
    }
    
    showMoveComparison(moveIndex, betterMove) {
        const actualMove = this.currentMoves[moveIndex];
        const moveDetails = document.getElementById('moveDetails');
        
        if (moveDetails && actualMove) {
            const comparisonDiv = document.createElement('div');
            comparisonDiv.id = 'moveComparison';
            comparisonDiv.style.cssText = `
                background: #fff3cd;
                border-left: 4px solid #ffc107;
                padding: 16px;
                border-radius: 8px;
                margin-top: 12px;
            `;
            
            comparisonDiv.innerHTML = `
                <h4 style="color: #856404; margin: 0 0 8px 0;">📊 Move Comparison</h4>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                    <div style="background: rgba(220, 53, 69, 0.1); padding: 12px; border-radius: 8px;">
                        <h5 style="margin: 0 0 4px 0; color: #721c24;">❌ Your Move</h5>
                        <div style="font-family: monospace; font-size: 16px; font-weight: bold; color: #721c24;">
                            ${actualMove.move}
                        </div>
                        <div style="font-size: 12px; color: #721c24; margin-top: 4px;">
                            Classification: ${actualMove.classification}
                        </div>
                    </div>
                    <div style="background: rgba(40, 167, 69, 0.1); padding: 12px; border-radius: 8px;">
                        <h5 style="margin: 0 0 4px 0; color: #155724;">✅ Better Move</h5>
                        <div style="font-family: monospace; font-size: 16px; font-weight: bold; color: #155724;">
                            ${betterMove}
                        </div>
                        <div style="font-size: 12px; color: #155724; margin-top: 4px;">
                            Engine's top choice
                        </div>
                    </div>
                </div>
                <button onclick="window.analyzer.showPositionAtMove(${moveIndex})" 
                        style="background: #6c757d; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-size: 12px; margin-top: 8px;">
                    🔄 Return to Your Move
                </button>
            `;
            
            // Remove existing comparison if any
            const existingComparison = document.getElementById('moveComparison');
            if (existingComparison) {
                existingComparison.remove();
            }
            
            moveDetails.appendChild(comparisonDiv);
        }
    }

    setupMoveNavigation() {
        // Add navigation buttons functionality if they exist
        const firstBtn = document.getElementById('firstMove');
        const prevBtn = document.getElementById('prevMove');
        const nextBtn = document.getElementById('nextMove');
        const lastBtn = document.getElementById('lastMove');
        
        if (firstBtn) firstBtn.addEventListener('click', () => this.showMoveAnalysis(0));
        if (prevBtn) prevBtn.addEventListener('click', () => {
            if (this.currentMoveIndex > 0) this.showMoveAnalysis(this.currentMoveIndex - 1);
        });
        if (nextBtn) nextBtn.addEventListener('click', () => {
            if (this.currentMoveIndex < this.currentMoves.length - 1) this.showMoveAnalysis(this.currentMoveIndex + 1);
        });
        if (lastBtn) lastBtn.addEventListener('click', () => this.showMoveAnalysis(this.currentMoves.length - 1));
    }
    
    displayCriticalMoments(moves) {
        const criticalMoments = document.getElementById('criticalMoments');
        if (!criticalMoments) return;
        
        const critical = moves.filter(move => 
            Math.abs(move.evalChange) >= 0.5 && move.classification !== 'good'
        );
        
        if (critical.length === 0) {
            criticalMoments.innerHTML = '<p>No major critical moments found in this game.</p>';
            return;
        }
        
        criticalMoments.innerHTML = '<h4>Critical Moments</h4>';
        
        critical.forEach(moment => {
            const momentDiv = document.createElement('div');
            momentDiv.style.cssText = `
                background: #fff3cd;
                border-left: 4px solid #ffc107;
                padding: 12px;
                margin: 8px 0;
                border-radius: 4px;
            `;
            
            momentDiv.innerHTML = `
                <strong>Move ${moment.moveNumber}: ${moment.move}</strong><br>
                <span style="color: #856404;">
                    ${moment.isWhite ? 'White' : 'Black'} played a ${moment.classification}
                    ${moment.evalChange !== 0 ? 
                        `(${moment.evalChange > 0 ? '+' : ''}${moment.evalChange.toFixed(2)} eval change)` : ''
                    }
                </span>
            `;
            
            criticalMoments.appendChild(momentDiv);
        });
    }
    
    displayRecommendations() {
        const recommendations = document.getElementById('recommendations');
        if (!recommendations) return;
        
        recommendations.innerHTML = `
            <h4>Improvement Recommendations</h4>
            <div style="background: #d4edda; border-left: 4px solid #28a745; padding: 12px; margin: 8px 0; border-radius: 4px;">
                <strong>🎯 Tactical Training</strong><br>
                <span style="color: #155724;">Practice tactical puzzles daily to improve pattern recognition and reduce blunders.</span>
            </div>
            <div style="background: #cce5ff; border-left: 4px solid #007bff; padding: 12px; margin: 8px 0; border-radius: 4px;">
                <strong>📚 Opening Study</strong><br>
                <span style="color: #004085;">Review opening principles and study the specific openings you play.</span>
            </div>
            <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 12px; margin: 8px 0; border-radius: 4px;">
                <strong>⏱️ Time Management</strong><br>
                <span style="color: #856404;">Take more time on critical positions to avoid quick mistakes.</span>
            </div>
        `;
    }
    
    getClassificationColor(classification) {
        const colors = {
            'brilliant': '#28a745',
            'great': '#17a2b8',
            'good': '#6f42c1',
            'inaccuracy': '#ffc107',
            'mistake': '#fd7e14',
            'blunder': '#dc3545',
            'book': '#6c757d'
        };
        return colors[classification] || '#6c757d';
    }
    
    setupTabSwitching() {
        // Setup analysis tab navigation
        const tabButtons = document.querySelectorAll('.analysis-tab-button');
        const tabContents = document.querySelectorAll('.analysis-tab-content');
        
        tabButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                const targetTab = e.target.dataset.tab;
                
                // Remove active class from all buttons and contents
                tabButtons.forEach(btn => btn.classList.remove('active'));
                tabContents.forEach(content => content.classList.remove('active'));
                
                // Add active class to clicked button and corresponding content
                e.target.classList.add('active');
                const targetContent = document.getElementById(`${targetTab}-tab`);
                if (targetContent) {
                    targetContent.classList.add('active');
                }
                
                console.log(`Switched to ${targetTab} tab`);
            });
        });
    }
    
    initializeChessBoard() {
        // Wait a bit for DOM and libraries to fully load
        setTimeout(() => {
            try {
                console.log('Initializing chess board...');
                
                // Check if libraries are loaded
                if (typeof Chess === 'undefined') {
                    console.error('Chess.js not loaded');
                    return;
                }
                
                if (typeof Chessboard === 'undefined') {
                    console.error('Chessboard.js not loaded');
                    return;
                }
                
                // Check if DOM element exists
                const boardElement = document.getElementById('chessboard');
                if (!boardElement) {
                    console.error('Chessboard element not found');
                    return;
                }
                
                console.log('Libraries and DOM element ready, initializing...');
                
                // Initialize Chess.js
                this.game = new Chess();
                console.log('Chess.js game initialized');
                
                // Initialize the chess board
                const config = {
                    draggable: false,
                    position: 'start',
                    showNotation: true,
                    pieceTheme: 'https://chessboardjs.com/img/chesspieces/wikipedia/{piece}.png'
                };

                this.board = Chessboard('chessboard', config);
                console.log('Chessboard.js initialized');
                
                // Hide loading indicator
                const loadingDiv = document.getElementById('boardLoading');
                if (loadingDiv) {
                    loadingDiv.style.display = 'none';
                }
                
                // Make board responsive
                window.addEventListener('resize', () => {
                    if (this.board) this.board.resize();
                });
                
                console.log('✅ Chess board initialized successfully');
                
                // Test the board
                setTimeout(() => {
                    if (this.board) {
                        console.log('Testing board position update...');
                        this.board.position('start');
                    }
                }, 1000);
                
            } catch (error) {
                console.error('❌ Failed to initialize chess board:', error);
            }
        }, 1000); // Wait 1 second for everything to load
    }
    
    setupManualBoardInit() {
        const initBtn = document.getElementById('initBoardBtn');
        const statusSpan = document.getElementById('boardStatus');
        
        if (initBtn) {
            initBtn.addEventListener('click', () => {
                if (statusSpan) statusSpan.textContent = 'Initializing...';
                
                console.log('Manual board initialization triggered');
                this.forceInitializeBoard();
            });
        }
        
        // Update status
        if (statusSpan) {
            statusSpan.textContent = this.board ? 'Board Ready' : 'Not Initialized';
        }
    }
    
    forceInitializeBoard() {
        const statusSpan = document.getElementById('boardStatus');
        
        try {
            console.log('Force initializing chess board...');
            
            // Update status
            if (statusSpan) statusSpan.textContent = 'Checking libraries...';
            
            // Check if libraries are loaded
            if (typeof Chess === 'undefined') {
                if (statusSpan) statusSpan.textContent = 'Chess.js not loaded';
                console.error('Chess.js not loaded');
                return;
            }
            
            if (typeof Chessboard === 'undefined') {
                if (statusSpan) statusSpan.textContent = 'Chessboard.js not loaded';
                console.error('Chessboard.js not loaded');
                return;
            }
            
            // Check if DOM element exists
            const boardElement = document.getElementById('chessboard');
            if (!boardElement) {
                if (statusSpan) statusSpan.textContent = 'Board element not found';
                console.error('Chessboard element not found');
                return;
            }
            
            if (statusSpan) statusSpan.textContent = 'Creating board...';
            
            // Clear existing board if any
            boardElement.innerHTML = '';
            
            // Initialize Chess.js
            this.game = new Chess();
            console.log('Chess.js game initialized');
            
            // Initialize the chess board
            const config = {
                draggable: false,
                position: 'start',
                showNotation: true,
                pieceTheme: 'https://chessboardjs.com/img/chesspieces/wikipedia/{piece}.png',
                onDragStart: () => false // Disable dragging
            };

            this.board = Chessboard(boardElement, config);
            console.log('Chessboard.js initialized');
            
            // Update status
            if (statusSpan) statusSpan.textContent = '✅ Board Ready';
            
            console.log('✅ Chess board force-initialized successfully');
            
        } catch (error) {
            console.error('❌ Failed to force-initialize chess board:', error);
            if (statusSpan) statusSpan.textContent = `❌ Error: ${error.message}`;
        }
    }
    
    showSection(sectionName) {
        // Hide all sections
        if (this.inputSection) this.inputSection.classList.add('hidden');
        if (this.loadingSection) this.loadingSection.classList.add('hidden');
        if (this.resultsSection) this.resultsSection.classList.add('hidden');
        
        // Show requested section
        switch (sectionName) {
            case 'input':
                if (this.inputSection) this.inputSection.classList.remove('hidden');
                break;
            case 'loading':
                if (this.loadingSection) this.loadingSection.classList.remove('hidden');
                break;
            case 'results':
                if (this.resultsSection) this.resultsSection.classList.remove('hidden');
                break;
        }
        
        console.log(`Showing section: ${sectionName}`);
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing analyzer...');
    new SimpleChessAnalyzer();
});
