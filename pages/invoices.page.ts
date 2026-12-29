import type { Locator, Page } from '@playwright/test';

export class InvoicesPage {
  readonly subtotal: Locator;
  readonly discount: Locator;
  readonly total: Locator;
  readonly street: Locator;
  readonly productRows: Locator;
  readonly details: Locator;

  constructor(private readonly page: Page) {
    this.details = page.locator('app-details');
    this.subtotal = page.getByRole('textbox', { name: 'Subtotal', exact: true });
    this.discount = page.getByRole('textbox', { name: 'Discount amount' });
    this.total = page.locator('#total');
    this.street = page.getByTestId('street');
    this.productRows = this.details.locator('tbody tr');
  }

  row(invoiceNumber: string): Locator {
    return this.page.locator('app-invoices tbody tr').filter({ hasText: invoiceNumber });
  }

  async goto() {
    await this.page.goto('/account/invoices');
  }

  async open(invoiceNumber: string) {
    await this.goto();
    await this.row(invoiceNumber).getByRole('link', { name: 'Details' }).click();
  }
}
