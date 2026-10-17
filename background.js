/**
 * Typing Detector For Messenger - Background Service Worker (Manifest V3)
 * Stores typing logs, manages badge indicators, and provides storage persistence.
 */

const MAX_LOGS = 200;
const CANONICAL_UID_RE = /^1000\d{10,12}$/;
const REDIRECT_UID_RE = /(?:id=|\/profile\.php\?id=|\/user\/)(1000\d{10,12})/;
const BOGUS_NAME_RE = /^(?:create story|tạo tin|messenger user|stories|reels)$/i;

const uidResolutionCache = new Map();

/**
 * Format timestamp into display string (HH:MM:SS)
 */
function formatTimeString(ts) {
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function isCanonicalUid(id) {
  return CANONICAL_UID_RE.test(String(id));
}

function extractCanonicalFromHtml(html) {
  const match = html.match(/"entity_id":"(1000\d{10,12})"/i) ||
                html.match(/"userID":"(1000\d{10,12})"/i) ||
                html.match(/\b(1000\d{10,12})\b/);
  return match ? (match[1] || match[0]) : null;
}

/**
 * Resolve Meta entity ID (e.g. 6100...) into canonical profile UID (1000...)
 */
async function resolveCanonicalUid(id) {
  if (!id) return id;
  const strId = String(id).trim();
  if (uidResolutionCache.has(strId)) {
    return uidResolutionCache.get(strId);
  }
  if (isCanonicalUid(strId)) {
    uidResolutionCache.set(strId, strId);
    return strId;
  }

  try {
    const res = await fetch(`https://www.facebook.com/${strId}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    let canonical = null;
    if (res.url) {
      const urlMatch = res.url.match(REDIRECT_UID_RE);
      if (urlMatch) canonical = urlMatch[1];
    }
    if (!canonical) {
      canonical = extractCanonicalFromHtml(await res.text());
    }

    if (canonical) {
      uidResolutionCache.set(strId, canonical);
      console.log(`[TypingDetector SW] 💡 Resolved entity "${strId}" ➔ Canonical UID "${canonical}"`);
      return canonical;
    }
  } catch (err) {
    console.warn('[TypingDetector SW] Error resolving UID for ' + strId, err);
  }

  return strId;
}

/**
 * Show a temporary "..." live indicator badge on the extension icon
 */
function showTypingBadge() {
  chrome.action.setBadgeText({ text: '...' });
  setTimeout(() => {
    chrome.action.setBadgeText({ text: '' });
  }, 4000);
}

/**
 * Replace captured entity IDs with their resolved canonical UID in stored logs
 */
function updateStoredSenderIds(fromId, toId) {
  chrome.storage.local.get(['logs'], (data) => {
    const currentLogs = Array.isArray(data.logs) ? data.logs : [];
    let updated = false;
    const nextLogs = currentLogs.map((item) => {
      if (item.senderId === fromId || item.name === fromId) {
        updated = true;
        return { ...item, senderId: toId, name: toId };
      }
      return item;
    });
    if (updated) {
      chrome.storage.local.set({ logs: nextLogs });
    }
  });
}

/**
 * Process and append a pure socket typing event to chrome.storage.local
 */
function handleLogTypingEvent(rawPayload) {
  if (!rawPayload || (!rawPayload.senderId && !rawPayload.name)) return;

  const rawSenderId = String(rawPayload.senderId || rawPayload.name).trim();
  if (!rawSenderId || BOGUS_NAME_RE.test(rawSenderId)) return;

  // Use cached canonical UID if available
  const senderId = uidResolutionCache.get(rawSenderId) || rawSenderId;
  const now = Date.now();

  const newLogEntry = {
    id: rawPayload.id || `${now}_${Math.random().toString(36).substring(2, 9)}`,
    senderId,
    threadId: rawPayload.threadId || senderId,
    name: senderId,
    receiver: String(rawPayload.receiver || 'You').trim(),
    isGroup: !!rawPayload.isGroup,
    status: rawPayload.status || 'typing',
    timestamp: rawPayload.timestamp || now,
    timeStr: rawPayload.timeStr || formatTimeString(now)
  };

  chrome.storage.local.get(['logs'], (res) => {
    let logs = Array.isArray(res.logs) ? res.logs : [];

    // Deduplication check: if top log has the same sender/receiver within 6s, update its timestamp
    const topLog = logs[0];
    const isSameEntity = topLog &&
      (topLog.senderId || topLog.name) === newLogEntry.senderId &&
      topLog.receiver === newLogEntry.receiver &&
      topLog.isGroup === newLogEntry.isGroup;

    if (isSameEntity && Math.abs(newLogEntry.timestamp - topLog.timestamp) < 6000) {
      topLog.timestamp = newLogEntry.timestamp;
      topLog.timeStr = newLogEntry.timeStr;
      chrome.storage.local.set({ logs });
      return;
    }

    // Prepend new log (newest first) and keep within capacity
    logs.unshift(newLogEntry);
    if (logs.length > MAX_LOGS) {
      logs = logs.slice(0, MAX_LOGS);
    }

    chrome.storage.local.set({ logs }, () => {
      console.log(`[TypingDetector SW] 💾 Saved typing event for "${newLogEntry.senderId}". Total logs: ${logs.length}`);
    });

    showTypingBadge();

    // If sender was an entity ID (not 1000...), asynchronously resolve and update storage
    if (!isCanonicalUid(rawSenderId)) {
      resolveCanonicalUid(rawSenderId).then((canonical) => {
        if (canonical && canonical !== rawSenderId) {
          updateStoredSenderIds(rawSenderId, canonical);
        }
      });
    }
  });
}

/**
 * Handle messages from content script or popup
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.action) return false;

  switch (message.action) {
    case 'RESOLVE_UID': {
      const id = String(message.id || '').trim();
      resolveCanonicalUid(id).then((canonicalId) => {
        sendResponse({ canonicalId });
      });
      return true; // Keep channel open for async response
    }

    case 'LOG_TYPING_EVENT':
      console.log('[TypingDetector SW] 🔔 Received LOG_TYPING_EVENT:', message.payload);
      handleLogTypingEvent(message.payload);
      sendResponse({ success: true });
      return false;

    case 'CLEAR_HISTORY':
      chrome.storage.local.set({ logs: [] }, () => {
        chrome.action.setBadgeText({ text: '' });
        sendResponse({ success: true });
      });
      return true; // Keep channel open for async response

    case 'GET_LOGS':
      chrome.storage.local.get(['logs'], (data) => {
        sendResponse({ logs: data.logs || [] });
      });
      return true;
  }

  return false;
});

// Initialize extension defaults on install or update
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(['settings', 'language', 'filter', 'logs'], (res) => {
    const updates = {};

    if (!res.settings) {
      updates.settings = {
        typingWhenSomeoneIsTyping: true,
        typingWhenGroupParticipantIsTyping: false
      };
    }
    if (!res.language) updates.language = 'en';
    if (!res.filter) updates.filter = 'all';
    if (!Array.isArray(res.logs)) updates.logs = [];

    if (Object.keys(updates).length > 0) {
      chrome.storage.local.set(updates);
    }
  });

  // Set badge background color to Messenger blue
  chrome.action.setBadgeBackgroundColor({ color: '#0084FF' });
});
