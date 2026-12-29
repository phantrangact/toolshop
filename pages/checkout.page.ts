import type { Locator, Page } from '@playwright/test';
import type { Address } from '../data/test-data';
import { PostcodeLookup } from '../utils/postcode-lookup';

export type AddressField = keyof Address;

export type PaymentMethod =
  | 'bank-transfer'
  | 'cash-on-delivery'
  | 'credit-card'
  | 'buy-now-pay-later'
  | 'gift-card';

export type PaymentField =
  | 'bank_name'
  | 'account_name'
  | 'account_number'
  | 'credit_card_number'
  | 'expiration_date'
  | 'cvv'
  | 'card_holder_name'
  | 'gift_card_number'
  | 'validation_code';

export class CheckoutPage {
  readonly signInStep: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly loginError: Locator;
  readonly totpInput: Locator;
  readonly verifyTotpButton: Locator;
  readonly proceedAsUserButton: Locator;

  readonly guestTab: Locator;
  readonly guestEmail: Locator;
  readonly guestFirstName: Locator;
  readonly guestLastName: Locator;
  readonly guestSubmit: Locator;
  readonly guestEmailError: Locator;
  readonly guestFirstNameError: Locator;
  readonly guestLastNameError: Locator;
  readonly proceedAsGuestButton: Locator;

  readonly address: Record<AddressField, Locator>;
  readonly lookupError: Locator;
  readonly proceedToPaymentButton: Locator;

  readonly paymentStep: Locator;
  readonly paymentMethod: Locator;
  readonly paymentFields: Locator;
  readonly installments: Locator;
  readonly confirmButton: Locator;
  readonly paymentSuccess: Locator;
  readonly paymentErrors: Locator;
  readonly orderConfirmation: Locator;
  readonly toasts: Locator;

  private readonly lookup: PostcodeLookup;

  constructor(private readonly page: Page) {
    this.lookup = new PostcodeLookup(page);

    this.signInStep = page.locator('app-login');
    this.emailInput = page.getByTestId('email');
    this.passwordInput = page.getByTestId('password');
    this.loginButton = page.getByTestId('login-submit');
    this.loginError = this.signInStep.locator('.help-block');
    this.totpInput = page.getByTestId('totp-code');
    this.verifyTotpButton = page.getByTestId('verify-totp');
    this.proceedAsUserButton = page.getByTestId('proceed-2');

    this.guestTab = page.getByRole('tab', { name: 'Continue as Guest' });
    this.guestEmail = page.getByTestId('guest-email');
    this.guestFirstName = page.getByTestId('guest-first-name');
    this.guestLastName = page.getByTestId('guest-last-name');
    this.guestSubmit = page.getByTestId('guest-submit');
    this.guestEmailError = page.getByTestId('guest-email-error');
    this.guestFirstNameError = page.getByTestId('guest-first-name-error');
    this.guestLastNameError = page.getByTestId('guest-last-name-error');
    this.proceedAsGuestButton = page.getByTestId('proceed-2-guest');

    this.address = {
      country: page.getByTestId('country'),
      postalCode: page.getByTestId('postal_code'),
      houseNumber: page.getByTestId('house_number'),
      street: page.getByTestId('street'),
      city: page.getByTestId('city'),
      state: page.getByTestId('state'),
    };
    this.lookupError = page.getByTestId('postcode-lookup-error');
    this.proceedToPaymentButton = page.getByTestId('proceed-3');

    this.paymentStep = page.locator('app-payment');
    this.paymentMethod = page.getByTestId('payment-method');
    this.paymentFields = this.paymentStep.locator('form input');
    this.installments = page.getByTestId('monthly_installments');
    this.confirmButton = page.getByTestId('finish');
    this.paymentSuccess = page.getByTestId('payment-success-message');
    this.paymentErrors = this.paymentStep.locator('.alert-danger, [data-test="payment-error-message"]');
    this.orderConfirmation = page.locator('#order-confirmation');
    this.toasts = page.locator('#toast-container');
  }

  paymentField(name: PaymentField): Locator {
    return this.page.getByTestId(name);
  }

  /** Khung lỗi nằm ngay sau ô nhập (có thể xen giữa là dòng hướng dẫn <small>). */
  paymentFieldError(name: PaymentField): Locator {
    return this.page.locator(`#${name} + div, #${name} + small + div`);
  }

  async login(email: string, password: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  /**
   * Form địa chỉ được điền từ hồ sơ ngay khi mở checkout. Nếu bấm Proceed trước lúc đó,
   * trang tải hồ sơ lần nữa và ghi đè dữ liệu test vừa nhập.
   */
  async proceedAsUser() {
    await this.proceedAsUserButton.waitFor();
    await this.page.waitForFunction(
      () => document.querySelector<HTMLInputElement>('app-address [data-test="street"]')?.value,
    );
    await this.proceedAsUserButton.click();
  }

  async submitTotp(code: string) {
    await this.totpInput.fill(code);
    await this.verifyTotpButton.click();
  }

  async submitGuest(guest: { email: string; firstName: string; lastName: string }) {
    await this.guestEmail.fill(guest.email);
    await this.guestFirstName.fill(guest.firstName);
    await this.guestLastName.fill(guest.lastName);
    await this.guestSubmit.click();
  }

  async fillAddress(address: Address) {
    await this.lookup.waitAfter(async () => {
      await this.address.country.selectOption(address.country);
      await this.address.postalCode.fill(address.postalCode);
      await this.address.houseNumber.fill('');
      await this.address.houseNumber.fill(address.houseNumber);
    });
    await this.address.street.fill(address.street);
    await this.address.city.fill(address.city);
    await this.address.state.fill(address.state);
  }

  /** Chỉ nhập dữ liệu tra cứu, để trang tự điền phần còn lại. */
  async lookUpAddress({ country, postalCode, houseNumber }: Pick<Address, 'country' | 'postalCode' | 'houseNumber'>) {
    await this.lookup.waitAfter(async () => {
      await this.address.country.selectOption(country);
      await this.address.postalCode.fill(postalCode);
      await this.address.houseNumber.fill('');
      await this.address.houseNumber.fill(houseNumber);
    });
  }

  async selectPayment(method: PaymentMethod) {
    await this.paymentMethod.selectOption(method);
  }

  async fillPaymentField(name: PaymentField, value: string) {
    const field = this.paymentField(name);
    await field.fill('');
    await field.pressSequentially(value);
    await field.blur();
  }

  async fillPayment(values: Partial<Record<PaymentField, string>>) {
    for (const [name, value] of Object.entries(values)) {
      await this.paymentField(name as PaymentField).fill(value);
    }
  }

  /** Giao diện hiện cần 2 lần bấm: "Check payment" rồi "Confirm" (xem TC-C-25). */
  async checkAndConfirm() {
    await this.confirmButton.click();
    await this.paymentSuccess.waitFor();
    await this.confirmButton.click();
  }

  async placeOrder(): Promise<string> {
    await this.checkAndConfirm();
    return this.orderConfirmation.locator('span').innerText();
  }
}
