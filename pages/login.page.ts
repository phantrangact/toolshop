import type { Locator, Page } from '@playwright/test';

export class LoginPage {
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly emailError: Locator;
  readonly passwordError: Locator;
  readonly helpblock: Locator;
  readonly loginError: Locator;
  readonly totpInput: Locator;
  readonly verifyTotpButton: Locator;
  readonly googleButton: Locator;
  readonly forgotPasswordLink: Locator;

  constructor(private readonly page: Page) {
    this.emailInput = page.getByLabel('Email address');
    this.passwordInput = page.getByLabel('Password *');
    this.loginButton = page.getByRole('button', { name: 'Login', exact: true });
    this.emailError = page.getByTestId('email-error');
    this.passwordError = page.getByTestId('password-error');
    this.helpblock = page.locator('.help-block');
    this.loginError = page.locator('app-login').locator('.help-block, [data-test="login-error"]').first();
    this.totpInput = page.getByLabel('TOTP Code');
    this.verifyTotpButton = page.getByRole('button', { name: 'Verify TOTP' });
    this.googleButton = page.getByRole('button', { name: 'Sign in with Google' });
    this.forgotPasswordLink = page.getByRole('link', { name: 'Forgot your Password?' });
  }

  async goto() {
    await this.page.goto('/auth/login');
  }

  async login(email: string, password: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  async submitTotp(code: string) {
    await this.totpInput.fill(code);
    await this.verifyTotpButton.click();
  }
}
