import { describe, it, expect } from 'vitest';
import {
  EMOJIS,
  isMatch,
  checkWin,
  checkLose,
  validateSavedState,
} from './logic';

describe('Правила игры', () => {
  it('Правило 1: Совпадение карт', () => {
    expect(isMatch('🍎', '🍎')).toBe(true);
    expect(isMatch('🍎', '🍌')).toBe(false);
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

describe('Валидация сохранений', () => {
  const createValidRaw = () => {
    const cards = EMOJIS.flatMap((emoji, index) => [
      { id: index * 2, emoji },
      { id: index * 2 + 1, emoji },
    ]);
    return {
      cards,
      flipped: [],
      matched: [],
      moves: 0,
      status: 'playing',
      chat: [],
      elapsedTime: 0,
    };
  };

  it('отклоняет matched из 16 нулей', () => {
    const raw = { ...createValidRaw(), matched: Array(16).fill(0) };
    expect(validateSavedState(raw)).toBeNull();
  });

  it('отклоняет произвольную строку вместо emoji', () => {
    const raw = createValidRaw();
    raw.cards[0].emoji = 'not-an-emoji';
    expect(validateSavedState(raw)).toBeNull();
  });

  it('отклоняет подмену emoji на другой из набора', () => {
    const raw = createValidRaw();
    raw.cards[0].emoji = '🍌';
    expect(validateSavedState(raw)).toBeNull();
  });

  it('отклоняет дубли id', () => {
    const raw = createValidRaw();
    raw.cards[1].id = raw.cards[0].id;
    expect(validateSavedState(raw)).toBeNull();
  });

  it('отклоняет moves меньше числа найденных пар', () => {
    const raw = { ...createValidRaw(), matched: [0, 1], moves: 0 };
    expect(validateSavedState(raw)).toBeNull();
  });

  it('не требует matchHistory и игнорирует его', () => {
    const raw = createValidRaw();
    const result = validateSavedState(raw);
    expect(result).not.toBeNull();
    expect(result?.matched).toEqual([]);
  });

  it('отклоняет повреждённый чат', () => {
    const raw = { ...createValidRaw(), chat: [0] };
    expect(validateSavedState(raw)).toBeNull();
  });

  it('игнорирует подменённый статус победы без пар', () => {
    const raw = { ...createValidRaw(), status: 'won' };
    const result = validateSavedState(raw);
    expect(result?.status).toBe('playing');
  });

  it('выставляет поражение при 15 ходах', () => {
    const raw = { ...createValidRaw(), moves: 15, status: 'playing' };
    const result = validateSavedState(raw);
    expect(result?.status).toBe('lost');
  });
});