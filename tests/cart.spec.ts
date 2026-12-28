import { expect, test } from '@playwright/test';
import { HomePage } from '../pages/home.page';
import { ProductPage } from '../pages/product.page';

test('1. thêm sản phẩm vào giỏ hàng', async ({ page }) => {
  const home = new HomePage(page);
  const product = new ProductPage(page);

  await home.goto();
  await home.openProduct('Combination Pliers');
  await expect(product.name).toHaveText('Combination Pliers');

  await product.addToCart(2);
  await expect(product.cartQuantity).toHaveText('2');
});
