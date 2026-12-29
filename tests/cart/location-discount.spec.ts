import { PRODUCTS } from '../../data/test-data';
import { expect, test } from '../../fixtures/test';

const { boltCutters, combinationPliers, excavator } = PRODUCTS;

const DISCOUNTED_CITIES = [
  { id: 'TC-B-10', location: 'newYork', city: 'New York', percent: 5, price: '45.99', tag: '@suspected-bug' },
  { id: 'TC-B-11', location: 'mumbai', city: 'Mumbai', percent: 10, price: '43.57', tag: [] },
  { id: 'TC-B-12', location: 'tokyo', city: 'Tokyo', percent: 15, price: '41.15', tag: [] },
  { id: 'TC-B-13', location: 'amsterdam', city: 'Amsterdam', percent: 20, price: '38.73', tag: [] },
  { id: 'TC-B-14', location: 'london', city: 'London', percent: 25, price: '36.31', tag: [] },
] as const;

test.describe('B. Giảm giá theo vị trí', () => {
  test('TC-B-09 nhãn giảm giá và hai mức giá trong giỏ', async ({ setLocation, addToCart, cart }) => {
    await setLocation('amsterdam');
    await addToCart(boltCutters);

    await cart.goto();

    await expect(cart.row(boltCutters)).toContainText('-20%');
    await expect(cart.price(boltCutters)).toHaveText('$48.41');
    await expect(cart.discountedPrice(boltCutters)).toHaveText('38.73');
    await expect(cart.total).toHaveText('$38.73');
  });

  for (const { id, location, city, percent, price, tag } of DISCOUNTED_CITIES) {
    test(`${id} ${city} giảm ${percent}%`, { tag: [tag].flat() }, async ({ setLocation, addToCart, product, cart }) => {
      await setLocation(location);
      await addToCart(boltCutters);
      await expect.soft(product.discountedPrice).toHaveText(`$${price}`);

      await cart.goto();

      await expect(cart.discountedPrice(boltCutters)).toHaveText(price);
      await expect(cart.total).toHaveText(`$${price}`);
    });
  }

  test('TC-B-15 cách hiện giá giảm ở trang chi tiết', { tag: '@suspected-bug' }, async ({ setLocation, openProduct, product }) => {
    await setLocation('london');
    await openProduct(boltCutters);

    await expect(product.discountedPrice).toHaveText('$36.31');
    await expect(product.originalPrice).toHaveText('48.41');
    await expect(product.originalPrice.locator('..')).toHaveCSS('text-decoration-line', 'line-through');
    const original = await product.originalPrice.boundingBox();
    const discounted = await product.discountedPrice.boundingBox();
    expect(discounted!.y).toBeGreaterThanOrEqual(original!.y + original!.height / 2);
  });

  test('TC-B-16 giá đã giảm nhân với số lượng', async ({ openCartWith, cart }) => {
    await openCartWith([[boltCutters, 1]], 'amsterdam');

    await cart.setQuantity(boltCutters, 3);

    await expect(cart.total).toHaveText('$116.19');
    await expect(cart.discountedLineTotal(boltCutters)).toHaveText('116.19');
    await expect(cart.row(boltCutters)).toContainText('-20%');
  });

  test('TC-B-19 cộng dồn giảm vị trí và giảm kết hợp', async ({ setLocation, addToCart, addRentalToCart, cart }) => {
    await setLocation('amsterdam');
    await addToCart(boltCutters);
    await addRentalToCart(excavator);

    await cart.goto();

    await expect(cart.subtotal).toHaveText('$147.93');
    await expect(cart.discount).toHaveText('- $22.19');
    await expect(cart.total).toHaveText('$125.74');
  });

  test('TC-B-29 vị trí ngoài danh sách', async ({ setLocation, addToCart, cart }) => {
    await setLocation('hanoi');
    await addToCart(boltCutters);

    await cart.goto();

    await expect(cart.total).toHaveText('$48.41');
    await expect(cart.row(boltCutters)).not.toContainText('%');
  });

  test('TC-B-30 từ chối chia sẻ vị trí', async ({ page, context, addToCart, cart }) => {
    await context.clearPermissions();
    await page.addInitScript(() => localStorage.setItem('RETRIEVE_GEOLOCATION', 'true'));
    await page.goto('/');
    await expect(page.getByTestId('product-name').first()).toBeVisible();

    await addToCart(boltCutters);
    await cart.goto();

    await expect(cart.total).toHaveText('$48.41');
    await expect(cart.row(boltCutters)).not.toContainText('%');
  });

  test('TC-B-31 sản phẩm không thuộc diện giảm theo vị trí', { tag: '@suspected-bug' }, async ({ setLocation, addToCart, product, cart }) => {
    await setLocation('amsterdam');
    await addToCart(combinationPliers);
    await expect(product.originalPrice).toHaveText('14.15');
    await expect(product.discountedPrice).toBeHidden();

    await cart.goto();

    await expect(cart.total).toHaveText('$14.15');
    await expect(cart.row(combinationPliers)).not.toContainText('%');
  });
});
