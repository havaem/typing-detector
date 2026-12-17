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

- **Bắt tín hiệu theo phiên gõ thực & đo thời lượng gõ** — Đọc trực tiếp tín hiệu từ LightSpeed DGW WebSocket, Armadillo E2EE SharedWorker (`MessagePort`) và luồng MQTT dự phòng trên `facebook.com`; gom chính xác một lượt gõ liên tục thành một phiên duy nhất, đếm giây đang gõ trực tiếp và lưu lại **thời lượng gõ** kèm nhãn đã phản hồi.
- **Thông báo nổi trên Facebook & Âm báo Web Audio** — Hiển thị thẻ thông báo gọn nhẹ cô lập bằng Shadow DOM (tùy chọn **4 góc màn hình**, báo trực tiếp trạng thái `Đang phản hồi` và bấm mở thẳng khung chat), kết hợp **âm báo nhẹ bằng Web Audio** tùy chọn (`Tắt` / `Tất cả` / `Chỉ người đã ghim`) ngay cả khi đang ở tab khác.
- **Tự động phản hồi "Đang gõ..." (Reactive Mirror)** — Gửi ngược tín hiệu đang gõ trong lúc đối phương gõ, dừng ngay lập tức khi họ ngừng gõ hoặc sau 5 giây không còn tín hiệu.
- **Danh sách bỏ qua & Ghim liên hệ quan trọng** — Bỏ qua phản hồi tự động cho từng người chỉ định, đồng thời **ghim liên hệ ưu tiên** lên đầu danh sách để theo dõi nhanh và kết hợp cùng chế độ âm báo riêng.
- **Khởi chạy "Gửi đang gõ chủ động" cho bất kỳ ai** — Giữ trạng thái `đang gõ...` liên tục bằng nút trên từng dòng hoặc mở **bộ khởi chạy chủ động** trên thanh công cụ để gửi tới bất kỳ UID, `@username`, link Facebook/Messenger nào (kể cả người chưa từng gõ cho bạn) hay chọn nhanh **đoạn chat đang mở trên Facebook**.
- **Tự động lấy tên, Đặt biệt danh & Xuất lịch sử JSON** — Tự phân giải ID nội bộ (`6100…` → `1000…`) và tự lấy tên hiển thị ngầm cho người mới, cho phép **đặt tên gợi nhớ tùy chỉnh** không bị ghi đè, mở nhanh khung chat và xuất toàn bộ thống kê/lịch sử ra tệp `.json` cục bộ.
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

  Hooks -- "TYPING_EVENT / TYPING_STATE / TYPING_SESSION_END" --> Bridge
  Bridge --> Toast
  Bridge -- "LOG_TYPING_EVENT / COMPLETE_TYPING_EVENT / RESOLVE_UID" --> Worker
  Store <-->|"chrome.storage.local"| UI
  UI -- "GET_STATUS / SET_MANUAL_TYPING" --> Bridge
  Bridge <--> Mirror
  Bridge <--> Manual
```

| Tệp | Vai trò |
|---|---|
| `manifest.json` | Cấu hình Manifest V3; nạp `injected.js` ở `MAIN` world ngay lúc `document_start` và `content.js` ở `ISOLATED` world trên `facebook.com`. |
| `injected.js` | Hook `WebSocket`, `SharedWorker`, `Worker` và `MessagePort`; quản lý vòng đời phiên gõ đến, nhận diện chat đang mở, điều phối phản hồi tự động và phiên gõ chủ động. |
| `content.js` | Đồng bộ cài đặt xuống trang, chuyển tiếp yêu cầu giữa popup và trang, dựng thông báo nổi Shadow DOM kèm trạng thái phản hồi và phát âm báo Web Audio. |
| `background.js` | Ghi log tuần tự chống ghi đè, gộp phiên đa tab, cập nhật thời lượng gõ, hiển thị badge `...`, tự phân giải UID chuẩn, lấy tên ngầm và lưu biệt danh tùy chỉnh. |
| `popup.html` / `popup.css` / `popup.js` | Giao diện tối giản không gây layout shift, song ngữ Việt / Anh, tìm kiếm nhanh, ghim liên hệ, đặt biệt danh, khởi chạy gõ chủ động và xuất JSON. |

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
| **Quản lý (Danh sách bỏ qua)** | Xem, xóa hoặc thêm trước UID, `@username` hay link Facebook của những người bạn không muốn tự động phản hồi gõ. |
| **Nút khung thoại trên thanh công cụ** | Mở **Bộ khởi chạy gửi gõ chủ động**: nhập bất kỳ UID / username / link nào hoặc chọn nhanh đoạn chat đang mở trên Facebook để giữ trạng thái đang gõ. |
| **Nút khung thoại** trên từng dòng | Bật / tắt nhanh **Gửi đang gõ chủ động** liên tục tới người đó. |
| **Nút vòng tròn gạch chéo** | Đưa người đó vào hoặc gỡ khỏi danh sách bỏ qua phản hồi chỉ với 1 bấm. |
| **Bấm vào dòng / mũi tên** | Mở ngăn chi tiết gồm nút **`Mở chat`**, **`Đặt tên`** gợi nhớ, **`Ghim`** liên hệ lên đầu và 10 mốc giờ gần nhất kèm thời lượng gõ & nhãn phản hồi. |
| **Menu `⋯` → Thông báo & Âm báo** | Bật / tắt thông báo nổi trên Facebook, chọn 4 góc hiển thị và chuyển chế độ **Âm báo đang gõ** (`Tắt` / `Tất cả` / `Đã ghim`). |
| **Menu `⋯` → Xuất lịch sử (.json)** | Tải về tệp JSON tổng hợp thống kê từng liên hệ và toàn bộ lịch sử phiên gõ cục bộ. |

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
