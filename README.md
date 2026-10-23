# Typing Detector

Tiện ích mở rộng Chrome (Manifest V3) cho biết **ai đang soạn tin nhắn cho bạn** trên Facebook theo thời gian thực, ghi lại lịch sử, và có thể tự gửi ngược tín hiệu "đang gõ..." cho đối phương.

Tác giả: [havaem](https://github.com/havaem) · Phiên bản `1.2.3`

## Tính năng

- Phát hiện trạng thái đang gõ trong chat 1-1 trên `facebook.com`.
- Lưu tối đa 200 lần gõ gần nhất vào `chrome.storage.local`, có tìm kiếm và xóa.
- Tự động phản hồi "đang gõ" khi đối phương gõ, dừng khi họ dừng (hoặc sau 5 giây không còn tín hiệu).
- Giao diện Tiếng Việt / English.

Chưa hỗ trợ chat nhóm.

## Cài đặt

1. Mở `chrome://extensions` và bật **Developer mode**.
2. Chọn **Load unpacked** rồi trỏ tới thư mục repo này.
3. Đăng nhập [facebook.com](https://www.facebook.com) và mở popup của extension.

## Cấu trúc

| File | Vai trò |
|---|---|
| `injected.js` | Chạy trong trang (MAIN world): hook WebSocket/Worker, phát hiện typing, gửi tín hiệu phản hồi |
| `content.js` | Cầu nối giữa trang và background, đồng bộ cài đặt |
| `background.js` | Service worker: lưu log, badge, resolve ID người dùng |
| `popup.*` | Giao diện popup |

## Quyền riêng tư

Dữ liệu chỉ lưu cục bộ trong trình duyệt. Extension chỉ gửi request tới `facebook.com` để đổi ID nội bộ sang ID hồ sơ.
