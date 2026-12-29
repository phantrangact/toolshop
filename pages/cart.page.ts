import type { Locator, Page } from '@playwright/test';

export class CartPage {
  readonly root: Locator;
  readonly headers: Locator;
  readonly rows: Locator;
  readonly subtotal: Locator;
  readonly discount: Locator;
  readonly total: Locator;
  readonly proceedButton: Locator;
  readonly toasts: Locator;

  constructor(private readonly page: Page) {
    this.root = page.locator('app-cart');
    this.headers = this.root.getByRole('columnheader');
    this.rows = this.root.locator('tbody tr').filter({ has: page.getByTestId('product-title') });
    this.subtotal = page.getByTestId('cart-subtotal');
    this.discount = page.getByTestId('cart-discount');
    this.total = page.getByTestId('cart-total');
    this.proceedButton = page.getByTestId('proceed-1');
    this.toasts = page.locator('#toast-container');
  }

  async goto() {
    await this.page.goto('/checkout');
  }

  row(product: string): Locator {
    return this.rows.filter({ has: this.quantity(product) });
  }

  quantity(product: string): Locator {
    return this.page.getByLabel(`Quantity for ${product}`, { exact: true });
  }

  price(product: string): Locator {
    return this.row(product).getByTestId('product-price');
  }

  lineTotal(product: string): Locator {
    return this.row(product).getByTestId('line-price');
  }

  discountedPrice(product: string): Locator {
    return this.row(product).locator('#discount-price');
  }

  discountedLineTotal(product: string): Locator {
    return this.row(product).locator('#discount-total-price');
  }

  removeButton(product: string): Locator {
    return this.row(product).locator('a.btn-danger');
  }

  async setQuantity(product: string, value: string | number) {
    await this.quantity(product).fill(String(value));
    await this.quantity(product).press('Tab');
  }

  async remove(product: string) {
    await this.removeButton(product).click();
  }
}
