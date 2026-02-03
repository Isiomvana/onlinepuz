export interface PuzzleData {
  title: string;
  story: string;
  parentQuestion: string; // A question for the adult to ask the child
  visualDescription: string;
  imageBase64: string;
}

export interface PuzzlePiece {
  id: number;
  currentIndex: number; // Where it is currently on the board
  correctIndex: number; // Where it should be
}

export enum GameState {
  MENU = 'MENU',
  LOADING = 'LOADING',
  PLAYING = 'PLAYING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export enum Difficulty {
  EASY = 2, // 2x2 grid
  MEDIUM = 3, // 3x3 grid
  HARD = 4 // 4x4 grid
}

export interface ThemeOption {
  id: string;
  label: string;
  icon: string;
  prompt: string;
}
