# toolshop

Project Playwright + TypeScript để thực hành trên https://practicesoftwaretesting.com

## Lệnh

| Lệnh | Tác dụng |
| --- | --- |
| `npm test` | Chạy toàn bộ test |
| `npm run test:ui` | Mở UI Mode, xem từng bước |
| `npm run test:headed` | Chạy và hiện trình duyệt |
| `npm run report` | Mở báo cáo HTML |
| `npm run typecheck` | Kiểm tra lỗi TypeScript |

## Cấu trúc

- `pages/`: Page Object, chứa locator và thao tác
- `tests/`: test case và assertion
- `playwright.config.ts`: cấu hình chung

## Bài tập gợi ý

1. Lọc sản phẩm theo danh mục "Hammer".
2. Sang trang 2 bằng phân trang.
3. Tìm từ khóa không tồn tại và kiểm tra thông báo.
4. Đăng nhập sai email/mật khẩu và kiểm tra lỗi.
5. Mở giỏ hàng, đổi số lượng, kiểm tra tổng tiền.
6. Gửi form Contact.
