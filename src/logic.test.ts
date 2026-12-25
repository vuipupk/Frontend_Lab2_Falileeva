import { describe, it, expect } from 'vitest';
import {
  isMatch,
  checkWin,
  checkLose,
  createDeckFromItems,
  validateSavedState,
} from './logic';

const createItems = () =>
  Array.from({ length: 8 }, (_, i) => ({
    id: i + 1,
    title: `Item ${i + 1}`,
    image: `https://example.com/${i + 1}.png`,
  }));

const createValidRaw = () => ({
  cards: createDeckFromItems(createItems()),
  flipped: [] as number[],
  matched: [] as number[],
  moves: 0,
  status: 'playing' as const,
  chat: [] as unknown[],
  elapsedTime: 0,
});

describe('Правила игры', () => {
  it('Правило 1: Совпадение карт', () => {
    const a = { id: 0, pairId: 1, title: 'A', image: 'a' };
    const b = { id: 1, pairId: 1, title: 'A', image: 'a' };
    const c = { id: 2, pairId: 2, title: 'B', image: 'b' };
    expect(isMatch(a, b)).toBe(true);
    expect(isMatch(a, c)).toBe(false);
  });

  it('Правило 2: Победа при сборе всех пар', () => {
    const winState = Array.from({ length: 16 }, () => 0);
    expect(checkWin(winState)).toBe(true);
    expect(checkWin([1, 2, 3])).toBe(false);
  });

  it('Правило 3: Поражение при исчерпании ходов', () => {
    expect(checkLose(15, [1, 2])).toBe(true);
    expect(checkLose(14, [1, 2])).toBe(false);
    expect(checkLose(15, Array.from({ length: 16 }, () => 0))).toBe(false);
  });
});

describe('Колода из API', () => {
  it('создаёт 16 карточек из 8 товаров', () => {
    const deck = createDeckFromItems(createItems());
    expect(deck).toHaveLength(16);
    const pairIds = new Set(deck.map((c) => c.pairId));
    expect(pairIds.size).toBe(8);
    const ids = new Set(deck.map((c) => c.id));
    expect(ids.size).toBe(16);
    for (const pairId of pairIds) {
      expect(deck.filter((c) => c.pairId === pairId)).toHaveLength(2);
    }
  });
});

describe('Валидация сохранений', () => {
  it('принимает валидное сохранение', () => {
    const result = validateSavedState(createValidRaw());
    expect(result).not.toBeNull();
    expect(result?.status).toBe('playing');
  });

  it('отклоняет matched из 16 нулей', () => {
    const raw = { ...createValidRaw(), matched: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] };
    expect(validateSavedState(raw)).toBeNull();
  });

  it('отклоняет пустую картинку', () => {
    const raw = createValidRaw();
    const cards = raw.cards.map((c, i) => (i === 0 ? { ...c, image: '' } : c));
    expect(validateSavedState({ ...raw, cards })).toBeNull();
  });

  it('отклоняет нестроковый title', () => {
    const raw = createValidRaw();
    const cards = raw.cards.map((c, i) => (i === 0 ? { ...c, title: 123 } : c));
    expect(validateSavedState({ ...raw, cards })).toBeNull();
  });

  it('отклоняет нечисловой pairId', () => {
    const raw = createValidRaw();
    const cards = raw.cards.map((c, i) => (i === 0 ? { ...c, pairId: 'x' } : c));
    expect(validateSavedState({ ...raw, cards })).toBeNull();
  });

  it('отклоняет дубли id', () => {
    const raw = createValidRaw();
    const cards = raw.cards.map((c, i) => (i === 1 ? { ...c, id: raw.cards[0].id } : c));
    expect(validateSavedState({ ...raw, cards })).toBeNull();
  });

  it('отклоняет moves меньше числа найденных пар', () => {
    const raw = createValidRaw();
    const first = raw.cards.findIndex((c) => c.pairId === 1);
    const second = raw.cards.findIndex((c, i) => i !== first && c.pairId === 1);
    expect(
      validateSavedState({ ...raw, matched: [first, second], moves: 0 })
    ).toBeNull();
  });

  it('отклоняет повреждённый чат', () => {
    expect(validateSavedState({ ...createValidRaw(), chat: [0] })).toBeNull();
  });

  it('игнорирует подменённый статус победы без пар', () => {
    const result = validateSavedState({ ...createValidRaw(), status: 'won' });
    expect(result?.status).toBe('playing');
  });

  it('выставляет поражение при 15 ходах', () => {
    const result = validateSavedState({ ...createValidRaw(), moves: 15 });
    expect(result?.status).toBe('lost');
  });

  it('не требует matchHistory', () => {
    const result = validateSavedState({ ...createValidRaw(), matchHistory: ['x'] });
    expect(result).not.toBeNull();
  });
});