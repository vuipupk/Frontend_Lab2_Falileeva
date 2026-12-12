export const EMOJIS: string[] = ['🍎', '🍌', '🍇', '🍒', '🍉', '🍋', '🥝', '🍓'];
export const MAX_MOVES: number = 15;

export function shuffle<T>(array: T[]): T[] {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
}

export function isMatch(card1: string, card2: string): boolean {
  return card1 === card2;
}

export function checkWin(matched: number[]): boolean {
  return matched.length === 16;
}

export function checkLose(moves: number, matched: number[]): boolean {
  return moves >= MAX_MOVES && matched.length < 16;
}