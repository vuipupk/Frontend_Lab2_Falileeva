export type GameStatus = 'playing' | 'won' | 'lost';

export interface CardData {
  id: number;
  emoji: string;
}

export interface GameState {
  cards: CardData[];
  flipped: number[];
  matched: number[];
  moves: number;
  status: GameStatus;
  locked: boolean;
  chat: string[];
  matchHistory: string[];
  elapsedTime: number;
}