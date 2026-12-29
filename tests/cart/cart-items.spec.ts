import { PRODUCTS } from '../../data/test-data';
import { attachCart, expect, test } from '../../fixtures/test';
import { CartPage } from '../../pages/cart.page';

const { combinationPliers, pliers } = PRODUCTS;
const UPDATED = 'Product quantity updated.';
const LIMIT_WARNING = 'You can order at most 99 of this product.';

test.describe('B. Giỏ hàng: sản phẩm và số lượng', () => {
  test('TC-B-01 bảng giỏ hàng đủ cột', async ({ openCartWith, cart }) => {
    await openCartWith([[combinationPliers, 1]]);

    await expect(cart.headers).toHaveText(['Item', 'Quantity', 'Price', 'Total', '']);
    await expect(cart.quantity(combinationPliers)).toHaveValue('1');
    await expect(cart.price(combinationPliers)).toHaveText('$14.15');
    await expect(cart.lineTotal(combinationPliers)).toHaveText('$14.15');
    await expect(cart.removeButton(combinationPliers)).toBeVisible();
  });

  test('TC-B-02 tăng số lượng thì tính lại tiền', { tag: '@smoke' }, async ({ openCartWith, cart }) => {
    await openCartWith([[combinationPliers, 1], [pliers, 1]]);

    await cart.setQuantity(combinationPliers, 2);

    await expect(cart.lineTotal(combinationPliers)).toHaveText('$28.30');
    await expect(cart.total).toHaveText('$40.31');
    await expect(cart.toasts).toContainText(UPDATED);
  });

  test('TC-B-03 giảm số lượng thì tính lại tiền', async ({ openCartWith, cart }) => {
    await openCartWith([[combinationPliers, 3]]);
    await expect(cart.total).toHaveText('$42.45');

    await cart.setQuantity(combinationPliers, 2);

    await expect(cart.total).toHaveText('$28.30');
    await expect(cart.toasts).toContainText(UPDATED);
  });

  test('TC-B-04 số lượng ở biên dưới', async ({ openCartWith, cart }) => {
    await openCartWith([[combinationPliers, 3]]);

    await cart.setQuantity(combinationPliers, 1);
    await expect(cart.total).toHaveText('$14.15');

    await cart.setQuantity(combinationPliers, 2);
    await expect(cart.total).toHaveText('$28.30');
  });

  test('TC-B-05 số lượng ở biên trên', async ({ openCartWith, cart }) => {
    await openCartWith([[combinationPliers, 1]]);

    await cart.setQuantity(combinationPliers, 98);
    await expect(cart.total).toHaveText('$1,386.70');

    await cart.setQuantity(combinationPliers, 99);
    await expect(cart.total).toHaveText('$1,400.85');
    await expect(cart.toasts).not.toContainText(LIMIT_WARNING);
  });

  test('TC-B-06 xoá một trong hai sản phẩm', async ({ openCartWith, cart }) => {
    await openCartWith([[combinationPliers, 2], [pliers, 1]]);
    await expect(cart.total).toHaveText('$40.31');

    await cart.remove(pliers);

    await expect(cart.row(pliers)).toHaveCount(0);
    await expect(cart.quantity(combinationPliers)).toHaveValue('2');
    await expect(cart.total).toHaveText('$28.30');
  });

  test('TC-B-07 xoá sản phẩm cuối cùng', { tag: '@suspected-bug' }, async ({ openCartWith, cart }) => {
    await openCartWith([[pliers, 1]]);

    await cart.remove(pliers);

    await expect(cart.rows).toHaveCount(0);
    await expect(cart.proceedButton).toBeHidden();
    await expect(cart.root).toContainText('Your shopping cart is empty');
  });

  test('TC-B-08 sang bước đăng nhập', async ({ openCartWith, cart, checkout, product }) => {
    await openCartWith([[pliers, 1]]);

    await cart.proceedButton.click();

    await expect(checkout.emailInput).toBeVisible();
    await expect(product.cartQuantity).toHaveText('1');
  });

  test('TC-B-22 giữ giỏ sau khi tải lại trang', async ({ openCartWith, cart, page }) => {
    await openCartWith([[combinationPliers, 2]]);

    await page.reload();

    await expect(cart.quantity(combinationPliers)).toHaveValue('2');
    await expect(cart.total).toHaveText('$28.30');
  });

  test('TC-B-23 mở checkout khi giỏ trống', { tag: '@suspected-bug' }, async ({ cart }) => {
    await cart.goto();

    await expect(cart.proceedButton).toBeHidden();
    await expect(cart.root).toContainText('Your shopping cart is empty');
  });

  test('TC-B-24 số lượng dưới mức tối thiểu', async ({ openCartWith, cart }) => {
    await openCartWith([[combinationPliers, 3]]);

    for (const value of [0, -1]) {
      await test.step(`nhập ${value}`, async () => {
        await cart.setQuantity(combinationPliers, value);
        await expect(cart.quantity(combinationPliers)).toHaveValue('1');
        await expect(cart.total).toHaveText('$14.15');
      });
    }
  });

  test('TC-B-25 số lượng trên mức tối đa', async ({ openCartWith, cart }) => {
    await openCartWith([[combinationPliers, 1]]);

    await cart.setQuantity(combinationPliers, 100);

    await expect(cart.quantity(combinationPliers)).toHaveValue('99');
    await expect(cart.toasts).toContainText(LIMIT_WARNING);
    await expect(cart.total).toHaveText('$1,400.85');
  });

  test('TC-B-26 xoá trắng ô số lượng', async ({ openCartWith, cart }) => {
    await openCartWith([[combinationPliers, 2]]);

    await cart.setQuantity(combinationPliers, '');

    await expect(cart.quantity(combinationPliers)).toHaveValue('1');
    await expect(cart.total).toHaveText('$14.15');
  });

  test('TC-B-27 số lượng không phải số nguyên', async ({ openCartWith, cart, page }) => {
    await openCartWith([[combinationPliers, 2]]);

    await test.step('1.5 không được lưu', async () => {
      const saved = page.waitForResponse((r) => r.url().includes('/carts/') && r.request().method() === 'PUT');
      await cart.setQuantity(combinationPliers, '1.5');
      await saved;
      await page.reload();
      await expect(cart.quantity(combinationPliers)).toHaveValue(/^\d+$/);
      const quantity = Number(await cart.quantity(combinationPliers).inputValue());
      await expect(cart.total).toHaveText(`$${(quantity * 14.15).toFixed(2)}`);
    });

    await test.step('1e2 bị đưa về 99', async () => {
      await cart.setQuantity(combinationPliers, '1e2');
      await expect(cart.quantity(combinationPliers)).toHaveValue('99');
      await expect(cart.total).toHaveText('$1,400.85');
    });
  });

  test('TC-B-28 thêm nhiều lần để vượt 99', { tag: '@suspected-bug' }, async ({ addToCart, cart, product }) => {
    await addToCart(combinationPliers, 99);
    await addToCart(combinationPliers, 99);
    await expect.soft(product.toasts).toContainText(LIMIT_WARNING);

    await cart.goto();
    await expect(cart.quantity(combinationPliers)).toHaveValue('99');
  });

  test('TC-B-39 hai tab cùng sửa giỏ', async ({ openCartWith, cart, page, context }) => {
    const cartId = await openCartWith([[combinationPliers, 1]]);
    const tabB = await context.newPage();
    await attachCart(tabB, cartId, 1);
    const cartInTabB = new CartPage(tabB);
    await cartInTabB.goto();

    await cartInTabB.setQuantity(combinationPliers, 3);
    await expect(cartInTabB.total).toHaveText('$42.45');
    await page.reload();

    await expect(cart.quantity(combinationPliers)).toHaveValue('3');
    await expect(cart.total).toHaveText('$42.45');
  });

  test('TC-B-40 mất mạng khi sửa số lượng', { tag: '@suspected-bug' }, async ({ openCartWith, cart, page, context }) => {
    await openCartWith([[combinationPliers, 1]]);

    await context.setOffline(true);
    await cart.setQuantity(combinationPliers, 5);
    await expect.soft(cart.toasts.locator('.toast-error')).toContainText(/\S/);
    await expect(cart.toasts).not.toContainText(UPDATED);

    await context.setOffline(false);
    await page.reload();
    await expect(cart.quantity(combinationPliers)).toHaveValue('1');
    await expect(cart.total).toHaveText('$14.15');
  });
});
