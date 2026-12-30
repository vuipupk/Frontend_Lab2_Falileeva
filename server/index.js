import http from 'node:http';
import { URL } from 'node:url';

const PORT = Number(process.env.PORT) || 3001;
const SCENARIO = process.env.MOCK_SCENARIO || 'normal';

function svgDataUrl(text, bg) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="100%" height="100%" fill="${bg}"/><text x="50%" y="50%" font-size="96" text-anchor="middle" dominant-baseline="middle" font-family="'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif" fill="white">${text}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const COLORS = [
  '#e74c3c',
  '#3498db',
  '#2ecc71',
  '#f1c40f',
  '#9b59b6',
  '#1abc9c',
  '#e67e22',
  '#34495e',
];

const FRUITS = [
  { title: 'Яблоко', emoji: '🍎' },
  { title: 'Банан', emoji: '🍌' },
  { title: 'Груша', emoji: '🍐' },
  { title: 'Вишня', emoji: '🍒' },
  { title: 'Арбуз', emoji: '🍉' },
  { title: 'Лимон', emoji: '🍋' },
  { title: 'Киви', emoji: '🥝' },
  { title: 'Клубника', emoji: '🍓' },
  { title: 'Апельсин', emoji: '🍊' },
  { title: 'Персик', emoji: '🍑' },
];

const VEGETABLES = [
  { title: 'Огурец', emoji: '🥒' },
  { title: 'Помидор', emoji: '🍅' },
  { title: 'Капуста', emoji: '🥬' },
  { title: 'Морковь', emoji: '🥕' },
  { title: 'Картофель', emoji: '🥔' },
  { title: 'Лук', emoji: '🧅' },
  { title: 'Перец', emoji: '🫑' },
  { title: 'Баклажан', emoji: '🍆' },
  { title: 'Кукуруза', emoji: '🌽' },
  { title: 'Брокколи', emoji: '🥦' },
];

const products = [
  ...FRUITS.map((item, i) => ({
    id: i + 1,
    title: item.title,
    thumbnail: svgDataUrl(item.emoji, COLORS[i % COLORS.length]),
    category: 'fruits',
  })),
  ...VEGETABLES.map((item, i) => ({
    id: FRUITS.length + i + 1,
    title: item.title,
    thumbnail: svgDataUrl(item.emoji, COLORS[(i + 3) % COLORS.length]),
    category: 'vegetables',
  })),
];

function shuffle(array) {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (SCENARIO === 'slow') {
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  if (SCENARIO === 'error') {
    res.statusCode = 500;
    res.end(JSON.stringify({ error: 'Server error' }));
    return;
  }

  if (SCENARIO === 'bad-format') {
    res.end(JSON.stringify({ foo: 'bar' }));
    return;
  }

  const url = new URL(req.url, `http://localhost:${PORT}`);
  const path = url.pathname;

  if (SCENARIO === 'empty') {
    if (path === '/products/category-list') {
      res.end(JSON.stringify([]));
      return;
    }
    if (
      path === '/products' ||
      path === '/products/search' ||
      path.startsWith('/products/category/')
    ) {
      res.end(JSON.stringify({ products: [] }));
      return;
    }
  }

  if (path === '/products/category-list') {
    res.end(JSON.stringify(['fruits', 'vegetables']));
    return;
  }

  let items = products;

  const q = url.searchParams.get('q');
  if (q) {
    const query = q.toLowerCase();
    items = items.filter((item) => item.title.toLowerCase().includes(query));
  }

  const categoryMatch = path.match(/^\/products\/category\/(.+)$/);
  if (categoryMatch) {
    const category = decodeURIComponent(categoryMatch[1]);
    items = items.filter((item) => item.category === category);
  }

  if (!q && !categoryMatch) {
    items = shuffle(items);
  }

  const limit = Number(url.searchParams.get('limit')) || 20;
  items = items.slice(0, limit);

  if (
    path === '/products' ||
    path === '/products/search' ||
    path.startsWith('/products/category/')
  ) {
    res.end(JSON.stringify({ products: items }));
    return;
  }

  res.statusCode = 404;
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, () => {
  console.log(`Mock API on http://localhost:${PORT}, scenario: ${SCENARIO}`);
});