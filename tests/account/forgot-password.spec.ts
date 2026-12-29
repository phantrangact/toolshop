import { expect, test } from '../../fixtures/test';

test.describe('D. Quên mật khẩu', () => {
  test('TC-D-20 mở form quên mật khẩu', async ({ loginPage, forgotPassword }) => {
    await loginPage.goto();

    await loginPage.forgotPasswordLink.click();

    await expect(forgotPassword.form).toBeVisible();
    await expect(forgotPassword.emailInput).toBeVisible();
  });

  test('TC-D-60 email sai định dạng', { tag: '@suspected-bug' }, async ({ forgotPassword, page }) => {
    const calls: string[] = [];
    page.on('request', (request) => {
      if (request.url().includes('/users/forgot-password')) calls.push(request.url());
    });
    await forgotPassword.goto();

    for (const email of ['', 'nguyen.vana', 'nguyen@@example.com']) {
      await test.step(`email "${email}"`, async () => {
        await forgotPassword.submit(email);
        await expect.soft(forgotPassword.emailError).toContainText(/\S/);
      });
    }
    expect(calls).toEqual([]);
  });

  test('TC-D-61 email chưa đăng ký', async ({ forgotPassword }) => {
    await forgotPassword.goto();

    await forgotPassword.submit('khong.tontai@example.com');

    await expect(forgotPassword.errorMessage.filter({ hasText: /\S/ }).first()).toBeVisible();
  });
});
