import { ApiError } from './errors';
import type { FetchItemsParams, PartnerItem } from './types';

function svgDataUrl(text: string, bg: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="100%" height="100%" fill="${bg}"/><text x="50%" y="50%" font-size="96" text-anchor="middle" dominant-baseline="middle" fill="white">${text}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const COLORS = ['#e74c3c', '#3498db', '#2ecc71', '#f1c40f', '#9b59b6', '#1abc9c', '#e67e22', '#34495e'];

const MOCK_ITEMS: Array<PartnerItem & { category: string }> = Array.from(
  { length: 20 },
  (_, i) => ({
    id: i + 1,
    title: `Item ${i + 1}`,
    image: svgDataUrl(String(i + 1), COLORS[i % COLORS.length]),
    category: i % 2 === 0 ? 'fruits' : 'vegetables',
  })
);

function getScenario(): string {
  if (typeof location !== 'undefined') {
    const query = new URLSearchParams(location.search).get('mock');
    if (query) return query;
  }
  return import.meta.env.VITE_MOCK_SCENARIO ?? 'normal';
}

async function delay(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function simulate(signal?: AbortSignal): Promise<void> {
  const scenario = getScenario();
  await delay(scenario === 'slow' ? 2500 : 300);
  if (signal?.aborted) {
    throw new ApiError('aborted', 'Request aborted');
  }
  if (scenario === 'error') {
    throw new ApiError('network', 'Mock network error');
  }
}

export async function mockFetchCategories(signal?: AbortSignal): Promise<string[]> {
  await simulate(signal);
  return ['fruits', 'vegetables'];
}

export async function mockFetchItems(
  params: FetchItemsParams,
  signal?: AbortSignal
): Promise<PartnerItem[]> {
  await simulate(signal);

  let items = MOCK_ITEMS;
  if (params.category) {
    items = items.filter((item) => item.category === params.category);
  }
  if (params.query) {
    const query = params.query.toLowerCase();
    items = items.filter((item) => item.title.toLowerCase().includes(query));
  }

  return items
    .slice(0, params.limit ?? 20)
    .map((item) => ({ id: item.id, title: item.title, image: item.image }));
}