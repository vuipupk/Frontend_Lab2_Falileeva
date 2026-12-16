export type GameStatus = 'playing' | 'won' | 'lost';

export interface CardData {
  id: number;
  emoji: string;
}

export interface ChatMessage {
  id: string;
  text: string;
}

export interface GameState {
  cards: CardData[];
  flipped: number[];
  matched: number[];
  moves: number;
  status: GameStatus;
  locked: boolean;
  chat: ChatMessage[];
  matchHistory: string[];
  elapsedTime: number;
}