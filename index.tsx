import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { THEMES, DEFAULT_DIFFICULTY, SOUNDS } from './constants';
import { PuzzleData, GameState, Difficulty, ThemeOption } from './types';
import { generatePuzzle } from './services/geminiService';

// --- Types for Internal Logic ---
interface PieceState {
  id: number;          // The correct index (0 to N-1)
  currentPos: number;  // The current grid position (0 to N-1)
  imageData: string;   // Data URL of the cropped piece
}

// --- Audio Helper ---
const playSound = (url: string) => {
  const audio = new Audio(url);
  audio.volume = 0.5;
  audio.play().catch(() => { /* Ignore auto-play errors */ });
};

// --- Helper Components ---

const Button = ({ onClick, children, className = '', disabled = false, variant = 'primary' }: any) => {
  const baseStyle = "transform transition-all duration-200 active:scale-95 font-bold rounded-2xl shadow-[0_4px_0_0_rgba(0,0,0,0.2)] active:shadow-none active:translate-y-1";
  const variants: any = {
    primary: "bg-blue-500 hover:bg-blue-400 text-white",
    secondary: "bg-green-500 hover:bg-green-400 text-white",
    accent: "bg-purple-500 hover:bg-purple-400 text-white",
    outline: "bg-white border-2 border-gray-300 text-gray-600 hover:bg-gray-50",
    danger: "bg-red-500 hover:bg-red-400 text-white"
  };
  
  return (
    <button 
      onClick={onClick} 
      disabled={disabled}
      className={`${baseStyle} ${variants[variant]} ${className} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      {children}
    </button>
  );
};

// --- Main App Component ---

const App = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [difficulty, setDifficulty] = useState<Difficulty>(DEFAULT_DIFFICULTY);
  const [customTheme, setCustomTheme] = useState('');
  const [puzzleData, setPuzzleData] = useState<PuzzleData | null>(null);
  const [pieces, setPieces] = useState<PieceState[]>([]);
  const [selectedPieceId, setSelectedPieceId] = useState<number | null>(null);
  const [isHintActive, setIsHintActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // -- Puzzle Logic: Slicing the Image --
  const initializePuzzle = async (data: PuzzleData) => {
    return new Promise<void>((resolve) => {
      const img = new Image();
      img.src = `data:image/png;base64,${data.imageBase64}`;
      img.onload = () => {
        const size = Math.min(img.width, img.height);
        const pieceSize = size / difficulty;
        const newPieces: PieceState[] = [];

        const canvas = document.createElement('canvas');
        canvas.width = pieceSize;
        canvas.height = pieceSize;
        const ctx = canvas.getContext('2d');

        if (!ctx) return;

        for (let row = 0; row < difficulty; row++) {
          for (let col = 0; col < difficulty; col++) {
            // Clear canvas
            ctx.clearRect(0, 0, pieceSize, pieceSize);
            // Draw slice
            ctx.drawImage(
              img,
              col * pieceSize, row * pieceSize, pieceSize, pieceSize, // Source
              0, 0, pieceSize, pieceSize // Destination
            );
            
            // Add border/outline directly to the piece image for better visibility
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 4;
            ctx.strokeRect(0, 0, pieceSize, pieceSize);

            newPieces.push({
              id: row * difficulty + col,
              currentPos: row * difficulty + col,
              imageData: canvas.toDataURL()
            });
          }
        }

        // Shuffle
        // Fisher-Yates shuffle for positions
        const positions = newPieces.map(p => p.currentPos);
        for (let i = positions.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [positions[i], positions[j]] = [positions[j], positions[i]];
        }
        
        // Ensure it's not solved by accident (unlikely but possible)
        let isSolved = true;
        for(let i=0; i<positions.length; i++) {
            if(positions[i] !== i) isSolved = false;
        }
        if(isSolved && positions.length > 1) {
            // Swap first two if accidentally solved
            [positions[0], positions[1]] = [positions[1], positions[0]];
        }

        // Apply shuffled positions
        const shuffledPieces = newPieces.map((p, idx) => ({
          ...p,
          currentPos: positions[idx]
        }));

        setPieces(shuffledPieces);
        setGameState(GameState.PLAYING);
        resolve();
      };
    });
  };

  // -- Handlers --

  const handleStartGame = async (themePrompt: string) => {
    setGameState(GameState.LOADING);
    setErrorMsg('');
    try {
      const data = await generatePuzzle(themePrompt);
      setPuzzleData(data);
      await initializePuzzle(data);
    } catch (err: any) {
      console.error(err);
      setErrorMsg("Oops! The puzzle pieces got lost. Please try again!");
      setGameState(GameState.MENU); // Go back to menu on error so they can retry
      // Optionally show a toast/alert, but let's just render error state in Menu if needed
    }
  };

  const handlePieceClick = (clickedPieceId: number) => {
    if (gameState !== GameState.PLAYING) return;
    playSound(SOUNDS.snap);

    if (selectedPieceId === null) {
      setSelectedPieceId(clickedPieceId);
    } else {
      if (selectedPieceId === clickedPieceId) {
        // Deselect
        setSelectedPieceId(null);
      } else {
        // Swap
        setPieces(prev => {
          const newPieces = [...prev];
          const pieceA = newPieces.find(p => p.id === selectedPieceId)!;
          const pieceB = newPieces.find(p => p.id === clickedPieceId)!;
          
          const posA = pieceA.currentPos;
          const posB = pieceB.currentPos;

          pieceA.currentPos = posB;
          pieceB.currentPos = posA;
          
          return newPieces;
        });
        setSelectedPieceId(null);
        checkWinCondition();
      }
    }
  };

  const checkWinCondition = () => {
    // We need to check AFTER the state update. Since React state is async, 
    // we use a useEffect hook that monitors 'pieces' or check purely logic here.
    // However, checking inside the handler uses stale state.
    // Better to use useEffect.
  };

  useEffect(() => {
    if (gameState === GameState.PLAYING && pieces.length > 0) {
      const isSolved = pieces.every(p => p.id === p.currentPos);
      if (isSolved) {
        playSound(SOUNDS.win);
        setTimeout(() => setGameState(GameState.COMPLETED), 500);
      }
    }
  }, [pieces, gameState]);

  const handleRestart = () => {
    setGameState(GameState.MENU);
    setPuzzleData(null);
    setPieces([]);
    setSelectedPieceId(null);
    setCustomTheme('');
  };

  // -- Renders --

  if (gameState === GameState.MENU) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 max-w-2xl mx-auto">
        <header className="mb-8 text-center animate-pop">
          <h1 className="text-5xl font-bold text-blue-600 mb-2 tracking-tight">Puzzle Pals</h1>
          <p className="text-xl text-yellow-700 font-semibold">Duo Adventure</p>
        </header>

        {errorMsg && (
            <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-6 rounded w-full" role="alert">
                <p className="font-bold">Oh no!</p>
                <p>{errorMsg}</p>
            </div>
        )}

        <div className="bg-white p-6 rounded-3xl shadow-xl w-full">
          <div className="mb-6">
            <label className="block text-gray-700 text-lg font-bold mb-2">How many pieces?</label>
            <div className="flex gap-2">
              {[
                { val: Difficulty.EASY, label: 'Easy (4)' },
                { val: Difficulty.MEDIUM, label: 'Medium (9)' },
                { val: Difficulty.HARD, label: 'Hard (16)' }
              ].map((opt) => (
                <button
                  key={opt.val}
                  onClick={() => setDifficulty(opt.val)}
                  className={`flex-1 py-3 rounded-xl font-bold transition-all ${
                    difficulty === opt.val 
                    ? 'bg-blue-500 text-white shadow-lg scale-105' 
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="block text-gray-700 text-lg font-bold mb-2">Pick a Theme!</label>
          <div className="grid grid-cols-2 gap-3 mb-6">
            {THEMES.map(theme => (
              <button
                key={theme.id}
                onClick={() => handleStartGame(theme.prompt)}
                className="flex flex-col items-center p-4 bg-yellow-50 hover:bg-yellow-100 border-2 border-yellow-200 rounded-2xl transition-all active:scale-95"
              >
                <span className="text-4xl mb-1">{theme.icon}</span>
                <span className="font-bold text-yellow-800">{theme.label}</span>
              </button>
            ))}
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-gray-300"></div>
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-2 text-gray-500 text-sm font-semibold">OR CREATE YOUR OWN</span>
            </div>
          </div>

          <div className="mt-4 flex gap-2">
            <input
              type="text"
              value={customTheme}
              onChange={(e) => setCustomTheme(e.target.value)}
              placeholder="e.g. A purple dinosaur eating pizza"
              className="flex-1 p-3 border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:outline-none font-semibold text-gray-600"
            />
            <Button 
              disabled={!customTheme.trim()}
              onClick={() => handleStartGame(customTheme)}
              variant="accent"
              className="px-6 py-3"
            >
              GO!
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (gameState === GameState.LOADING) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <div className="animate-bounce text-6xl mb-4">🎨</div>
        <h2 className="text-3xl font-bold text-blue-600 animate-pulse text-center">
          Painting your puzzle...
        </h2>
        <p className="text-yellow-700 mt-4 font-semibold text-center max-w-xs">
          (This uses AI magic, so it might take a few seconds!)
        </p>
      </div>
    );
  }

  if (gameState === GameState.PLAYING && puzzleData) {
    // Calculate grid logic
    const gridStyle = {
      display: 'grid',
      gridTemplateColumns: `repeat(${difficulty}, 1fr)`,
      gap: '2px',
      width: '100%',
      maxWidth: '400px', // Keep puzzle contained
      aspectRatio: '1/1',
    };

    // Sort pieces by currentPos for rendering the grid slots
    // Actually, we render slots 0..N and place the piece that has currentPos == slot
    const slots = Array.from({ length: difficulty * difficulty }, (_, i) => i);

    return (
      <div className="min-h-screen flex flex-col items-center py-6 px-4">
        <div className="w-full max-w-md flex flex-col items-center">
            {/* Header Area */}
            <div className="flex justify-between items-center w-full mb-4">
                <Button onClick={handleRestart} variant="outline" className="px-3 py-1 text-sm">
                    Back
                </Button>
                <h1 className="text-xl font-bold text-blue-700 truncate mx-2">{puzzleData.title}</h1>
                <Button 
                    onMouseDown={() => setIsHintActive(true)}
                    onMouseUp={() => setIsHintActive(false)}
                    onTouchStart={() => setIsHintActive(true)}
                    onTouchEnd={() => setIsHintActive(false)}
                    variant="secondary"
                    className="px-3 py-1 text-sm"
                >
                    👀 Peek
                </Button>
            </div>

            {/* Parent Card */}
            <div className="bg-orange-100 border-l-4 border-orange-400 p-4 mb-6 rounded-r-lg w-full shadow-sm">
                <p className="text-xs font-bold text-orange-500 uppercase mb-1">Parent's Question:</p>
                <p className="font-semibold text-orange-800 text-lg leading-tight">
                    "{puzzleData.parentQuestion}"
                </p>
            </div>

            {/* Game Board */}
            <div className="relative p-2 bg-white rounded-xl shadow-2xl mb-6">
                {isHintActive && (
                    <img 
                        src={`data:image/png;base64,${puzzleData.imageBase64}`} 
                        className="absolute inset-0 w-full h-full object-contain z-50 rounded-lg pointer-events-none p-2 bg-white"
                        alt="Hint" 
                    />
                )}
                
                <div style={gridStyle} className="bg-gray-200 rounded-lg overflow-hidden">
                    {slots.map(slotIndex => {
                        const piece = pieces.find(p => p.currentPos === slotIndex);
                        if (!piece) return <div key={slotIndex} className="bg-gray-100" />;
                        
                        const isSelected = selectedPieceId === piece.id;
                        
                        return (
                            <div 
                                key={piece.id}
                                onClick={() => handlePieceClick(piece.id)}
                                className={`
                                    relative w-full h-full cursor-pointer
                                    transition-all duration-200
                                    ${isSelected ? 'z-10 scale-95 ring-4 ring-yellow-400 rounded-md' : 'hover:opacity-90'}
                                `}
                            >
                                <img 
                                    src={piece.imageData} 
                                    className="w-full h-full block pointer-events-none" 
                                    alt={`Piece ${piece.id}`} 
                                />
                            </div>
                        );
                    })}
                </div>
            </div>

            <p className="text-gray-500 text-sm font-semibold">
                Tap a piece, then tap another to swap them!
            </p>
        </div>
      </div>
    );
  }

  if (gameState === GameState.COMPLETED && puzzleData) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <div className="animate-pop w-full max-w-md">
            <h2 className="text-4xl font-bold text-purple-600 mb-4">You Did It! 🎉</h2>
            
            <div className="bg-white p-2 rounded-xl shadow-lg mb-6 rotate-1 hover:rotate-0 transition-transform duration-500">
                <img 
                    src={`data:image/png;base64,${puzzleData.imageBase64}`} 
                    className="w-full rounded-lg"
                    alt="Completed Puzzle" 
                />
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-md mb-8 text-left max-h-48 overflow-y-auto story-scroll">
                <h3 className="text-xl font-bold text-blue-600 mb-2">{puzzleData.title}</h3>
                <p className="text-gray-700 text-lg leading-relaxed">{puzzleData.story}</p>
            </div>

            <Button onClick={handleRestart} variant="primary" className="w-full py-4 text-xl shadow-xl">
                Play Another Puzzle! 🚀
            </Button>
        </div>
      </div>
    );
  }

  return null;
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
