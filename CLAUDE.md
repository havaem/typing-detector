# CLAUDE.md

Hướng dẫn cho Claude khi làm việc trong repo này. Giao tiếp với người dùng bằng **tiếng Việt**.

## Dự án là gì

**Typing Detector** (tên trong manifest: "Typing Detector For Messenger") — extension Chrome (Manifest V3, JS thuần, không build step, không dependency) của tác giả `havaem`. Repo sẽ public source, nên giữ mô tả/comment ở mức tối thiểu.
- Phát hiện ai đang gõ tin nhắn cho bạn trên `facebook.com` (chỉ domain này; `messenger.com` chưa hỗ trợ/chưa thử) bằng cách nghe gói socket thời gian thực.
- Ghi log (tối đa 200) vào `chrome.storage.local`; popup gom theo người và báo trạng thái kết nối thật (có tab Facebook, đã đăng nhập, socket đang mở).
- Tuỳ chọn **auto-reply typing**: khi đối phương gõ thì gửi ngược tín hiệu "đang gõ" cho họ (mirror).

Mô tả cho người dùng cuối nằm trong [README.md](README.md) tiếng Anh và [README.vi.md](README.vi.md) tiếng Việt. File này tập trung vào những gì cần biết để sửa code.

## Chạy / kiểm thử

Không có `package.json`, test, lint hay build. Cách chạy:
1. `chrome://extensions` → bật Developer mode → **Load unpacked** → chọn thư mục repo.
2. Sửa code xong bấm Reload extension **và** reload tab Facebook (content script chỉ nạp lúc `document_start`).
3. Mở facebook.com đã đăng nhập, xem console của tab (log tiền tố `[TypingDetector]`) và console của service worker (`[TypingDetector SW]`).

Kiểm tra cú pháp nhanh: `node --check <file>.js`. Logic thuần (parse, dedup, mirror, `getGroups`, `detectConnection`) có thể test trong Node bằng `vm` với `window`/`chrome` giả; lưu ý `ArrayBuffer` tạo ngoài context sẽ không `instanceof` được trong context.

Popup có menu "Tạo dữ liệu mẫu" ghi thẳng log mẫu vào storage để xem UI (dọn bằng "Xóa lịch sử").

Công cụ debug sẵn trong console của tab (định nghĩa cuối [injected.js](injected.js)):
- `__typingDetectorDebug(true)` — bật log chi tiết (mặc định tắt để không spam console của Facebook).
- `__typingDetectorStatus()` / `__typingDetectorInspect()` — số socket/port/mirror đang theo dõi, user id, settings.
- `__typingDetectorTestPacket()` — nạp gói `updateTypingIndicator` giả vào parser (bật debug để xem log).
- `__typingDetectorTestEvent(senderId, threadId)` — phát event giả thẳng vào pipeline log.
- `__typingDetectorSendAutoReply(threadId)` — gửi thử một xung typing (mặc định thread đang mở trong URL).

## Kiến trúc & luồng dữ liệu

```
injected.js (MAIN world)  --window.postMessage-->  content.js (ISOLATED)  --chrome.runtime.sendMessage-->  background.js (SW)
        ^                                                   |                                                   |
        └──── SETTINGS_UPDATE / RESOLVED_UID ───────────────┘                                    chrome.storage.local {logs}
                                                                                                                |
                                                                                            popup.js (storage.onChanged)
```

| File | Vai trò |
|---|---|
| [manifest.json](manifest.json) | `injected.js` chạy `world: "MAIN"`, `document_start`; `content.js` chạy ISOLATED. Quyền: `storage` + host `facebook.com`, `*.facebook.com`. |
| [injected.js](injected.js) | Hook `WebSocket` (Proxy), `SharedWorker`, `Worker`, `MessagePort.prototype` để đọc gói đến; parse typing; quản lý mirror; dựng & gửi gói typing nhị phân. |
| [content.js](content.js) | Cầu nối hai chiều; đẩy `settings` từ storage xuống page; chuyển `TYPING_EVENT`→`LOG_TYPING_EVENT`, `RESOLVE_UID`→background. |
| [background.js](background.js) | Lưu log (newest first, cắt 200; ghi tuần tự qua `updateLogs` để tránh race), dedup 6s theo entry đầu, badge `...` 4s, resolve entity ID → UID chuẩn bằng fetch `facebook.com/<id>`. Khởi tạo default trong `onInstalled`. |
| [popup.html](popup.html) / [popup.css](popup.css) / [popup.js](popup.js) | UI: công tắc auto-reply, tìm kiếm, danh sách gom theo người (`getGroups`: mỗi người một dòng, số lần gõ, bấm để xem tối đa 10 lần gần nhất; "đang gõ" nếu gõ trong `LIVE_MS` = 8s; tự làm mới mỗi `REFRESH_MS` = 5s), trạng thái kết nối (`detectConnection`: `noTab` / `reload` / `loggedOut` / `connecting` / `connected`, kèm nút Mở/Tải lại), menu "⋯" (ngôn ngữ, dữ liệu mẫu, làm mới, xoá), i18n vi/en (object `I18N`), xoá theo người/toàn bộ. |

### Giao thức message (hằng số cần giữ đồng bộ)
- Page ↔ content: `window.postMessage` với `source: 'TYPING_DETECTOR_INJECTED'` (type `TYPING_EVENT`, `RESOLVE_UID`, `STATUS_RESPONSE`) hoặc `'TYPING_DETECTOR_CONTENT'` (type `SETTINGS_UPDATE`, `RESOLVED_UID`, `STATUS_REQUEST`).
- Content/popup → background (`action`): `LOG_TYPING_EVENT`, `RESOLVE_UID`, `CLEAR_HISTORY`.
- Popup → content (`chrome.tabs.sendMessage`, action `GET_STATUS`): content hỏi injected, trả `{openSockets, sharedWorkers, loggedIn}` hoặc `null` sau 0,8s.

### Storage (`chrome.storage.local`)
`logs[]` (`{id, senderId, threadId, name, receiver, isGroup, status, timestamp, timeStr}`), `settings` (`{autoReplyEnabled}`), `language`.

### Phát hiện typing ([injected.js](injected.js))
1. **Chính:** LightSpeed DGW — tìm chuỗi `updateTypingIndicator`, parse JSON lồng nhau, mục dạng `[5,'updateTypingIndicator',[19,idA],[19,idB],isTyping,[9]]`; fallback regex. `isTyping === true` → start, `false` → stop.
2. **Fallback:** MQTT/legacy (`/t_typ`, `/orca_typing_notifications`, `st`/`state`/`is_typing`).
3. Bỏ qua tín hiệu của chính mình (`c_user` cookie / `window.__user`).
4. **Chỉ hỗ trợ chat 1-1.** Nhánh DGW luôn coi là 1-1; nhánh legacy bỏ qua frame có `thread_fbid` khác sender (group); background cũng loại payload `isGroup`. Không có tham số `isGroup` trong injected nữa (gói gửi đi cố định `is_group_thread: 0`, `thread_type: 1`).

### Auto-reply mirror
- `startTypingMirror` gửi xung ngay, lặp mỗi `MIRROR_PULSE_INTERVAL_MS = 2200`; `MIRROR_INACTIVITY_MS = 5000` không thấy tín hiệu thì tự dừng; nhận `isTyping:false` thì dừng ngay.
- Gói gửi đi là binary DGW dựng tay trong `buildOutgoingTypingPacket` (header 16 byte + JSON 3 lớp, `app_id`/`version` hardcode lấy từ gói thật). Gửi qua mọi `activeSockets` đang OPEN, nếu không có thì qua `activePorts`. **Rất dễ hỏng nếu Meta đổi giao thức** — đừng sửa header/field nếu chưa có gói thật để đối chiếu.
- Điều kiện: `settings.autoReplyEnabled !== false` (chỉ chat 1-1).

### UID
Messenger trả ID dạng `6100…` (entity) nhưng link profile cần `1000…` (13–15 chữ số, regex `^1000\d{10,12}$`). `resolveThreadId` thử theo thứ tự: cache → URL `/t/1000…` → link trong DOM → nhờ background fetch trang Facebook.

## Quy ước & sở thích của người dùng

(từ `.commandcode/taste/taste.md` và các yêu cầu trực tiếp)
- Giao tiếp bằng tiếng Việt.
- **Không bao giờ để tên Claude trong commit**: không thêm `Co-Authored-By`/dòng ghi công Claude, tác giả giữ nguyên danh tính git của người dùng. Áp dụng cả mô tả PR.
- UI: "đơn giản" nghĩa là tối giản, **không** bắt chước giao diện iOS/Apple. Một màu nhấn, viền mảnh, không hiệu ứng kính/dark mode.
- Chỉ hỗ trợ `facebook.com` và chat 1-1; chưa thử `messenger.com`, chưa hỗ trợ group — đừng thêm lại.
- Khi tối ưu / refactor phải **giữ nguyên chức năng** và kiểm chứng (kiểm tra cú pháp, thử hành vi) trước khi báo xong.
- Ưu tiên hành vi **reactive theo trạng thái thật** thay vì cooldown/giới hạn thời gian cứng (ví dụ mirror theo trạng thái gõ thực, không dùng cooldown 10s). Hai timer hiện có (xung 2,2s, an toàn 5s) chỉ là lưới an toàn — không thêm cooldown mới.

Phong cách code: JS thuần, `const`/arrow, comment chỉ cho lý do/giao thức, không lặp lại tên hàm, và **không dùng ngoặc đơn để chú thích thêm** trong comment hay commit message: viết thành câu hoặc tách ý, log có tiền tố `[TypingDetector]` và mặc định tắt (`__typingDetectorDebug`), `try/catch` rỗng ở chỗ có thể lỗi trong page context. Giữ nguyên phong cách này.
