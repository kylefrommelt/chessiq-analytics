// Simple Chess Board Implementation
window.Chessboard = function(elementId, config) {
    const element = typeof elementId === 'string' ? document.getElementById(elementId) : elementId;
    if (!element) {
        console.error('Chessboard element not found:', elementId);
        return null;
    }
    
    const pieceSymbols = {
        'K': '♔', 'Q': '♕', 'R': '♖', 'B': '♗', 'N': '♘', 'P': '♙',
        'k': '♚', 'q': '♛', 'r': '♜', 'b': '♝', 'n': '♞', 'p': '♟'
    };
    
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];
    
    let currentPosition = config.position || 'start';
    
    function createBoard() {
        element.innerHTML = '';
        element.style.cssText = `
            width: 400px;
            height: 400px;
            border: 2px solid #8B4513;
            display: grid;
            grid-template-columns: repeat(8, 1fr);
            grid-template-rows: repeat(8, 1fr);
            margin: 0 auto;
            font-size: 28px;
            font-family: Arial, sans-serif;
        `;
        
        for (let rank = 0; rank < 8; rank++) {
            for (let file = 0; file < 8; file++) {
                const square = document.createElement('div');
                const isLight = (rank + file) % 2 === 0;
                
                square.style.cssText = `
                    background-color: ${isLight ? '#F0D9B5' : '#B58863'};
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    position: relative;
                    user-select: none;
                `;
                
                square.dataset.square = files[file] + ranks[rank];
                square.className = 'chess-square';
                
                // Add coordinates for corner squares
                if (config.showNotation) {
                    if (file === 0) {
                        const rankLabel = document.createElement('div');
                        rankLabel.textContent = ranks[rank];
                        rankLabel.style.cssText = `
                            position: absolute;
                            top: 2px;
                            left: 2px;
                            font-size: 10px;
                            font-weight: bold;
                            color: ${isLight ? '#B58863' : '#F0D9B5'};
                        `;
                        square.appendChild(rankLabel);
                    }
                    
                    if (rank === 7) {
                        const fileLabel = document.createElement('div');
                        fileLabel.textContent = files[file];
                        fileLabel.style.cssText = `
                            position: absolute;
                            bottom: 2px;
                            right: 2px;
                            font-size: 10px;
                            font-weight: bold;
                            color: ${isLight ? '#B58863' : '#F0D9B5'};
                        `;
                        square.appendChild(fileLabel);
                    }
                }
                
                element.appendChild(square);
            }
        }
    }
    
    function fenToBoard(fen) {
        const parts = fen.split(' ');
        const position = parts[0];
        const board = [];
        
        const ranks = position.split('/');
        for (let rankStr of ranks) {
            const rank = [];
            for (let char of rankStr) {
                if (/\d/.test(char)) {
                    for (let i = 0; i < parseInt(char); i++) {
                        rank.push(null);
                    }
                } else {
                    rank.push(char);
                }
            }
            board.push(rank);
        }
        return board;
    }
    
    function updatePieces(fen) {
        const board = fenToBoard(fen);
        
        for (let rank = 0; rank < 8; rank++) {
            for (let file = 0; file < 8; file++) {
                const square = element.children[rank * 8 + file];
                const piece = board[rank][file];
                
                // Clear existing piece
                const existingPiece = square.querySelector('.piece');
                if (existingPiece) {
                    existingPiece.remove();
                }
                
                if (piece) {
                    const pieceElement = document.createElement('div');
                    pieceElement.className = 'piece';
                    pieceElement.textContent = pieceSymbols[piece] || piece;
                    pieceElement.style.cssText = `
                        font-size: 28px;
                        color: ${piece === piece.toUpperCase() ? '#FFFFFF' : '#000000'};
                        text-shadow: 1px 1px 2px ${piece === piece.toUpperCase() ? '#000000' : '#FFFFFF'};
                        pointer-events: none;
                    `;
                    square.appendChild(pieceElement);
                }
            }
        }
    }
    
    // Initialize board
    createBoard();
    
    // Set initial position
    if (currentPosition === 'start') {
        currentPosition = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    }
    
    updatePieces(currentPosition);
    
    // Public API
    return {
        position: function(fen) {
            if (fen === undefined) {
                return currentPosition;
            }
            
            if (fen === 'start') {
                fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
            }
            
            currentPosition = fen;
            updatePieces(fen);
        },
        
        resize: function() {
            // Board is responsive via CSS Grid
        },
        
        clear: function() {
            updatePieces('8/8/8/8/8/8/8/8 w - - 0 1');
        },
        
        destroy: function() {
            element.innerHTML = '';
        }
    };
};
