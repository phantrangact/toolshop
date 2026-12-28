import type { Locator, Page } from '@playwright/test';

export class HomePage {
  readonly searchInput: Locator;
  readonly searchButton: Locator;
  readonly sortSelect: Locator;
  readonly productNames: Locator;
  readonly productPrices: Locator;

  constructor(private readonly page: Page) {
    this.searchInput = page.getByTestId('search-query');
    this.searchButton = page.getByTestId('search-submit');
    this.sortSelect = page.getByTestId('sort');
    this.productNames = page.getByTestId('product-name');
    this.productPrices = page.getByTestId('product-price');
  }

  async goto() {
    await this.page.goto('/');
  }

  async search(keyword: string) {
    await this.searchInput.fill(keyword);
    await this.searchButton.click();
  }

  async sortBy(label: string) {
    await this.sortSelect.selectOption({ label });
  }

  async openProduct(name: string) {
    await this.productNames.getByText(name, { exact: true }).click();
  }

  async getPrices(): Promise<number[]> {
    const texts = await this.productPrices.allInnerTexts();
    return texts.map((text) => Number(text.replace('$', '')));
  }
}
