import { expect, test as setup } from '@playwright/test';
import { newUser } from '../data/test-data';
import { LoginPage } from '../pages/login.page';
import { saveSharedUser, TOKEN_KEY } from '../utils/session';
import { ToolshopApi } from '../utils/toolshop-api';

setup('tạo tài khoản dùng chung và đăng nhập', async ({ page, request }) => {
  const user = newUser('shared');
  await new ToolshopApi(request).register(user);

  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(user.email, user.password);
  await expect(page).toHaveURL(/\/account$/);

  const token = await page.evaluate((key) => localStorage.getItem(key), TOKEN_KEY);
  expect(token).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/);
  saveSharedUser(user, token!);
});
