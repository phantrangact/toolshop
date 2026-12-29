import { GUEST, PRODUCTS, WRONG_PASSWORD } from '../../data/test-data';
import { expect, test } from '../../fixtures/test';
import { totpCode } from '../../utils/totp';

const PLIERS_CART: [string, number][] = [[PRODUCTS.pliers, 1]];

test.describe('C. Bước đăng nhập trong checkout', () => {
  test('TC-C-01 khách thấy form đăng nhập', async ({ goToSignInStep, checkout }) => {
    await goToSignInStep(PLIERS_CART);

    await expect(checkout.emailInput).toBeVisible();
    await expect(checkout.passwordInput).toBeVisible();
    await expect(checkout.loginButton).toBeVisible();
  });

  test('TC-C-02 đăng nhập trong checkout', async ({ goToSignInStep, checkout, sharedUser, product }) => {
    await goToSignInStep(PLIERS_CART);

    await checkout.login(sharedUser.email, sharedUser.password);
    await checkout.proceedAsUserButton.click();

    await expect(checkout.address.street).toBeVisible();
    await expect(product.cartQuantity).toHaveText('1');
  });

  test('TC-C-03 đăng nhập trong checkout có 2FA', async ({ goToSignInStep, checkout, createUser, api }) => {
    const user = await createUser('TC-C-03');
    const secret = await api.enableTotp(user);
    await goToSignInStep(PLIERS_CART);

    await checkout.login(user.email, user.password);
    await expect(checkout.totpInput).toBeVisible();
    await checkout.submitTotp(totpCode(secret));
    await checkout.proceedAsUserButton.click();

    await expect(checkout.address.street).toBeVisible();
  });

  test('TC-C-05 khách tiếp tục không cần tài khoản', async ({ goToSignInStep, checkout }) => {
    await goToSignInStep(PLIERS_CART);

    await checkout.guestTab.click();
    await checkout.submitGuest(GUEST);
    await expect(checkout.signInStep).toContainText(`${GUEST.firstName} ${GUEST.lastName}`);
    await expect(checkout.signInStep).toContainText(GUEST.email);
    await checkout.proceedAsGuestButton.click();

    await expect(checkout.address.street).toBeVisible();
    for (const field of Object.values(checkout.address)) {
      await expect(field).toHaveValue('');
    }
  });

  test('TC-C-26 sai mật khẩu trong checkout', async ({ goToSignInStep, checkout, createUser, product }) => {
    const user = await createUser('TC-C-26');
    await goToSignInStep(PLIERS_CART);

    await checkout.login(user.email, WRONG_PASSWORD);

    await expect(checkout.loginError).toContainText('Invalid email or password');
    await expect(checkout.address.street).toBeHidden();
    await expect(product.cartQuantity).toHaveText('1');
  });

  test('TC-C-27 mã 2FA sai trong checkout', async ({ goToSignInStep, checkout, createUser, api }) => {
    const user = await createUser('TC-C-27');
    await api.enableTotp(user);
    await goToSignInStep(PLIERS_CART);
    await checkout.login(user.email, user.password);

    for (const code of ['000000', '']) {
      await test.step(`mã "${code}"`, async () => {
        await checkout.submitTotp(code);
        await expect.soft(checkout.loginError).toContainText(/\S/);
        await expect(checkout.proceedAsUserButton).toBeHidden();
        await expect(checkout.address.street).toBeHidden();
      });
    }
  });

  test('TC-C-28 email khách không hợp lệ', async ({ goToSignInStep, checkout }) => {
    await goToSignInStep(PLIERS_CART);
    await checkout.guestTab.click();

    for (const [email, message] of [
      ['', 'Email is required'],
      ['tran.thib', 'Email format is invalid'],
      ['tran@@example.com', 'Email format is invalid'],
    ]) {
      await test.step(`email "${email}"`, async () => {
        await checkout.submitGuest({ ...GUEST, email });
        await expect.soft(checkout.guestEmailError).toContainText(message);
        await expect(checkout.proceedAsGuestButton).toBeHidden();
      });
    }
  });

  for (const { id, field, label, short } of [
    { id: 'TC-C-29', field: 'firstName', label: 'First name', short: 'T' },
    { id: 'TC-C-30', field: 'lastName', label: 'Last name', short: 'B' },
  ] as const) {
    test(`${id} ${label} khách không hợp lệ`, { tag: '@suspected-bug' }, async ({ goToSignInStep, checkout }) => {
      const error = field === 'firstName' ? checkout.guestFirstNameError : checkout.guestLastNameError;
      await goToSignInStep(PLIERS_CART);
      await checkout.guestTab.click();

      for (const value of ['', short]) {
        await test.step(`${label} "${value}"`, async () => {
          await checkout.submitGuest({ ...GUEST, [field]: value });
          await expect.soft(error).toContainText(/\S/);
          await expect(checkout.proceedAsGuestButton).toBeHidden();
        });
      }
    });
  }
});

test.describe('C. Đã đăng nhập trước khi vào checkout', () => {
  test.use({ signedIn: true });

  test('TC-C-04 đã đăng nhập từ trước', { tag: '@suspected-bug' }, async ({ goToSignInStep, checkout }) => {
    await goToSignInStep(PLIERS_CART);

    await expect(checkout.proceedAsUserButton).toBeVisible();
    await expect.soft(checkout.signInStep).toContainText('You are already signed in as Nguyen Van A');
    await checkout.proceedAsUserButton.click();

    await expect(checkout.address.street).toBeVisible();
  });
});
