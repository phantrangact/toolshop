import jsQR from 'jsqr';
import type { NewUser } from '../../data/test-data';
import { expect, test } from '../../fixtures/test';
import { totpCode } from '../../utils/totp';

const ENABLED = 'TOTP verified and enabled successfully.';
const SECRET = /^[A-Z2-7]{16,}$/;

test.describe('D. Cài đặt 2FA', () => {
  let user: NewUser;

  test.beforeEach(async ({ createUser, signInAs, account }, testInfo) => {
    user = await createUser(testInfo.title.slice(0, 7));
    await signInAs(user);
    await account.gotoProfile();
    await expect(account.totpSecret).toHaveText(SECRET);
  });

  test('TC-D-23 khu vực cài đặt 2FA', async ({ account }) => {
    await expect(account.totpHeading).toBeVisible();
    await expect(account.totpQrCode).toBeVisible();
    await expect(account.totpSecret).toBeVisible();
  });

  test('TC-D-24 bật 2FA bằng mã QR', async ({ account, loginPage, page }) => {
    const { data, width, height } = await account.readQrPixels();
    const qrContent = jsQR(Uint8ClampedArray.from(data), width, height)?.data;
    expect(qrContent).toContain('otpauth://totp/');
    const secret = new URL(qrContent!).searchParams.get('secret')!;

    await account.verifyTotp(totpCode(secret));
    await expect(account.totpSuccess).toContainText(ENABLED);

    await account.signOut();
    await expect(page).toHaveURL(/\/auth\/login$/);
    await loginPage.login(user.email, user.password);
    await expect(loginPage.totpInput).toBeVisible();
  });

  test('TC-D-25 bật 2FA bằng khoá nhập tay', async ({ account }) => {
    const secret = await account.totpSecret.innerText();

    await account.verifyTotp(totpCode(secret));

    await expect(account.totpSuccess).toContainText(ENABLED);
  });

  test('TC-D-64 mã sai khi bật 2FA', async ({ account, loginPage, page }) => {
    for (const code of ['000000', '12345', '']) {
      await test.step(`mã "${code}"`, async () => {
        await account.gotoProfile();
        await expect(account.totpSecret).toHaveText(SECRET);
        await account.verifyTotp(code);
        await expect.soft(account.totpError).toContainText(/\S/);
        await expect(account.totpSuccess).toBeHidden();
      });
    }

    await account.signOut();
    await expect(page).toHaveURL(/\/auth\/login$/);
    await loginPage.login(user.email, user.password);
    await expect(page).toHaveURL(/\/account$/);
  });
});
