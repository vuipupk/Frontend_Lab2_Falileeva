import { describe, it, expect } from 'vitest';
import { isMatch, checkWin, checkLose } from './logic.js';

describe('Правила игры', () => {
  it('Правило 1: Совпадение карт', () => {
    expect(isMatch('🍎', '🍎')).toBe(true);
    expect(isMatch('🍎', '🍌')).toBe(false);
  });

  it('Правило 2: Победа при сборе всех пар', () => {
    const winState = new Array(16).fill(0);
    expect(checkWin(winState)).toBe(true);
    expect(checkWin([1, 2, 3])).toBe(false);
  });

  it('Правило 3: Поражение при исчерпании ходов', () => {
    expect(checkLose(15, [1, 2])).toBe(true);
    expect(checkLose(14, [1, 2])).toBe(false);
    expect(checkLose(15, new Array(16).fill(0))).toBe(false);
  });
});



