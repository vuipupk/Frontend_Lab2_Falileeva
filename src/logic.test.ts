import { describe, it, expect } from 'vitest';
import {
  isMatch,
  checkWin,
  checkLose,
  createDeck,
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
  it('отклоняет повреждённый чат', () => {
    const raw = {
      cards: createDeck(),
      flipped: [],
      matched: [],
      moves: 0,
      status: 'playing',
      chat: [0],
      matchHistory: [],
      elapsedTime: 0,
    };
    expect(validateSavedState(raw)).toBeNull();
  });

  it('игнорирует подменённый статус победы без пар', () => {
    const raw = {
      cards: createDeck(),
      flipped: [],
      matched: [],
      moves: 0,
      status: 'won',
      chat: [],
      matchHistory: [],
      elapsedTime: 0,
    };
    const result = validateSavedState(raw);
    expect(result?.status).toBe('playing');
  });

  it('выставляет поражение при 15 ходах', () => {
    const raw = {
      cards: createDeck(),
      flipped: [],
      matched: [],
      moves: 15,
      status: 'playing',
      chat: [],
      matchHistory: [],
      elapsedTime: 0,
    };
    const result = validateSavedState(raw);
    expect(result?.status).toBe('lost');
  });
});