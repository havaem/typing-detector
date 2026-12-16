/**
 * Typing Detector - background service worker
 * Stores typing logs, manages the badge indicator and resolves entity IDs and profile names.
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
  /"profile_id":\s*"?(1000\d{10,12})"?/i
];
const BOGUS_NAME_RE = /^(?:create story|tạo tin|messenger user|stories|reels)$/i;
const INVALID_PROFILE_NAME_RE = /^(?:facebook|messenger|meta|log in|log into facebook|log in to facebook|login|sign up|đăng nhập|đăng nhập facebook|đăng ký|content not found|page not found|không tìm thấy nội dung|không tìm thấy trang|hiện không xem được nội dung này|this content isn't available right now|this content isn't available at the moment|you're temporarily blocked|you’re temporarily blocked|bạn tạm thời bị chặn|error|lỗi|home|trang chủ|watch|marketplace|groups|nhóm|gaming|notifications|thông báo|create story|tạo tin|messenger user|stories|reels|người dùng facebook|facebook user)$/i;

const HTML_FETCH_HEADERS = {
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
};

const DEFAULT_SETTINGS = {
  autoReplyEnabled: true,
  consoleLogEnabled: false,
  inPageToastEnabled: true,
  inPageToastPosition: 'bottom-left',
  ignoredUserIds: []
};

const uidResolutionCache = new Map();
const nameResolutionCache = new Map();
const pendingResolutions = new Map(); // id -> in-flight promise
const pendingNameFetches = new Map(); // id -> in-flight promise
let badgeTimer = null;
let storageQueue = Promise.resolve(); // serialises read-modify-write on `logs`

const isCanonicalUid = (id) => CANONICAL_UID_RE.test(String(id));

function formatTimeString(ts) {
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function decodeHtmlEntities(str) {
  if (!str) return '';
  return str
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function decodeJsonString(raw) {
  if (!raw) return '';
  try {
    return JSON.parse(`"${raw}"`);
  } catch (e) {
    return raw;
  }
}

function cleanProfileName(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\(\d+\+?\)\s*/, '')
    .replace(/\s*[|\-–—·•]\s*Facebook\s*$/i, '')
    .trim();

  if (!cleaned || cleaned.length > 100 || /^\d+$/.test(cleaned)) return null;
  if (/^https?:\/\//i.test(cleaned) || /facebook\.com/i.test(cleaned)) return null;
  if (INVALID_PROFILE_NAME_RE.test(cleaned)) return null;
  if (/^(?:log in|đăng nhập|facebook\b)/i.test(cleaned)) return null;
  return cleaned;
}

function extractCanonicalUidFromHtml(html, viewerId) {
  if (!html) return null;
  for (const re of ENTITY_ID_HTML_RES) {
    const match = html.match(re);
    if (match && match[1] && match[1] !== viewerId) return match[1];
  }
  return null;
}

function extractProfileNameFromHtml(html, targetIds = []) {
  if (!html) return null;

  const metaPatterns = [
    /<meta\s+[^>]*?(?:property=["']og:title["']|name=["']twitter:title["'])[^>]*?content=["']([^"']+)["']/i,
    /<meta\s+[^>]*?content=["']([^"']+)["'][^>]*?(?:property=["']og:title["']|name=["']twitter:title["'])/i
  ];
  for (const re of metaPatterns) {
    const match = html.match(re);
    const name = match && cleanProfileName(decodeHtmlEntities(match[1]));
    if (name) return name;
  }

  const cometMetaMatch = html.match(/"meta":\{"title":"((?:\\.|[^"\\])+)"/);
  if (cometMetaMatch) {
    const name = cleanProfileName(decodeJsonString(cometMetaMatch[1]));
    if (name) return name;
  }

  for (const uid of targetIds) {
    if (!uid) continue;
    const escapedUid = String(uid).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const userPatterns = [
      new RegExp(`"__typename":"User","id":"${escapedUid}","name":"((?:\\\\.|[^"\\\\])+)"`),
      new RegExp(`"id":"${escapedUid}"[^{}]{0,250}?"name":"((?:\\\\.|[^"\\\\])+)"`),
      new RegExp(`"name":"((?:\\\\.|[^"\\\\])+)"[^{}]{0,250}?"id":"${escapedUid}"`)
    ];
    for (const re of userPatterns) {
      const match = html.match(re);
      const name = match && cleanProfileName(decodeJsonString(match[1]));
      if (name) return name;
    }
  }

  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  if (titleMatch) {
    const name = cleanProfileName(decodeHtmlEntities(titleMatch[1]));
    if (name) return name;
  }

  return null;
}

/**
 * Run a read-modify-write on stored logs one at a time so concurrent events
 * can't overwrite each other. `mutate` receives the logs array and known names
 * map, and returns the array to save, or null to skip saving.
 */
function updateLogs(mutate) {
  storageQueue = storageQueue
    .then(async () => {
      const { logs, names } = await chrome.storage.local.get(['logs', 'names']);
      const knownNames = names && typeof names === 'object' ? names : {};
      for (const [k, v] of Object.entries(knownNames)) {
        if (v) nameResolutionCache.set(k, v);
      }
      const next = mutate(Array.isArray(logs) ? logs : [], knownNames);
      if (next) await chrome.storage.local.set({ logs: next });
    })
    .catch((err) => console.warn('[TypingDetector SW] storage update failed', err));
  return storageQueue;
}

async function fetchCanonicalUid(id) {
  const res = await fetch(`https://www.facebook.com/${encodeURIComponent(id)}`, {
    headers: HTML_FETCH_HEADERS
  });

  const urlMatch = res.url && res.url.match(REDIRECT_UID_RE);
  if (urlMatch) return urlMatch[1];

  const html = await res.text();
  const viewerMatch = html.match(/"USER_ID":"(\d+)"/) || html.match(/"ACCOUNT_ID":"(\d+)"/);
  const viewerId = viewerMatch ? viewerMatch[1] : null;
  return extractCanonicalUidFromHtml(html, viewerId);
}

async function fetchProfileInfo(id) {
  const res = await fetch(`https://www.facebook.com/${encodeURIComponent(id)}`, {
    headers: HTML_FETCH_HEADERS
  });

  const urlMatch = res.url && res.url.match(REDIRECT_UID_RE);
  const html = await res.text();
  const viewerMatch = html.match(/"USER_ID":"(\d+)"/) || html.match(/"ACCOUNT_ID":"(\d+)"/);
  const viewerId = viewerMatch ? viewerMatch[1] : null;

  const canonicalId = (urlMatch && urlMatch[1]) ||
    (isCanonicalUid(id) ? id : extractCanonicalUidFromHtml(html, viewerId));

  const targetIds = [...new Set([canonicalId, id].filter((x) => x && x !== viewerId))];
  let name = extractProfileNameFromHtml(html, targetIds);

  if (!name) {
    try {
      const publicTarget = canonicalId || id;
      const pubRes = await fetch(`https://www.facebook.com/${encodeURIComponent(publicTarget)}`, {
        credentials: 'omit',
        headers: HTML_FETCH_HEADERS
      });
      const pubHtml = await pubRes.text();
      name = extractProfileNameFromHtml(pubHtml, targetIds);
    } catch (e) {}
  }

  return { canonicalId: canonicalId || id, name };
}

/** Resolve a Meta entity ID like 6100... into a canonical profile UID like 1000.... */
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

async function saveSenderName(ids, name) {
  const validIds = [...new Set(ids.map((x) => String(x || '').trim()).filter(Boolean))];
  if (!name || validIds.length === 0) return;

  for (const id of validIds) nameResolutionCache.set(id, name);

  await updateLogs((logs, knownNames) => {
    const nextNames = { ...knownNames };
    for (const id of validIds) nextNames[id] = name;
    chrome.storage.local.set({ names: nextNames });

    let updated = false;
    const idSet = new Set(validIds);
    const next = logs.map((item) => {
      if (idSet.has(item.senderId) && item.name !== name) {
        updated = true;
        return { ...item, name };
      }
      return item;
    });
    return updated ? next : null;
  });
}

async function resolveProfileName(id) {
  const strId = String(id || '').trim();
  if (!strId) return { success: false, id: strId, name: null };

  if (!pendingNameFetches.has(strId)) {
    const task = fetchProfileInfo(strId)
      .then(async ({ canonicalId, name }) => {
        const resolvedId = canonicalId || strId;
        if (resolvedId !== strId) {
          uidResolutionCache.set(strId, resolvedId);
          await updateStoredSenderIds(strId, resolvedId);
        }
        if (name) {
          await saveSenderName([strId, resolvedId], name);
          return { success: true, id: resolvedId, name };
        }
        return { success: false, id: resolvedId, name: null };
      })
      .catch((err) => {
        console.warn(`[TypingDetector SW] Error fetching name for ${strId}`, err);
        return { success: false, id: strId, name: null };
      })
      .finally(() => pendingNameFetches.delete(strId));
    pendingNameFetches.set(strId, task);
  }
  return pendingNameFetches.get(strId);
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

async function updateStoredSenderIds(fromId, toId) {
  await updateLogs((logs, knownNames) => {
    let updated = false;
    const resolvedName = knownNames[toId] || knownNames[fromId] || nameResolutionCache.get(toId) || nameResolutionCache.get(fromId);
    const next = logs.map((item) => {
      if (item.senderId === fromId || item.name === fromId) {
        updated = true;
        const existingName = item.name && item.name !== fromId && !/^\d+$/.test(item.name) ? item.name : null;
        return { ...item, senderId: toId, name: resolvedName || existingName || toId };
      }
      return item;
    });
    return updated ? next : null;
  });

  try {
    const { settings } = await chrome.storage.local.get(['settings']);
    if (settings && Array.isArray(settings.ignoredUserIds) && settings.ignoredUserIds.includes(fromId)) {
      const nextIgnored = [...new Set(settings.ignoredUserIds.map((id) => (id === fromId ? toId : id)))];
      await chrome.storage.local.set({ settings: { ...settings, ignoredUserIds: nextIgnored } });
    }
  } catch (e) {}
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
    name: nameResolutionCache.get(senderId) || senderId,
    receiver: String(payload.receiver || 'You').trim(),
    isGroup: false,
    status: payload.status || 'typing',
    timestamp: payload.timestamp || now,
    timeStr: payload.timeStr || formatTimeString(now)
  };

  let isNewEntry = false;
  await updateLogs((logs, knownNames) => {
    const resolvedName = knownNames[entry.senderId] || knownNames[rawSenderId] || nameResolutionCache.get(entry.senderId);
    if (resolvedName) entry.name = resolvedName;

    // Same sender as the newest log within the window: just refresh its timestamp
    const top = logs[0];
    const isSameEntity = top &&
      (top.senderId || top.name) === entry.senderId &&
      top.receiver === entry.receiver &&
      !top.isGroup;

    if (isSameEntity && Math.abs(entry.timestamp - top.timestamp) < DEDUP_WINDOW_MS) {
      top.timestamp = entry.timestamp;
      top.timeStr = entry.timeStr;
      if (resolvedName) top.name = resolvedName;
      return logs;
    }

    isNewEntry = true;
    return [entry, ...logs].slice(0, MAX_LOGS); // newest first, capped
  });

  if (!isNewEntry) return;
  showTypingBadge();

  // Not a 1000... ID yet: resolve it in the background and patch the stored logs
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

    case 'FETCH_NAME':
      resolveProfileName(String(message.id || '').trim()).then((result) => sendResponse(result));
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
  chrome.storage.local.get(['settings', 'language', 'logs', 'names'], (res) => {
    const updates = {};
    if (!res.settings) updates.settings = DEFAULT_SETTINGS;
    if (!res.language) updates.language = 'en';
    if (!Array.isArray(res.logs)) updates.logs = [];
    if (!res.names || typeof res.names !== 'object') updates.names = {};

    if (Object.keys(updates).length > 0) chrome.storage.local.set(updates);
  });
});
