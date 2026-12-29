import { ACCEPTED_LOOKUP, ADDR_1, newUser, PRODUCTS } from '../../data/test-data';
import { expect, test } from '../../fixtures/test';
import type { AddressField } from '../../pages/checkout.page';

const PLIERS_CART: [string, number][] = [[PRODUCTS.pliers, 1]];

test.describe('C. Bước địa chỉ', () => {
  test('TC-C-06 form địa chỉ đủ trường', async ({ goToAddressAsGuest, checkout }) => {
    await goToAddressAsGuest();

    for (const field of Object.values(checkout.address)) {
      await expect(field).toBeVisible();
      await expect(field).toHaveClass(/ng-invalid/);
    }
    await expect(checkout.proceedToPaymentButton).toBeDisabled();
  });

  test('TC-C-07 địa chỉ hợp lệ thì sang thanh toán', async ({ goToAddressAsGuest, checkout }) => {
    await goToAddressAsGuest();

    await checkout.fillAddress(ADDR_1);
    await expect(checkout.proceedToPaymentButton).toBeEnabled();
    await checkout.proceedToPaymentButton.click();

    await expect(checkout.paymentMethod).toBeVisible();
  });

  for (const { id, field, max } of [
    { id: 'TC-C-10', field: 'street', max: 70 },
    { id: 'TC-C-11', field: 'city', max: 40 },
    { id: 'TC-C-12', field: 'state', max: 40 },
  ] as const) {
    test(`${id} ${field} ở biên trên ${max} ký tự`, async ({ goToAddressAsGuest, checkout }) => {
      await goToAddressAsGuest();
      await checkout.fillAddress(ADDR_1);

      for (const length of [max - 1, max]) {
        await checkout.address[field].fill('a'.repeat(length));
        await expect(checkout.address[field]).toHaveClass(/ng-valid/);
        await expect(checkout.proceedToPaymentButton).toBeEnabled();
      }
    });
  }

  test('TC-C-13 postal code ở biên trên 10 ký tự', async ({ goToAddressAsGuest, checkout }) => {
    await goToAddressAsGuest();
    await checkout.fillAddress({ ...ADDR_1, country: 'VN', postalCode: '700000' });

    for (const value of ['700000123', '7000001234']) {
      await checkout.address.postalCode.fill(value);
      await expect(checkout.address.postalCode).toHaveClass(/ng-valid/);
      await expect(checkout.proceedToPaymentButton).toBeEnabled();
    }
  });

  test('TC-C-14 tự điền địa chỉ từ mã bưu chính', async ({ goToAddressAsGuest, checkout }) => {
    const { street, city, state } = checkout.address;
    const readAddress = () => Promise.all([street, city, state].map((field) => field.inputValue()));
    await goToAddressAsGuest();

    await checkout.lookUpAddress({ country: 'NL', postalCode: '1234AB', houseNumber: '42' });
    for (const field of [street, city, state]) {
      await expect(field).toHaveValue(/\S/);
    }
    const firstResult = await readAddress();

    await checkout.lookUpAddress({ country: 'NL', postalCode: '1234AB', houseNumber: '43' });
    await checkout.lookUpAddress({ country: 'NL', postalCode: '1234AB', houseNumber: '42' });
    await expect.poll(readAddress).toEqual(firstResult);
  });

  for (const { id, field } of [
    { id: 'TC-C-31', field: 'street' },
    { id: 'TC-C-32', field: 'city' },
    { id: 'TC-C-33', field: 'state' },
    { id: 'TC-C-35', field: 'postalCode' },
  ] as const) {
    test(`${id} bỏ trống ${field}`, async ({ goToAddressAsGuest, checkout }) => {
      await goToAddressAsGuest();
      await checkout.fillAddress(ADDR_1);
      await expect(checkout.proceedToPaymentButton).toBeEnabled();

      await checkout.address[field].fill('');
      await checkout.address[field].blur();

      await expect(checkout.address[field]).toHaveClass(/ng-invalid/);
      await expect(checkout.proceedToPaymentButton).toBeDisabled();
    });
  }

  test('TC-C-34 chưa chọn country', async ({ goToAddressAsGuest, checkout }) => {
    await goToAddressAsGuest();

    const textFields = ['postalCode', 'houseNumber', 'street', 'city', 'state'] satisfies AddressField[];
    for (const field of textFields) {
      await checkout.address[field].fill(ADDR_1[field]);
    }

    await expect(checkout.address.country).toHaveClass(/ng-invalid/);
    await expect(checkout.proceedToPaymentButton).toBeDisabled();
  });

  for (const { id, field, value } of [
    { id: 'TC-C-36', field: 'street', value: 'a'.repeat(71) },
    { id: 'TC-C-37', field: 'city', value: 'a'.repeat(41) },
    { id: 'TC-C-38', field: 'state', value: 'a'.repeat(41) },
    { id: 'TC-C-39', field: 'postalCode', value: '70000012345' },
  ] as const) {
    test(`${id} ${field} vượt giới hạn (${value.length} ký tự)`, async ({ goToAddressAsGuest, checkout }) => {
      await goToAddressAsGuest();
      await checkout.fillAddress(field === 'postalCode' ? { ...ADDR_1, country: 'VN', postalCode: '700000' } : ADDR_1);

      await checkout.address[field].fill(value);

      await expect(checkout.address[field]).toHaveClass(/ng-invalid/);
      await expect(checkout.proceedToPaymentButton).toBeDisabled();
    });
  }

  test('TC-C-40 địa chỉ chỉ có khoảng trắng', { tag: '@suspected-bug' }, async ({ goToAddressAsGuest, checkout }) => {
    await goToAddressAsGuest();
    await checkout.fillAddress(ADDR_1);

    for (const field of ['street', 'city', 'state'] as const) {
      await test.step(field, async () => {
        await checkout.address[field].fill('   ');
        await expect.soft(checkout.proceedToPaymentButton).toBeDisabled();
        await checkout.address[field].fill(ADDR_1[field]);
      });
    }
  });

  test('TC-C-45 mã bưu chính sai định dạng của nước', async ({ goToAddressAsGuest, checkout }) => {
    await goToAddressAsGuest();

    await checkout.lookUpAddress({ country: 'AT', postalCode: '1011AB', houseNumber: '42' });

    await expect(checkout.lookupError).toContainText('not valid for the selected country');
    await expect(checkout.address.street).toHaveValue('');
    await expect(checkout.address.city).toHaveValue('');
  });
});

test.describe('C. Địa chỉ của tài khoản', () => {
  test('TC-C-08 điền sẵn địa chỉ của tài khoản', { tag: '@suspected-bug' }, async ({ register, page, signInAs, goToSignInStep, checkout }) => {
    const user = newUser('TC-C-08');
    await register.register(user);
    await expect(page).toHaveURL(/\/auth\/login$/);
    await signInAs(user);
    await goToSignInStep(PLIERS_CART);

    await checkout.proceedAsUser();

    await expect(checkout.address.street).toHaveValue(ADDR_1.street);
    await expect(checkout.address.city).toHaveValue(ADDR_1.city);
    await expect(checkout.address.state).toHaveValue(ADDR_1.state);
    await expect(checkout.address.country).toHaveValue(ADDR_1.country);
    await expect(checkout.address.postalCode).toHaveValue(ADDR_1.postalCode);
    await expect(checkout.proceedToPaymentButton).toBeEnabled();
  });

  test('TC-C-09 sửa địa chỉ đã điền sẵn', async ({
    createUser, signInAs, goToSignInStep, checkout, invoices, account,
  }) => {
    const newStreet = '5th Avenue 10';
    const user = await createUser('TC-C-09');
    await signInAs(user);
    await goToSignInStep(PLIERS_CART);
    await checkout.proceedAsUser();
    await expect(checkout.address.street).toHaveValue(ADDR_1.street);

    await checkout.lookUpAddress(ACCEPTED_LOOKUP);
    await checkout.address.street.fill(newStreet);
    await checkout.proceedToPaymentButton.click();
    await checkout.selectPayment('cash-on-delivery');
    const invoiceNumber = await checkout.placeOrder();

    await invoices.open(invoiceNumber);
    await expect(invoices.street).toHaveValue(newStreet);
    await account.gotoProfile();
    await expect(account.street).toHaveValue(ADDR_1.street);
  });
});
