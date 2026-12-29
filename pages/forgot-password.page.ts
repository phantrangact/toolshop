import type { Locator, Page } from '@playwright/test';

export class ForgotPasswordPage {
  readonly form: Locator;
  readonly emailInput: Locator;
  readonly submitButton: Locator;
  readonly emailError: Locator;
  readonly errorMessage: Locator;

  constructor(private readonly page: Page) {
    this.form = page.getByTestId('forgot-password-form');
    this.emailInput = page.getByLabel('Email address');
    this.submitButton = page.getByRole('button', { name: 'Set New Password' });
    this.emailError = page.getByTestId('email-error');
    this.errorMessage = page.locator('app-forgot-password .alert-danger');
  }

  async goto() {
    await this.page.goto('/auth/forgot-password');
  }

  async submit(email: string) {
    await this.emailInput.fill(email);
    await this.submitButton.click();
  }
}
