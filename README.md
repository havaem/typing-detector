<div align="center">

<img src="icons/icon128.png" alt="Typing Detector Logo" width="72" height="72" />

# Typing Detector for Messenger

**Real-time typing detection, reactive auto-reply mirroring, on-demand hold typing, and in-page alerts for Facebook chats.**

[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-1A6BFF?style=flat-square&logo=googlechrome&logoColor=white)](#installation)
[![Pure JavaScript](https://img.shields.io/badge/Vanilla%20JS-Zero%20Dependencies-F59E0B?style=flat-square&logo=javascript&logoColor=white)](#architecture)
[![Privacy](https://img.shields.io/badge/Privacy-100%25%20Local-16A34A?style=flat-square)](#privacy--security)
[![Languages](https://img.shields.io/badge/UI-English%20%7C%20Ti%E1%BA%BFng%20Vi%E1%BB%87t-475569?style=flat-square)](#key-features)
[![License: MIT](https://img.shields.io/badge/License-MIT-0F172A?style=flat-square)](LICENSE)

**English** · **[Tiếng Việt](README.vi.md)**

[Live Demo](#live-demo) · [Key Features](#key-features) · [How It Works](#architecture) · [Installation](#installation) · [Controls](#usage--controls) · [Privacy](#privacy--security)

</div>

---

## Live Demo

<div align="center">
  <img src="docs/demo.gif" alt="Typing Detector interactive feature demo" width="100%" />
  <p><sub>Interactive walkthrough: real-time detection &amp; toast → manual hold typing &amp; history → per-contact ignore → 4-corner toast placement (<a href="docs/demo.mp4">watch MP4</a>)</sub></p>
</div>

---

## Key Features

- **Real-Time Socket & E2EE Worker Detection** — Intercepts incoming typing indicators directly from Meta LightSpeed DGW WebSockets, Armadillo E2EE SharedWorkers (`MessagePort`), and legacy MQTT streams in direct 1-on-1 chats on `facebook.com`.
- **In-Page Floating Facebook Toast** — Renders a lightweight, CSS-isolated Shadow DOM alert directly inside your open Facebook tab whenever someone starts typing in another conversation. Supports **4 configurable screen corners** and one-click navigation to the chat.
- **Reactive Auto-Reply Typing Mirror** — Optionally mirrors a live typing indicator back while the other person is typing, stopping immediately as soon as they stop or after 5 seconds of silence.
- **Per-Contact Ignore List** — Keep global auto-reply enabled while skipping specific people. Manage ignored contacts from each row or pre-add anyone by Facebook UID or profile URL.
- **Manual "Hold Typing" on Demand** — Toggle a continuous outgoing typing indicator for any contact with one click—even when global auto-reply is off—synced live across popup opens and closes.
- **Grouped Activity Feed & Name Resolution** — Collapses up to 200 recent events by sender with typing counts, expandable timestamps, instant search, automatic canonical UID resolution (`6100…` → `1000…`), and one-click profile name lookup.
- **Live Connection Diagnostics** — Accurately reports whether monitoring is active (`Monitoring`, `Connecting...`, `Facebook is not open`, `Reload your Facebook tab`, or `Not logged in`) with quick recovery actions.
- **Zero Dependencies, Zero Build Step** — Pure Manifest V3 HTML/CSS/JS that loads straight from source in Chrome, Edge, Brave, or Arc.

---

## Interface Snapshots

<div align="center">
  <img src="docs/preview-popup.png" alt="Extension popup feed, manual typing, ignore list, and 4-corner toast picker" width="100%" />
  <br /><br />
  <img src="docs/preview-toast.png" alt="Floating Shadow DOM typing toast on Facebook" width="100%" />
</div>

---

## Architecture

```mermaid
flowchart LR
  subgraph Main["injected.js · MAIN World"]
    Hooks["WebSocket + SharedWorker + MessagePort Hooks"]
    Mirror["Reactive Auto-Reply Mirror"]
    Manual["Manual Hold-Typing Sessions"]
  end

  subgraph Isolated["content.js · ISOLATED World"]
    Bridge["Two-Way Message Bridge"]
    Toast["Shadow DOM In-Page Toast"]
  end

  subgraph Worker["background.js · Service Worker"]
    Store["Sequential Log & Name Store"]
    Resolver["Canonical UID & Profile Name Resolver"]
  end

  subgraph UI["popup.* · Extension Popup"]
    Feed["Grouped Live Feed & Controls"]
  end

  Hooks -- "TYPING_EVENT & TYPING_STATE" --> Bridge
  Bridge --> Toast
  Bridge -- "LOG_TYPING_EVENT / RESOLVE_UID" --> Worker
  Store <-->|"chrome.storage.local"| UI
  UI -- "GET_STATUS / SET_MANUAL_TYPING" --> Bridge
  Bridge <--> Mirror
  Bridge <--> Manual
```

| File | Responsibility |
|---|---|
| `manifest.json` | Chrome Manifest V3 configuration; runs `injected.js` in `MAIN` world at `document_start` and `content.js` in `ISOLATED` world on `facebook.com`. |
| `injected.js` | Hooks `WebSocket`, `SharedWorker`, `Worker`, and `MessagePort`; parses incoming typing frames; drives reactive mirrors and manual hold-typing pulses. |
| `content.js` | Syncs storage settings into the page context, bridges runtime requests, and mounts the CSS-isolated Shadow DOM in-page toast. |
| `background.js` | Serializes read-modify-write updates to `chrome.storage.local`, deduplicates bursts, flashes the toolbar badge, and resolves entity IDs and display names. |
| `popup.html` / `popup.css` / `popup.js` | Minimalist zero-layout-shift interface with bilingual localization (`en` / `vi`), live search, per-contact actions, and connection diagnostics. |

---

## Installation

1. Download the latest **`typing-detector-v*.zip`** from [**Releases**](https://github.com/havaem/typing-detector/releases) and extract it, or clone the repository:
   ```bash
   git clone https://github.com/havaem/typing-detector.git
   ```
2. Open `chrome://extensions` in Chrome (or `edge://extensions` / `brave://extensions`) and enable **Developer mode** in the top-right corner.
3. Click **Load unpacked** and select the extracted `typing-detector` folder.
4. Open [facebook.com](https://www.facebook.com) (logged in) or reload any existing Facebook tab so the `document_start` scripts attach cleanly.

---

## Usage & Controls

| Control | Action |
|---|---|
| **Auto-reply switch** | Enables or disables automatic typing mirroring for incoming 1-on-1 typing indicators. |
| **Manage (Ignored list)** | View, remove, or pre-add contacts by Facebook UID or profile link whose typing should not trigger auto-reply. |
| **Chat bubble icon** on a row | Starts or stops **Manual Hold Typing** for that person continuously until toggled off. |
| **Slash-circle icon** on a row | Adds or removes that person from the auto-reply ignore list in one click. |
| **`Get name` pill** | Resolves and caches a contact's Facebook display name when only their numeric UID is initially known. |
| **Row click / chevron** | Expands up to the 10 most recent typing timestamps for that contact. |
| **`⋯` Menu → Facebook toast** | Toggles the floating in-page Facebook alert and selects its screen corner (`Top left`, `Top right`, `Bottom left`, `Bottom right`). |

> **Current Scope:** Designed specifically for 1-on-1 direct chats on `facebook.com`. Group chats and `messenger.com` are not supported yet.

---

## Privacy & Security

- **100% Local Storage:** All typing logs, cached names, and preferences stay exclusively inside your browser's `chrome.storage.local`.
- **Zero External Servers:** No analytics, no telemetry, and no third-party network calls. The only HTTP request the extension ever performs is directly to `facebook.com` when resolving an internal entity ID or profile name.
- **Minimal Permissions:** Requests only `storage` and host access to `facebook.com` / `*.facebook.com`.

---

<div align="center">
  <sub>Built by <a href="https://github.com/havaem">@havaem</a> · Released under the <a href="LICENSE">MIT License</a></sub>
</div>
