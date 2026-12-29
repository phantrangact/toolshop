import { ACCEPTED_LOOKUP, GUEST, monthYear, PRODUCTS } from '../../data/test-data';
import { expect, test } from '../../fixtures/test';
import type { PaymentField, PaymentMethod } from '../../pages/checkout.page';
import { TOKEN_KEY } from '../../utils/session';

const PLIERS_CART: [string, number][] = [[PRODUCTS.pliers, 1]];
const INVOICE_NUMBER = /^INV-\d+$/;

interface PaymentCase {
  id: string;
  name: string;
  method: PaymentMethod;
  values: Partial<Record<PaymentField, string>>;
}

const PAYMENT_CASES: PaymentCase[] = [
  {
    id: 'TC-C-17',
    name: 'Bank Transfer',
    method: 'bank-transfer',
    values: { bank_name: 'Saigon Bank', account_name: "O'Neil-Smith Jr. 2", account_number: '0123456789' },
  },
  {
    id: 'TC-C-18',
    name: 'Credit Card',
    method: 'credit-card',
    values: {
      credit_card_number: '4111-1111-1111-1111',
      expiration_date: monthYear(1),
      cvv: '123',
      card_holder_name: 'NGUYEN VAN A',
    },
  },
  {
    id: 'TC-C-21',
    name: 'Gift Card',
    method: 'gift-card',
    values: { gift_card_number: 'ABCD1234efgh5678', validation_code: '1A2B' },
  },
];

test.describe('C. Đặt hàng', () => {
  test.use({ signedIn: true });

  test('TC-C-16 đặt hàng bằng Cash on Delivery', { tag: '@smoke' }, async ({
    goToPaymentAsUser, checkout, product, invoices,
  }) => {
    await goToPaymentAsUser([[PRODUCTS.combinationPliers, 2]]);
    await checkout.selectPayment('cash-on-delivery');
    await expect(checkout.paymentFields).toHaveCount(0);

    const invoiceNumber = await checkout.placeOrder();

    expect(invoiceNumber).toMatch(INVOICE_NUMBER);
    await expect(product.cartQuantity).toBeHidden();
    await invoices.open(invoiceNumber);
    await expect(invoices.productRows).toHaveCount(1);
    await expect(invoices.productRows).toContainText(PRODUCTS.combinationPliers);
    await expect(invoices.productRows.getByRole('cell').first()).toHaveText('2');
    await expect(invoices.total).toHaveValue(/28\.30/);
  });

  for (const { id, name, method, values } of PAYMENT_CASES) {
    test(`${id} đặt hàng bằng ${name}`, async ({ goToPaymentAsUser, checkout }) => {
      await goToPaymentAsUser(PLIERS_CART);
      await checkout.selectPayment(method);
      await expect(checkout.paymentFields).toHaveCount(Object.keys(values).length);

      await checkout.fillPayment(values);
      const invoiceNumber = await checkout.placeOrder();

      expect(invoiceNumber).toMatch(INVOICE_NUMBER);
    });
  }

  test('TC-C-20 đặt hàng bằng Buy Now Pay Later', async ({ goToPaymentAsUser, checkout }) => {
    await goToPaymentAsUser(PLIERS_CART);
    await checkout.selectPayment('buy-now-pay-later');
    await expect(checkout.installments.locator('option:not([disabled])')).toHaveText([/^\s*3 /, /^\s*6 /, /^\s*9 /, /^\s*12 /]);

    await checkout.installments.selectOption('12');
    const invoiceNumber = await checkout.placeOrder();

    expect(invoiceNumber).toMatch(INVOICE_NUMBER);
  });

  test('TC-C-25 chỉ cần bấm xác nhận một lần', { tag: '@suspected-bug' }, async ({ goToPaymentAsUser, checkout }) => {
    await goToPaymentAsUser(PLIERS_CART);
    await checkout.selectPayment('cash-on-delivery');

    await checkout.confirmButton.click();

    await expect(checkout.orderConfirmation).toContainText('INV-', { timeout: 10_000 });
  });

  test('TC-C-57 bỏ trống toàn bộ thông tin thẻ', async ({ goToPaymentAsUser, checkout }) => {
    await goToPaymentAsUser(PLIERS_CART);
    await checkout.selectPayment('credit-card');

    if (await checkout.confirmButton.isEnabled()) await checkout.confirmButton.click();

    await expect(checkout.paymentErrors.filter({ hasText: /\S/ }).first()).toBeVisible();
    await expect(checkout.paymentSuccess).toBeHidden();
    await expect(checkout.orderConfirmation).toBeHidden();
  });

  test('TC-C-65 API tạo đơn bị lỗi', { tag: '@suspected-bug' }, async ({ page, goToPaymentAsUser, checkout, product }) => {
    await page.route('**/invoices', (route) =>
      route.request().method() === 'POST' ? route.abort() : route.continue(),
    );
    await goToPaymentAsUser(PLIERS_CART);
    await checkout.selectPayment('cash-on-delivery');

    const failed = page.waitForEvent('requestfailed', (request) => request.url().endsWith('/invoices'));
    await checkout.checkAndConfirm();
    await failed;

    await expect(checkout.orderConfirmation).toBeHidden();
    await expect(product.cartQuantity).toHaveText('1');
    await expect(
      checkout.paymentErrors.or(checkout.toasts.locator('.toast-error')).filter({ hasText: /\S/ }).first(),
    ).toBeVisible();
  });

  test('TC-C-68 hết phiên giữa chừng', { tag: '@suspected-bug' }, async ({ page, goToPaymentAsUser, checkout, product }) => {
    await goToPaymentAsUser(PLIERS_CART);
    await page.evaluate((key) => localStorage.removeItem(key), TOKEN_KEY);
    await checkout.selectPayment('cash-on-delivery');

    const orderResponse = page.waitForResponse((r) => r.url().endsWith('/invoices') && r.request().method() === 'POST');
    await checkout.checkAndConfirm();

    expect((await orderResponse).status()).toBe(401);
    await expect(checkout.orderConfirmation).toBeHidden();
    await expect(product.cartQuantity).toHaveText('1');
    await expect(
      checkout.paymentErrors.or(checkout.toasts.locator('.toast-error')).filter({ hasText: /\S/ })
        .or(checkout.emailInput).first(),
    ).toBeVisible();
  });
});

test('TC-C-69 là khách rồi mới đăng nhập', { tag: '@suspected-bug' }, async ({
  page, goToSignInStep, checkout, cart, loginPage, sharedUser, invoices,
}) => {
  await goToSignInStep(PLIERS_CART);
  await checkout.guestTab.click();
  await checkout.submitGuest(GUEST);
  await expect(checkout.proceedAsGuestButton).toBeVisible();

  await loginPage.goto();
  await loginPage.login(sharedUser.email, sharedUser.password);
  await expect(page).toHaveURL(/\/account$/);
  await cart.goto();
  await cart.proceedButton.click();
  await checkout.proceedAsUserButton.click();
  await expect.soft(checkout.address.street).toHaveValue(sharedUser.address.street);

  await checkout.lookUpAddress(ACCEPTED_LOOKUP);
  await checkout.proceedToPaymentButton.click();
  await checkout.selectPayment('cash-on-delivery');
  const invoiceNumber = await checkout.placeOrder();

  await invoices.goto();
  await expect(invoices.row(invoiceNumber)).toBeVisible();
});
