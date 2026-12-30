import { memo, type KeyboardEvent } from 'react';
import { categoryLabel } from '../categories';

interface FiltersProps {
  categories: string[];
  selectedCategory: string;
  query: string;
  onCategoryChange: (category: string) => void;
  onQueryChange: (query: string) => void;
  onSearch: () => void;
}

export const Filters = memo(function Filters({
  categories,
  selectedCategory,
  query,
  onCategoryChange,
  onQueryChange,
  onSearch,
}: FiltersProps) {
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      onSearch();
    }
  };

  return (
    <div id="filters-panel">
      <select
        value={selectedCategory}
        onChange={(e) => onCategoryChange(e.target.value)}
        aria-label="Категория"
      >
        <option value="">Все категории</option>
        {categories.map((category) => (
          <option key={category} value={category}>
            {categoryLabel(category)}
          </option>
        ))}
      </select>

      <input
        type="text"
        value={query}
        placeholder="Поиск по названию"
        onChange={(e) => onQueryChange(e.target.value)}
        onKeyDown={handleKeyDown}
        aria-label="Поиск"
      />

      <button type="button" onClick={onSearch}>
        Найти
      </button>
    </div>
  );
});