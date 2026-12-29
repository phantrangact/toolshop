# toolshop

Project Playwright + TypeScript để thực hành trên https://practicesoftwaretesting.com

## Lệnh

| Lệnh | Tác dụng |
| --- | --- |
| `npm test` | Chạy toàn bộ test |
| `npm run test:ui` | Mở UI Mode, xem từng bước |
| `npm run test:headed` | Chạy và hiện trình duyệt |
| `npm run report` | Mở báo cáo HTML |
| `npm run test:smoke` | Chạy nhanh các luồng chính |
| `npm run test:regression` | Bỏ qua các case đang nghi là lỗi của trang |
| `npm run test:suspected-bugs` | Chỉ chạy các case đang nghi là lỗi |
| `npm run typecheck` | Kiểm tra lỗi TypeScript |

## Cấu trúc

- `pages/`: Page Object, chứa locator và thao tác
- `fixtures/test.ts`: mở sẵn page object, giỏ hàng, vị trí, phiên đăng nhập cho test
- `data/test-data.ts`: dữ liệu test
- `utils/`: gọi API chuẩn bị dữ liệu, tạo mã 2FA, giữ phiên đăng nhập
- `tests/`: test case và assertion
- `playwright.config.ts`: cấu hình chung

## Bộ test P0

`tests/cart`, `tests/checkout` và `tests/account` được viết từ `testcases-p0-toolshop-v5.md`.
Tên test bắt đầu bằng mã case, nên chạy một case bằng: `npx playwright test -g TC-B-02`.

- Có 143 case. Chưa có 31 case [Local] (cần Docker) và TC-D-19 (cần tài khoản Google thật).
- Case gắn `@suspected-bug` fail vì trang chạy khác tài liệu. Không sửa assertion cho pass.
  Khi trang sửa lỗi hoặc tài liệu được chốt lại thì bỏ nhãn.
- Mỗi lượt chạy đầy đủ tạo tài khoản và đơn hàng giả trên trang demo công cộng.
- Phiên đăng nhập và mật khẩu ngẫu nhiên nằm trong `.auth/`, không đẩy lên Git.

## Bài tập gợi ý

1. Lọc sản phẩm theo danh mục "Hammer".
2. Sang trang 2 bằng phân trang.
3. Tìm từ khóa không tồn tại và kiểm tra thông báo.
4. Đăng nhập sai email/mật khẩu và kiểm tra lỗi.
5. Mở giỏ hàng, đổi số lượng, kiểm tra tổng tiền.
6. Gửi form Contact.
