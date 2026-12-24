import { API_URL, USE_MOCK } from './config';
import { mockFetchCategories, mockFetchItems } from './mockPartnerApi';
import { ApiError } from './errors';
import type { FetchItemsParams, PartnerItem } from './types';

async function request<T>(path: string, signal?: AbortSignal): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, { signal });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError('aborted', 'Request aborted');
    }
    throw new ApiError('network', 'Network error');
  }

  if (!response.ok) {
    throw new ApiError('http', `HTTP ${response.status}`);
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiError('format', 'Invalid JSON');
  }
}

export async function fetchCategories(signal?: AbortSignal): Promise<string[]> {
  if (USE_MOCK) return mockFetchCategories(signal);

  const data = await request<unknown>('/products/category-list', signal);
  if (!Array.isArray(data) || !data.every((item) => typeof item === 'string')) {
    throw new ApiError('format', 'Invalid categories response');
  }
  return data;
}

export async function fetchItems(
  params: FetchItemsParams,
  signal?: AbortSignal
): Promise<PartnerItem[]> {
  if (USE_MOCK) return mockFetchItems(params, signal);

  let path = `/products?limit=${params.limit ?? 20}`;
  if (params.query) {
    path = `/products/search?q=${encodeURIComponent(params.query)}&limit=${params.limit ?? 20}`;
  } else if (params.category) {
    path = `/products/category/${encodeURIComponent(params.category)}?limit=${params.limit ?? 20}`;
  }

  const data = await request<unknown>(path, signal);
  if (
    typeof data !== 'object' ||
    data === null ||
    !('products' in data) ||
    !Array.isArray((data as { products: unknown }).products)
  ) {
    throw new ApiError('format', 'Invalid products response');
  }

  const products = (data as { products: unknown[] }).products;
  const items: PartnerItem[] = [];

  for (const product of products) {
    if (typeof product !== 'object' || product === null) {
      throw new ApiError('format', 'Invalid product item');
    }
    const item = product as Record<string, unknown>;
    if (
      typeof item.id !== 'number' ||
      typeof item.title !== 'string' ||
      typeof item.thumbnail !== 'string'
    ) {
      throw new ApiError('format', 'Invalid product fields');
    }
    items.push({ id: item.id, title: item.title, image: item.thumbnail });
  }

  return items;
}