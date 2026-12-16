# Typing Detector

English | [Tiếng Việt](README.vi.md)

A Chrome extension, Manifest V3, that shows **who is typing a message to you** on Facebook in real time, keeps a history, and can send the typing indicator back to them.

By [havaem](https://github.com/havaem). Version `1.2.3`.

## Preview

![Popup live monitoring, manual typing, ignore list, and toast position settings](docs/preview-popup.png)

![In-page floating typing toast on Facebook](docs/preview-toast.png)

## Features

- Detects typing in direct chats on `facebook.com`.
- Groups recent activity by person, with a typing count and the latest times.
- Live status that tells you whether monitoring works: Facebook not open, tab needs a reload, not logged in, or connected.
- Optional auto-reply that mirrors the typing indicator while the other person types, and stops when they stop or after 5 seconds of silence, with a per-person ignore list so you can skip specific contacts while keeping auto-reply on.
- Manual hold-typing button per contact to actively send a continuous typing indicator until you turn it off.
- Minimal floating toast directly inside `facebook.com` when someone types in another chat, with configurable four-corner placement and one-click navigation to that conversation.
- Keeps the latest 200 events in `chrome.storage.local`, with search and delete.
- English and Vietnamese interface.

Group chats are not supported yet.

## Install

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and select this folder.
3. Log in to [facebook.com](https://www.facebook.com) and keep a tab open. Detection needs a Facebook tab.
4. Open the extension popup.

## Structure

| File | Role |
|---|---|
| `injected.js` | Runs in the page, hooks WebSocket and workers, detects typing, sends the mirrored indicator |
| `content.js` | Bridge between the page and the background worker |
| `background.js` | Service worker that stores logs, shows the badge and resolves user IDs |
| `popup.*` | Popup interface |

## Privacy

Data stays in your browser. The only request the extension makes is to `facebook.com`, to turn an internal ID into a profile ID.
