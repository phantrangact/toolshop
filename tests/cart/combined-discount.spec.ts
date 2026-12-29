import { PRODUCTS } from '../../data/test-data';
import { expect, test } from '../../fixtures/test';

const { combinationPliers, pliers, workbench, woodSaw, excavator, bulldozer } = PRODUCTS;

const toCents = (text: string) => Math.round(Number(text.replace(/[^\d.]/g, '')) * 100);

test.describe('B. Giảm giá kết hợp hàng bán và hàng thuê', () => {
  test('TC-B-17 có hàng bán và hàng thuê thì giảm 15%', { tag: '@smoke' }, async ({
    setLocation, addToCart, addRentalToCart, cart,
  }) => {
    await setLocation('hanoi');
    await addToCart(combinationPliers);
    await addRentalToCart(excavator);

    await cart.goto();

    await expect(cart.subtotal).toHaveText('$150.65');
    await expect(cart.root).toContainText('Discount (15%)');
    await expect(cart.discount).toHaveText('- $22.60');
    await expect(cart.total).toHaveText('$128.05');
  });

  test('TC-B-18 giảm 15% khi có nhiều số lượng', async ({
    setLocation, addToCart, addRentalToCart, product, cart,
  }) => {
    await setLocation('hanoi');
    await addToCart(combinationPliers, 2);
    await addRentalToCart(excavator, 3);
    await expect(product.rentalDuration).toHaveText('3');

    await cart.goto();

    await expect(cart.subtotal).toHaveText('$437.80');
    await expect(cart.discount).toHaveText('- $65.67');
    await expect(cart.total).toHaveText('$372.13');
  });

  test('TC-B-20 ba số tiền cộng khớp đến từng cent', { tag: '@suspected-bug' }, async ({
    setLocation, addToCart, addRentalToCart, cart,
  }) => {
    await setLocation('hanoi');
    await addToCart(workbench);
    await addRentalToCart(excavator);

    await cart.goto();

    await expect(cart.subtotal).toHaveText('$314.70');
    const discount = toCents(await cart.discount.innerText());
    const total = toCents(await cart.total.innerText());
    expect(discount + total).toBe(31470);
  });

  test('TC-B-32 chỉ có hàng bán', async ({ setLocation, addToCart, cart }) => {
    await setLocation('hanoi');
    await addToCart(combinationPliers);
    await addToCart(pliers);

    await cart.goto();

    await expect(cart.total).toHaveText('$26.16');
    await expect(cart.discount).toBeHidden();
  });

  test('TC-B-33 chỉ có hàng thuê', async ({ setLocation, addRentalToCart, cart }) => {
    await setLocation('hanoi');
    await addRentalToCart(excavator);
    await addRentalToCart(bulldozer);

    await cart.goto();

    await expect(cart.total).toHaveText('$284.00');
    await expect(cart.discount).toBeHidden();
  });

  for (const { id, removed, total } of [
    { id: 'TC-B-34', removed: excavator, total: '$14.15' },
    { id: 'TC-B-35', removed: combinationPliers, total: '$136.50' },
  ]) {
    test(`${id} xoá hết ${removed} thì mất giảm 15%`, async ({ openCartWith, cart }) => {
      await openCartWith([[combinationPliers, 1], [excavator, 1]], 'hanoi');
      await expect(cart.discount).toHaveText('- $22.60');

      await cart.remove(removed);

      await expect(cart.total).toHaveText(total);
      await expect(cart.subtotal).toBeHidden();
      await expect(cart.discount).toBeHidden();
    });
  }

  test('TC-B-36 xoá một trong hai hàng bán thì vẫn giảm', async ({ openCartWith, cart }) => {
    await openCartWith([[combinationPliers, 1], [pliers, 1], [excavator, 1]], 'hanoi');

    await cart.remove(pliers);

    await expect(cart.subtotal).toHaveText('$150.65');
    await expect(cart.discount).toHaveText('- $22.60');
    await expect(cart.total).toHaveText('$128.05');
  });

  test('TC-B-37 giỏ nhiều hàng thân thiện môi trường giảm 5%', async ({ setLocation, addToCart, cart }) => {
    await setLocation('hanoi');
    await addToCart(woodSaw);

    await cart.goto();

    await expect(cart.root).toContainText('Eco-Friendly Discount (5%)');
    await expect(cart.root).toContainText('- $0.61');
    await expect(cart.total).toHaveText('$11.57');
  });
});

test.describe('B. Giảm giá kết hợp trên hoá đơn', () => {
  test.use({ signedIn: true });

  test('TC-B-21 hoá đơn ghi đúng giảm kết hợp', async ({ goToPaymentAsUser, checkout, invoices }) => {
    await goToPaymentAsUser([[combinationPliers, 1], [excavator, 1]]);
    await checkout.selectPayment('cash-on-delivery');
    const invoiceNumber = await checkout.placeOrder();

    await invoices.open(invoiceNumber);

    await expect(invoices.total).toHaveValue(/128\.05/);
    await expect(invoices.subtotal).toHaveValue(/150\.65/);
    await expect(invoices.details).toContainText('Discount (15%)');
    await expect(invoices.discount).toHaveValue(/22\.60/);
  });
});
