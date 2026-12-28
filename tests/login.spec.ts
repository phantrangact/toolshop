import { expect, test } from '@playwright/test';
import { LoginPage } from '../pages/login.page';

test('1. Login với form trống hiển thị lỗi bắt buộc', async ({ page }) => {
  const loginPage = new LoginPage(page);

  await loginPage.goto();
  await loginPage.login('', '');

  await expect(loginPage.emailError).toContainText('Email is required');
  await expect(loginPage.passwordError).toContainText('Password is required');

});

test.skip('2. Login với email sai, pass sai', async ({ page }) => {
  const loginPage = new LoginPage(page);

  await loginPage.goto();
  await loginPage.login('chang@gmail.com', 'chang');
  await expect(loginPage.helpblock).toContainText('Invalid email or password');

}
);

test('3. Login với email đúng, pass sai', async ({ page }) => {
  const loginPage = new LoginPage(page);

  await loginPage.goto();
  await loginPage.login('chang@gmail.com', 'chang');
  await expect(loginPage.helpblock).toContainText('Invalid email or password');

}
);

test('4. Login với email sai, pass đúng', async ({ page }) => {
  const loginPage = new LoginPage(page);

  await loginPage.goto();
  await loginPage.login('chang@gmail.com', 'chang');
  await expect(loginPage.helpblock).toContainText('Invalid email or password');

}
);