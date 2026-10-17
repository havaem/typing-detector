# Typing Detector For Messenger

> **Tác giả:** [havaem](https://github.com/havaem)  
> **Phiên bản:** `1.2.3` (Manifest V3)

Tiện ích mở rộng Chrome giúp phát hiện **ai đang soạn tin nhắn cho bạn** trên Facebook / Messenger theo thời gian thực, ghi lại lịch sử các lần gõ, và có thể **tự động gửi tín hiệu "đang gõ..." ngược lại** đối phương.

---

## Tính năng chính

- Phát hiện trạng thái đang gõ theo thời gian thực trên **Messenger** và **Facebook Messages**, kể cả khi chưa mở khung chat.
- Ghi nhật ký tối đa **200 bản ghi** gần nhất vào `chrome.storage.local`.
- **Auto-reply typing** (tự động phản hồi trạng thái đang gõ):
  - Khi đối phương gõ, extension gửi tín hiệu đang gõ ngược lại.
  - Khi đối phương dừng, extension dừng theo.
  - Không còn giới hạn cooldown; bám theo trạng thái gõ thực tế.
  - Nếu Messenger không gửi tín hiệu "dừng" rõ ràng, extension sẽ tự dừng sau **5 giây** không còn tín hiệu gõ.
- Popup hiển thị danh sách hoạt động gõ với:
  - Avatar gradient, tên / ID, thời gian tương đối.
  - Nhãn phân loại **Trực tiếp (1-1)** và **Nhóm**.
  - Tìm kiếm, lọc theo tab, xóa từng mục hoặc xóa toàn bộ.
  - Giao diện song ngữ **Tiếng Việt / English**.

---

## Kiến trúc (3 lớp + UI)

```
┌────────────────────────────────────────────────────────────┐
│                     MAIN world (injected.js)               │
│  - Hook WebSocket, SharedWorker, Worker, MessagePort        │
│  - Parse gói LightSpeed DGW "updateTypingIndicator"         │
│    và fallback MQTT (/t_typ, /orca_typing_notifications)   │
│  - Phát hiện start/stop typing, gửi sự kiện ra ngoài       │
│  - Tự động phản hồi typing (mirror)                        │
└────────────────────────────┬───────────────────────────────┘
                             │ window.postMessage
┌────────────────────────────▼───────────────────────────────┐
│                 ISOLATED world (content.js)                │
│  - Cầu nối injected.js <-> background service worker       │
│  - Đồng bộ cài đặt từ chrome.storage xuống injected.js      │
└────────────────────────────┬───────────────────────────────┘
                             │ chrome.runtime.sendMessage
┌────────────────────────────▼───────────────────────────────┐
│              Background Service Worker (background.js)      │
│  - Resolve entity ID -> canonical UID (1000...)            │
│  - Lưu log (tối đa 200), chống trùng trong 6 giây           │
│  - Hiển thị badge trên icon extension                       │
└────────────────────────────┬───────────────────────────────┘
                             │ chrome.storage.local
┌────────────────────────────▼───────────────────────────────┐
│                     Popup UI                                │
│       popup.html / popup.css / popup.js                     │
│  - Hiển thị log, lọc, tìm kiếm, cài đặt, song ngữ           │
└────────────────────────────────────────────────────────────┘
```

---

## Cách hoạt động chi tiết

### 1. Phát hiện tín hiệu gõ

`injected.js` chạy trong **MAIN world** ở `document_start`, hook trước khi Messenger khởi tạo kết nối:

- **WebSocket:** dùng `Proxy` bọc constructor và lắng nghe sự kiện `message`.
- **SharedWorker / Worker / MessagePort:** hook `postMessage` và `addEventListener` để bắt các khung dữ liệu.

Dữ liệu đến được phân tích theo hai hướng:

1. **LightSpeed DGW `updateTypingIndicator`** (giao thức mới) — đọc cờ `isTyping` (`true` = bắt đầu gõ, `false` = dừng gõ).
2. **MQTT / legacy** (`/t_typ`, `/orca_typing_notifications`, `st`/`state`) — dùng làm fallback.

Sự kiện hợp lệ được gửi qua `window.postMessage` sang `content.js`, rồi về `background.js` để lưu.

### 2. Tự động phản hồi typing (mirror)

Khi phát hiện đối phương đang gõ:

- Gửi xung "đang gõ" ngay lập tức, sau đó lặp lại mỗi **2,2 giây**.
- Khi nhận được tín hiệu dừng (`isTyping: false`), dừng ngay lập tức.
- Nếu không nhận được tín hiệu dừng, tự dừng sau **5 giây** không còn tín hiệu gõ.

Chỉ áp dụng khi bật cài đặt tương ứng (chat 1-1 / chat nhóm) và bỏ qua tín hiệu từ chính tài khoản của mình.

### 3. Lưu trữ & hiển thị

- `background.js` lưu tối đa **200 bản ghi**, loại bỏ trùng lặp trong **6 giây**.
- ID thực thể (dạng `6100...`) được resolve thành **UID chuẩn** (`1000...`) bằng cách fetch trang Facebook profile.
- Popup đọc dữ liệu từ `chrome.storage.local` và tự cập nhật theo thời gian thực qua `storage.onChanged`.

---

## Cài đặt vào Chrome

1. Mở trình duyệt Chrome (hoặc Edge, Brave, Opera...).
2. Truy cập `chrome://extensions/`.
3. Bật **Developer mode** (Chế độ dành cho nhà phát triển).
4. Chọn **Load unpacked** (Tải tiện ích đã giải nén).
5. Chọn thư mục dự án:
   ```
   D:\.SOURCE\typing-detector
   ```
6. Ghim biểu tượng **Typing Detector For Messenger** lên thanh công cụ.
7. Mở [Messenger](https://www.messenger.com) hoặc [Facebook Messages](https://www.facebook.com/messages) và trải nghiệm.

---

## Cấu trúc thư mục

```
typing-detector/
├── manifest.json      # Khai báo extension (Manifest V3)
├── background.js      # Service worker: resolve UID, lưu log, badge
├── content.js         # Content script (ISOLATED world): cầu nối
├── injected.js        # Injected script (MAIN world): hook socket + auto-reply
├── popup.html         # Giao diện popup
├── popup.css          # Style cho popup
├── popup.js           # Logic UI, i18n, tìm kiếm, lọc, xóa
└── icons/             # Bộ icon extension (16/32/48/128)
```

---

## Ghi chú

- Cần **đăng nhập Facebook/Messenger** trong tab đang mở để extension bắt được tín hiệu socket.
- Chỉ hoạt động trên các domain được cấp quyền: `messenger.com` và `facebook.com`.
- Toàn bộ dữ liệu được lưu cục bộ trong `chrome.storage.local`, không gửi đi đâu khác.
