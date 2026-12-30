import { useEffect, useMemo, useRef } from 'react';
import confetti from 'canvas-confetti';
import { Header } from './components/Header';
import { Board } from './components/Board';
import { Sidebar } from './components/Sidebar';
import { Modal } from './components/Modal';
import { Filters } from './components/Filters';
import { MAX_MOVES } from './logic';
import { useGameStore } from './store/gameStore';
import { categoryLabel } from './categories';
import './App.css';

function App() {
  const {
    cards,
    flipped,
    matched,
    moves,
    status,
    locked,
    chat,
    elapsedTime,
    loadStatus,
    loadError,
    foundCount,
    categories,
    selectedCategory,
    searchQuery,
    appliedQuery,
    retryLoad,
    initGame,
    handleCardClick,
    handleAddChat,
    handleRemoveChat,
    setSelectedCategory,
    setSearchQuery,
    search,
    resolveMismatch,
  } = useGameStore();

  const elapsedRef = useRef(elapsedTime);
  const lastFrameTime = useRef(performance.now());
  const prevStatusRef = useRef(status);

  useEffect(() => {
    const state = useGameStore.getState();
    if (state.cards.length === 0) {
      void state.loadDeck({});
    }
    void state.loadCategories();
  }, []);

  useEffect(() => {
    if (elapsedTime === 0) {
      elapsedRef.current = 0;
    }
  }, [elapsedTime]);

  useEffect(() => {
    lastFrameTime.current = performance.now();
    let lastSecond = Math.floor(elapsedRef.current / 1000);

    const handleVisibilityChange = () => {
      lastFrameTime.current = performance.now();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    let rafId: number;
    const loop = (timestamp: number) => {
      const current = useGameStore.getState();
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
          current.setElapsedTime(elapsedRef.current);
        }
      }

      lastFrameTime.current = timestamp;
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    if (status === 'won' && prevStatusRef.current !== 'won') {
      confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
    }
    prevStatusRef.current = status;
  }, [status]);

  useEffect(() => {
    if (locked && flipped.length === 2 && status === 'playing') {
      const id = window.setTimeout(() => {
        resolveMismatch();
      }, 1000);
      return () => window.clearTimeout(id);
    }
  }, [locked, flipped, status, resolveMismatch]);

  const matchHistory = useMemo(() => {
    const pairs: string[] = [];
    for (let i = 0; i < matched.length; i += 2) {
      const first = cards[matched[i]];
      const second = cards[matched[i + 1]];
      if (first && second) {
        pairs.push(`${first.title} ${second.title}`);
      }
    }
    return pairs;
  }, [matched, cards]);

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
        onCategoryChange={setSelectedCategory}
        onQueryChange={setSearchQuery}
        onSearch={search}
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
          <p>Найдено товаров: {foundCount}. Для партии нужно минимум 8.</p>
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

          <Header moves={moves} maxMoves={MAX_MOVES} elapsedTime={elapsedTime} />

          <div id="game-container">
            <Board
              cards={cards}
              flipped={flipped}
              matched={matched}
              onCardClick={handleCardClick}
            />
            <Sidebar
              chat={chat}
              matchHistory={matchHistory}
              onAddChat={handleAddChat}
              onRemoveChat={handleRemoveChat}
            />
          </div>

          <button id="restart-btn" onClick={initGame}>
            Начать заново
          </button>

          <Modal status={status} onRestart={initGame} />
        </>
      )}
    </div>
  );
}

export default App;