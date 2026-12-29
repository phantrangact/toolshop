import { randomBytes } from 'node:crypto';

export interface Address {
  country: string;
  postalCode: string;
  houseNumber: string;
  street: string;
  city: string;
  state: string;
}

export interface NewUser {
  firstName: string;
  lastName: string;
  dob: string;
  phone: string;
  email: string;
  password: string;
  address: Address;
}

export const ADDR_1: Address = {
  country: 'US',
  postalCode: '10001',
  houseNumber: '42',
  street: 'Broadway 42',
  city: 'New York',
  state: 'New York',
};

/**
 * API đặt hàng từ chối địa chỉ thật như New York, chỉ nhận thành phố do trang tự tra cứu.
 * Các case không kiểm tra địa chỉ dùng dữ liệu này để đi được tới bước đặt hàng.
 */
export const ACCEPTED_LOOKUP = { country: 'US', postalCode: '10001', houseNumber: '42' };

export const PRODUCTS = {
  combinationPliers: 'Combination Pliers',
  pliers: 'Pliers',
  boltCutters: 'Bolt Cutters',
  workbench: 'Workbench with Drawers',
  woodSaw: 'Wood Saw',
  excavator: 'Excavator',
  bulldozer: 'Bulldozer',
} as const;

export const LOCATIONS = {
  newYork: { latitude: 40.7128, longitude: -74.006 },
  mumbai: { latitude: 19.076, longitude: 72.8777 },
  tokyo: { latitude: 35.6762, longitude: 139.6503 },
  amsterdam: { latitude: 52.3676, longitude: 4.9041 },
  london: { latitude: 51.5074, longitude: -0.1278 },
  hanoi: { latitude: 21.0285, longitude: 105.8542 },
} as const;

export const GUEST = { email: 'tran.thib@example.com', firstName: 'Thi B', lastName: 'Tran' };

export const WRONG_PASSWORD = 'Sai#MatKhau1';

/** Email nhìn vào là biết test nào đã tạo, ví dụ auto_tcd02_1798532014130_a3f2@example.com */
export function uniqueEmail(testId: string): string {
  const tag = testId.toLowerCase().replace(/[^a-z0-9]/g, '');
  return `auto_${tag}_${Date.now()}_${randomBytes(2).toString('hex')}@example.com`;
}

export function randomPassword(): string {
  return `Aa1!${randomBytes(8).toString('hex')}`;
}

export function newUser(testId: string, overrides: Partial<NewUser> = {}): NewUser {
  return {
    firstName: 'Nguyen',
    lastName: 'Van A',
    dob: '1995-08-20',
    phone: '0912345678',
    email: uniqueEmail(testId),
    password: randomPassword(),
    address: ADDR_1,
    ...overrides,
  };
}

/** Email đúng số ký tự yêu cầu, phần trước @ dài 64 và mỗi nhãn tên miền không quá 63. */
export function emailOfLength(length: number): string {
  const local = `auto${Date.now()}${randomBytes(4).toString('hex')}`.padEnd(64, 'a');
  let domainLeft = length - local.length - 1 - '.com'.length;
  const labels: string[] = [];
  while (domainLeft > 63) {
    labels.push('d'.repeat(61));
    domainLeft -= 62;
  }
  labels.push('d'.repeat(domainLeft));
  return `${local}@${labels.join('.')}.com`;
}

/** Tháng/năm dạng MM/YYYY, lệch so với tháng hiện tại. */
export function monthYear(offset: number): string {
  const now = new Date();
  const date = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  return `${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
}

/** Ngày sinh YYYY-MM-DD của người tròn `years` tuổi sau `dayOffset` ngày nữa. */
export function birthDate(years: number, dayOffset: number): string {
  const now = new Date();
  const date = new Date(Date.UTC(now.getFullYear() - years, now.getMonth(), now.getDate() + dayOffset));
  return date.toISOString().slice(0, 10);
}
