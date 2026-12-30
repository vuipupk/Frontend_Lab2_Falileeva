import { test, expect } from '@playwright/test';

const apiItems = Array.from({ length: 8 }, (_, i) => ({
  id: i + 1,
  title: `Товар ${i + 1}`,
  thumbnail: `data:image/svg+xml,${i + 1}`,
}));

const productsResponse = { products: apiItems };

test.beforeEach(async ({ page }) => {
  await page.route('**/products**', (route) => {
    const url = route.request().url();
    if (url.includes('/products/category-list')) {
      return route.fulfill({ json: ['fruits', 'vegetables'] });
    }
    return route.fulfill({ json: productsResponse });
  });
});

test('главный путь: загрузка, пара, сохранение после перезагрузки', async ({ page }) => {
  await page.goto('/');

  const card1 = page.getByRole('button', { name: 'Товар 1' });
  await expect(card1).toHaveCount(2);

  await card1.first().click();
  await card1.nth(1).click();

  await expect(page.getByText('Товар 1 Товар 1')).toBeVisible();

  await page.reload();
  await expect(page.getByText('Товар 1 Товар 1')).toBeVisible();
});

test('ошибка сервера и повторная попытка', async ({ page }) => {
  let fail = true;

  await page.route('**/products**', (route) => {
    const url = route.request().url();

    if (url.includes('/products/category-list')) {
      return route.fulfill({ json: ['fruits', 'vegetables'] });
    }

    if (fail) {
      return route.fulfill({ status: 500, json: { error: 'Server error' } });
    }

    return route.fulfill({ json: productsResponse });
  });

  await page.goto('/');
  await expect(page.getByText(/Не удалось загрузить карточки/i)).toBeVisible();

  fail = false;
  await page.getByRole('button', { name: 'Повторить' }).click();
  await expect(page.getByRole('button', { name: 'Товар 1' })).toHaveCount(2);
});

test('быстрая смена категорий показывает последнюю', async ({ page }) => {
  await page.route('**/products/category/fruits**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return route.fulfill({ json: productsResponse });
  });

  await page.route('**/products/category/vegetables**', (route) =>
    route.fulfill({
      json: {
        products: apiItems.map((item) => ({
          ...item,
          title: `Овощ ${item.id}`,
        })),
      },
    })
  );

  await page.goto('/');
  await page.getByLabel('Категория').selectOption('fruits');
  await page.getByLabel('Категория').selectOption('vegetables');

  await expect(page.getByAltText('Овощ 1')).toHaveCount(2);
});