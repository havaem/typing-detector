<div align="center">

<img src="icons/icon128.png" alt="Typing Detector Logo" width="76" height="76" />

# Typing Detector for Messenger

**Phát hiện phiên gõ thời gian thực, đo thời lượng gõ chính xác, bộ khởi chạy giữ gõ chủ động cho bất kỳ ai, ghim liên hệ, đặt biệt danh và thông báo nổi kèm âm báo ngay trên Facebook.**

[![Phiên bản](https://img.shields.io/badge/Phiên%20bản-v1.5.0-1A6BFF?style=flat-square)](https://github.com/havaem/typing-detector/releases)
[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-0F172A?style=flat-square&logo=googlechrome&logoColor=white)](#cài-đặt)
[![Pure JavaScript](https://img.shields.io/badge/Vanilla%20JS-Zero%20Dependencies-F59E0B?style=flat-square&logo=javascript&logoColor=white)](#kiến-trúc-hoạt-động)
[![Privacy](https://img.shields.io/badge/Quyền%20riêng%20tư-100%25%20Cục%20bộ-16A34A?style=flat-square)](#quyền-riêng-tư--bảo-mật)
[![Languages](https://img.shields.io/badge/Giao%20diện-Tiếng%20Việt%20%7C%20English-475569?style=flat-square)](#tính-năng-nổi-bật)
[![License: MIT](https://img.shields.io/badge/Giấy%20phép-MIT-334155?style=flat-square)](LICENSE)

**[English](README.md)** · **Tiếng Việt**

[Demo trực quan](#demo-trực-quan) · [Tính năng](#tính-năng-nổi-bật) · [Giao diện](#hình-ảnh-giao-diện) · [Kiến trúc](#kiến-trúc-hoạt-động) · [Cài đặt](#cài-đặt) · [Cách dùng](#hướng-dẫn-thao-tác) · [Quyền riêng tư](#quyền-riêng-tư--bảo-mật)

</div>

---

## Demo trực quan

<div align="center">
  <img src="docs/demo.gif" alt="Demo tương tác 5 cảnh các tính năng v1.5 của Typing Detector" width="100%" />
  <p><sub>Minh họa đầy đủ 5 cảnh: phát hiện phiên gõ &amp; toast tự phản hồi → mở ngăn chi tiết xem thời lượng, ghim, bỏ qua &amp; xóa → bộ khởi chạy giữ gõ chủ động từ đoạn chat đang mở → đặt biệt danh trực tiếp → chọn âm báo, đổi 4 góc toast &amp; dark mode tự động (<a href="docs/demo.mp4">xem bản MP4</a>)</sub></p>
</div>

---

## Tính năng nổi bật

| Nhóm tính năng | Chi tiết hoạt động |
|---|---|
| **Phiên gõ thực & Đo thời lượng gõ** | Đọc trực tiếp gói đang gõ 1-1 từ LightSpeed DGW WebSocket, Armadillo E2EE SharedWorker (`MessagePort`) và luồng MQTT dự phòng trên `facebook.com`. Gom đúng một lượt gõ liên tục thành một phiên duy nhất, đếm giây đang gõ trực tiếp (`Đang gõ... · 7s`), gộp trùng lặp đa tab, lưu thời lượng chính xác (`14s`, `1p 05s`) và gắn nhãn `Phản hồi`. |
| **Bộ khởi chạy "Gửi đang gõ chủ động"** | Giữ trạng thái `đang gõ...` liên tục tới **bất kỳ ai trên Facebook** từ nút khung thoại trên thanh công cụ (`💬`) — nhập UID, `@username` hoặc link trang cá nhân/Messenger kể cả khi họ chưa từng gõ cho bạn, hoặc chọn nhanh **đoạn chat đang mở trên Facebook** chỉ với 1 bấm. |
| **Tự động phản hồi & Danh sách bỏ qua** | Gửi ngược tín hiệu đang gõ trong lúc đối phương gõ, dừng ngay lập tức khi họ ngừng gõ hoặc sau 5 giây im lặng. Dễ dàng bỏ qua từng người ngay trên dòng hoặc thêm trước bằng UID, username hay link Facebook. |
| **Thông báo nổi Shadow DOM & Âm báo Web Audio** | Hiển thị thẻ thông báo gọn nhẹ cô lập CSS ngay trên Facebook với trạng thái trực tiếp `Đang gõ... · Đang phản hồi`, tùy chọn **4 góc màn hình** và bấm mở thẳng khung chat; kết hợp **âm báo Web Audio** không cần cấp thêm quyền (`Tắt` / `Tất cả` / `Đã ghim`) giúp nhận biết ngay cả khi đang ở tab khác. |
| **Ghim liên hệ, Tự lấy tên & Đặt biệt danh** | Tự phân giải ID nội bộ (`6100…` → `1000…`) và tự lấy tên hiển thị Facebook ngầm cho người gửi mới (cập nhật trực tiếp lên toast lẫn popup). Hỗ trợ **ghim liên hệ ưu tiên** lên đầu danh sách, mở thẳng khung chat Messenger và đặt **tên gợi nhớ tùy chỉnh** không bị ghi đè. |
| **Xuất lịch sử JSON & Chẩn đoán kết nối** | Lưu cục bộ tối đa 200 phiên gần nhất, tìm kiếm tức thì theo biệt danh, tên gốc Facebook hoặc UID, xuất thống kê chi tiết ra tệp `.json` và chẩn đoán chính xác trạng thái kết nối thực. |

---

## Hình ảnh giao diện

<div align="center">
  <img src="docs/preview-popup.png" alt="Giao diện popup v1.5: danh sách ghim & thời lượng, bộ khởi chạy giữ gõ chủ động và menu tùy chọn ở dark mode" width="100%" />
  <p><sub>Trái: đếm giây trực tiếp, ngăn ghim kèm thời lượng &amp; biệt danh · Giữa: bộ khởi chạy giữ gõ chủ động kèm đoạn chat đang mở · Phải: dark mode, chọn âm báo, chọn 4 góc toast &amp; xuất lịch sử JSON</sub></p>
  <br />
  <img src="docs/preview-toast.png" alt="Thẻ thông báo nổi Shadow DOM ngay trên Facebook kèm trạng thái phản hồi" width="100%" />
  <p><sub>Thẻ thông báo nổi cô lập Shadow DOM trên Facebook hiển thị trực tiếp trạng thái đang phản hồi, biệt danh tùy chỉnh và âm báo Web Audio</sub></p>
</div>

---

## Kiến trúc hoạt động

```mermaid
flowchart LR
  subgraph Main["injected.js · MAIN World"]
    Hooks["Hook WebSocket + SharedWorker + MessagePort"]
    Sessions["Quản lý phiên gõ & Nhận diện chat đang mở"]
    Mirror["Phản hồi tự động & Giữ gõ chủ động"]
  end

  subgraph Isolated["content.js · ISOLATED World"]
    Bridge["Cầu nối hai chiều"]
    Toast["Shadow DOM Toast & Âm báo Web Audio"]
  end

  subgraph Worker["background.js · Service Worker"]
    Store["Hàng đợi lưu trữ & Gộp phiên đa tab"]
    Resolver["Tự phân giải UID/Tên & Biệt danh tùy chỉnh"]
  end

  subgraph UI["popup.* · Giao diện Popup"]
    Feed["Danh sách ghim, Ngăn thao tác, Launcher & Xuất JSON"]
  end

  Hooks --> Sessions
  Sessions -- "TYPING_EVENT / TYPING_STATE / TYPING_SESSION_END" --> Bridge
  Bridge --> Toast
  Bridge -- "LOG / COMPLETE / RESOLVE_UID" --> Worker
  Store <-->|"chrome.storage.local"| UI
  UI -- "GET_STATUS / SET_MANUAL_TYPING" --> Bridge
  Bridge <--> Mirror
```

| Tệp | Vai trò |
|---|---|
| `manifest.json` | Cấu hình Manifest V3; nạp `injected.js` ở `MAIN` world ngay lúc `document_start` và `content.js` ở `ISOLATED` world trên `facebook.com`. |
| `injected.js` | Hook `WebSocket`, `SharedWorker`, `Worker` và `MessagePort`; quản lý vòng đời phiên gõ đến, nhận diện chat đang mở, điều phối phản hồi tự động và phiên gõ chủ động. |
| `content.js` | Đồng bộ cài đặt và tên xuống trang, chuyển tiếp yêu cầu giữa popup và trang, dựng thông báo nổi Shadow DOM kèm trạng thái phản hồi và tổng hợp âm báo Web Audio. |
| `background.js` | Ghi log tuần tự chống ghi đè, gộp phiên đa tab, cập nhật thời lượng gõ chính xác, hiển thị badge `...`, tự phân giải UID/tên ngầm và lưu biệt danh tùy chỉnh. |
| `popup.html` / `popup.css` / `popup.js` | Giao diện tối giản không gây layout shift, song ngữ Việt / Anh, tìm kiếm nhanh, ngăn chi tiết, ghim liên hệ, đặt biệt danh, khởi chạy giữ gõ chủ động và xuất JSON. |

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
| **Quản lý (Danh sách bỏ qua)** | Xem, xóa hoặc thêm trước UID, `@username` hay link Facebook của những người không muốn tự động phản hồi gõ. |
| **Nút khung thoại trên thanh công cụ** | Mở **Bộ khởi chạy gửi gõ chủ động**: nhập bất kỳ UID / username / link nào hoặc chọn nhanh đoạn chat đang mở trên Facebook. |
| **Nút khung thoại** trên từng dòng | Bật / tắt nhanh **Gửi đang gõ chủ động** liên tục tới người đó. |
| **`Bỏ qua`** trong dòng đã mở | Đưa người đó vào hoặc gỡ khỏi danh sách bỏ qua phản hồi. |
| **Bấm vào bất kỳ dòng / mũi tên** | Mở ngăn chi tiết gồm **`Mở chat`**, **`Đặt tên`** gợi nhớ trực tiếp, **`Ghim`** liên hệ lên đầu, **`Bỏ qua`**, **`Xóa`** và 10 phiên gõ gần nhất kèm thời lượng & nhãn `Phản hồi`. |
| **Menu `⋯` → Thông báo & Âm báo** | Bật / tắt thông báo nổi trên Facebook, chọn 4 góc hiển thị (`Trên trái`, `Trên phải`, `Dưới trái`, `Dưới phải`) và chọn **Âm báo đang gõ** (`Tắt` / `Tất cả` / `Đã ghim`). |
| **Menu `⋯` → Xuất lịch sử (.json)** | Tải về tệp JSON cục bộ gồm thống kê theo từng liên hệ và toàn bộ lịch sử phiên gõ. |

> **Phạm vi hỗ trợ:** Tập trung cho trò chuyện 1-1 trên `facebook.com`. Hiện chưa hỗ trợ chat nhóm và `messenger.com`.

---

## Quyền riêng tư & Bảo mật

- **100% lưu cục bộ:** Toàn bộ phiên gõ, tên đã phân giải, biệt danh tùy chỉnh và cài đặt chỉ nằm trong `chrome.storage.local` trên trình duyệt của bạn.
- **Không máy chủ trung gian:** Không thu thập dữ liệu, không analytics, không gọi API bên thứ ba. Request duy nhất extension thực hiện là tới chính `facebook.com` để đổi ID nội bộ hoặc lấy tên hiển thị.
- **Quyền tối thiểu:** Chỉ yêu cầu quyền `storage` và quyền truy cập `facebook.com` / `*.facebook.com` — ngay cả âm báo Web Audio lẫn xuất tệp JSON cũng không cần thêm bất kỳ quyền nào khác.

---

<div align="center">
  <sub>Phát triển bởi <a href="https://github.com/havaem">@havaem</a> · Phát hành theo giấy phép <a href="LICENSE">MIT</a></sub>
</div>
