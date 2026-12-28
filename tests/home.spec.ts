import { expect, test } from '@playwright/test';
import { HomePage } from '../pages/home.page';

test.describe('Trang chủ', () => {
  let home: HomePage;

  test.beforeEach(async ({ page }) => {
    home = new HomePage(page);
    await home.goto();
    await expect(home.productNames.first()).toBeVisible();
  });

  test('1. hiển thị tiêu đề và danh sách sản phẩm', async ({ page }) => {
    await expect(page).toHaveTitle(/Toolshop/);
    await expect(home.productNames).toHaveCount(9);
  });

  test('2. tìm kiếm chỉ trả về sản phẩm khớp từ khóa', async () => {
    await home.search('hammer');

    // Danh sách ban đầu có Pliers, nên assertion này chờ đến khi kết quả được cập nhật
    await expect(home.productNames.filter({ hasNotText: /hammer/i })).toHaveCount(0);
    await expect(home.productNames.first()).toBeVisible();
  });

  test('3. sắp xếp giá từ thấp đến cao', async () => {
    const pricesBefore = await home.getPrices();
    await home.sortBy('Price (Low - High)');

    await expect(async () => {
      const prices = await home.getPrices();
      expect(prices.length).toBeGreaterThan(1);
      expect(prices).not.toEqual(pricesBefore);
      expect(prices).toEqual([...prices].sort((a, b) => a - b));
    }).toPass({ timeout: 10_000 });
  });
});
