import type { Locator, Page } from '@playwright/test';

export class ProductPage {
  readonly name: Locator;
  readonly quantityInput: Locator;
  readonly addToCartButton: Locator;
  readonly cartQuantity: Locator;

  constructor(page: Page) {
    this.name = page.getByRole('heading', { level: 1 });
    this.quantityInput = page.getByTestId('quantity');
    this.addToCartButton = page.getByTestId('add-to-cart');
    this.cartQuantity = page.getByTestId('cart-quantity');
  }

  async addToCart(quantity = 1) {
    await this.quantityInput.fill(String(quantity));
    await this.addToCartButton.click();
  }
}
