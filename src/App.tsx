import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import confetti from 'canvas-confetti';
import { Header } from './components/Header';
import { Board } from './components/Board';
import { Sidebar } from './components/Sidebar';
import { Modal } from './components/Modal';
import { Filters } from './components/Filters';
import {
  MAX_MOVES,
  createDeckFromItems,
  isMatch,
  checkWin,
  checkLose,
  validateSavedState,
} from './logic';
import { fetchCategories, fetchItems } from './api/partnerApi';
import { ApiError } from './api/errors';
import { categoryLabel } from './categories';
import type { GameState, GameStatus } from './types';
import type { FetchItemsParams } from './api/types';
import './App.css';

const STORAGE_KEY = 'memoryGameStateReact';
const MIN_ITEMS = 8;

type LoadStatus = 'loading' | 'success' | 'error' | 'empty';

function getLoadErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'network') return 'Ошибка сети';
    if (error.code === 'http') return 'Ошибка сервера';
    if (error.code === 'format') return 'Неожиданный формат ответа';
  }
  return 'Ошибка загрузки';
}

function createEmptyState(): GameState {
  return {
    cards: [],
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
  return createEmptyState();
}

function App() {
  const [state, setState] = useState<GameState>(loadInitialState);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>(() =>
    state.cards.length === 16 ? 'success' : 'loading'
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [foundCount, setFoundCount] = useState(0);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');

  const stateRef = useRef(state);
  const elapsedRef = useRef(state.elapsedTime);
  const lastFrameTime = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const flipTimeoutRef = useRef<number | null>(null);
  const prevStatusRef = useRef<GameStatus>(state.status);
  const abortRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef(0);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    if (state.cards.length !== 16) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    const controller = new AbortController();

    fetchCategories(controller.signal)
    .then((list) => {
    if (!controller.signal.aborted) {
      setCategories(list);
      setSelectedCategory((prev) => (prev && !list.includes(prev) ? '' : prev));
    }
    })
    .catch(() => {});
  }, []);

  const loadDeck = useCallback(async (params: FetchItemsParams = {}) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const seq = ++requestSeqRef.current;

    localStorage.removeItem(STORAGE_KEY);
    setLoadStatus('loading');
    setLoadError(null);
    setFoundCount(0);
    setState(createEmptyState());

    try {
      const items = await fetchItems({ limit: MIN_ITEMS, ...params }, controller.signal);
      if (seq !== requestSeqRef.current) return;

      const unique = Array.from(new Map(items.map((item) => [item.id, item])).values());

      if (unique.length < MIN_ITEMS) {
        setFoundCount(unique.length);
        setLoadStatus('empty');
        return;
      }

      const deck = createDeckFromItems(unique.slice(0, MIN_ITEMS));
      elapsedRef.current = 0;
      lastFrameTime.current = performance.now();

      setState({
        cards: deck,
        flipped: [],
        matched: [],
        moves: 0,
        status: 'playing',
        locked: false,
        chat: [],
        elapsedTime: 0,
      });
      setLoadStatus('success');
    } catch (error) {
      if (seq !== requestSeqRef.current) return;
      if (error instanceof ApiError && error.code === 'aborted') return;
      setLoadStatus('error');
      setLoadError(getLoadErrorMessage(error));
    }
  }, []);

  useEffect(() => {
    if (stateRef.current.cards.length === 0) {
      void loadDeck({});
    }
    return () => abortRef.current?.abort();
  }, [loadDeck]);

  const retryLoad = useCallback(() => {
    void loadDeck({
      category: selectedCategory || undefined,
      query: appliedQuery || undefined,
    });
  }, [loadDeck, selectedCategory, appliedQuery]);

  const initGame = retryLoad;

  const handleCategoryChange = useCallback(
    (category: string) => {
      setSelectedCategory(category);
      setSearchQuery('');
      setAppliedQuery('');
      void loadDeck({ category: category || undefined });
    },
    [loadDeck]
  );

  const handleSearch = useCallback(() => {
    const q = searchQuery.trim();
    setSelectedCategory('');
    setAppliedQuery(q);
    void loadDeck({ query: q || undefined });
  }, [loadDeck, searchQuery]);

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
        current.cards.length === 16 &&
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

      if (isMatch(prev.cards[first], prev.cards[second])) {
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
        pairs.push(`${first.title} ${second.title}`);
      }
    }
    return pairs;
  }, [state.matched, state.cards]);

  const activeFilterParts: string[] = [];
  if (selectedCategory) {
    activeFilterParts.push(`категория «${categoryLabel(selectedCategory)}»`);
  }
  if (appliedQuery) {
    activeFilterParts.push(`поиск «${appliedQuery}»`);
  }

  return (
    <div className="app-container">
      <Filters
        categories={categories}
        selectedCategory={selectedCategory}
        query={searchQuery}
        onCategoryChange={handleCategoryChange}
        onQueryChange={setSearchQuery}
        onSearch={handleSearch}
      />

      {loadStatus === 'loading' && (
        <div id="info-panel">
          <h1>Игра Мемори</h1>
          <p>Загрузка карточек…</p>
        </div>
      )}

      {loadStatus === 'error' && (
        <div id="info-panel">
          <h1>Игра Мемори</h1>
          <p>Не удалось загрузить карточки</p>
          {loadError && <p>{loadError}</p>}
          <button onClick={retryLoad}>Повторить</button>
        </div>
      )}

      {loadStatus === 'empty' && (
        <div id="info-panel">
          <h1>Игра Мемори</h1>
          <p>
            Найдено товаров: {foundCount}. Для партии нужно минимум {MIN_ITEMS}.
          </p>
          <p>Измените фильтр или нажмите «Повторить».</p>
          <button onClick={retryLoad}>Повторить</button>
        </div>
      )}

      {loadStatus === 'success' && (
        <>
          {activeFilterParts.length > 0 && (
            <div id="active-filter">
              Активный фильтр: {activeFilterParts.join(', ')}
            </div>
          )}

          <Header
            moves={state.moves}
            maxMoves={MAX_MOVES}
            elapsedTime={state.elapsedTime}
          />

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

          <button id="restart-btn" onClick={initGame}>
            Начать заново
          </button>

          <Modal status={state.status} onRestart={initGame} />
        </>
      )}
    </div>
  );
}

export default App;