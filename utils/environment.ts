const DEMO_URL = 'https://practicesoftwaretesting.com';

/** CI đặt BASE_URL để chạy vào bản Docker; không đặt thì dùng trang demo. */
export const BASE_URL = process.env.BASE_URL ?? DEMO_URL;

/** Toolshop chỉ hiện nút đăng nhập Google ở bản production, bản Docker không có. */
export const HAS_GOOGLE_LOGIN = new URL(BASE_URL).origin === DEMO_URL;
