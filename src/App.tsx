import { useState, useEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { Header } from './components/Header';
import { Board } from './components/Board';
import { Sidebar } from './components/Sidebar';
import { Modal } from './components/Modal';
import { EMOJIS, MAX_MOVES, shuffle, isMatch, checkWin, checkLose } from './logic';
import type { GameState, CardData } from './types';
import './App.css';

const initialState: GameState = {
  cards: [],
  flipped: [],
  matched: [],
  moves: 0,
  status: 'playing',
  locked: false,
  chat: [],
  matchHistory: [],
  elapsedTime: 0,
};

function App() {
  const [state, setState] = useState<GameState>(() => {
    const savedData = localStorage.getItem('memoryGameStateReact');
    if (savedData) {
      try {
        const parsed = JSON.parse(savedData);
        if (
          Array.isArray(parsed.cards) &&
          Array.isArray(parsed.matched) &&
          Array.isArray(parsed.chat) &&
          Array.isArray(parsed.matchHistory)
        ) {
          let savedFlipped = Array.isArray(parsed.flipped) ? parsed.flipped : [];
          if (savedFlipped.length >= 2) savedFlipped = [];
          
          const loadedState: GameState = {
            ...initialState,
            cards: parsed.cards,
            flipped: savedFlipped,
            matched: parsed.matched,
            moves: parsed.moves || 0,
            status: parsed.status || 'playing',
            matchHistory: parsed.matchHistory,
            chat: parsed.chat,
            elapsedTime: parsed.elapsedTime || 0,
          };

          if (loadedState.moves >= MAX_MOVES && loadedState.status !== 'won' && loadedState.matched.length < 16) {
            loadedState.status = 'lost';
          }
          return loadedState;
        }
      } catch {
        localStorage.removeItem('memoryGameStateReact');
      }
    }
    
    const doubleEmojis = [...EMOJIS, ...EMOJIS];
    const newCards: CardData[] = shuffle(doubleEmojis).map((emoji: string, index: number) => ({
      id: index,
      emoji,
    }));
    
    return { ...initialState, cards: newCards };
  });

  const stateRef = useRef(state);
  const timerRef = useRef<number | null>(null);
  const flipTimeoutRef = useRef<number | null>(null);
  const lastFrameTime = useRef<number>(0);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const saveGame = useCallback((currentState: GameState) => {
    const dataToSave = {
      cards: currentState.cards,
      flipped: currentState.flipped,
      matched: currentState.matched,
      moves: currentState.moves,
      status: currentState.status,
      matchHistory: currentState.matchHistory,
      chat: currentState.chat,
      elapsedTime: currentState.elapsedTime,
    };
    localStorage.setItem('memoryGameStateReact', JSON.stringify(dataToSave));
  }, []);

  const initGame = useCallback(() => {
    if (flipTimeoutRef.current) window.clearTimeout(flipTimeoutRef.current);
    
    const doubleEmojis = [...EMOJIS, ...EMOJIS];
    const newCards: CardData[] = shuffle(doubleEmojis).map((emoji: string, index: number) => ({
      id: index,
      emoji,
    }));

    const newState: GameState = {
      ...initialState,
      cards: newCards,
    };
    
    setState(newState);
    lastFrameTime.current = performance.now();
    localStorage.removeItem('memoryGameStateReact');
    saveGame(newState);
  }, [saveGame]);

  useEffect(() => {
    lastFrameTime.current = performance.now();
  }, []);

  useEffect(() => {
    const loop = (timestamp: number) => {
      const current = stateRef.current;
      if (current.status === 'playing' && !current.locked) {
        const deltaTime = timestamp - lastFrameTime.current;
        
        if (deltaTime > 0) {
          setState((prev) => ({
            ...prev,
            elapsedTime: prev.elapsedTime + deltaTime,
          }));
        }
      }
      lastFrameTime.current = timestamp;
      timerRef.current = requestAnimationFrame(loop);
    };

    timerRef.current = requestAnimationFrame(loop);
    return () => {
      if (timerRef.current) cancelAnimationFrame(timerRef.current);
    };
  }, []);

  const handleCardClick = (index: number) => {
    setState((prev) => {
      if (prev.locked || prev.status !== 'playing' || prev.flipped.length >= 2) return prev;
      if (prev.flipped.includes(index) || prev.matched.includes(index)) return prev;

      const newFlipped = [...prev.flipped, index];
      const newState = { ...prev, flipped: newFlipped };

      if (newFlipped.length === 2) {
        newState.moves += 1;
        const [first, second] = newFlipped;

        if (isMatch(prev.cards[first].emoji, prev.cards[second].emoji)) {
          newState.matched = [...prev.matched, first, second];
          newState.flipped = [];
          newState.matchHistory = [...prev.matchHistory, `${prev.cards[first].emoji} ${prev.cards[second].emoji}`];

          if (checkWin(newState.matched)) {
            newState.status = 'won';
            confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
          } else if (checkLose(newState.moves, newState.matched)) {
            newState.status = 'lost';
          }
        } else {
          newState.locked = true;
          flipTimeoutRef.current = window.setTimeout(() => {
            setState((current) => {
              const updated = { ...current, flipped: [], locked: false };
              if (checkLose(updated.moves, updated.matched)) updated.status = 'lost';
              saveGame(updated);
              return updated;
            });
          }, 1000);
        }
      }

      saveGame(newState);
      return newState;
    });
  };

  const handleAddChat = (msg: string) => {
    setState((prev) => {
      const newState = { ...prev, chat: [...prev.chat, msg] };
      saveGame(newState);
      return newState;
    });
  };

  const handleRemoveChat = (index: number) => {
    setState((prev) => {
      const newChat = [...prev.chat];
      newChat.splice(index, 1);
      const newState = { ...prev, chat: newChat };
      saveGame(newState);
      return newState;
    });
  };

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
          matchHistory={state.matchHistory}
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