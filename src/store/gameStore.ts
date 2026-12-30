import { create } from 'zustand';
import { fetchCategories, fetchItems } from '../api/partnerApi';
import { ApiError } from '../api/errors';
import {
  checkLose,
  checkWin,
  createDeckFromItems,
  isMatch,
  validateSavedState,
} from '../logic';
import type { GameState, GameStatus } from '../types';
import type { FetchItemsParams } from '../api/types';

const STORAGE_KEY = 'memoryGameStateReact';
const MIN_ITEMS = 8;

export type LoadStatus = 'loading' | 'success' | 'error' | 'empty';

function createEmptyGameState(): GameState {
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

function loadInitialGameState(): GameState {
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
  return createEmptyGameState();
}

function getLoadErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'network') return 'Ошибка сети';
    if (error.code === 'http') return 'Ошибка сервера';
    if (error.code === 'format') return 'Неожиданный формат ответа';
  }
  return 'Ошибка загрузки';
}

interface GameStore extends GameState {
  loadStatus: LoadStatus;
  loadError: string | null;
  foundCount: number;
  categories: string[];
  selectedCategory: string;
  searchQuery: string;
  appliedQuery: string;

  loadDeck: (params?: FetchItemsParams) => Promise<void>;
  retryLoad: () => void;
  initGame: () => void;
  handleCardClick: (index: number) => void;
  handleAddChat: (text: string) => void;
  handleRemoveChat: (id: string) => void;
  setSelectedCategory: (category: string) => void;
  setSearchQuery: (query: string) => void;
  search: () => void;
  setElapsedTime: (elapsed: number) => void;
  resolveMismatch: () => void;
  loadCategories: () => Promise<void>;
  reset: () => void;
  hydrateFromStorage: () => void;
}

let abortController: AbortController | null = null;
let requestSeq = 0;

export const useGameStore = create<GameStore>((set, get) => {
  const initialState = loadInitialGameState();
  return {
    ...initialState,
  loadStatus: initialState.cards.length === 16 ? 'success' : 'loading',
  loadError: null,
  foundCount: 0,
  categories: [],
  selectedCategory: '',
  searchQuery: '',
  appliedQuery: '',

  loadDeck: async (params = {}) => {
    abortController?.abort();
    abortController = new AbortController();
    const seq = ++requestSeq;
    const signal = abortController.signal;

    localStorage.removeItem(STORAGE_KEY);
    set({
      ...createEmptyGameState(),
      loadStatus: 'loading',
      loadError: null,
      foundCount: 0,
    });

    try {
      const items = await fetchItems({ limit: MIN_ITEMS, ...params }, signal);
      if (seq !== requestSeq) return;

      const unique = Array.from(new Map(items.map((item) => [item.id, item])).values());

      if (unique.length < MIN_ITEMS) {
        set({ foundCount: unique.length, loadStatus: 'empty' });
        return;
      }

      const deck = createDeckFromItems(unique.slice(0, MIN_ITEMS));
      set({
        cards: deck,
        flipped: [],
        matched: [],
        moves: 0,
        status: 'playing',
        locked: false,
        chat: [],
        elapsedTime: 0,
        loadStatus: 'success',
      });
    } catch (error) {
      if (seq !== requestSeq) return;
      if (error instanceof ApiError && error.code === 'aborted') return;
      set({ loadStatus: 'error', loadError: getLoadErrorMessage(error) });
    }
  },

  retryLoad: () => {
    const { selectedCategory, appliedQuery } = get();
    void get().loadDeck({
      category: selectedCategory || undefined,
      query: appliedQuery || undefined,
    });
  },

  initGame: () => {
    void get().retryLoad();
  },

  handleCardClick: (index) => {
    const state = get();
    if (state.locked || state.status !== 'playing' || state.flipped.length >= 2) return;
    if (state.flipped.includes(index) || state.matched.includes(index)) return;

    const newFlipped = [...state.flipped, index];
    if (newFlipped.length === 1) {
      set({ flipped: newFlipped });
      return;
    }

    const [first, second] = newFlipped;
    const moves = state.moves + 1;

    if (isMatch(state.cards[first], state.cards[second])) {
      const matched = [...state.matched, first, second];
      const status: GameStatus = checkWin(matched)
        ? 'won'
        : checkLose(moves, matched)
          ? 'lost'
          : 'playing';
      set({ flipped: [], matched, moves, status, locked: false });
    } else {
      set({ flipped: newFlipped, moves, locked: true });
    }
  },

  handleAddChat: (text) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    set((state) => ({ chat: [...state.chat, { id, text }] }));
  },

  handleRemoveChat: (id) => {
    set((state) => ({ chat: state.chat.filter((msg) => msg.id !== id) }));
  },

  setSelectedCategory: (category) => {
    set({ selectedCategory: category, searchQuery: '', appliedQuery: '' });
    void get().loadDeck({ category: category || undefined });
  },

  setSearchQuery: (query) => {
    set({ searchQuery: query });
  },

  search: () => {
    const q = get().searchQuery.trim();
    set({ selectedCategory: '', appliedQuery: q });
    void get().loadDeck({ query: q || undefined });
  },

  setElapsedTime: (elapsed) => {
    set({ elapsedTime: elapsed });
  },

  resolveMismatch: () => {
    const state = get();
    if (!state.locked || state.flipped.length !== 2 || state.status !== 'playing') return;
    const nextStatus: GameStatus = checkLose(state.moves, state.matched) ? 'lost' : 'playing';
    set({ flipped: [], locked: false, status: nextStatus });
  },

  loadCategories: async () => {
    try {
      const list = await fetchCategories();
      const { selectedCategory } = get();
      set({
        categories: list,
        selectedCategory: selectedCategory && !list.includes(selectedCategory) ? '' : selectedCategory,
      });
    } catch {
      return;
    }
  },

  reset: () => {
    abortController?.abort();
    abortController = null;
    requestSeq += 1;
    localStorage.removeItem(STORAGE_KEY);
    set({
      ...createEmptyGameState(),
      loadStatus: 'loading',
      loadError: null,
      foundCount: 0,
      categories: [],
      selectedCategory: '',
      searchQuery: '',
      appliedQuery: '',
    });
  },

  hydrateFromStorage: () => {
        const state = loadInitialGameState();
        set({
          ...state,
          loadStatus: state.cards.length === 16 ? 'success' : 'loading',
          loadError: null,
          foundCount: 0,
        });
      },
    };
});

useGameStore.subscribe((state) => {
  if (state.cards.length === 16) {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        cards: state.cards,
        flipped: state.flipped,
        matched: state.matched,
        moves: state.moves,
        status: state.status,
        chat: state.chat,
        elapsedTime: state.elapsedTime,
      })
    );
  }
});