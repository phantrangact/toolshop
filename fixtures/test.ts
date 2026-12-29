import { test as base, type Page } from '@playwright/test';
import { ACCEPTED_LOOKUP, ADDR_1, GUEST, LOCATIONS, newUser, type NewUser } from '../data/test-data';
import { AccountPage } from '../pages/account.page';
import { CartPage } from '../pages/cart.page';
import { CheckoutPage } from '../pages/checkout.page';
import { ForgotPasswordPage } from '../pages/forgot-password.page';
import { InvoicesPage } from '../pages/invoices.page';
import { LoginPage } from '../pages/login.page';
import { ProductPage } from '../pages/product.page';
import { RegisterPage } from '../pages/register.page';
import { readSharedUser, sharedStorageState, TOKEN_KEY } from '../utils/session';
import { ToolshopApi } from '../utils/toolshop-api';

export { expect } from '@playwright/test';

type LocationName = keyof typeof LOCATIONS;
type CartItem = [name: string, quantity: number];

interface Options {
  /** Bật để test bắt đầu ở trạng thái đã đăng nhập bằng tài khoản dùng chung. */
  signedIn: boolean;
}

interface Fixtures {
  api: ToolshopApi;
  product: ProductPage;
  cart: CartPage;
  checkout: CheckoutPage;
  loginPage: LoginPage;
  forgotPassword: ForgotPasswordPage;
  register: RegisterPage;
  account: AccountPage;
  invoices: InvoicesPage;
  sharedUser: NewUser;
  createUser: (testId: string, overrides?: Partial<NewUser>) => Promise<NewUser>;
  signInAs: (user: NewUser) => Promise<void>;
  /** Giả lập vị trí trình duyệt. Gọi trước khi tạo giỏ. */
  setLocation: (name: LocationName) => Promise<void>;
  openProduct: (name: string) => Promise<void>;
  addToCart: (name: string, quantity?: number) => Promise<void>;
  addRentalToCart: (name: string, hours?: number) => Promise<void>;
  /** Tạo sẵn giỏ hàng qua API rồi mở `/checkout`. */
  openCartWith: (items: CartItem[], location?: LocationName) => Promise<string>;
  goToSignInStep: (items: CartItem[]) => Promise<void>;
  goToAddressAsGuest: () => Promise<void>;
  goToPaymentAsGuest: () => Promise<void>;
  goToPaymentAsUser: (items: CartItem[]) => Promise<void>;
}

/** Giỏ hàng nằm trong sessionStorage; chỉ gán một lần để không ghi đè sau khi đặt hàng. */
export async function attachCart(page: Page, cartId: string, quantity: number): Promise<void> {
  await page.addInitScript(
    ([id, count]) => {
      if (sessionStorage.getItem('e2e_cart_attached')) return;
      sessionStorage.setItem('e2e_cart_attached', 'true');
      sessionStorage.setItem('cart_id', id);
      sessionStorage.setItem('cart_quantity', count);
    },
    [cartId, String(quantity)],
  );
}

export const test = base.extend<Options & Fixtures>({
  signedIn: [false, { option: true }],

  storageState: async ({ signedIn, playwright, baseURL }, use) => {
    if (!signedIn) {
      await use(undefined);
      return;
    }
    const request = await playwright.request.newContext();
    const state = await sharedStorageState(request, new URL(baseURL!).origin);
    await request.dispose();
    await use(state);
  },

  api: async ({ playwright }, use) => {
    const request = await playwright.request.newContext();
    await use(new ToolshopApi(request));
    await request.dispose();
  },

  product: async ({ page }, use) => use(new ProductPage(page)),
  cart: async ({ page }, use) => use(new CartPage(page)),
  checkout: async ({ page }, use) => use(new CheckoutPage(page)),
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  forgotPassword: async ({ page }, use) => use(new ForgotPasswordPage(page)),
  register: async ({ page }, use) => use(new RegisterPage(page)),
  account: async ({ page }, use) => use(new AccountPage(page)),
  invoices: async ({ page }, use) => use(new InvoicesPage(page)),
  sharedUser: async ({}, use) => use(readSharedUser()),

  createUser: async ({ api }, use) => {
    await use(async (testId, overrides) => {
      const user = newUser(testId, overrides);
      await api.register(user);
      return user;
    });
  },

  signInAs: async ({ page, api }, use) => {
    await use(async (user) => {
      const token = await api.login(user.email, user.password);
      await page.addInitScript(
        ([key, value]) => {
          if (sessionStorage.getItem('e2e_signed_in')) return;
          sessionStorage.setItem('e2e_signed_in', 'true');
          localStorage.setItem(key, value);
        },
        [TOKEN_KEY, token],
      );
    });
  },

  setLocation: async ({ page, context }, use) => {
    await use(async (name) => {
      await context.grantPermissions(['geolocation']);
      await context.setGeolocation(LOCATIONS[name]);
      await page.addInitScript(() => {
        localStorage.setItem('RETRIEVE_GEOLOCATION', 'true');
        if (localStorage.getItem('GEO_LOCATION')) sessionStorage.setItem('e2e_location_ready', 'true');
      });
      await page.goto('/');
      await page.waitForFunction(() => sessionStorage.getItem('e2e_location_ready'));
      await page.waitForLoadState();
    });
  },

  openProduct: async ({ api, product }, use) => {
    await use(async (name) => product.goto(await api.findProductId(name)));
  },

  addToCart: async ({ page, openProduct, product }, use) => {
    await use(async (name, quantity = 1) => {
      await openProduct(name);
      const added = page.waitForResponse((r) => /\/carts\/\w+$/.test(r.url()) && r.request().method() === 'POST');
      await product.addToCart(quantity);
      await added;
    });
  },

  addRentalToCart: async ({ page, openProduct, product }, use) => {
    await use(async (name, hours = 1) => {
      await openProduct(name);
      const added = page.waitForResponse((r) => /\/carts\/\w+$/.test(r.url()) && r.request().method() === 'POST');
      await product.rent(hours);
      await added;
    });
  },

  openCartWith: async ({ page, api, cart }, use) => {
    await use(async (items, location) => {
      const id = await api.createCart(
        items.map(([name, quantity]) => ({ name, quantity })),
        location && LOCATIONS[location],
      );
      await attachCart(page, id, items.reduce((sum, [, quantity]) => sum + quantity, 0));
      await cart.goto();
      await cart.proceedButton.waitFor();
      return id;
    });
  },

  goToSignInStep: async ({ openCartWith, cart }, use) => {
    await use(async (items) => {
      await openCartWith(items);
      await cart.proceedButton.click();
    });
  },

  goToAddressAsGuest: async ({ goToSignInStep, checkout }, use) => {
    await use(async () => {
      await goToSignInStep([['Pliers', 1]]);
      await checkout.guestTab.click();
      await checkout.submitGuest(GUEST);
      await checkout.proceedAsGuestButton.click();
      await checkout.address.street.waitFor();
    });
  },

  goToPaymentAsGuest: async ({ goToAddressAsGuest, checkout }, use) => {
    await use(async () => {
      await goToAddressAsGuest();
      await checkout.fillAddress(ADDR_1);
      await checkout.proceedToPaymentButton.click();
    });
  },

  goToPaymentAsUser: async ({ goToSignInStep, checkout }, use) => {
    await use(async (items) => {
      await goToSignInStep(items);
      await checkout.proceedAsUser();
      await checkout.lookUpAddress(ACCEPTED_LOOKUP);
      await checkout.proceedToPaymentButton.click();
    });
  },
});
