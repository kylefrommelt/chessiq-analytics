# Chess Game Analyzer

A comprehensive, free chess game analysis tool that rivals Chess.com's premium features. Analyze your games with powerful Stockfish engine integration, get detailed move classifications, accuracy calculations, and improvement recommendations.

## Features

### 🎯 Core Analysis
- **Stockfish Integration**: Uses the powerful Stockfish engine for deep position analysis
- **Move Classification**: Automatically categorizes moves as brilliant, great, good, inaccuracies, mistakes, or blunders
- **Accuracy Calculation**: Provides detailed accuracy percentages for both players
- **Position Evaluation**: Real-time evaluation of each position throughout the game

### 📊 Advanced Analytics
- **Critical Moments**: Identifies key turning points in the game
- **Evaluation Chart**: Visual representation of position evaluation over time
- **Opening Analysis**: Detailed analysis of opening phase play
- **Endgame Review**: Focused analysis of endgame technique

### 🎨 Interactive Interface
- **Visual Board**: Interactive chessboard with move navigation
- **Move-by-Move Analysis**: Click through moves to see detailed analysis
- **File Upload**: Support for PGN file uploads via drag-and-drop
- **Responsive Design**: Works on desktop, tablet, and mobile devices

### 💡 Learning Features
- **Improvement Recommendations**: Personalized suggestions based on your play
- **Mistake Tracking**: Detailed breakdown of errors by type and frequency
- **Pattern Recognition**: Helps identify recurring weaknesses

## Installation

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn

### Setup
1. Clone or download this repository
2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and navigate to `http://localhost:3000`

## Usage

### Basic Analysis
1. **Input Your Game**: 
   - Paste PGN text directly into the input area, or
   - Upload a PGN file using drag-and-drop

2. **Configure Analysis**:
   - Set analysis depth (10-25, default: 15)
   - Adjust time per move (1-10 seconds, default: 3)
   - Choose whether to analyze opening moves

3. **Start Analysis**: Click the "Analyze Game" button

4. **Review Results**:
   - View overall game statistics and accuracy
   - Navigate through moves on the interactive board
   - Check critical moments and turning points
   - Read personalized improvement recommendations

### Advanced Features

#### Custom Analysis Settings
- **Depth**: Higher values provide more accurate analysis but take longer
- **Time per Move**: More time allows for deeper calculation
- **Opening Analysis**: Enable to analyze the first 10 moves (usually skipped)

#### Navigation Controls
- Use the board navigation buttons to move through the game
- Click on moves in the move list to jump to specific positions
- View detailed analysis for each move in the side panel

## API Endpoints

The application includes a REST API for programmatic access:

### Game Analysis
```
POST /api/analyze
Content-Type: application/json

{
  "pgn": "1. e4 e5 2. Nf3 Nc6...",
  "options": {
    "depth": 15,
    "timePerMove": 3000,
    "analyzeOpening": false
  }
}
```

### Position Analysis
```
POST /api/position
Content-Type: application/json

{
  "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  "depth": 15,
  "time": 3000
}
```

### File Upload
```
POST /api/upload
Content-Type: multipart/form-data

Form data with 'pgnFile' field containing the PGN file
```

## Technology Stack

### Backend
- **Node.js**: Server runtime
- **Express.js**: Web framework
- **Stockfish**: Chess engine for analysis
- **Chess.js**: Chess game logic and validation

### Frontend
- **Vanilla JavaScript**: No heavy frameworks, fast and lightweight
- **Chessboard.js**: Interactive chess board component
- **Chart.js**: Evaluation charts and graphs
- **CSS Grid/Flexbox**: Modern responsive layout

### Analysis Engine
- **Stockfish 16**: Latest version of the world's strongest chess engine
- **Custom Classification Algorithm**: Intelligent move quality assessment
- **Statistical Analysis**: Comprehensive game metrics and trends

## Configuration

### Analysis Settings
You can customize the analysis behavior by modifying the default options in `src/analysis/GameAnalyzer.js`:

```javascript
const defaultOptions = {
  depth: 15,           // Engine search depth
  timePerMove: 3000,   // Time limit per position (ms)
  skipOpeningMoves: 10, // Skip first N moves
  analyzeOpening: false // Analyze opening moves
};
```

### Engine Configuration
Stockfish settings can be adjusted in `src/analysis/StockfishAnalyzer.js`:

```javascript
// Example: Set engine threads and hash size
this.sendCommand('setoption name Threads value 4');
this.sendCommand('setoption name Hash value 256');
```

## Development

### Project Structure
```
chess-analyzer/
├── src/
│   ├── chess/           # Chess game logic
│   ├── analysis/        # Analysis engines and algorithms
│   └── server.js        # Express server
├── public/
│   ├── index.html       # Main application page
│   ├── styles.css       # Application styles
│   └── app.js          # Frontend JavaScript
├── package.json
└── README.md
```

### Build for Production
```bash
npm run build
npm start
```

### Development Mode
```bash
npm run dev        # Start server with auto-reload
npm run dev:client # Start webpack dev server for frontend
```

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make your changes and test thoroughly
4. Commit your changes: `git commit -m 'Add feature-name'`
5. Push to the branch: `git push origin feature-name`
6. Submit a pull request

## License

This project is open source and available under the [MIT License](LICENSE).

## Acknowledgments

- **Stockfish Team**: For the incredible chess engine
- **Chess.js**: For the robust chess game logic library
- **Chessboard.js**: For the beautiful interactive chess board
- **Chess.com**: For inspiration and setting the standard for chess analysis

## Roadmap

### Upcoming Features
- [ ] Opening book integration
- [ ] Tournament/multiple game analysis
- [ ] Player comparison tools
- [ ] Export analysis reports
- [ ] Mobile app versions
- [ ] Cloud save functionality
- [ ] Social sharing features

### Performance Improvements
- [ ] WebAssembly Stockfish integration
- [ ] Progressive analysis (show results as they come)
- [ ] Caching for repeated positions
- [ ] Multi-threading support

---

**Start analyzing your chess games today and take your play to the next level!** 🚀♟️
