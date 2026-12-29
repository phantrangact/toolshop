import type { Page } from '@playwright/test';
import { birthDate, emailOfLength, newUser, uniqueEmail, type NewUser } from '../../data/test-data';
import { expect, test } from '../../fixtures/test';
import type { RegisterField, RegisterPage } from '../../pages/register.page';

const LOGIN_URL = /\/auth\/login$/;
const REGISTER_URL = /\/auth\/register$/;
const VALID_PASSWORD_8 = 'Tq#7vZ2m';
const VALID_PASSWORD_9 = 'Tq#7vZ2mK';

async function expectRegistered(
  { register, page }: { register: RegisterPage; page: Page },
  user: NewUser,
): Promise<void> {
  await register.register(user);
  await expect(page).toHaveURL(LOGIN_URL);
}

test.describe('D. Đăng ký', () => {
  test('TC-D-01 form đăng ký đủ trường', async ({ register }) => {
    await register.goto();

    const fields: RegisterField[] = [
      'first-name', 'last-name', 'dob', 'street', 'postal_code', 'city', 'state', 'phone', 'email', 'password',
    ];
    for (const field of fields) {
      await expect(register.field(field)).toBeVisible();
    }
    await expect(register.field('country')).toHaveRole('combobox');
  });

  test('TC-D-02 đăng ký thành công', { tag: '@smoke' }, async ({ register, loginPage, page }) => {
    const user = newUser('TC-D-02');

    await register.register(user);
    await expect(page).toHaveURL(LOGIN_URL);
    await loginPage.login(user.email, user.password);

    await expect(page).toHaveURL(/\/account$/);
  });

  test('TC-D-04 danh sách yêu cầu mật khẩu', async ({ register }) => {
    await register.goto();
    await register.field('password').focus();

    for (const requirement of [
      /at least 8 characters/i,
      /uppercase and lowercase/i,
      /at least one number/i,
      /at least one special symbol/i,
    ]) {
      await expect(register.passwordRequirements.filter({ hasText: requirement }).last()).toBeVisible();
    }
  });

  test('TC-D-05 yêu cầu mật khẩu cập nhật theo từng phím', { tag: '@suspected-bug' }, async ({ register }) => {
    await register.goto();
    await register.field('password').focus();
    const requirementState = () => register.passwordRequirements.evaluateAll((items) => items.map((i) => i.outerHTML));
    const before = await requirementState();

    await register.field('password').pressSequentially('Tool#Shop2026');

    await expect(register.field('password')).toBeFocused();
    await expect.poll(requirementState, { message: 'các yêu cầu phải chuyển sang trạng thái đạt' }).not.toEqual(before);
  });

  test('TC-D-06 năm mức độ mạnh của mật khẩu', { tag: '@suspected-bug' }, async ({ register }) => {
    await register.goto();

    for (const { password, level, width } of [
      { password: 'aaaa', level: 'Weak', width: '20%' },
      { password: 'aaaA', level: 'Moderate', width: '40%' },
      { password: 'aaA1', level: 'Strong', width: '60%' },
      { password: 'aA1!', level: 'Very Strong', width: '80%' },
      { password: 'aA1!aaaa', level: 'Excellent', width: '100%' },
    ]) {
      await test.step(`${password} → ${level}`, async () => {
        await register.field('password').fill('');
        await register.field('password').pressSequentially(password);
        await register.field('password').blur();
        await expect.soft(register.strengthBar).toHaveAttribute('style', new RegExp(`width: ${width}`), { timeout: 3_000 });
        await expect.soft(register.activeStrengthLabels.last()).toHaveText(level, { timeout: 3_000 });
      });
    }
  });

  test('TC-D-07 mật khẩu đủ độ dài tối thiểu', async ({ register, page }) => {
    for (const password of [VALID_PASSWORD_8, VALID_PASSWORD_9]) {
      await test.step(`${password.length} ký tự`, () =>
        expectRegistered({ register, page }, newUser('TC-D-07', { password })));
    }
  });

  test('TC-D-08 email ở biên trên', async ({ register, page }) => {
    for (const length of [255, 256]) {
      await test.step(`${length} ký tự`, () =>
        expectRegistered({ register, page }, newUser('TC-D-08', { email: emailOfLength(length) })));
    }
  });

  test('TC-D-09 tên có dấu và ký tự hợp lệ', async ({ register, page, loginPage, account }) => {
    const user = newUser('TC-D-09', { firstName: 'Nguyễn', lastName: "O'Brien-Lê" });
    await expectRegistered({ register, page }, user);
    await loginPage.login(user.email, user.password);
    await expect(page).toHaveURL(/\/account$/);

    await account.gotoProfile();

    await expect(account.firstName).toHaveValue(user.firstName);
    await expect(account.lastName).toHaveValue(user.lastName);
  });

  test('TC-D-10 ngày nhuận hợp lệ', async ({ register, page }) => {
    await expectRegistered({ register, page }, newUser('TC-D-10', { dob: '2000-02-29' }));
  });

  const REQUIRED_FIELDS: { id: string; field: RegisterField; message: string }[] = [
    { id: 'TC-D-26', field: 'first-name', message: 'First name is required' },
    { id: 'TC-D-27', field: 'last-name', message: 'Last name is required' },
    { id: 'TC-D-29', field: 'street', message: 'Street is required' },
    { id: 'TC-D-30', field: 'city', message: 'City is required' },
    { id: 'TC-D-31', field: 'state', message: 'State is required' },
  ];

  for (const { id, field, message } of REQUIRED_FIELDS) {
    test(`${id} bỏ trống ${field}`, async ({ register, page }) => {
      await register.goto();
      await register.fill(newUser(id));

      await register.field(field).fill('');
      await register.submit();

      await expect(register.error(field)).toContainText(message);
      await expect(page).toHaveURL(REGISTER_URL);
    });
  }

  test('TC-D-32 chưa chọn country', async ({ register, page }) => {
    await register.goto();
    const user = newUser('TC-D-32');
    await register.field('postal_code').fill(user.address.postalCode);
    await register.field('house_number').fill(user.address.houseNumber);
    await register.fillDetails(user);

    await register.submit();

    await expect(register.error('country')).toContainText('Country is required');
    await expect(page).toHaveURL(REGISTER_URL);
  });

  const INVALID_VALUES: { id: string; field: RegisterField; cases: [value: string, message: string][] }[] = [
    {
      id: 'TC-D-28',
      field: 'dob',
      cases: [
        ['', 'Date of Birth is required'],
        ['20/08/1995', 'Please enter a valid date in YYYY-MM-DD format.'],
        ['2001-02-29', 'Please enter a valid date in YYYY-MM-DD format.'],
        ['1995-13-01', 'Please enter a valid date in YYYY-MM-DD format.'],
      ],
    },
    {
      id: 'TC-D-33',
      field: 'postal_code',
      cases: [
        ['', 'Postcode is required'],
        ['1000', 'Please enter a valid postal code for the selected country.'],
        ['ABCDE', 'Please enter a valid postal code for the selected country.'],
      ],
    },
    {
      id: 'TC-D-35',
      field: 'phone',
      cases: [
        ['', 'Phone is required.'],
        ['+84 912 345 678', 'Only numbers are allowed.'],
        ['0912-345-678', 'Only numbers are allowed.'],
        ['09123abc', 'Only numbers are allowed.'],
      ],
    },
    {
      id: 'TC-D-36',
      field: 'email',
      cases: [
        ['', 'Email is required'],
        ['nguyen.vana', 'Email format is invalid'],
        ['@example.com', 'Email format is invalid'],
        ['nguyen@@example.com', 'Email format is invalid'],
        ['nguyen vana@example.com', 'Email format is invalid'],
      ],
    },
    { id: 'TC-D-37', field: 'email', cases: [[emailOfLength(257), 'Email format is invalid']] },
  ];

  for (const { id, field, cases } of INVALID_VALUES) {
    test(`${id} ${field} không hợp lệ`, async ({ register, page }) => {
      await register.goto();
      await register.fill(newUser(id));

      for (const [value, message] of cases) {
        await test.step(`${field} "${value.slice(0, 40)}"`, async () => {
          await register.field(field).fill(value);
          await register.submit();
          await expect.soft(register.error(field)).toContainText(message);
          await expect(page).toHaveURL(REGISTER_URL);
        });
      }
    });
  }

  test('TC-D-34 postal code có chữ với nước dùng chữ', async ({ register, page }) => {
    const user = newUser('TC-D-34');
    user.address = { ...user.address, country: 'NL', postalCode: '1234AB' };

    await expectRegistered({ register, page }, user);
  });

  test('TC-D-38 mật khẩu thiếu từng điều kiện', async ({ register, page }) => {
    await register.goto();
    await register.fill(newUser('TC-D-38'));

    for (const password of ['', 'Tq#7vZ2', 'tool#shop2026', 'TOOL#SHOP2026', 'Tool#Shopping', 'ToolShop2026']) {
      await test.step(`mật khẩu "${password}"`, async () => {
        await register.field('password').fill(password);
        await register.submit();
        await expect.soft(register.error('password')).toContainText(/\S/);
        await expect(page).toHaveURL(REGISTER_URL);
      });
    }
  });

  test('TC-D-39 email đã đăng ký', { tag: '@suspected-bug' }, async ({ register, sharedUser }) => {
    await register.register(newUser('TC-D-39', { email: sharedUser.email }));

    await expect(register.formError).toContainText('Email is already in use.');
  });

  test('TC-D-40 email trùng nhưng khác chữ hoa', { tag: '@suspected-bug' }, async ({ register, sharedUser, page }) => {
    await register.register(newUser('TC-D-40', { email: sharedUser.email.toUpperCase() }));

    await expect(register.formError).toContainText('Email is already in use.');
    await expect(page).toHaveURL(REGISTER_URL);
  });

  test('TC-D-41 tuổi ở biên dưới', { tag: '@suspected-bug' }, async ({ register, page }) => {
    await test.step('đủ 18 tuổi vào ngày mai', async () => {
      await register.register(newUser('TC-D-41', { dob: birthDate(18, 1) }));
      await expect.soft(register.formError).toContainText('Customer must be 18 years old.');
    });

    for (const [label, dayOffset] of [['hôm nay', 0], ['hôm qua', -1]] as const) {
      await test.step(`đủ 18 tuổi vào ${label}`, async () => {
        await register.register(newUser('TC-D-41', { dob: birthDate(18, dayOffset) }));
        await expect.soft(page).toHaveURL(LOGIN_URL);
      });
    }
  });

  test('TC-D-42 tuổi vượt giới hạn trên', { tag: '@suspected-bug' }, async ({ register }) => {
    for (const dob of ['1950-01-01', '1940-01-01']) {
      await test.step(dob, async () => {
        await register.register(newUser('TC-D-42', { dob, email: uniqueEmail('TC-D-42') }));
        await expect.soft(register.formError).toContainText('Customer must be younger than 75 years old.');
      });
    }
  });
});
