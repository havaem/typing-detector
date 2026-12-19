<div align="center">

<img src="icons/icon128.png" alt="Typing Detector Logo" width="76" height="76" />

# Typing Detector for Messenger

**Real-time typing session detection, exact typing durations, proactive hold-typing launcher, contact pinning, custom nicknames, and in-page Facebook alerts with optional Web Audio chimes.**

[![Release](https://img.shields.io/badge/Version-v1.5.0-1A6BFF?style=flat-square)](https://github.com/havaem/typing-detector/releases)
[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-0F172A?style=flat-square&logo=googlechrome&logoColor=white)](#installation)
[![Pure JavaScript](https://img.shields.io/badge/Vanilla%20JS-Zero%20Dependencies-F59E0B?style=flat-square&logo=javascript&logoColor=white)](#architecture)
[![Privacy](https://img.shields.io/badge/Privacy-100%25%20Local-16A34A?style=flat-square)](#privacy--security)
[![Languages](https://img.shields.io/badge/UI-English%20%7C%20Ti%E1%BA%BFng%20Vi%E1%BB%87t-475569?style=flat-square)](#key-features)
[![License: MIT](https://img.shields.io/badge/License-MIT-334155?style=flat-square)](LICENSE)

**English** · **[Tiếng Việt](README.vi.md)**

[Live Demo](#live-demo) · [Key Features](#key-features) · [Screenshots](#interface-snapshots) · [Architecture](#architecture) · [Installation](#installation) · [Controls](#usage--controls) · [Privacy](#privacy--security)

</div>

---

## Live Demo

<div align="center">
  <img src="docs/demo.gif" alt="Typing Detector v1.5 interactive feature walkthrough" width="100%" />
  <p><sub>5-scene walkthrough: live session &amp; auto-reply toast → expandable drawer with durations, pin, ignore &amp; remove → proactive Hold Typing launcher &amp; open chats → inline custom nickname → sound picker, 4-corner toast &amp; automatic dark mode (<a href="docs/demo.mp4">watch MP4</a>)</sub></p>
</div>

---

## Key Features

| Capability | What it does |
|---|---|
| **Reactive Sessions & Exact Durations** | Intercepts incoming 1-on-1 typing frames from LightSpeed DGW WebSockets, Armadillo E2EE SharedWorkers (`MessagePort`), and legacy MQTT streams on `facebook.com`. Tracks continuous typing as one real session with live elapsed seconds (`Typing... · 7s`), exact recorded durations (`14s`, `1m 05s`), multi-tab deduplication, and `Replied` badges. |
| **Proactive Hold Typing Launcher** | Hold a continuous outgoing typing indicator for **anyone on Facebook** from the toolbar launcher (`💬`)—enter any UID, `@username`, or profile/Messenger URL even if they have never typed to you, or pick **currently open Facebook chats** in one click. |
| **Reactive Auto-Reply Mirror & Ignore List** | Automatically mirrors typing back while the other person is typing and stops immediately when they pause or after 5 seconds of silence. Exclude specific contacts from auto-reply per row or pre-add them by UID, username, or link. |
| **In-Page Shadow DOM Toast & Web Audio Chime** | Displays a lightweight, CSS-isolated floating alert inside Facebook showing live `Typing... · Auto-replying` status with **4 configurable screen corners** and one-click chat opening, paired with an optional zero-permission **Web Audio chime** (`Off` / `All` / `Pinned`) audible even from background tabs. |
| **Pinning, Auto Names & Custom Nicknames** | Automatically resolves internal entity IDs (`6100…` → `1000…`) and fetches Facebook display names in the background (updating live toasts and popup in real time). Pin VIP contacts to the top of the feed, open their Messenger thread directly, and set persistent custom nicknames that are never overwritten. |
| **Local History Export & Diagnostics** | Stores up to 200 recent typing sessions locally, supports instant search across nicknames, Facebook names, and UIDs, exports grouped contact stats and full event history to `.json`, and reports live socket/login connection health. |

---

## Interface Snapshots

<div align="center">
  <img src="docs/preview-popup.png" alt="Popup views: live feed with pinned drawer, proactive Hold Typing launcher, and options menu in dark mode" width="100%" />
  <p><sub>Left: live timer, pinned drawer with durations &amp; nickname · Center: proactive Hold Typing launcher with open Facebook chats · Right: dark mode, typing sound picker, 4-corner toast picker &amp; JSON export</sub></p>
  <br />
  <img src="docs/preview-toast.png" alt="Floating Shadow DOM typing alerts on Facebook with live auto-reply indicator" width="100%" />
  <p><sub>CSS-isolated Shadow DOM toasts inside Facebook showing live auto-reply status, custom nicknames, and optional Web Audio chime alerts</sub></p>
</div>

---

## Architecture

```mermaid
flowchart LR
  subgraph Main["injected.js · MAIN World"]
    Hooks["WebSocket + SharedWorker + MessagePort Hooks"]
    Sessions["Reactive Typing Sessions & Open Chat Detection"]
    Mirror["Auto-Reply Mirror & Manual Hold-Typing"]
  end

  subgraph Isolated["content.js · ISOLATED World"]
    Bridge["Two-Way Message Bridge"]
    Toast["Shadow DOM Toast & Web Audio Chime"]
  end

  subgraph Worker["background.js · Service Worker"]
    Store["Serialized Storage Queue & Multi-Tab Merge"]
    Resolver["Auto UID/Name Resolver & Custom Nicknames"]
  end

  subgraph UI["popup.* · Extension Popup"]
    Feed["Pinned Feed, Drawer, Launcher & JSON Export"]
  end

  Hooks --> Sessions
  Sessions -- "TYPING_EVENT / TYPING_STATE / TYPING_SESSION_END" --> Bridge
  Bridge --> Toast
  Bridge -- "LOG / COMPLETE / RESOLVE_UID" --> Worker
  Store <-->|"chrome.storage.local"| UI
  UI -- "GET_STATUS / SET_MANUAL_TYPING" --> Bridge
  Bridge <--> Mirror
```

| File | Responsibility |
|---|---|
| `manifest.json` | Chrome Manifest V3 configuration; runs `injected.js` in `MAIN` world at `document_start` and `content.js` in `ISOLATED` world on `facebook.com`. |
| `injected.js` | Hooks `WebSocket`, `SharedWorker`, `Worker`, and `MessagePort`; tracks reactive incoming sessions, detects open Facebook chats, and drives mirror and hold-typing pulses. |
| `content.js` | Syncs preferences and names to page context, bridges runtime messages, renders Shadow DOM toasts with live reply status, and synthesizes optional Web Audio chimes. |
| `background.js` | Serializes storage writes, merges multi-tab sessions, records exact durations, flashes the toolbar badge, auto-resolves UIDs/names, and persists custom nicknames. |
| `popup.html` / `popup.css` / `popup.js` | Minimalist zero-layout-shift bilingual (`en` / `vi`) interface with live search, expandable drawers, pinning, inline nicknames, proactive hold-typing launcher, and JSON export. |

---

## Installation

1. Download the latest **`typing-detector-v*.zip`** from [**Releases**](https://github.com/havaem/typing-detector/releases) and extract it, or clone the repository:
   ```bash
   git clone https://github.com/havaem/typing-detector.git
   ```
2. Open `chrome://extensions` in Chrome (or `edge://extensions` / `brave://extensions`) and enable **Developer mode** in the top-right corner.
3. Click **Load unpacked** and select the extracted `typing-detector` folder.
4. Open [facebook.com](https://www.facebook.com) (logged in) or reload any open Facebook tab so the `document_start` scripts attach cleanly.

---

## Usage & Controls

| Control | Action |
|---|---|
| **Auto-reply switch** | Enables or disables automatic typing mirroring for incoming 1-on-1 typing indicators. |
| **Manage (Ignored list)** | View, remove, or pre-add contacts by Facebook UID, `@username`, or link whose typing should not trigger auto-reply. |
| **Toolbar chat-bubble button** | Opens the **Hold Typing Launcher** to target any UID, username, or link—or toggle currently open Facebook chats in one click. |
| **Chat bubble icon** on a row | Starts or stops **Manual Hold Typing** continuously for that contact. |
| **`Ignore`** in an expanded row | Adds or removes that contact from the auto-reply ignore list. |
| **Click any row / chevron** | Expands quick actions (**`Open chat`**, inline **`Rename`** nickname, **`Pin`** to top, **`Ignore`**, **`Remove`**) and up to 10 recent sessions with durations and `Replied` badges. |
| **`⋯` Menu → Toast & Sound** | Toggles the floating Facebook alert, picks its corner (`Top left`, `Top right`, `Bottom left`, `Bottom right`), and sets **Typing sound** (`Off` / `All` / `Pinned`). |
| **`⋯` Menu → Export history** | Downloads a local `.json` snapshot containing per-contact stats and full typing session history. |

> **Current Scope:** Designed specifically for 1-on-1 direct chats on `facebook.com`. Group chats and `messenger.com` are not supported yet.

---

## Privacy & Security

- **100% Local Storage:** All typing sessions, resolved names, custom nicknames, and settings stay strictly inside your browser's `chrome.storage.local`.
- **Zero External Servers:** No analytics, no telemetry, and no third-party network calls. The only HTTP request the extension ever performs is directly to `facebook.com` when resolving an entity ID or display name.
- **Minimal Permissions:** Requests only `storage` and host access to `facebook.com` / `*.facebook.com`—even audio chimes and JSON exports require zero extra permissions.

---

<div align="center">
  <sub>Built by <a href="https://github.com/havaem">@havaem</a> · Released under the <a href="LICENSE">MIT License</a></sub>
</div>
