import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import confetti from 'canvas-confetti';
import { Header } from './components/Header';
import { Board } from './components/Board';
import { Sidebar } from './components/Sidebar';
import { Modal } from './components/Modal';
import {
  MAX_MOVES,
  createDeck,
  isMatch,
  checkWin,
  checkLose,
  validateSavedState,
} from './logic';
import type { GameState, GameStatus } from './types';
import './App.css';

const STORAGE_KEY = 'memoryGameStateReact';

function createInitialState(): GameState {
  return {
    cards: createDeck(),
    flipped: [],
    matched: [],
    moves: 0,
    status: 'playing',
    locked: false,
    chat: [],
    elapsedTime: 0,
  };
}

function loadInitialState(): GameState {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      const parsed: unknown = JSON.parse(saved);
      const validated = validateSavedState(parsed);
      if (validated) return validated;
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
    localStorage.removeItem(STORAGE_KEY);
  }
  return createInitialState();
}

function App() {
  const [state, setState] = useState<GameState>(loadInitialState);
  const stateRef = useRef(state);
  const elapsedRef = useRef(state.elapsedTime);
  const lastFrameTime = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const flipTimeoutRef = useRef<number | null>(null);
  const prevStatusRef = useRef<GameStatus>(state.status);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const initGame = useCallback(() => {
    elapsedRef.current = 0;
    lastFrameTime.current = performance.now();
    setState(createInitialState());
  }, []);

   useEffect(() => {
    lastFrameTime.current = performance.now();
    let lastSecond = Math.floor(elapsedRef.current / 1000);

    const handleVisibilityChange = () => {
      lastFrameTime.current = performance.now();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    const loop = (timestamp: number) => {
      const current = stateRef.current;
      const delta = timestamp - lastFrameTime.current;

      if (
        !document.hidden &&
        current.status === 'playing' &&
        !current.locked &&
        delta > 0 &&
        delta < 1000
      ) {
        elapsedRef.current += delta;
        const currentSecond = Math.floor(elapsedRef.current / 1000);
        if (currentSecond !== lastSecond) {
          lastSecond = currentSecond;
          const elapsed = elapsedRef.current;
          setState((prev) => ({ ...prev, elapsedTime: elapsed }));
        }
      }

      lastFrameTime.current = timestamp;
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    if (state.locked && state.flipped.length === 2 && state.status === 'playing') {
      flipTimeoutRef.current = window.setTimeout(() => {
        flipTimeoutRef.current = null;
        setState((prev) => {
          if (!prev.locked || prev.flipped.length !== 2 || prev.status !== 'playing') {
            return prev;
          }
          const nextStatus: GameStatus = checkLose(prev.moves, prev.matched)
            ? 'lost'
            : 'playing';
          return { ...prev, flipped: [], locked: false, status: nextStatus };
        });
      }, 1000);
    }
    return () => {
      if (flipTimeoutRef.current) {
        window.clearTimeout(flipTimeoutRef.current);
        flipTimeoutRef.current = null;
      }
    };
  }, [state.locked, state.flipped, state.status, state.moves, state.matched]);

  useEffect(() => {
    if (state.status === 'won' && prevStatusRef.current !== 'won') {
      confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
    }
    prevStatusRef.current = state.status;
  }, [state.status]);

  const handleCardClick = useCallback((index: number) => {
    setState((prev) => {
      if (prev.locked || prev.status !== 'playing' || prev.flipped.length >= 2) {
        return prev;
      }
      if (prev.flipped.includes(index) || prev.matched.includes(index)) {
        return prev;
      }

      const newFlipped = [...prev.flipped, index];
      if (newFlipped.length === 1) {
        return { ...prev, flipped: newFlipped };
      }

      const [first, second] = newFlipped;
      const moves = prev.moves + 1;

      if (isMatch(prev.cards[first].emoji, prev.cards[second].emoji)) {
        const matched = [...prev.matched, first, second];
        const status: GameStatus = checkWin(matched)
          ? 'won'
          : checkLose(moves, matched)
            ? 'lost'
            : 'playing';
        return {
          ...prev,
          flipped: [],
          matched,
          moves,
          status,
          locked: false,
        };
      }

      return { ...prev, flipped: newFlipped, moves, locked: true };
    });
  }, []);

  const handleAddChat = useCallback((text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setState((prev) => ({
      ...prev,
      chat: [...prev.chat, { id, text }],
    }));
  }, []);

  const handleRemoveChat = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      chat: prev.chat.filter((msg) => msg.id !== id),
    }));
  }, []);

  const matchHistory = useMemo(() => {
    const pairs: string[] = [];
    for (let i = 0; i < state.matched.length; i += 2) {
      const first = state.cards[state.matched[i]];
      const second = state.cards[state.matched[i + 1]];
      if (first && second) {
        pairs.push(`${first.emoji} ${second.emoji}`);
      }
    }
    return pairs;
  }, [state.matched, state.cards]);

  return (
    <div className="app-container">
      <Header moves={state.moves} maxMoves={MAX_MOVES} elapsedTime={state.elapsedTime} />

      <div id="game-container">
        <Board
          cards={state.cards}
          flipped={state.flipped}
          matched={state.matched}
          onCardClick={handleCardClick}
        />
        <Sidebar
          chat={state.chat}
          matchHistory={matchHistory}
          onAddChat={handleAddChat}
          onRemoveChat={handleRemoveChat}
        />
      </div>

      <button id="restart-btn" onClick={initGame}>Начать заново</button>

      <Modal status={state.status} onRestart={initGame} />
    </div>
  );
}

export default App;