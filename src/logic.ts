import type { CardData, ChatMessage, GameState, GameStatus } from './types';

export const EMOJIS = ['🍎', '🍌', '🍇', '🍒', '🍉', '🍋', '🥝', '🍓'];
export const MAX_MOVES = 15;

export function shuffle<T>(array: T[]): T[] {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
}

export function createDeck(): CardData[] {
  const doubleEmojis = [...EMOJIS, ...EMOJIS];
  return shuffle(doubleEmojis).map((emoji, index) => ({ id: index, emoji }));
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

export function validateSavedState(raw: unknown): GameState | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const data = raw as Record<string, unknown>;

  if (!Array.isArray(data.cards) || data.cards.length !== 16) return null;

  const cards: CardData[] = [];
  const ids = new Set<number>();
  const emojiCounts = new Map<string, number>();

  for (const item of data.cards) {
    if (typeof item !== 'object' || item === null) return null;
    const card = item as Record<string, unknown>;

    if (
      typeof card.id !== 'number' ||
      !Number.isInteger(card.id) ||
      typeof card.emoji !== 'string' ||
      !EMOJIS.includes(card.emoji)
    ) {
      return null;
    }

    if (ids.has(card.id)) return null;
    ids.add(card.id);
    emojiCounts.set(card.emoji, (emojiCounts.get(card.emoji) ?? 0) + 1);
    cards.push({ id: card.id, emoji: card.emoji });
  }

  if (emojiCounts.size !== EMOJIS.length) return null;
  for (const count of emojiCounts.values()) {
    if (count !== 2) return null;
  }

  if (
    !Array.isArray(data.matched) ||
    !data.matched.every(
      (i: unknown) =>
        typeof i === 'number' && Number.isInteger(i) && i >= 0 && i < 16
    )
  ) {
    return null;
  }

  const matched = data.matched as number[];
  if (new Set(matched).size !== matched.length) return null;
  if (matched.length % 2 !== 0) return null;

  for (let i = 0; i < matched.length; i += 2) {
    if (cards[matched[i]].emoji !== cards[matched[i + 1]].emoji) return null;
  }

  const moves =
    typeof data.moves === 'number' &&
    Number.isInteger(data.moves) &&
    data.moves >= 0
      ? data.moves
      : null;

  if (moves === null || moves > MAX_MOVES) return null;
  if (moves < matched.length / 2) return null;

  const matchedSet = new Set(matched);

  if (!Array.isArray(data.flipped)) return null;
  const flipped: number[] = [];
  const flippedSet = new Set<number>();

  for (const i of data.flipped) {
    if (
      typeof i === 'number' &&
      Number.isInteger(i) &&
      i >= 0 &&
      i < 16 &&
      !matchedSet.has(i) &&
      !flippedSet.has(i)
    ) {
      flippedSet.add(i);
      flipped.push(i);
    }
  }
  if (flipped.length > 1) flipped.length = 0;

  const elapsedTime =
    typeof data.elapsedTime === 'number' &&
    Number.isFinite(data.elapsedTime) &&
    data.elapsedTime >= 0
      ? data.elapsedTime
      : 0;

  if (!Array.isArray(data.chat)) return null;
  const chat: ChatMessage[] = [];
  const chatIds = new Set<string>();

  for (let i = 0; i < data.chat.length; i++) {
    const item = data.chat[i];
    if (typeof item === 'string') {
      const id = `old-${i}`;
      chatIds.add(id);
      chat.push({ id, text: item });
    } else if (
      typeof item === 'object' &&
      item !== null &&
      typeof (item as ChatMessage).id === 'string' &&
      typeof (item as ChatMessage).text === 'string'
    ) {
      const msg = item as ChatMessage;
      if (chatIds.has(msg.id)) return null;
      chatIds.add(msg.id);
      chat.push({ id: msg.id, text: msg.text });
    } else {
      return null;
    }
  }

  const status: GameStatus = checkWin(matched)
    ? 'won'
    : checkLose(moves, matched)
      ? 'lost'
      : 'playing';

  return {
    cards,
    flipped,
    matched,
    moves,
    status,
    locked: false,
    chat,
    elapsedTime,
  };
}