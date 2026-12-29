import type { Locator, Page } from '@playwright/test';
import type { NewUser } from '../data/test-data';
import { PostcodeLookup } from '../utils/postcode-lookup';

export type RegisterField =
  | 'first-name'
  | 'last-name'
  | 'dob'
  | 'country'
  | 'postal_code'
  | 'house_number'
  | 'street'
  | 'city'
  | 'state'
  | 'phone'
  | 'email'
  | 'password';

export class RegisterPage {
  readonly passwordRequirements: Locator;
  readonly activeStrengthLabels: Locator;
  readonly strengthBar: Locator;
  readonly submitButton: Locator;
  readonly formError: Locator;

  private readonly lookup: PostcodeLookup;

  constructor(private readonly page: Page) {
    this.lookup = new PostcodeLookup(page);
    this.passwordRequirements = page.locator('#passwordHelp li');
    this.activeStrengthLabels = page.locator('.strength-labels span.active');
    this.strengthBar = page.locator('.strength-bar > div');
    this.submitButton = page.getByRole('button', { name: 'Register', exact: true });
    this.formError = page.locator('app-register').locator('.help-block, [data-test="register-error"]').first();
  }

  async goto() {
    await this.page.goto('/auth/register');
  }

  field(name: RegisterField): Locator {
    return this.page.getByTestId(name);
  }

  error(name: RegisterField): Locator {
    return this.page.getByTestId(`${name}-error`);
  }

  async fill(user: NewUser) {
    const { address } = user;
    await this.lookup.waitAfter(async () => {
      await this.field('country').selectOption(address.country);
      await this.field('postal_code').fill(address.postalCode);
      await this.field('house_number').fill(address.houseNumber);
    });
    await this.fillDetails(user);
  }

  /** Nhập mọi trường trừ nhóm tra cứu (Country, Postal code, House number). */
  async fillDetails(user: NewUser) {
    const { address } = user;
    await this.field('street').fill(address.street);
    await this.field('city').fill(address.city);
    await this.field('state').fill(address.state);
    await this.field('first-name').fill(user.firstName);
    await this.field('last-name').fill(user.lastName);
    await this.field('dob').fill(user.dob);
    await this.field('phone').fill(user.phone);
    await this.field('email').fill(user.email);
    await this.field('password').fill(user.password);
  }

  async submit() {
    await this.submitButton.click();
  }

  async register(user: NewUser) {
    await this.goto();
    await this.fill(user);
    await this.submit();
  }
}
