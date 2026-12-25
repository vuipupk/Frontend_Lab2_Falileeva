export type GameStatus = 'playing' | 'won' | 'lost';

export interface DeckItem {
  id: number;
  title: string;
  image: string;
}

export interface CardData {
  id: number;
  pairId: number;
  title: string;
  image: string;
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
  elapsedTime: number;
}