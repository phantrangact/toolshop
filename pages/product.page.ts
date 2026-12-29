import type { Locator, Page } from '@playwright/test';

export class ProductPage {
  readonly name: Locator;
  readonly quantityInput: Locator;
  readonly addToCartButton: Locator;
  readonly cartQuantity: Locator;
  readonly originalPrice: Locator;
  readonly discountedPrice: Locator;
  readonly rentalDuration: Locator;
  readonly rentalSlider: Locator;
  readonly toasts: Locator;

  constructor(private readonly page: Page) {
    this.name = page.getByRole('heading', { level: 1 });
    this.quantityInput = page.getByTestId('quantity');
    this.addToCartButton = page.getByTestId('add-to-cart');
    this.cartQuantity = page.getByTestId('cart-quantity');
    this.originalPrice = page.getByTestId('unit-price');
    this.discountedPrice = page.getByTestId('offer-price');
    this.rentalDuration = page.locator('#duration');
    this.rentalSlider = page.locator('app-detail').getByRole('slider');
    this.toasts = page.locator('#toast-container');
  }

  async goto(productId: string) {
    await this.page.goto(`/product/${productId}`);
    await this.addToCartButton.waitFor();
  }

  async addToCart(quantity = 1) {
    await this.quantityInput.fill(String(quantity));
    await this.addToCartButton.click();
  }

  async rent(hours = 1) {
    await this.rentalSlider.focus();
    for (let hour = 1; hour < hours; hour++) {
      await this.rentalSlider.press('ArrowRight');
    }
    await this.addToCartButton.click();
  }
}
