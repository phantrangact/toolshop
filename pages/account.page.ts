import type { Locator, Page } from '@playwright/test';

export class AccountPage {
  readonly title: Locator;
  readonly userMenu: Locator;
  readonly signOutLink: Locator;
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly street: Locator;
  readonly totpHeading: Locator;
  readonly totpQrCode: Locator;
  readonly totpSecret: Locator;
  readonly totpInput: Locator;
  readonly verifyTotpButton: Locator;
  readonly totpSuccess: Locator;
  readonly totpError: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByTestId('page-title');
    this.userMenu = page.getByTestId('nav-menu');
    this.signOutLink = page.getByTestId('nav-sign-out');
    this.firstName = page.getByTestId('first-name');
    this.lastName = page.getByTestId('last-name');
    this.street = page.getByTestId('street');
    this.totpHeading = page.getByRole('heading', { name: /two.factor authentication/i });
    this.totpQrCode = page.locator('qrcode canvas');
    this.totpSecret = page.getByTestId('totp-secret');
    this.totpInput = page.getByLabel('TOTP code');
    this.verifyTotpButton = page.getByRole('button', { name: 'Verify TOTP' });
    this.totpSuccess = page.getByTestId('totp-success');
    this.totpError = page.getByTestId('totp-error');
  }

  async gotoProfile() {
    await this.page.goto('/account/profile');
  }

  async signOut() {
    await this.userMenu.click();
    await this.signOutLink.click();
  }

  async verifyTotp(code: string) {
    await this.totpInput.fill(code);
    await this.verifyTotpButton.click();
  }

  async readQrPixels(): Promise<{ data: number[]; width: number; height: number }> {
    return this.totpQrCode.evaluate((canvas: HTMLCanvasElement) => {
      const { width, height } = canvas;
      const image = canvas.getContext('2d')!.getImageData(0, 0, width, height);
      return { data: Array.from(image.data), width, height };
    });
  }
}
