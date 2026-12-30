import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from './testUtils';
import { createDeckFromItems } from './logic';
import { useGameStore } from './store/gameStore';
import type { DeckItem } from './types';

const apiItems = Array.from({ length: 8 }, (_, i) => ({
  id: i + 1,
  title: `Товар ${i + 1}`,
  thumbnail: `data:image/svg+xml,${i + 1}`,
}));

const deckItems: DeckItem[] = apiItems.map((item) => ({
  id: item.id,
  title: item.title,
  image: item.thumbnail,
}));

function okJson(data: unknown): Promise<Response> {
  return Promise.resolve({
    ok: true,
    status: 200,
    json: async () => data,
  } as unknown as Response);
}

function errorResponse(status = 500): Promise<Response> {
  return Promise.resolve({
    ok: false,
    status,
    json: async () => ({}),
  } as unknown as Response);
}

function baseFetch(url: string): Promise<Response> | null {
  if (url.includes('/products/category-list')) {
    return okJson(['fruits', 'vegetables']);
  }
  if (url.includes('/products')) {
    return okJson({ products: apiItems });
  }
  return null;
}

beforeEach(() => {
  localStorage.clear();
  useGameStore.getState().reset();
  vi.restoreAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Загрузка и ошибки', () => {
  it('показывает ошибку и загружает карточки по кнопке Повторить', async () => {
    let firstProducts = true;

    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/products/category-list')) {
        return okJson(['fruits', 'vegetables']);
      }
      if (url.includes('/products') && firstProducts) {
        firstProducts = false;
        return errorResponse(500);
      }
      return okJson({ products: apiItems });
    });

    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    renderApp();

    expect(
      await screen.findByText(/Не удалось загрузить карточки/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Повторить/i }));

    expect(await screen.findAllByRole('img')).toHaveLength(16);
  });

  it('показывает пустое состояние, если товаров меньше 8', async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/products/category-list')) {
        return okJson(['fruits']);
      }
      return okJson({ products: apiItems.slice(0, 3) });
    });

    vi.stubGlobal('fetch', fetchMock);
    renderApp();

    expect(await screen.findByText(/Найдено товаров: 3/)).toBeInTheDocument();
  });
});

describe('Восстановление прогресса', () => {
  it('восстанавливает партию из сохранения без загрузки товаров', async () => {
    const deck = createDeckFromItems(deckItems);
    const savedState = {
      cards: deck,
      flipped: [],
      matched: [],
      moves: 0,
      status: 'playing',
      locked: false,
      chat: [],
      elapsedTime: 0,
    };
    localStorage.setItem('memoryGameStateReact', JSON.stringify(savedState));

    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/products/category-list')) {
        return okJson([]);
      }
      return Promise.reject(new Error('Network error'));
    });

    vi.stubGlobal('fetch', fetchMock);
    useGameStore.getState().hydrateFromStorage();
    renderApp();

    expect(await screen.findAllByRole('img')).toHaveLength(16);
  });
});

describe('Фильтр и поиск', () => {
  it('при быстром переключении категорий показывает последнюю', async () => {
    let resolveFruits: (value: Response) => void = () => {};

    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/products/category-list')) {
        return okJson(['fruits', 'vegetables']);
      }
      if (url.includes('/category/fruits')) {
        return new Promise<Response>((resolve) => {
          resolveFruits = resolve;
        });
      }
      if (url.includes('/category/vegetables')) {
        return okJson({
          products: apiItems.map((item) => ({
            ...item,
            title: `Овощ ${item.id}`,
          })),
        });
      }
      return okJson({ products: apiItems });
    });

    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    renderApp();

    await screen.findAllByRole('img');

    const select = screen.getByLabelText('Категория');
    await user.selectOptions(select, 'fruits');
    await user.selectOptions(select, 'vegetables');

    expect(await screen.findAllByAltText('Овощ 1')).toHaveLength(2);

    resolveFruits({
      ok: true,
      status: 200,
      json: async () => ({ products: apiItems }),
    } as unknown as Response);

    await waitFor(() => {
      expect(screen.queryByAltText('Товар 1')).not.toBeInTheDocument();
    });
  });
});

describe('Чат', () => {
  it('удаляет именно выбранное сообщение', async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      return baseFetch(url) ?? errorResponse(404);
    });

    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    renderApp();

    await screen.findAllByRole('img');

    const input = screen.getByPlaceholderText(/Введите текст/i);

    await user.type(input, 'первое');
    await user.keyboard('{Enter}');
    await user.type(input, 'второе');
    await user.keyboard('{Enter}');
    await user.type(input, 'третье');
    await user.keyboard('{Enter}');

    await user.click(screen.getByText('второе'));

    expect(screen.queryByText('второе')).not.toBeInTheDocument();
    expect(screen.getByText('первое')).toBeInTheDocument();
    expect(screen.getByText('третье')).toBeInTheDocument();
  });
});

describe('Настройки', () => {
  it('переключает тему и сохраняет её', async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      return baseFetch(url) ?? errorResponse(404);
    });

    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    renderApp();

    await screen.findAllByRole('img');

    await user.click(screen.getByRole('button', { name: /Тёмная тема/i }));

    expect(document.documentElement.dataset.theme).toBe('dark');
    await waitFor(() => {
      expect(localStorage.getItem('memoryGameSettings')).toContain('dark');
    });
  });
});