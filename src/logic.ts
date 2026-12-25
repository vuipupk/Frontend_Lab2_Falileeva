import type { CardData, ChatMessage, DeckItem, GameState, GameStatus } from './types';

export const MAX_MOVES = 15;

export function shuffle<T>(array: T[]): T[] {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
}

export function createDeckFromItems(items: DeckItem[]): CardData[] {
  const selected = items.slice(0, 8);
  const cards: CardData[] = [];

  selected.forEach((item, index) => {
    cards.push({
      id: index * 2,
      pairId: item.id,
      title: item.title,
      image: item.image,
    });
    cards.push({
      id: index * 2 + 1,
      pairId: item.id,
      title: item.title,
      image: item.image,
    });
  });

  return shuffle(cards);
}

export function isMatch(card1: CardData, card2: CardData): boolean {
  return card1.pairId === card2.pairId;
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
  const pairCounts = new Map<number, number>();

  for (const item of data.cards) {
    if (typeof item !== 'object' || item === null) return null;
    const card = item as Record<string, unknown>;

    if (
      typeof card.id !== 'number' ||
      !Number.isInteger(card.id) ||
      typeof card.pairId !== 'number' ||
      !Number.isInteger(card.pairId) ||
      typeof card.title !== 'string' ||
      typeof card.image !== 'string' ||
      card.image.length === 0
    ) {
      return null;
    }

    if (ids.has(card.id)) return null;
    ids.add(card.id);
    pairCounts.set(card.pairId, (pairCounts.get(card.pairId) ?? 0) + 1);
    cards.push({
      id: card.id,
      pairId: card.pairId,
      title: card.title,
      image: card.image,
    });
  }

  if (pairCounts.size !== 8) return null;
  for (const count of pairCounts.values()) {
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
    if (cards[matched[i]].pairId !== cards[matched[i + 1]].pairId) return null;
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