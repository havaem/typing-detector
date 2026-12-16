<div align="center">

<img src="icons/icon128.png" alt="Typing Detector Logo" width="72" height="72" />

# Typing Detector for Messenger

**Phát hiện ai đang gõ tin nhắn theo thời gian thực, tự động phản hồi đang gõ, giữ trạng thái đang gõ chủ động và hiện thông báo nổi ngay trên Facebook.**

[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-1A6BFF?style=flat-square&logo=googlechrome&logoColor=white)](#cài-đặt)
[![Pure JavaScript](https://img.shields.io/badge/Vanilla%20JS-Zero%20Dependencies-F59E0B?style=flat-square&logo=javascript&logoColor=white)](#kiến-trúc-hoạt-động)
[![Privacy](https://img.shields.io/badge/Quyền%20riêng%20tư-100%25%20Cục%20bộ-16A34A?style=flat-square)](#quyền-riêng-tư--bảo-mật)
[![Languages](https://img.shields.io/badge/Giao%20diện-Tiếng%20Việt%20%7C%20English-475569?style=flat-square)](#tính-năng-nổi-bật)
[![License: MIT](https://img.shields.io/badge/Giấy%20phép-MIT-0F172A?style=flat-square)](LICENSE)

**[English](README.md)** · **Tiếng Việt**

[Demo trực quan](#demo-trực-quan) · [Tính năng](#tính-năng-nổi-bật) · [Kiến trúc](#kiến-trúc-hoạt-động) · [Cài đặt](#cài-đặt) · [Cách dùng](#hướng-dẫn-thao-tác) · [Quyền riêng tư](#quyền-riêng-tư--bảo-mật)

</div>

---

## Demo trực quan

<div align="center">
  <img src="docs/demo.gif" alt="Demo tương tác các tính năng của Typing Detector" width="100%" />
  <p><sub>Minh họa đầy đủ: phát hiện gõ &amp; thông báo nổi → giữ gõ chủ động &amp; xem lịch sử → bỏ qua từng người → đổi 4 góc hiển thị thông báo (<a href="docs/demo.mp4">xem bản MP4</a>)</sub></p>
</div>

---

## Tính năng nổi bật

- **Bắt tín hiệu thời gian thực qua Socket & E2EE Worker** — Đọc trực tiếp tín hiệu đang gõ từ LightSpeed DGW WebSocket, Armadillo E2EE SharedWorker (`MessagePort`) và luồng MQTT dự phòng cho các cuộc trò chuyện 1-1 trên `facebook.com`.
- **Thông báo nổi ngay trong tab Facebook (In-Page Toast)** — Hiển thị thẻ thông báo gọn nhẹ cô lập bằng Shadow DOM ngay khi có người bắt đầu gõ ở cuộc trò chuyện khác. Cho phép **tùy chọn 4 góc màn hình** và bấm mở thẳng khung chat.
- **Tự động phản hồi "Đang gõ..." (Reactive Mirror)** — Gửi ngược tín hiệu đang gõ trong lúc đối phương gõ, dừng ngay lập tức khi họ ngừng gõ hoặc sau 5 giây không còn tín hiệu.
- **Danh sách bỏ qua theo từng người** — Vẫn bật tự động phản hồi chung nhưng bỏ qua những người chỉ định. Có thể bật/tắt ngay trên từng dòng hoặc thêm trước bằng UID / link trang cá nhân Facebook.
- **Gửi "Đang gõ..." chủ động (Hold Typing)** — Chủ động giữ trạng thái `đang gõ...` liên tục phía đối phương chỉ với 1 bấm (hoạt động độc lập kể cả khi tắt Auto-reply), tự đồng bộ trạng thái thực mỗi khi đóng/mở lại popup.
- **Gom lịch sử thông minh & lấy tên hiển thị** — Lưu tối đa 200 sự kiện gần nhất, gom theo từng người kèm số lần gõ, bấm mở xem 10 mốc giờ chi tiết, tìm kiếm tức thì, tự đổi ID nội bộ (`6100…`) sang UID chuẩn (`1000…`) và lấy tên hồ sơ chỉ với 1 bấm.
- **Chẩn đoán trạng thái kết nối thật** — Báo chính xác trạng thái hoạt động (`Đang theo dõi`, `Đang kết nối...`, `Chưa mở Facebook`, `Cần tải lại tab Facebook`, `Chưa đăng nhập`) kèm nút Mở / Tải lại nhanh.
- **Thuần JS, không thư viện ngoài, không bước build** — Cài trực tiếp từ mã nguồn trên Chrome, Edge, Brave hoặc Arc.

---

## Hình ảnh giao diện

<div align="center">
  <img src="docs/preview-popup.png" alt="Giao diện popup theo dõi trực tiếp, gửi gõ chủ động, bỏ qua và chọn 4 góc thông báo" width="100%" />
  <br /><br />
  <img src="docs/preview-toast.png" alt="Thẻ thông báo nổi Shadow DOM ngay trong trang Facebook" width="100%" />
</div>

---

## Kiến trúc hoạt động

```mermaid
flowchart LR
  subgraph Main["injected.js · MAIN World"]
    Hooks["Hook WebSocket + SharedWorker + MessagePort"]
    Mirror["Auto-Reply Mirror theo trạng thái thực"]
    Manual["Phiên gửi gõ chủ động"]
  end

  subgraph Isolated["content.js · ISOLATED World"]
    Bridge["Cầu nối hai chiều"]
    Toast["Shadow DOM In-Page Toast"]
  end

  subgraph Worker["background.js · Service Worker"]
    Store["Lưu trữ tuần tự Log & Tên"]
    Resolver["Phân giải UID chuẩn & Tên hồ sơ"]
  end

  subgraph UI["popup.* · Giao diện Popup"]
    Feed["Danh sách gom nhóm & Điều khiển"]
  end

  Hooks -- "TYPING_EVENT & TYPING_STATE" --> Bridge
  Bridge --> Toast
  Bridge -- "LOG_TYPING_EVENT / RESOLVE_UID" --> Worker
  Store <-->|"chrome.storage.local"| UI
  UI -- "GET_STATUS / SET_MANUAL_TYPING" --> Bridge
  Bridge <--> Mirror
  Bridge <--> Manual
```

| Tệp | Vai trò |
|---|---|
| `manifest.json` | Cấu hình Manifest V3; nạp `injected.js` ở `MAIN` world ngay lúc `document_start` và `content.js` ở `ISOLATED` world trên `facebook.com`. |
| `injected.js` | Hook `WebSocket`, `SharedWorker`, `Worker` và `MessagePort`; phân tích gói đang gõ; điều phối nhịp phản hồi tự động và phiên gõ chủ động. |
| `content.js` | Đồng bộ cài đặt xuống trang, chuyển tiếp yêu cầu giữa popup và trang, dựng thông báo nổi bằng Shadow DOM không xung đột CSS với Facebook. |
| `background.js` | Xử lý ghi log tuần tự chống ghi đè, khử trùng lặp, hiển thị badge `...`, đổi ID nội bộ sang UID chuẩn và lấy tên hiển thị. |
| `popup.html` / `popup.css` / `popup.js` | Giao diện tối giản cố định bố cục không gây layout shift, hỗ trợ song ngữ Việt / Anh, tìm kiếm nhanh và kiểm tra kết nối. |

---

## Cài đặt

1. Tải bản **`typing-detector-v*.zip`** mới nhất trong mục [**Releases**](https://github.com/havaem/typing-detector/releases) rồi giải nén, hoặc clone repository:
   ```bash
   git clone https://github.com/havaem/typing-detector.git
   ```
2. Mở `chrome://extensions` trên Chrome (hoặc `edge://extensions` / `brave://extensions`) và bật **Developer mode** (Chế độ nhà phát triển) ở góc trên bên phải.
3. Nhấn **Load unpacked** (Tải tiện ích đã giải nén) và chọn thư mục vừa giải nén.
4. Đăng nhập [facebook.com](https://www.facebook.com) hoặc tải lại tab Facebook đang mở để script `document_start` bắt đầu theo dõi.

---

## Hướng dẫn thao tác

| Điều khiển | Chức năng |
|---|---|
| **Công tắc Tự động phản hồi** | Bật / tắt gửi ngược tín hiệu đang gõ cho các cuộc trò chuyện 1-1. |
| **Quản lý (Danh sách bỏ qua)** | Xem, xóa hoặc thêm trước UID / link Facebook của những người bạn không muốn tự động phản hồi gõ. |
| **Nút khung thoại** trên từng dòng | Bật / tắt **Gửi đang gõ chủ động** liên tục tới người đó cho đến khi bấm dừng. |
| **Nút vòng tròn gạch chéo** | Đưa người đó vào hoặc gỡ khỏi danh sách bỏ qua phản hồi chỉ với 1 bấm. |
| **Nút `Lấy tên`** | Tự truy vấn và lưu tên hiển thị Facebook khi ban đầu chỉ có UID dạng số. |
| **Bấm vào dòng / mũi tên** | Mở xem tối đa 10 mốc thời gian gõ gần nhất của người đó. |
| **Menu `⋯` → Thông báo Facebook** | Bật / tắt thẻ thông báo nổi trên Facebook và chọn góc hiển thị (`Trên trái`, `Trên phải`, `Dưới trái`, `Dưới phải`). |

> **Phạm vi hỗ trợ:** Tập trung cho trò chuyện 1-1 trên `facebook.com`. Hiện chưa hỗ trợ chat nhóm và `messenger.com`.

---

## Quyền riêng tư & Bảo mật

- **100% lưu cục bộ:** Toàn bộ lịch sử gõ, tên đã lưu và cài đặt chỉ nằm trong `chrome.storage.local` trên trình duyệt của bạn.
- **Không máy chủ trung gian:** Không thu thập dữ liệu, không analytics, không gọi API bên thứ ba. Request duy nhất extension thực hiện là tới chính `facebook.com` để đổi ID nội bộ hoặc lấy tên hiển thị.
- **Quyền tối thiểu:** Chỉ yêu cầu quyền `storage` và quyền truy cập trang `facebook.com` / `*.facebook.com`.

---

<div align="center">
  <sub>Phát triển bởi <a href="https://github.com/havaem">@havaem</a> · Phát hành theo giấy phép <a href="LICENSE">MIT</a></sub>
</div>
