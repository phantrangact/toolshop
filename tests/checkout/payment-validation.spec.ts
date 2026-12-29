import { monthYear } from '../../data/test-data';
import { expect, test } from '../../fixtures/test';
import type { PaymentField, PaymentMethod } from '../../pages/checkout.page';

const VALID_VALUES: Partial<Record<PaymentMethod, Partial<Record<PaymentField, string>>>> = {
  'bank-transfer': { bank_name: 'Saigon Bank', account_name: 'Nguyen Van A', account_number: '0123456789' },
  'credit-card': {
    credit_card_number: '4111-1111-1111-1111',
    expiration_date: monthYear(1),
    cvv: '123',
    card_holder_name: 'NGUYEN VAN A',
  },
  'gift-card': { gift_card_number: 'ABCD1234efgh5678', validation_code: '1A2B' },
};

interface InvalidCase {
  id: string;
  method: PaymentMethod;
  field: PaymentField;
  values: string[];
  message: string | RegExp;
  suspectedBug?: boolean;
}

const INVALID_CASES: InvalidCase[] = [
  {
    id: 'TC-C-48',
    method: 'bank-transfer',
    field: 'bank_name',
    values: ['', 'Bank 123', '<script>alert(1)</script>', "' OR 1=1--"],
    message: 'Bank name can only contain letters and spaces.',
  },
  {
    id: 'TC-C-49',
    method: 'bank-transfer',
    field: 'account_name',
    values: ['', 'Nguyen@A', '<b>A</b>', "' OR 1=1--"],
    message: /Account name can contain/,
  },
  {
    id: 'TC-C-50',
    method: 'bank-transfer',
    field: 'account_number',
    values: ['', '1234-5678', '12AB', '-1'],
    message: 'Account number must be numeric.',
  },
  {
    id: 'TC-C-51',
    method: 'credit-card',
    field: 'credit_card_number',
    values: ['4111111111111111', '4111-1111-1111-111', '4111-1111-1111-11111', '4111-1111-1111-ABCD'],
    message: 'Invalid card number format.',
  },
  {
    id: 'TC-C-52',
    method: 'credit-card',
    field: 'expiration_date',
    values: ['1/2027', '13/2027', '00/2027', '01/27', '2027-01'],
    message: 'Invalid date format. Use MM/YYYY.',
  },
  {
    id: 'TC-C-53',
    method: 'credit-card',
    field: 'expiration_date',
    values: [monthYear(-1)],
    message: 'Expiration date must be in the future.',
  },
  {
    id: 'TC-C-54',
    method: 'credit-card',
    field: 'expiration_date',
    values: [monthYear(0)],
    message: 'Expiration date must be in the future.',
    suspectedBug: true,
  },
  {
    id: 'TC-C-55',
    method: 'credit-card',
    field: 'cvv',
    values: ['12', '12345', '12A'],
    message: 'CVV must be 3 or 4 digits.',
  },
  {
    id: 'TC-C-56',
    method: 'credit-card',
    field: 'card_holder_name',
    values: ['Nguyen Van A 2', '<script>alert(1)</script>', "' OR 1=1--"],
    message: /\S/,
    suspectedBug: true,
  },
];

test.describe('C. Kiểm tra dữ liệu thanh toán', () => {
  test('TC-C-15 đủ 5 phương thức', async ({ goToPaymentAsGuest, checkout }) => {
    await goToPaymentAsGuest();

    await expect(checkout.paymentMethod.locator('option:not([disabled])')).toHaveText([
      'Bank Transfer',
      'Cash on Delivery',
      'Credit Card',
      'Buy Now Pay Later',
      'Gift Card',
    ]);
  });

  test('TC-C-19 CVV hợp lệ 3 và 4 số', async ({ goToPaymentAsGuest, checkout }) => {
    await goToPaymentAsGuest();
    await checkout.selectPayment('credit-card');
    await checkout.fillPayment(VALID_VALUES['credit-card']!);

    for (const cvv of ['123', '1234']) {
      await checkout.fillPaymentField('cvv', cvv);
      await expect(checkout.paymentErrors).toHaveCount(0);
      await expect(checkout.confirmButton).toBeEnabled();
    }
  });

  test('TC-C-22 đổi phương thức thì xoá dữ liệu cũ', { tag: '@suspected-bug' }, async ({ goToPaymentAsGuest, checkout }) => {
    await goToPaymentAsGuest();
    await checkout.selectPayment('bank-transfer');
    await checkout.fillPayment(VALID_VALUES['bank-transfer']!);

    await checkout.selectPayment('gift-card');
    await expect(checkout.paymentFields).toHaveCount(2);
    await expect(checkout.paymentField('gift_card_number')).toBeVisible();
    await expect(checkout.paymentField('validation_code')).toBeVisible();

    await checkout.selectPayment('bank-transfer');
    for (const field of ['bank_name', 'account_name', 'account_number'] as const) {
      await expect.soft(checkout.paymentField(field)).toHaveValue('');
    }
  });

  test('TC-C-47 chưa chọn phương thức', async ({ goToPaymentAsGuest, checkout }) => {
    await goToPaymentAsGuest();

    await expect(checkout.confirmButton).toBeVisible();
    await expect(checkout.confirmButton).toBeDisabled();
  });

  for (const { id, method, field, values, message, suspectedBug } of INVALID_CASES) {
    test(`${id} ${field} không hợp lệ: ${values.map((value) => value || 'rỗng').join(' | ')}`, {
      tag: suspectedBug ? '@suspected-bug' : [],
    }, async ({
      goToPaymentAsGuest, checkout,
    }) => {
      await goToPaymentAsGuest();
      await checkout.selectPayment(method);
      await checkout.fillPayment(VALID_VALUES[method]!);
      await expect(checkout.confirmButton).toBeEnabled();

      for (const value of values) {
        await test.step(`nhập "${value}"`, async () => {
          await checkout.fillPaymentField(field, value);
          await expect.soft(checkout.paymentFieldError(field)).toContainText(message);
          await expect.soft(checkout.confirmButton).toBeDisabled();
        });
      }
    });
  }

  test('TC-C-58 chưa chọn kỳ hạn trả góp', async ({ goToPaymentAsGuest, checkout }) => {
    await goToPaymentAsGuest();
    await checkout.selectPayment('buy-now-pay-later');

    await checkout.installments.focus();
    await checkout.installments.blur();

    await expect(checkout.paymentErrors).toContainText('Please select the number of monthly installments.');
    await expect(checkout.confirmButton).toBeDisabled();
  });

  for (const { id, field, invalid, tooLong, max } of [
    {
      id: 'TC-C-59',
      field: 'gift_card_number',
      invalid: ['', 'ABCD1234efgh567', 'ABCD-1234-EFGH-5'],
      tooLong: 'ABCD1234efgh56789',
      max: 16,
    },
    { id: 'TC-C-60', field: 'validation_code', invalid: ['', '1A2', '1A-B'], tooLong: '1A2B3', max: 4 },
  ] as const) {
    test(`${id} ${field} không hợp lệ`, async ({ goToPaymentAsGuest, checkout }) => {
      await goToPaymentAsGuest();
      await checkout.selectPayment('gift-card');
      await checkout.fillPayment(VALID_VALUES['gift-card']!);

      for (const value of invalid) {
        await test.step(`nhập "${value}"`, async () => {
          await checkout.fillPaymentField(field, value);
          await expect.soft(checkout.paymentFieldError(field)).toContainText(/\S/);
          await expect.soft(checkout.confirmButton).toBeDisabled();
        });
      }

      await test.step(`nhập "${tooLong}" thì bị cắt còn ${max} ký tự`, async () => {
        await checkout.fillPaymentField(field, tooLong);
        await expect(checkout.paymentField(field)).toHaveValue(tooLong.slice(0, max));
      });
    });
  }
});
