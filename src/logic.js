export const EMOJIS = ['🍎', '🍌', '🍇', '🍒', '🍉', '🍋', '🥝', '🍓'];
export const MAX_MOVES = 15;

export function shuffle(array) {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
}

export function isMatch(card1, card2) {
  return card1 === card2;
}

export function checkWin(matched) {
  return matched.length === 16;
}

export function checkLose(moves, matched) {
  return moves >= MAX_MOVES && matched.length < 16;
}
