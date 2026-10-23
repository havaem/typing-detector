/**
 * Typing Detector For Messenger - Background Service Worker (Manifest V3)
 * Stores typing logs, manages the badge indicator and resolves entity IDs to profile UIDs.
 */

const MAX_LOGS = 200;
const DEDUP_WINDOW_MS = 6000;
const BADGE_MS = 4000;
const BADGE_COLOR = '#0084FF'; // Messenger blue

const CANONICAL_UID_RE = /^1000\d{10,12}$/;
const REDIRECT_UID_RE = /(?:id=|\/profile\.php\?id=|\/user\/)(1000\d{10,12})/;
const ENTITY_ID_HTML_RES = [
  /"entity_id":"(1000\d{10,12})"/i,
  /"userID":"(1000\d{10,12})"/i,
  /\b(1000\d{10,12})\b/
];
const BOGUS_NAME_RE = /^(?:create story|tạo tin|messenger user|stories|reels)$/i;

const DEFAULT_SETTINGS = { autoReplyEnabled: true };

const uidResolutionCache = new Map();
const pendingResolutions = new Map(); // id -> in-flight promise
let badgeTimer = null;
let storageQueue = Promise.resolve(); // serialises read-modify-write on `logs`

const isCanonicalUid = (id) => CANONICAL_UID_RE.test(String(id));

function formatTimeString(ts) {
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/**
 * Run a read-modify-write on stored logs one at a time so concurrent events
 * can't overwrite each other. `mutate` receives the logs array and returns the
 * array to save, or null to skip saving.
 */
function updateLogs(mutate) {
  storageQueue = storageQueue
    .then(async () => {
      const { logs } = await chrome.storage.local.get(['logs']);
      const next = mutate(Array.isArray(logs) ? logs : []);
      if (next) await chrome.storage.local.set({ logs: next });
    })
    .catch((err) => console.warn('[TypingDetector SW] storage update failed', err));
  return storageQueue;
}

async function fetchCanonicalUid(id) {
  const res = await fetch(`https://www.facebook.com/${id}`);

  const urlMatch = res.url && res.url.match(REDIRECT_UID_RE);
  if (urlMatch) return urlMatch[1];

  const html = await res.text();
  for (const re of ENTITY_ID_HTML_RES) {
    const match = html.match(re);
    if (match) return match[1];
  }
  return null;
}

/** Resolve a Meta entity ID (e.g. 6100...) into a canonical profile UID (1000...). */
async function resolveCanonicalUid(id) {
  if (!id) return id;
  const strId = String(id).trim();

  if (uidResolutionCache.has(strId)) return uidResolutionCache.get(strId);
  if (isCanonicalUid(strId)) {
    uidResolutionCache.set(strId, strId);
    return strId;
  }

  // Share one fetch between concurrent requests for the same id
  if (!pendingResolutions.has(strId)) {
    const task = fetchCanonicalUid(strId)
      .then((canonical) => {
        if (canonical) uidResolutionCache.set(strId, canonical);
        return canonical || strId;
      })
      .catch((err) => {
        console.warn(`[TypingDetector SW] Error resolving UID for ${strId}`, err);
        return strId;
      })
      .finally(() => pendingResolutions.delete(strId));
    pendingResolutions.set(strId, task);
  }
  return pendingResolutions.get(strId);
}

function showTypingBadge() {
  chrome.action.setBadgeText({ text: '...' });
  clearTimeout(badgeTimer);
  badgeTimer = setTimeout(() => chrome.action.setBadgeText({ text: '' }), BADGE_MS);
}

function clearBadge() {
  clearTimeout(badgeTimer);
  chrome.action.setBadgeText({ text: '' });
}

function updateStoredSenderIds(fromId, toId) {
  return updateLogs((logs) => {
    let updated = false;
    const next = logs.map((item) => {
      if (item.senderId === fromId || item.name === fromId) {
        updated = true;
        return { ...item, senderId: toId, name: toId };
      }
      return item;
    });
    return updated ? next : null;
  });
}

async function handleLogTypingEvent(payload) {
  if (!payload || (!payload.senderId && !payload.name)) return;
  if (payload.isGroup) return;

  const rawSenderId = String(payload.senderId || payload.name).trim();
  if (!rawSenderId || BOGUS_NAME_RE.test(rawSenderId)) return;

  const senderId = uidResolutionCache.get(rawSenderId) || rawSenderId;
  const now = Date.now();
  const entry = {
    id: payload.id || `${now}_${Math.random().toString(36).substring(2, 9)}`,
    senderId,
    threadId: payload.threadId || senderId,
    name: senderId,
    receiver: String(payload.receiver || 'You').trim(),
    isGroup: false,
    status: payload.status || 'typing',
    timestamp: payload.timestamp || now,
    timeStr: payload.timeStr || formatTimeString(now)
  };

  let isNewEntry = false;
  await updateLogs((logs) => {
    // Same sender as the newest log within the window: just refresh its timestamp
    const top = logs[0];
    const isSameEntity = top &&
      (top.senderId || top.name) === entry.senderId &&
      top.receiver === entry.receiver &&
      !top.isGroup;

    if (isSameEntity && Math.abs(entry.timestamp - top.timestamp) < DEDUP_WINDOW_MS) {
      top.timestamp = entry.timestamp;
      top.timeStr = entry.timeStr;
      return logs;
    }

    isNewEntry = true;
    return [entry, ...logs].slice(0, MAX_LOGS); // newest first, capped
  });

  if (!isNewEntry) return;
  showTypingBadge();

  // Entity ID (not 1000...): resolve in the background and patch the stored logs
  if (!isCanonicalUid(rawSenderId)) {
    const canonical = await resolveCanonicalUid(rawSenderId);
    if (canonical && canonical !== rawSenderId) await updateStoredSenderIds(rawSenderId, canonical);
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.action) return false;

  switch (message.action) {
    case 'RESOLVE_UID':
      resolveCanonicalUid(String(message.id || '').trim()).then((canonicalId) => sendResponse({ canonicalId }));
      return true; // async response

    case 'LOG_TYPING_EVENT':
      handleLogTypingEvent(message.payload);
      sendResponse({ success: true });
      return false;

    case 'CLEAR_HISTORY':
      updateLogs(() => []).then(() => {
        clearBadge();
        sendResponse({ success: true });
      });
      return true; // async response
  }

  return false;
});

chrome.action.setBadgeBackgroundColor({ color: BADGE_COLOR });

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(['settings', 'language', 'logs'], (res) => {
    const updates = {};
    if (!res.settings) updates.settings = DEFAULT_SETTINGS;
    if (!res.language) updates.language = 'en';
    if (!Array.isArray(res.logs)) updates.logs = [];

    if (Object.keys(updates).length > 0) chrome.storage.local.set(updates);
  });
});
