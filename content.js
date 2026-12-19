/**
 * Typing Detector - content script, isolated world.
 * Bridges the page script injected.js and the service worker background.js,
 * and renders lightweight in-page typing toasts inside a Shadow DOM host.
 * Author: havaem
 */

(() => {
  const MSG_FROM_INJECTED = 'TYPING_DETECTOR_INJECTED';
  const MSG_FROM_CONTENT = 'TYPING_DETECTOR_CONTENT';
  const DEFAULT_SETTINGS = {
    autoReplyEnabled: true,
    autoFetchNameEnabled: true,
    consoleLogEnabled: false,
    inPageToastEnabled: true,
    inPageToastPosition: 'bottom-left',
    soundAlertMode: 'off',
    pinnedUserIds: [],
    ignoredUserIds: []
  };
  const VALID_TOAST_POSITIONS = new Set(['top-left', 'top-right', 'bottom-left', 'bottom-right']);
  const VALID_SOUND_MODES = new Set(['off', 'all', 'pinned']);

  const REQUEST_TIMEOUT_MS = 800;
  const TOAST_INACTIVITY_MS = 5500;
  const DISMISS_COOLDOWN_MS = 6000;
  const SOUND_COOLDOWN_MS = 4000;
  const MAX_TOASTS = 3;

  const TOAST_TEXT = {
    vi: {
      typing: 'Đang gõ...',
      typingMirrored: 'Đang gõ... · Đang phản hồi',
      openChat: 'Mở đoạn chat',
      close: 'Đóng'
    },
    en: {
      typing: 'Typing...',
      typingMirrored: 'Typing... · Auto-replying',
      openChat: 'Open chat',
      close: 'Close'
    }
  };

  const TOAST_CSS = `
    :host {
      all: initial;
      position: fixed;
      left: 18px;
      bottom: 18px;
      z-index: 2147483647;
      pointer-events: none;
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    }
    :host([data-pos="bottom-left"]) {
      left: 18px;
      bottom: 18px;
      right: auto;
      top: auto;
    }
    :host([data-pos="bottom-right"]) {
      right: 18px;
      bottom: 18px;
      left: auto;
      top: auto;
    }
    :host([data-pos="top-left"]) {
      left: 18px;
      top: 68px;
      right: auto;
      bottom: auto;
    }
    :host([data-pos="top-right"]) {
      right: 18px;
      top: 68px;
      left: auto;
      bottom: auto;
    }
    .stack {
      display: flex;
      flex-direction: column;
      gap: 8px;
      align-items: flex-start;
    }
    :host([data-pos="bottom-right"]) .stack,
    :host([data-pos="top-right"]) .stack {
      align-items: flex-end;
    }
    .toast {
      pointer-events: auto;
      min-width: 220px;
      max-width: 290px;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 10px 10px 12px;
      background: #FFFFFF;
      color: #16181D;
      border: 1px solid #E6E8EC;
      border-left: 3px solid #1A6BFF;
      border-radius: 12px;
      box-shadow: 0 8px 24px rgba(16, 24, 40, 0.14);
      cursor: pointer;
      box-sizing: border-box;
      opacity: 0;
      transform: translateY(8px);
      transition: opacity 0.16s ease, transform 0.16s ease, border-color 0.15s ease;
    }
    :host([data-pos="top-left"]) .toast,
    :host([data-pos="top-right"]) .toast {
      transform: translateY(-8px);
    }
    .toast.show,
    :host([data-pos="top-left"]) .toast.show,
    :host([data-pos="top-right"]) .toast.show {
      opacity: 1;
      transform: translateY(0);
    }
    .toast:hover {
      border-color: #CBD5E1;
      border-left-color: #1A6BFF;
    }
    .dots {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 6px 8px;
      border-radius: 999px;
      background: #EBF2FF;
      flex-shrink: 0;
    }
    .dot {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: #1A6BFF;
      animation: td-blink 1.2s infinite ease-in-out;
    }
    .dot:nth-child(2) { animation-delay: 0.2s; }
    .dot:nth-child(3) { animation-delay: 0.4s; }
    @keyframes td-blink {
      0%, 80%, 100% { opacity: 0.3; }
      40% { opacity: 1; }
    }
    .body {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .name {
      font-size: 13px;
      font-weight: 600;
      line-height: 1.25;
      color: #16181D;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    .name.is-id {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12px;
      font-weight: 500;
    }
    .meta {
      font-size: 11px;
      font-weight: 600;
      line-height: 1.2;
      color: #1A6BFF;
    }
    .close {
      width: 22px;
      height: 22px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      border: none;
      border-radius: 50%;
      background: transparent;
      color: #6E7684;
      font-size: 16px;
      line-height: 1;
      cursor: pointer;
      padding: 0;
    }
    .close:hover {
      background: #F4F5F7;
      color: #16181D;
    }
    /* Facebook marks its own dark theme with this class on <html> */
    :host-context(.__fb-dark-mode) .toast {
      background: #242526;
      color: #E4E6EB;
      border-color: #3E4042;
      border-left-color: #6BA1FF;
    }
    :host-context(.__fb-dark-mode) .name { color: #E4E6EB; }
    :host-context(.__fb-dark-mode) .meta { color: #6BA1FF; }
    :host-context(.__fb-dark-mode) .dots { background: #22314D; }
    :host-context(.__fb-dark-mode) .dot { background: #6BA1FF; }
    :host-context(.__fb-dark-mode) .close { color: #B0B3B8; }
    :host-context(.__fb-dark-mode) .close:hover {
      background: #3A3B3C;
      color: #E4E6EB;
    }
    @media (prefers-reduced-motion: reduce) {
      .toast { transition: none; }
      .dot { animation: none; }
    }
  `;

  let currentSettings = { ...DEFAULT_SETTINGS };
  let savedNames = {};
  let customNames = {};
  let currentLang = 'vi';

  let toastHost = null;
  let toastStack = null;
  let audioCtx = null;
  const activeToasts = new Map(); // senderId -> toast state
  const dismissedUntil = new Map(); // senderId -> timestamp
  const lastSoundBySender = new Map(); // senderId -> timestamp

  const postToPage = (message) => window.postMessage({ source: MSG_FROM_CONTENT, ...message }, '*');
  const sendToBackground = (message) => chrome.runtime.sendMessage(message);

  const getToastStrings = () => TOAST_TEXT[currentLang] || TOAST_TEXT.vi;

  function isResolvedName(senderId, name) {
    return Boolean(name && name !== senderId && !/^\d+$/.test(name));
  }

  function getDisplayName(senderId) {
    const custom = customNames[senderId];
    if (isResolvedName(senderId, custom)) return custom;
    const saved = savedNames[senderId];
    return isResolvedName(senderId, saved) ? saved : senderId;
  }

  function playTypingChime() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      const now = audioCtx.currentTime;
      const notes = [587.33, 880];
      notes.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        const start = now + idx * 0.085;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.07, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(start);
        osc.stop(start + 0.19);
      });
    } catch (e) {}
  }

  function isSenderPinned(senderId, previousSenderId) {
    const list = Array.isArray(currentSettings.pinnedUserIds) ? currentSettings.pinnedUserIds : [];
    if (list.length === 0) return false;
    return list.includes(senderId) || Boolean(previousSenderId && list.includes(previousSenderId));
  }

  function maybePlayTypingSound(senderId, payload) {
    if (!payload || !payload.isNewSession) return;
    const mode = VALID_SOUND_MODES.has(currentSettings.soundAlertMode) ? currentSettings.soundAlertMode : 'off';
    if (mode === 'off') return;
    if (mode === 'pinned' && !isSenderPinned(senderId, payload.previousSenderId)) return;
    if (payload.isCurrentChat && document.visibilityState === 'visible') return;

    const now = Date.now();
    if (now < (dismissedUntil.get(senderId) || 0)) return;
    if (now - (lastSoundBySender.get(senderId) || 0) < SOUND_COOLDOWN_MS) return;

    lastSoundBySender.set(senderId, now);
    playTypingChime();
  }

  function getToastPosition() {
    const pos = currentSettings.inPageToastPosition;
    return VALID_TOAST_POSITIONS.has(pos) ? pos : 'bottom-left';
  }

  function applyToastPosition() {
    if (toastHost) {
      toastHost.setAttribute('data-pos', getToastPosition());
    }
  }

  function ensureToastContainer() {
    if (toastStack && toastHost && toastHost.isConnected) {
      applyToastPosition();
      return toastStack;
    }
    if (!document.documentElement) return null;

    toastHost = document.createElement('div');
    toastHost.id = 'typing-detector-toast-root';
    applyToastPosition();
    const shadow = toastHost.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = TOAST_CSS;
    shadow.appendChild(style);

    toastStack = document.createElement('div');
    toastStack.className = 'stack';
    shadow.appendChild(toastStack);

    document.documentElement.appendChild(toastHost);
    return toastStack;
  }

  function removeToast(senderId, markDismissed = false) {
    const entry = activeToasts.get(senderId);
    if (markDismissed) {
      dismissedUntil.set(senderId, Date.now() + DISMISS_COOLDOWN_MS);
    }
    if (!entry) return;

    clearTimeout(entry.timer);
    activeToasts.delete(senderId);
    entry.el.classList.remove('show');
    setTimeout(() => {
      if (entry.el.parentNode) entry.el.parentNode.removeChild(entry.el);
    }, 170);
  }

  function clearAllToasts() {
    for (const senderId of [...activeToasts.keys()]) {
      removeToast(senderId, false);
    }
  }

  function refreshActiveToastLabels() {
    const t = getToastStrings();
    for (const [senderId, entry] of activeToasts.entries()) {
      const displayName = getDisplayName(senderId);
      const hasName = isResolvedName(senderId, displayName);
      entry.nameEl.textContent = displayName;
      entry.nameEl.className = `name${hasName ? '' : ' is-id'}`;
      entry.metaEl.textContent = entry.mirrored ? t.typingMirrored : t.typing;
      entry.el.title = t.openChat;
      entry.closeEl.setAttribute('aria-label', t.close);
    }
  }

  function migrateActiveToastKey(fromId, toId) {
    if (!fromId || !toId || fromId === toId || !activeToasts.has(fromId)) return;
    if (activeToasts.has(toId)) {
      removeToast(fromId, false);
      return;
    }
    const entry = activeToasts.get(fromId);
    activeToasts.delete(fromId);
    entry.senderId = toId;
    clearTimeout(entry.timer);
    entry.timer = setTimeout(() => removeToast(entry.senderId, false), TOAST_INACTIVITY_MS);
    activeToasts.set(toId, entry);
    refreshActiveToastLabels();
  }

  function showTypingToast(senderId, options = {}) {
    if (currentSettings.inPageToastEnabled === false) return;
    const until = dismissedUntil.get(senderId) || 0;
    if (Date.now() < until) return;

    const existing = activeToasts.get(senderId);
    if (existing) {
      if (typeof options.mirrored === 'boolean') {
        existing.mirrored = options.mirrored;
      }
      refreshActiveToastLabels();
      clearTimeout(existing.timer);
      existing.timer = setTimeout(() => removeToast(existing.senderId, false), TOAST_INACTIVITY_MS);
      return;
    }

    const stack = ensureToastContainer();
    if (!stack) return;

    // Keep at most MAX_TOASTS visible by evicting the oldest entry
    while (activeToasts.size >= MAX_TOASTS) {
      const oldestKey = activeToasts.keys().next().value;
      removeToast(oldestKey, false);
    }

    const t = getToastStrings();
    const displayName = getDisplayName(senderId);
    const hasName = isResolvedName(senderId, displayName);
    const mirrored = !!options.mirrored;

    const el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.title = t.openChat;

    const dots = document.createElement('div');
    dots.className = 'dots';
    dots.setAttribute('aria-hidden', 'true');
    dots.innerHTML = '<span class="dot"></span><span class="dot"></span><span class="dot"></span>';

    const body = document.createElement('div');
    body.className = 'body';

    const nameEl = document.createElement('div');
    nameEl.className = `name${hasName ? '' : ' is-id'}`;
    nameEl.textContent = displayName;

    const metaEl = document.createElement('div');
    metaEl.className = 'meta';
    metaEl.textContent = mirrored ? t.typingMirrored : t.typing;

    body.appendChild(nameEl);
    body.appendChild(metaEl);

    const entry = { senderId, el, nameEl, metaEl, closeEl: null, timer: null, mirrored };

    const closeEl = document.createElement('button');
    closeEl.type = 'button';
    closeEl.className = 'close';
    closeEl.setAttribute('aria-label', t.close);
    closeEl.innerHTML = '&times;';
    closeEl.addEventListener('click', (e) => {
      e.stopPropagation();
      removeToast(entry.senderId, true);
    });
    entry.closeEl = closeEl;

    el.addEventListener('click', () => {
      const targetId = entry.senderId;
      removeToast(targetId, true);
      window.open(`https://www.facebook.com/messages/t/${encodeURIComponent(targetId)}`, '_blank', 'noopener,noreferrer');
    });

    el.appendChild(dots);
    el.appendChild(body);
    el.appendChild(closeEl);
    stack.appendChild(el);

    entry.timer = setTimeout(() => removeToast(entry.senderId, false), TOAST_INACTIVITY_MS);
    activeToasts.set(senderId, entry);

    requestAnimationFrame(() => el.classList.add('show'));
  }

  function handleTypingState(payload) {
    if (!payload || !payload.senderId) return;
    const senderId = String(payload.senderId).trim();
    if (!senderId) return;

    if (payload.previousSenderId) {
      migrateActiveToastKey(String(payload.previousSenderId).trim(), senderId);
    }

    if (!payload.isTyping) {
      dismissedUntil.delete(senderId);
      removeToast(senderId, false);
      return;
    }

    maybePlayTypingSound(senderId, payload);

    if (payload.isCurrentChat && document.visibilityState === 'visible') {
      return;
    }
    showTypingToast(senderId, { mirrored: !!payload.mirrored });
  }

  // Push settings down to the page context, now and whenever the popup changes them
  chrome.storage.local.get(['settings', 'names', 'customNames', 'language'], (res) => {
    currentSettings = { ...DEFAULT_SETTINGS, ...(res.settings || {}) };
    if (res.names && typeof res.names === 'object') savedNames = res.names;
    if (res.customNames && typeof res.customNames === 'object') customNames = res.customNames;
    if (res.language) currentLang = res.language;
    postToPage({ type: 'SETTINGS_UPDATE', settings: currentSettings });
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;
    if (changes.settings) {
      currentSettings = { ...DEFAULT_SETTINGS, ...(changes.settings.newValue || {}) };
      postToPage({ type: 'SETTINGS_UPDATE', settings: currentSettings });
      applyToastPosition();
      if (currentSettings.inPageToastEnabled === false) clearAllToasts();
    }
    if (changes.names) {
      savedNames = changes.names.newValue || {};
      refreshActiveToastLabels();
    }
    if (changes.customNames) {
      customNames = changes.customNames.newValue || {};
      refreshActiveToastLabels();
    }
    if (changes.language && changes.language.newValue) {
      currentLang = changes.language.newValue;
      refreshActiveToastLabels();
    }
  });

  // Popup asks whether monitoring is alive or toggles manual typing in this tab
  const pendingPageRequests = new Map();
  let requestSeq = 0;

  function requestPage(type, extra, sendResponse, fallbackValue = null) {
    const id = ++requestSeq;
    const timer = setTimeout(() => {
      pendingPageRequests.delete(id);
      sendResponse(fallbackValue);
    }, REQUEST_TIMEOUT_MS);
    pendingPageRequests.set(id, (result) => {
      clearTimeout(timer);
      sendResponse(result);
    });
    postToPage({ type, id, ...extra });
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!message || !message.action) return false;

    if (message.action === 'GET_STATUS') {
      requestPage('STATUS_REQUEST', {}, sendResponse, null);
      return true;
    }

    if (message.action === 'SET_MANUAL_TYPING') {
      requestPage(
        'MANUAL_TYPING_SET',
        { targetId: message.targetId, active: !!message.active },
        sendResponse,
        { ok: false, active: false, manualTypingIds: [] }
      );
      return true;
    }

    return false;
  });

  // Events from injected.js
  window.addEventListener('message', (event) => {
    if (event.source !== window) return;

    const data = event.data;
    if (!data || data.source !== MSG_FROM_INJECTED) return;

    if (data.type === 'STATUS_RESPONSE') {
      const respond = pendingPageRequests.get(data.id);
      if (respond) {
        pendingPageRequests.delete(data.id);
        respond(data.status);
      }
    } else if (data.type === 'MANUAL_TYPING_RESULT') {
      const respond = pendingPageRequests.get(data.id);
      if (respond) {
        pendingPageRequests.delete(data.id);
        respond({
          ok: !!data.ok,
          active: !!data.active,
          manualTypingIds: Array.isArray(data.manualTypingIds) ? data.manualTypingIds : []
        });
      }
    } else if (data.type === 'TYPING_STATE' && data.payload) {
      handleTypingState(data.payload);
    } else if (data.type === 'TYPING_EVENT' && data.payload && data.payload.senderId) {
      // The worker may be waking up; a dropped message is acceptable
      sendToBackground({ action: 'LOG_TYPING_EVENT', payload: data.payload }).catch(() => {});
    } else if (data.type === 'TYPING_SESSION_END' && data.payload && data.payload.senderId) {
      sendToBackground({ action: 'COMPLETE_TYPING_EVENT', payload: data.payload }).catch(() => {});
    } else if (data.type === 'RESOLVE_UID' && data.id) {
      sendToBackground({ action: 'RESOLVE_UID', id: data.id })
        .then((res) => {
          if (res && res.canonicalId) {
            postToPage({ type: 'RESOLVED_UID', id: data.id, canonicalId: res.canonicalId });
          }
        })
        .catch(() => {});
    }
  });
})();
