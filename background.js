/**
 * Typing Detector - background service worker
 * Stores typing logs, manages the badge indicator and resolves entity IDs and profile names.
 */

const MAX_LOGS = 200;
const SESSION_MERGE_GAP_MS = 1800;
const MAX_ACTIVE_AGE_MS = 45000;
const LOOKUP_RETRY_BACKOFF_MS = 15 * 60 * 1000;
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
  autoFetchNameEnabled: true,
  consoleLogEnabled: false,
  inPageToastEnabled: true,
  inPageToastPosition: 'bottom-left',
  soundAlertMode: 'off',
  pinnedUserIds: [],
  ignoredUserIds: []
};

const uidResolutionCache = new Map();
const nameResolutionCache = new Map();
const pendingResolutions = new Map(); // id -> in-flight promise
const pendingNameFetches = new Map(); // id -> in-flight promise
let badgeTimer = null;
let storageQueue = Promise.resolve(); // serialises read-modify-write on storage

// Kept in session storage because the worker is often restarted within the backoff window
const markLookupFailed = (kind, id) => chrome.storage.session.set({ [`${kind}:${id}`]: Date.now() });

async function hasRecentLookupFailure(kind, id) {
  const key = `${kind}:${id}`;
  const data = await chrome.storage.session.get(key);
  return Date.now() - (data[key] || 0) < LOOKUP_RETRY_BACKOFF_MS;
}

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

function isValidDisplayName(senderId, value) {
  return Boolean(value && typeof value === 'string' && value !== senderId && !/^\d+$/.test(value));
}

function resolveBestName(senderId, knownNames, customNames, fallback = null) {
  if (customNames && isValidDisplayName(senderId, customNames[senderId])) {
    return customNames[senderId];
  }
  const known = (knownNames && knownNames[senderId]) || nameResolutionCache.get(senderId);
  if (isValidDisplayName(senderId, known)) {
    return known;
  }
  if (isValidDisplayName(senderId, fallback)) {
    return fallback;
  }
  return senderId;
}

/**
 * Run a serialized read-modify-write on stored state so concurrent events
 * cannot overwrite each other. `mutate` returns an object patch to save, or null.
 */
function updateStorage(mutate) {
  storageQueue = storageQueue
    .then(async () => {
      const data = await chrome.storage.local.get(['logs', 'names', 'customNames', 'settings']);
      const logs = Array.isArray(data.logs) ? data.logs : [];
      const knownNames = data.names && typeof data.names === 'object' ? data.names : {};
      const customNames = data.customNames && typeof data.customNames === 'object' ? data.customNames : {};
      const settings = data.settings && typeof data.settings === 'object'
        ? { ...DEFAULT_SETTINGS, ...data.settings }
        : { ...DEFAULT_SETTINGS };

      for (const [k, v] of Object.entries(knownNames)) {
        if (v) nameResolutionCache.set(k, v);
      }

      const patch = mutate({ logs, knownNames, customNames, settings });
      if (patch && Object.keys(patch).length > 0) {
        await chrome.storage.local.set(patch);
      }
    })
    .catch((err) => console.warn('[TypingDetector SW] storage update failed', err));
  return storageQueue;
}

async function fetchCanonicalUidAndName(id) {
  const res = await fetch(`https://www.facebook.com/${encodeURIComponent(id)}`, {
    headers: HTML_FETCH_HEADERS
  });

  const urlMatch = res.url && res.url.match(REDIRECT_UID_RE);
  const html = await res.text();
  const viewerMatch = html.match(/"USER_ID":"(\d+)"/) || html.match(/"ACCOUNT_ID":"(\d+)"/);
  const viewerId = viewerMatch ? viewerMatch[1] : null;
  const canonicalId = (urlMatch && urlMatch[1]) || extractCanonicalUidFromHtml(html, viewerId);
  const targetIds = [...new Set([canonicalId, id].filter((x) => x && x !== viewerId))];
  const name = extractProfileNameFromHtml(html, targetIds);

  return { canonicalId, name };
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
    const task = hasRecentLookupFailure('uid', strId)
      .then(async (failedRecently) => {
        if (failedRecently) return strId;
        const { canonicalId, name } = await fetchCanonicalUidAndName(strId);
        if (canonicalId) uidResolutionCache.set(strId, canonicalId);
        else await markLookupFailed('uid', strId);
        if (name) {
          await saveSenderName([strId, canonicalId], name);
        }
        return canonicalId || strId;
      })
      .catch(async (err) => {
        console.warn(`[TypingDetector SW] Error resolving UID for ${strId}`, err);
        await markLookupFailed('uid', strId);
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

  for (const id of validIds) {
    nameResolutionCache.set(id, name);
  }

  await updateStorage(({ logs, knownNames, customNames }) => {
    const nextNames = { ...knownNames };
    let namesChanged = false;
    for (const id of validIds) {
      if (nextNames[id] !== name) {
        nextNames[id] = name;
        namesChanged = true;
      }
    }

    let logsChanged = false;
    const idSet = new Set(validIds);
    const nextLogs = logs.map((item) => {
      if (!idSet.has(item.senderId)) return item;
      const preferred = resolveBestName(item.senderId, nextNames, customNames, name);
      if (item.name !== preferred) {
        logsChanged = true;
        return { ...item, name: preferred };
      }
      return item;
    });

    const patch = {};
    if (namesChanged) patch.names = nextNames;
    if (logsChanged) patch.logs = nextLogs;
    return patch;
  });
}

async function setCustomSenderName(id, rawCustomName) {
  const strId = String(id || '').trim();
  if (!strId) return { success: false, id: strId, customName: null, displayName: strId };

  const cleaned = typeof rawCustomName === 'string'
    ? rawCustomName.replace(/\s+/g, ' ').trim().slice(0, 80)
    : '';

  let displayName = strId;
  await updateStorage(({ logs, knownNames, customNames }) => {
    const nextCustom = { ...customNames };
    if (cleaned) {
      nextCustom[strId] = cleaned;
    } else {
      delete nextCustom[strId];
    }

    displayName = resolveBestName(strId, knownNames, nextCustom, null);
    let logsChanged = false;
    const nextLogs = logs.map((item) => {
      if (item.senderId === strId && item.name !== displayName) {
        logsChanged = true;
        return { ...item, name: displayName };
      }
      return item;
    });

    const patch = { customNames: nextCustom };
    if (logsChanged) patch.logs = nextLogs;
    return patch;
  });

  return { success: true, id: strId, customName: cleaned || null, displayName };
}

async function resolveProfileName(id, options = {}) {
  const strId = String(id || '').trim();
  if (!strId) return { success: false, id: strId, name: null };

  if (options.isAutomatic) {
    const cached = nameResolutionCache.get(strId);
    if (isValidDisplayName(strId, cached)) {
      return { success: true, id: strId, name: cached };
    }
    if (await hasRecentLookupFailure('name', strId)) {
      return { success: false, id: strId, name: null };
    }
  }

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
        await markLookupFailed('name', strId);
        await markLookupFailed('name', resolvedId);
        return { success: false, id: resolvedId, name: null };
      })
      .catch(async (err) => {
        console.warn(`[TypingDetector SW] Error fetching name for ${strId}`, err);
        await markLookupFailed('name', strId);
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
  if (!fromId || !toId || fromId === toId) return;

  await updateStorage(({ logs, knownNames, customNames, settings }) => {
    const patch = {};
    let nextCustom = customNames;

    if (customNames[fromId] && !customNames[toId]) {
      nextCustom = { ...customNames, [toId]: customNames[fromId] };
      delete nextCustom[fromId];
      patch.customNames = nextCustom;
    }

    const fallbackResolved = knownNames[fromId] || nameResolutionCache.get(fromId) || null;
    const bestName = resolveBestName(toId, knownNames, nextCustom, fallbackResolved);

    let logsUpdated = false;
    const nextLogs = logs.map((item) => {
      if (item.senderId === fromId || item.name === fromId) {
        logsUpdated = true;
        const existingName = isValidDisplayName(fromId, item.name) ? item.name : null;
        return {
          ...item,
          senderId: toId,
          threadId: item.threadId === fromId ? toId : item.threadId,
          name: isValidDisplayName(toId, bestName) ? bestName : (existingName || toId)
        };
      }
      return item;
    });
    if (logsUpdated) patch.logs = nextLogs;

    let settingsUpdated = false;
    const nextSettings = { ...settings };
    if (Array.isArray(settings.ignoredUserIds) && settings.ignoredUserIds.includes(fromId)) {
      nextSettings.ignoredUserIds = [...new Set(settings.ignoredUserIds.map((id) => (id === fromId ? toId : id)))];
      settingsUpdated = true;
    }
    if (Array.isArray(settings.pinnedUserIds) && settings.pinnedUserIds.includes(fromId)) {
      nextSettings.pinnedUserIds = [...new Set(settings.pinnedUserIds.map((id) => (id === fromId ? toId : id)))];
      settingsUpdated = true;
    }
    if (settingsUpdated) patch.settings = nextSettings;

    return patch;
  });
}

async function handleLogTypingEvent(payload) {
  if (!payload || (!payload.senderId && !payload.name)) return;
  if (payload.isGroup) return;

  const rawSenderId = String(payload.senderId || payload.name).trim();
  if (!rawSenderId || BOGUS_NAME_RE.test(rawSenderId)) return;

  const senderId = uidResolutionCache.get(rawSenderId) || rawSenderId;
  const now = Date.now();
  const startedAt = payload.timestamp || now;
  const sessionId = payload.id || `${startedAt}_${Math.random().toString(36).substring(2, 9)}`;
  const entry = {
    id: sessionId,
    sessionIds: [sessionId],
    senderId,
    threadId: payload.threadId || senderId,
    name: nameResolutionCache.get(senderId) || senderId,
    receiver: String(payload.receiver || 'You').trim(),
    isGroup: false,
    status: payload.status || 'typing',
    active: true,
    mirrored: !!payload.mirrored,
    durationMs: null,
    timestamp: startedAt,
    endedAt: null,
    timeStr: payload.timeStr || formatTimeString(startedAt)
  };

  let isNewEntry = false;
  let autoFetchEnabled = true;

  await updateStorage(({ logs, knownNames, customNames, settings }) => {
    autoFetchEnabled = settings.autoFetchNameEnabled !== false;
    const fallbackName = knownNames[rawSenderId] || customNames[rawSenderId] || null;
    entry.name = resolveBestName(entry.senderId, knownNames, customNames, fallbackName);

    const cleanedLogs = logs.map((item) => {
      if (item.active && now - item.timestamp >= MAX_ACTIVE_AGE_MS) {
        return { ...item, active: false };
      }
      return item;
    });

    const mergeIdx = cleanedLogs.findIndex((item) => {
      if (item.isGroup || item.receiver !== entry.receiver) return false;
      const sameSender = (item.senderId || item.name) === entry.senderId || item.senderId === rawSenderId;
      if (!sameSender) return false;
      if (item.active && now - item.timestamp < MAX_ACTIVE_AGE_MS) return true;
      const refTime = item.endedAt || item.timestamp;
      return Math.abs(entry.timestamp - refTime) < SESSION_MERGE_GAP_MS;
    });

    if (mergeIdx !== -1) {
      const target = cleanedLogs[mergeIdx];
      const existingIds = Array.isArray(target.sessionIds) ? target.sessionIds : [target.id].filter(Boolean);
      const nextSessionIds = existingIds.includes(sessionId)
        ? existingIds
        : [...existingIds, sessionId].slice(-6);
      const updatedItem = {
        ...target,
        name: isValidDisplayName(target.senderId, entry.name) ? entry.name : target.name,
        active: true,
        mirrored: Boolean(target.mirrored || entry.mirrored),
        sessionIds: nextSessionIds
      };
      const nextLogs = [...cleanedLogs];
      nextLogs[mergeIdx] = updatedItem;
      return { logs: nextLogs };
    }

    isNewEntry = true;
    return { logs: [entry, ...cleanedLogs].slice(0, MAX_LOGS) };
  });

  if (!isNewEntry) return;
  showTypingBadge();

  let targetUid = senderId;
  if (!isCanonicalUid(rawSenderId)) {
    const canonical = await resolveCanonicalUid(rawSenderId);
    if (canonical && canonical !== rawSenderId) {
      targetUid = canonical;
      await updateStoredSenderIds(rawSenderId, canonical);
    }
  }

  if (autoFetchEnabled && !isValidDisplayName(targetUid, nameResolutionCache.get(targetUid))) {
    resolveProfileName(targetUid, { isAutomatic: true }).catch(() => {});
  }
}

async function handleCompleteTypingEvent(payload) {
  if (!payload || (!payload.id && !payload.senderId)) return;

  const rawSenderId = String(payload.rawSenderId || payload.senderId || '').trim();
  const resolvedSender = uidResolutionCache.get(rawSenderId) || String(payload.senderId || '').trim();
  const sessionId = payload.id ? String(payload.id) : null;

  await updateStorage(({ logs }) => {
    let idx = -1;
    if (sessionId) {
      idx = logs.findIndex((item) =>
        item.id === sessionId || (Array.isArray(item.sessionIds) && item.sessionIds.includes(sessionId))
      );
    }
    if (idx === -1 && resolvedSender) {
      idx = logs.findIndex((item) =>
        item.active && (item.senderId === resolvedSender || item.senderId === rawSenderId)
      );
    }
    if (idx === -1) return null;

    const target = logs[idx];
    const endedAt = Math.max(target.endedAt || 0, payload.endedAt || Date.now());
    const computedDuration = Math.max(
      target.durationMs || 0,
      payload.durationMs || 0,
      endedAt - target.timestamp,
      1000
    );

    const nextLogs = [...logs];
    nextLogs[idx] = {
      ...target,
      active: false,
      endedAt,
      durationMs: computedDuration,
      mirrored: Boolean(target.mirrored || payload.mirrored)
    };
    return { logs: nextLogs };
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.action) return false;

  switch (message.action) {
    case 'RESOLVE_UID':
      resolveCanonicalUid(String(message.id || '').trim()).then((canonicalId) => sendResponse({ canonicalId }));
      return true;

    case 'FETCH_NAME':
      resolveProfileName(String(message.id || '').trim()).then((result) => sendResponse(result));
      return true;

    case 'SET_CUSTOM_NAME':
      setCustomSenderName(message.id, message.name).then((result) => sendResponse(result));
      return true;

    case 'LOG_TYPING_EVENT':
      handleLogTypingEvent(message.payload);
      sendResponse({ success: true });
      return false;

    case 'COMPLETE_TYPING_EVENT':
      handleCompleteTypingEvent(message.payload);
      sendResponse({ success: true });
      return false;

    case 'CLEAR_HISTORY':
      updateStorage(() => ({ logs: [] })).then(() => {
        clearBadge();
        sendResponse({ success: true });
      });
      return true;
  }

  return false;
});

chrome.action.setBadgeBackgroundColor({ color: BADGE_COLOR });

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(['settings', 'language', 'logs', 'names', 'customNames'], (res) => {
    const updates = {};
    if (!res.settings) {
      updates.settings = DEFAULT_SETTINGS;
    } else {
      updates.settings = { ...DEFAULT_SETTINGS, ...res.settings };
    }
    if (!res.language) updates.language = 'en';
    if (!Array.isArray(res.logs)) updates.logs = [];
    if (!res.names || typeof res.names !== 'object') updates.names = {};
    if (!res.customNames || typeof res.customNames !== 'object') updates.customNames = {};

    if (Object.keys(updates).length > 0) chrome.storage.local.set(updates);
  });
});
