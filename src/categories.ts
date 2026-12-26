export const CATEGORY_LABELS: Record<string, string> = {
  fruits: 'Фрукты',
  vegetables: 'Овощи',
};

export function categoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category;
}