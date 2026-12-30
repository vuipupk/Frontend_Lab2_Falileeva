export interface PartnerItem {
  id: number;
  title: string;
  image: string;
}

export interface FetchItemsParams {
  category?: string;
  query?: string;
  limit?: number;
}