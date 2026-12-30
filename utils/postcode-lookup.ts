import type { Page, Request } from '@playwright/test';

const LOOKUP_URL = /\/postcode-lookup/;

/** Trang chờ 300ms sau mỗi ô (debounce) mới tra cứu, nên quá mốc này mới chắc không còn lượt nào nữa. */
const SETTLE_MS = 400;

/**
 * Trang tự tra cứu địa chỉ rồi ghi đè Street, City, State. Phải chờ tra cứu xong mới nhập
 * các ô này, nếu không dữ liệu test bị thay bằng kết quả tra cứu.
 */
export class PostcodeLookup {
  private readonly requests = new Set<Request>();

  constructor(private readonly page: Page) {
    page.on('request', (request) => {
      if (LOOKUP_URL.test(request.url())) this.requests.add(request);
    });
  }

  async waitAfter(action: () => Promise<void>): Promise<void> {
    this.requests.clear();
    const firstResponse = this.page.waitForResponse(LOOKUP_URL);
    await action();
    await firstResponse;
    // Mỗi ô có thể gây ra một lượt tra cứu riêng; lượt đến sau sẽ ghi đè dữ liệu test vừa nhập.
    let settled: number;
    do {
      settled = this.requests.size;
      await Promise.all([...this.requests].map(async (request) => (await request.response())?.finished()));
      await this.page.waitForTimeout(SETTLE_MS);
    } while (this.requests.size > settled);
    await this.page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
  }
}
