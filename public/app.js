class ChessAnalyzerApp {
    constructor() {
        this.currentAnalysis = null;
        this.currentMoveIndex = 0;
        this.board = null;
        this.game = null;
        
        this.initializeElements();
        this.setupEventListeners();
        this.initializeChess();
        this.initializeChessboard();
    }

    initializeElements() {
        // Sections
        this.inputSection = document.getElementById('inputSection');
        this.loadingSection = document.getElementById('loadingSection');
        this.resultsSection = document.getElementById('resultsSection');

        // Input elements
        this.pgnInput = document.getElementById('pgnInput');
        this.fileInput = document.getElementById('fileInput');
        this.fileUploadArea = document.getElementById('fileUploadArea');
        this.analyzeButton = document.getElementById('analyzeButton');

        // Options
        this.depthSlider = document.getElementById('depthSlider');
        this.timeSlider = document.getElementById('timeSlider');
        this.depthValue = document.getElementById('depthValue');
        this.timeValue = document.getElementById('timeValue');
        this.analyzeOpening = document.getElementById('analyzeOpening');

        // Loading elements
        this.progressFill = document.getElementById('progressFill');
        this.progressText = document.getElementById('progressText');
        this.cancelButton = document.getElementById('cancelButton');

        // Results elements
        this.whitePlayer = document.getElementById('whitePlayer');
        this.blackPlayer = document.getElementById('blackPlayer');
        this.whiteAccuracy = document.getElementById('whiteAccuracy');
        this.blackAccuracy = document.getElementById('blackAccuracy');
        this.whiteMistakes = document.getElementById('whiteMistakes');
        this.blackMistakes = document.getElementById('blackMistakes');
        this.gameResult = document.getElementById('gameResult');
        this.movesList = document.getElementById('movesList');
        this.moveDetails = document.getElementById('moveDetails');

        // Navigation
        this.firstMoveBtn = document.getElementById('firstMove');
        this.prevMoveBtn = document.getElementById('prevMove');
        this.nextMoveBtn = document.getElementById('nextMove');
        this.lastMoveBtn = document.getElementById('lastMove');
    }

    setupEventListeners() {
        // Tab navigation
        document.querySelectorAll('.tab-button').forEach(button => {
            button.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });

        document.querySelectorAll('.analysis-tab-button').forEach(button => {
            button.addEventListener('click', (e) => this.switchAnalysisTab(e.target.dataset.tab));
        });

        // File upload
        this.fileUploadArea.addEventListener('click', () => this.fileInput.click());
        this.fileUploadArea.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.fileUploadArea.addEventListener('drop', (e) => this.handleFileDrop(e));
        this.fileInput.addEventListener('change', (e) => this.handleFileSelect(e));

        // Options
        this.depthSlider.addEventListener('input', (e) => {
            this.depthValue.textContent = e.target.value;
        });

        this.timeSlider.addEventListener('input', (e) => {
            this.timeValue.textContent = e.target.value;
        });

        // Analysis
        this.analyzeButton.addEventListener('click', (e) => {
            console.log('Analyze button clicked');
            e.preventDefault();
            this.startAnalysis();
        });
        this.cancelButton.addEventListener('click', () => this.cancelAnalysis());

        // Board navigation
        this.firstMoveBtn.addEventListener('click', () => this.goToMove(0));
        this.prevMoveBtn.addEventListener('click', () => this.goToMove(this.currentMoveIndex - 1));
        this.nextMoveBtn.addEventListener('click', () => this.goToMove(this.currentMoveIndex + 1));
        this.lastMoveBtn.addEventListener('click', () => this.goToMove(this.currentAnalysis?.moves.length || 0));
    }

    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab-button').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(`${tabName}-tab`).classList.add('active');
    }

    switchAnalysisTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.analysis-tab-button').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update tab content
        document.querySelectorAll('.analysis-tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(`${tabName}-tab`).classList.add('active');

        // Load content for specific tabs
        if (tabName === 'chart' && this.currentAnalysis) {
            this.renderEvaluationChart();
        }
    }

    handleDragOver(e) {
        e.preventDefault();
        this.fileUploadArea.classList.add('dragover');
    }

    handleFileDrop(e) {
        e.preventDefault();
        this.fileUploadArea.classList.remove('dragover');
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            this.loadFile(files[0]);
        }
    }

    handleFileSelect(e) {
        const file = e.target.files[0];
        if (file) {
            this.loadFile(file);
        }
    }

    async loadFile(file) {
        try {
            const text = await file.text();
            this.pgnInput.value = text;
            
            // Switch to PGN tab to show the loaded content
            this.switchTab('pgn');
            
            // Show success message
            this.showNotification('File loaded successfully!', 'success');
        } catch (error) {
            this.showNotification('Error loading file: ' + error.message, 'error');
        }
    }

    async startAnalysis() {
        console.log('startAnalysis called');
        
        const pgn = this.pgnInput.value.trim();
        console.log('PGN input:', pgn ? 'Present' : 'Empty');
        
        if (!pgn) {
            this.showNotification('Please enter a PGN or upload a file', 'error');
            return;
        }

        // Check if Chess.js is loaded
        if (!this.game) {
            this.showNotification('Chess engine not loaded properly', 'error');
            return;
        }

        // Prepare analysis options
        const options = {
            depth: parseInt(this.depthSlider.value),
            timePerMove: parseInt(this.timeSlider.value) * 1000,
            analyzeOpening: this.analyzeOpening.checked,
            trackProgress: true
        };

            try {
        console.log('Starting analysis with PGN:', pgn.substring(0, 100) + '...');
        console.log('Options:', options);

        // Show loading section
        this.showSection('loading');
        this.analyzeButton.disabled = true;

        // Start analysis
        const response = await fetch('/api/analyze', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ pgn, options })
        });

        console.log('Response status:', response.status);

            if (!response.ok) {
                throw new Error(`Analysis failed: ${response.statusText}`);
            }

            const result = await response.json();
            
            if (result.success) {
                this.currentAnalysis = result.results;
                this.displayResults();
                this.showSection('results');
            } else {
                throw new Error(result.message || 'Analysis failed');
            }

        } catch (error) {
            console.error('Analysis error:', error);
            this.showNotification('Analysis failed: ' + error.message, 'error');
            this.showSection('input');
        } finally {
            this.analyzeButton.disabled = false;
        }
    }

    cancelAnalysis() {
        // In a real implementation, this would cancel the server-side analysis
        this.showSection('input');
        this.showNotification('Analysis cancelled', 'info');
    }

    displayResults() {
        if (!this.currentAnalysis) return;

        const { gameMetrics, moves, headers, result } = this.currentAnalysis;

        // Display game information
        this.whitePlayer.textContent = headers.White || 'White';
        this.blackPlayer.textContent = headers.Black || 'Black';
        this.gameResult.textContent = `Result: ${result}`;

        // Display accuracy
        this.whiteAccuracy.textContent = `${gameMetrics.whiteAccuracy}%`;
        this.blackAccuracy.textContent = `${gameMetrics.blackAccuracy}%`;

        // Display mistakes
        this.whiteMistakes.innerHTML = `
            <span class="blunders">${gameMetrics.whiteBlunders} blunders</span>
            <span class="mistakes">${gameMetrics.whiteMistakes} mistakes</span>
            <span class="inaccuracies">${gameMetrics.whiteInaccuracies} inaccuracies</span>
        `;

        this.blackMistakes.innerHTML = `
            <span class="blunders">${gameMetrics.blackBlunders} blunders</span>
            <span class="mistakes">${gameMetrics.blackMistakes} mistakes</span>
            <span class="inaccuracies">${gameMetrics.blackInaccuracies} inaccuracies</span>
        `;

        // Reset game and load PGN
        this.game = new Chess();
        this.game.loadPgn(this.currentAnalysis.pgn);
        this.currentMoveIndex = 0;

        // Display moves list
        this.displayMovesList();
        
        // Reset board to starting position
        this.updateBoard();
        
        // Display other analysis sections
        this.displayCriticalMoments();
        this.displayRecommendations();
    }

    displayMovesList() {
        if (!this.currentAnalysis) return;

        const { moves } = this.currentAnalysis;
        this.movesList.innerHTML = '';

        moves.forEach((move, index) => {
            const moveItem = document.createElement('div');
            moveItem.className = 'move-item';
            moveItem.onclick = () => this.goToMove(index + 1);

            const classification = move.classification || 'book';
            const evaluationText = move.evaluation !== null ? 
                (move.evaluation > 0 ? `+${move.evaluation.toFixed(2)}` : move.evaluation.toFixed(2)) : 
                '';

            moveItem.innerHTML = `
                <div class="move-number">${move.moveNumber}</div>
                <div class="move-notation">${move.move}</div>
                <div class="move-classification classification-${classification}">
                    ${classification}
                </div>
            `;

            this.movesList.appendChild(moveItem);
        });
    }

    displayCriticalMoments() {
        if (!this.currentAnalysis) return;

        const criticalMoments = this.currentAnalysis.moves.filter(move => 
            Math.abs(move.evalChange) >= 1.0 && move.evaluation !== null
        );

        const container = document.getElementById('criticalMoments');
        container.innerHTML = '';

        if (criticalMoments.length === 0) {
            container.innerHTML = '<p>No critical moments found in this game.</p>';
            return;
        }

        criticalMoments.forEach(moment => {
            const momentDiv = document.createElement('div');
            momentDiv.className = 'critical-moment';
            
            const changeClass = moment.evalChange < 0 ? 'evaluation-loss' : 'evaluation-gain';
            const changeText = moment.evalChange < 0 ? 'Lost' : 'Gained';
            
            momentDiv.innerHTML = `
                <h4>Move ${moment.moveNumber}: ${moment.move}</h4>
                <div class="evaluation-change ${changeClass}">
                    ${changeText} ${Math.abs(moment.evalChange).toFixed(2)} points
                </div>
                <p>Classification: <strong>${moment.classification}</strong></p>
                <p>${moment.isWhite ? 'White' : 'Black'} to move</p>
            `;

            momentDiv.onclick = () => this.goToMove(moment.moveNumber);
            container.appendChild(momentDiv);
        });
    }

    displayRecommendations() {
        // This would typically come from the analysis results
        const recommendations = [
            {
                type: 'tactical',
                message: 'Focus on tactical puzzles to improve pattern recognition',
                priority: 'high'
            },
            {
                type: 'endgame',
                message: 'Study basic endgame principles',
                priority: 'medium'
            },
            {
                type: 'opening',
                message: 'Review opening theory for your chosen openings',
                priority: 'low'
            }
        ];

        const container = document.getElementById('recommendations');
        container.innerHTML = '';

        recommendations.forEach(rec => {
            const recDiv = document.createElement('div');
            recDiv.className = 'recommendation';
            
            recDiv.innerHTML = `
                <h4>${rec.type.charAt(0).toUpperCase() + rec.type.slice(1)} Training</h4>
                <span class="priority priority-${rec.priority}">${rec.priority} priority</span>
                <p>${rec.message}</p>
            `;

            container.appendChild(recDiv);
        });
    }

    renderEvaluationChart() {
        if (!this.currentAnalysis) return;

        const ctx = document.getElementById('evaluationChart');
        if (!ctx) return;

        const moves = this.currentAnalysis.moves.filter(m => m.evaluation !== null);
        const labels = moves.map(m => m.moveNumber);
        const evaluations = moves.map(m => m.evaluation);

        // Destroy existing chart if it exists
        if (this.evaluationChart) {
            this.evaluationChart.destroy();
        }

        this.evaluationChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Position Evaluation',
                    data: evaluations,
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            title: function(context) {
                                const move = moves[context[0].dataIndex];
                                return `Move ${move.moveNumber}: ${move.move}`;
                            },
                            label: function(context) {
                                const value = context.parsed.y;
                                return `Evaluation: ${value > 0 ? '+' : ''}${value.toFixed(2)}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        title: {
                            display: true,
                            text: 'Evaluation (pawns)'
                        },
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: 'Move Number'
                        },
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        }
                    }
                },
                onClick: (event, elements) => {
                    if (elements.length > 0) {
                        const index = elements[0].index;
                        const move = moves[index];
                        this.goToMove(move.moveNumber);
                    }
                }
            }
        });
    }

    initializeChess() {
        // Initialize Chess.js
        try {
            this.game = new Chess();
            console.log('Chess.js initialized successfully');
        } catch (error) {
            console.error('Failed to initialize Chess.js:', error);
            this.showNotification('Failed to load chess engine', 'error');
        }
    }

    initializeChessboard() {
        try {
            const config = {
                draggable: false,
                position: 'start',
                showNotation: true,
                pieceTheme: 'https://chessboardjs.com/img/chesspieces/wikipedia/{piece}.png'
            };

            this.board = Chessboard('chessboard', config);
            
            // Make board responsive
            window.addEventListener('resize', () => {
                this.board.resize();
            });
            
            console.log('Chessboard initialized successfully');
        } catch (error) {
            console.error('Failed to initialize chessboard:', error);
            this.showNotification('Failed to load chessboard', 'error');
        }
    }

    goToMove(moveIndex) {
        if (!this.currentAnalysis) return;

        // Clamp move index
        moveIndex = Math.max(0, Math.min(moveIndex, this.currentAnalysis.moves.length));
        this.currentMoveIndex = moveIndex;

        // Reset game and replay moves up to the current index
        this.game = new Chess();
        
        for (let i = 0; i < moveIndex; i++) {
            const move = this.currentAnalysis.moves[i];
            try {
                this.game.move(move.move);
            } catch (error) {
                console.error('Error replaying move:', error);
                break;
            }
        }

        this.updateBoard();
        this.updateMoveSelection();
        this.updateMoveDetails();
    }

    updateBoard() {
        if (this.board) {
            this.board.position(this.game.fen());
        }
    }

    updateMoveSelection() {
        // Update move list selection
        document.querySelectorAll('.move-item').forEach((item, index) => {
            item.classList.toggle('active', index === this.currentMoveIndex - 1);
        });
    }

    updateMoveDetails() {
        if (!this.currentAnalysis || this.currentMoveIndex === 0) {
            this.moveDetails.innerHTML = '<h3>Move Analysis</h3><p>Select a move to see detailed analysis</p>';
            return;
        }

        const move = this.currentAnalysis.moves[this.currentMoveIndex - 1];
        const evaluation = move.evaluation !== null ? 
            (move.evaluation > 0 ? `+${move.evaluation.toFixed(2)}` : move.evaluation.toFixed(2)) : 
            'N/A';

        this.moveDetails.innerHTML = `
            <h3>Move ${move.moveNumber}: ${move.move}</h3>
            <div class="move-info">
                <p><strong>Player:</strong> ${move.isWhite ? 'White' : 'Black'}</p>
                <p><strong>Classification:</strong> <span class="classification-${move.classification}">${move.classification}</span></p>
                <p><strong>Position Evaluation:</strong> ${evaluation}</p>
                ${move.bestMove ? `<p><strong>Best Move:</strong> ${move.bestMove}</p>` : ''}
                ${move.evalChange !== 0 ? `<p><strong>Evaluation Change:</strong> ${move.evalChange > 0 ? '+' : ''}${move.evalChange.toFixed(2)}</p>` : ''}
                ${move.isCapture ? '<p><i class="fas fa-times"></i> Capture</p>' : ''}
                ${move.isCheck ? '<p><i class="fas fa-exclamation-triangle"></i> Check</p>' : ''}
                ${move.isCastling ? '<p><i class="fas fa-chess-rook"></i> Castling</p>' : ''}
            </div>
        `;
    }

    showSection(sectionName) {
        this.inputSection.classList.add('hidden');
        this.loadingSection.classList.add('hidden');
        this.resultsSection.classList.add('hidden');

        switch (sectionName) {
            case 'input':
                this.inputSection.classList.remove('hidden');
                break;
            case 'loading':
                this.loadingSection.classList.remove('hidden');
                break;
            case 'results':
                this.resultsSection.classList.remove('hidden');
                break;
        }
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <span>${message}</span>
            <button onclick="this.parentElement.remove()">×</button>
        `;

        // Add styles for notifications
        Object.assign(notification.style, {
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: '1rem',
            borderRadius: '8px',
            color: 'white',
            backgroundColor: type === 'error' ? '#dc3545' : type === 'success' ? '#28a745' : '#007bff',
            zIndex: '9999',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            maxWidth: '400px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)'
        });

        document.body.appendChild(notification);

        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 5000);
    }
}

// Initialize the app when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new ChessAnalyzerApp();
});
