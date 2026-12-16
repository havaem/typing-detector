# Typing Detector

[English](README.md) | Tiếng Việt

Tiện ích mở rộng Chrome, Manifest V3, cho biết **ai đang soạn tin nhắn cho bạn** trên Facebook theo thời gian thực, lưu lịch sử, và có thể gửi ngược tín hiệu đang gõ cho đối phương.

Tác giả: [havaem](https://github.com/havaem). Phiên bản `1.2.3`.

## Hình ảnh giao diện

![Giao diện popup theo dõi trực tiếp, gửi gõ chủ động, bỏ qua và chọn vị trí thông báo](docs/preview-popup.png)

![Thông báo nổi khi có người đang gõ ngay trong tab Facebook](docs/preview-toast.png)

## Tính năng

- Phát hiện đang gõ trong chat 1-1 trên `facebook.com`.
- Gom hoạt động gần đây theo từng người, kèm số lần gõ và các mốc giờ mới nhất.
- Trạng thái trực tiếp cho biết extension có hoạt động không: chưa mở Facebook, tab cần tải lại, chưa đăng nhập, hoặc đã kết nối.
- Tự động phản hồi tùy chọn, phản chiếu tín hiệu đang gõ khi đối phương gõ, dừng khi họ dừng hoặc sau 5 giây không còn tín hiệu, kèm danh sách bỏ qua từng người để vẫn bật phản hồi nhưng không phản hồi riêng người đó.
- Nút gửi "đang gõ..." chủ động cho từng người để giữ trạng thái đang gõ liên tục tới khi bạn bấm tắt.
- Thông báo nổi gọn ngay trong tab `facebook.com` khi có người gõ từ cuộc trò chuyện khác, tùy chỉnh được 4 góc hiển thị và bấm vào mở thẳng đoạn chat.
- Lưu 200 sự kiện gần nhất trong `chrome.storage.local`, có tìm kiếm và xóa.
- Giao diện Tiếng Việt và English.

Chưa hỗ trợ chat nhóm.

## Cài đặt

1. Mở `chrome://extensions` và bật **Developer mode**.
2. Chọn **Load unpacked** rồi trỏ tới thư mục này.
3. Đăng nhập [facebook.com](https://www.facebook.com) và giữ một tab mở. Việc phát hiện cần có tab Facebook.
4. Mở popup của extension.

## Cấu trúc

| File | Vai trò |
|---|---|
| `injected.js` | Chạy trong trang, hook WebSocket và worker, phát hiện đang gõ, gửi tín hiệu phản chiếu |
| `content.js` | Cầu nối giữa trang và background |
| `background.js` | Service worker lưu log, hiện badge và đổi ID người dùng |
| `popup.*` | Giao diện popup |

## Quyền riêng tư

Dữ liệu chỉ nằm trong trình duyệt của bạn. Extension chỉ gửi request tới `facebook.com` để đổi ID nội bộ sang ID hồ sơ.
