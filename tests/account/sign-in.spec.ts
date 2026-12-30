import type { Page } from '@playwright/test';
import { PRODUCTS, WRONG_PASSWORD, type NewUser } from '../../data/test-data';
import { expect, test } from '../../fixtures/test';
import type { LoginPage } from '../../pages/login.page';
import { HAS_GOOGLE_LOGIN } from '../../utils/environment';
import { totpCode } from '../../utils/totp';

const ACCOUNT_URL = /\/account$/;
const LOGIN_URL = /\/auth\/login$/;
const INVALID_CREDENTIALS = 'Invalid email or password';
const LOCKED = 'Account locked, too many failed attempts. Please contact the administrator.';

/** Đăng nhập và trả về mã trạng thái của API, để mỗi lần thử hoàn tất rồi mới thử tiếp. */
async function attemptLogin(page: Page, loginPage: LoginPage, email: string, password: string): Promise<number> {
  const response = page.waitForResponse(/\/users\/login$/);
  await loginPage.login(email, password);
  return (await response).status();
}

function collectLoginCalls(page: Page): string[] {
  const calls: string[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('/users/login')) calls.push(request.url());
  });
  return calls;
}

test.describe('D. Đăng nhập', () => {
  test('TC-D-11 form đăng nhập', async ({ loginPage }) => {
    await loginPage.goto();

    await expect(loginPage.emailInput).toBeVisible();
    await expect(loginPage.passwordInput).toBeVisible();
    if (HAS_GOOGLE_LOGIN) await expect(loginPage.googleButton).toBeVisible();
  });

  test('TC-D-12 khách hàng đăng nhập', async ({ loginPage, sharedUser, page }) => {
    await loginPage.goto();

    await loginPage.login(sharedUser.email, sharedUser.password);

    await expect(page).toHaveURL(ACCOUNT_URL);
  });

  test('TC-D-14 sai 2 lần rồi đúng thì bộ đếm về 0', async ({ loginPage, account, createUser, page }) => {
    const user = await createUser('TC-D-14');

    for (const round of [1, 2]) {
      await test.step(`vòng ${round}`, async () => {
        await loginPage.goto();
        for (let attempt = 0; attempt < 2; attempt++) {
          expect(await attemptLogin(page, loginPage, user.email, WRONG_PASSWORD)).toBe(401);
        }
        await loginPage.login(user.email, user.password);
        await expect(page).toHaveURL(ACCOUNT_URL);
        await account.signOut();
        await expect(page).toHaveURL(LOGIN_URL);
      });
    }
  });

  test('TC-D-48 sai mật khẩu', async ({ loginPage, createUser, page }) => {
    const user = await createUser('TC-D-48');
    await loginPage.goto();

    await loginPage.login(user.email, WRONG_PASSWORD);

    await expect(loginPage.loginError).toContainText(INVALID_CREDENTIALS);
    await expect(page).toHaveURL(LOGIN_URL);
  });

  test('TC-D-49 email không tồn tại', async ({ loginPage, page }) => {
    await loginPage.goto();

    await loginPage.login('khong.tontai@example.com', WRONG_PASSWORD);

    await expect(loginPage.loginError).toContainText(INVALID_CREDENTIALS);
    await expect(page).toHaveURL(LOGIN_URL);
  });

  test('TC-D-50 email đăng nhập không hợp lệ', async ({ loginPage, page }) => {
    const calls = collectLoginCalls(page);
    await loginPage.goto();

    await loginPage.login('', WRONG_PASSWORD);
    await expect(loginPage.emailError).toContainText('Email is required');
    await loginPage.login('nguyen.vana', WRONG_PASSWORD);
    await expect(loginPage.emailError).toContainText('Email format is invalid');

    expect(calls).toEqual([]);
  });

  test('TC-D-51 bỏ trống mật khẩu', async ({ loginPage, page }) => {
    const calls = collectLoginCalls(page);
    await loginPage.goto();

    await loginPage.login('nguyen.vana@example.com', '');

    await expect(loginPage.passwordError).toContainText('Password is required');
    expect(calls).toEqual([]);
  });

  test('TC-D-53 khoá sau 3 lần sai liên tiếp', async ({ loginPage, createUser, page }) => {
    const user = await createUser('TC-D-53');
    await loginPage.goto();

    for (const attempt of [1, 2, 3]) {
      await test.step(`sai lần ${attempt}`, async () => {
        expect(await attemptLogin(page, loginPage, user.email, WRONG_PASSWORD)).toBe(401);
        await expect(loginPage.loginError).toContainText(INVALID_CREDENTIALS);
      });
    }

    expect(await attemptLogin(page, loginPage, user.email, user.password)).toBe(423);
    await expect(loginPage.loginError).toContainText(LOCKED);
  });

  test('TC-D-54 tài khoản khoá không đăng nhập được trong checkout', async ({
    loginPage, createUser, page, goToSignInStep, checkout,
  }) => {
    const user = await createUser('TC-D-54');
    await loginPage.goto();
    for (let attempt = 0; attempt < 3; attempt++) {
      await attemptLogin(page, loginPage, user.email, WRONG_PASSWORD);
    }

    await goToSignInStep([[PRODUCTS.pliers, 1]]);
    await checkout.login(user.email, user.password);

    await expect(checkout.loginError).toContainText(LOCKED);
    await expect(checkout.address.street).toBeHidden();
  });
});

test.describe('D. Đăng nhập với Google', () => {
  test.skip(!HAS_GOOGLE_LOGIN, 'Bản Docker không có nút đăng nhập Google');

  test('TC-D-18 mở cửa sổ đăng nhập Google rộng 500, cao 400', { tag: '@suspected-bug' }, async ({ loginPage, page }) => {
    await page.addInitScript(() => {
      const open = window.open.bind(window);
      window.open = (url, target, features) => {
        sessionStorage.setItem('e2e_popup_features', features ?? '');
        return open(url, target, features);
      };
    });
    await loginPage.goto();
    const popupOpened = page.waitForEvent('popup');

    await loginPage.googleButton.click();

    const popup = await popupOpened;
    await expect(popup).toHaveURL(/google/);
    const features = await page.evaluate(() => sessionStorage.getItem('e2e_popup_features'));
    expect.soft(features).toContain("width=500");
    expect.soft(features).toContain("height=400");
  });

  test('TC-D-59 đóng cửa sổ Google giữa chừng', async ({ loginPage, page }) => {
    await loginPage.goto();
    const popupOpened = page.waitForEvent('popup');
    await loginPage.googleButton.click();

    await (await popupOpened).close();

    await expect(page).toHaveURL(LOGIN_URL);
    await loginPage.emailInput.fill('nguyen.vana@example.com');
    await expect(loginPage.emailInput).toHaveValue('nguyen.vana@example.com');
    await expect(loginPage.loginButton).toBeEnabled();
    await expect(page.getByTestId('nav-sign-in')).toBeVisible();
  });
});

test.describe('D. Đăng nhập có 2FA', () => {
  let user: NewUser;
  let secret: string;

  test.beforeEach(async ({ createUser, api, loginPage }, testInfo) => {
    user = await createUser(testInfo.title.slice(0, 7));
    secret = await api.enableTotp(user);
    await loginPage.goto();
    await loginPage.login(user.email, user.password);
  });

  test('TC-D-16 yêu cầu mã 2FA', async ({ loginPage, page }) => {
    await expect(loginPage.totpInput).toBeVisible();
    await expect(page).toHaveURL(LOGIN_URL);
    await expect(page.getByTestId('nav-sign-in')).toBeVisible();
  });

  test('TC-D-17 mã 2FA đúng', async ({ loginPage, page }) => {
    await loginPage.submitTotp(totpCode(secret));

    await expect(page).toHaveURL(ACCOUNT_URL);
  });

  test('TC-D-56 mã 2FA sai', async ({ loginPage, page }) => {
    await loginPage.submitTotp('000000');

    await expect(loginPage.loginError).toContainText('Invalid TOTP');
    await expect(page).toHaveURL(LOGIN_URL);
  });

  test('TC-D-57 mã 2FA sai độ dài hoặc hết hạn', async ({ loginPage, page }) => {
    const expiredCode = totpCode(secret, Date.now() - 150_000);

    for (const [label, code] of [
      ['rỗng', ''],
      ['5 số', '12345'],
      ['7 số', '1234567'],
      ['hết hạn', expiredCode],
    ]) {
      await test.step(label, async () => {
        await loginPage.submitTotp(code);
        await expect.soft(loginPage.loginError).toContainText(/\S/);
        await expect(page).toHaveURL(LOGIN_URL);
      });
    }
  });
});
