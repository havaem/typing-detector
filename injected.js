/**
 * Typing Detector - page script, main world.
 * Socket, SharedWorker & MessagePort interceptor for Messenger & Facebook.
 * Detects incoming typing indicators from LightSpeed DGW, MAW E2EE Worker, and MQTT,
 * and mirrors them back to the sender in direct chats.
 * Author: havaem
 */

window.__typingDetectorReady = true;
window.__typingDetectorVersion = '1.4.0';

(() => {
  // Prevent duplicate execution
  if (window.__TYPING_DETECTOR_INJECTED__) return;
  window.__TYPING_DETECTOR_INJECTED__ = true;

  const MSG_FROM_INJECTED = 'TYPING_DETECTOR_INJECTED';
  const MSG_FROM_CONTENT = 'TYPING_DETECTOR_CONTENT';

  const CANONICAL_UID_RE = /^1000\d{10,12}$/;
  const THREAD_URL_RE = /\/t\/(1000\d{10,12})/;
  const THREAD_ID_URL_RE = /\/t\/(\d+)/;
  const PROFILE_URL_RE = /(?:profile\.php\?id=|\/user\/)(1000\d{10,12})/;
  const UID_1000_GLOBAL_RE = /\b(1000\d{10,13})\b/g;

  const DEDUP_WINDOW_MS = 6000;
  const INCOMING_INACTIVITY_MS = 5500;
  const MIRROR_PULSE_INTERVAL_MS = 2200;
  const MIRROR_INACTIVITY_MS = 5000;

  // Verbose console output is opt-in: __typingDetectorDebug(true)
  let debugEnabled = false;
  const debug = (...args) => { if (debugEnabled) console.log('[TypingDetector]', ...args); };

  // Extension settings, synced from content.js
  let settings = {
    autoReplyEnabled: true,
    consoleLogEnabled: false,
    ignoredUserIds: [],
    typingWhenSomeoneIsTyping: true,
    typingWhenGroupParticipantIsTyping: false
  };

  const eventDeduplicationMap = new Map(); // key -> lastLoggedTimestamp
  const activeIncomingTyping = new Map();  // senderId -> incoming typing session
  const activeTypingMirrors = new Map();   // threadKey -> mirror state
  const manualTypingSessions = new Map();  // targetId -> manual session state
  const idResolutionMap = new Map();       // nonCanonicalId -> canonical UID
  const recentContactUids = [];            // recently active E2EE contact UIDs
  const activeSockets = new Set();
  const activePorts = new Set();
  const hookedPorts = new WeakSet();
  let sharedWorkerCount = 0;

  let activeClientId = null;
  let clientSeq = 10000;
  let lastChatStatePort = null;
  let origPortPostMessage = null;
  let origPortAddEventListener = null;

  const postToContent = (message) => window.postMessage({ source: MSG_FROM_INJECTED, ...message }, '*');

  function rememberContactUid(uid) {
    if (!uid) return;
    const clean = String(uid).replace(/@msgr$/, '').trim();
    const myId = getCurrentUserId();
    if (!CANONICAL_UID_RE.test(clean) || (myId && clean === String(myId))) return;
    const idx = recentContactUids.indexOf(clean);
    if (idx !== -1) recentContactUids.splice(idx, 1);
    recentContactUids.unshift(clean);
    if (recentContactUids.length > 20) recentContactUids.pop();
  }

  // Listen for settings, status checks, and resolved UIDs from content script
  window.addEventListener('message', (event) => {
    const data = event.data;
    if (!data || data.source !== MSG_FROM_CONTENT) return;

    if (data.type === 'STATUS_REQUEST') {
      postToContent({ type: 'STATUS_RESPONSE', id: data.id, status: getConnectionStatus() });
    } else if (data.type === 'MANUAL_TYPING_SET') {
      const ok = data.active ? startManualTyping(data.targetId) : stopManualTyping(data.targetId);
      postToContent({
        type: 'MANUAL_TYPING_RESULT',
        id: data.id,
        ok,
        active: !!data.active,
        manualTypingIds: getManualTypingIds()
      });
    } else if (data.type === 'SETTINGS_UPDATE' && data.settings) {
      settings = { ...settings, ...data.settings };
      if (!Array.isArray(settings.ignoredUserIds)) {
        settings.ignoredUserIds = [];
      }
      if (typeof settings.consoleLogEnabled === 'boolean') {
        debugEnabled = settings.consoleLogEnabled;
      }
      stopDisallowedMirrors();
      syncActiveIncomingMirrorFlags();
      debug('settings updated', settings);
    } else if (data.type === 'RESOLVED_UID' && data.id && data.canonicalId) {
      const rawId = String(data.id).trim();
      const canonical = String(data.canonicalId).trim();
      if (CANONICAL_UID_RE.test(canonical)) {
        idResolutionMap.set(rawId, canonical);
        rememberContactUid(canonical);
        debug(`cached canonical UID ${rawId} -> ${canonical}`);
        if (isUserIgnored(canonical, rawId)) {
          stopTypingMirror(rawId, false);
          stopTypingMirror(canonical, false);
        } else if (activeTypingMirrors.size > 0 && shouldAutoReply(false, canonical, rawId)) {
          try {
            sendWorkerChatState(canonical, true);
            sendRawTypingPacket(canonical, false);
          } catch (e) {}
        }
        migrateIncomingSessionUid(rawId, canonical);
      }
    }
  });

  /** Resolve captured ID like 6100... into canonical profile UID like 1000.... */
  function resolveThreadId(capturedId) {
    if (!capturedId) return capturedId;
    const cleanId = String(capturedId).replace(/@msgr$/, '').trim();
    if (CANONICAL_UID_RE.test(cleanId)) {
      return cleanId;
    }
    if (idResolutionMap.has(cleanId)) {
      return idResolutionMap.get(cleanId);
    }

    // Request background profile fetch resolution for non-canonical IDs
    postToContent({ type: 'RESOLVE_UID', id: cleanId });
    return cleanId;
  }

  /** Collect all direct chat UIDs currently open in the page URL or ChatTab popups. */
  function getOpenChatIds() {
    const found = new Set();
    try {
      const myId = getCurrentUserId();
      const addCandidate = (candidate) => {
        const clean = String(candidate || '').replace(/@msgr$/, '').trim();
        if (!clean) return;
        const resolved = CANONICAL_UID_RE.test(clean) ? clean : idResolutionMap.get(clean);
        const uid = resolved && CANONICAL_UID_RE.test(resolved) ? resolved : (CANONICAL_UID_RE.test(clean) ? clean : null);
        if (uid && (!myId || uid !== String(myId))) {
          found.add(uid);
        }
      };

      const urlMatch = window.location.pathname.match(THREAD_ID_URL_RE);
      if (urlMatch && urlMatch[1]) {
        addCandidate(urlMatch[1]);
        if (!CANONICAL_UID_RE.test(urlMatch[1])) {
          resolveThreadId(urlMatch[1]);
        }
      }

      const chatLinks = document.querySelectorAll(
        '[data-pagelet*="ChatTab"] a[href*="profile.php?id="], [data-pagelet*="ChatTab"] a[href*="/user/"], [data-pagelet*="ChatTab"] a[href*="/messages/t/"]'
      );
      for (const a of chatLinks) {
        const href = a.getAttribute('href') || '';
        const m = href.match(PROFILE_URL_RE) || href.match(THREAD_URL_RE);
        if (m && m[1]) addCandidate(m[1]);
      }
    } catch (e) {}
    return [...found];
  }

  /** Find canonical UID from open Messenger ChatTab DOM only when needed for E2EE mirror. */
  function getOpenChatTabUid() {
    const ids = getOpenChatIds();
    return ids.length > 0 ? ids[0] : null;
  }

  function formatTimeString(ts) {
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  /** Logged-in Facebook user id from cookie or page globals. */
  function getCurrentUserId() {
    try {
      const cookieMatch = document.cookie.match(/(?:^|;\s*)c_user=(\d+)/);
      if (cookieMatch && cookieMatch[1]) return cookieMatch[1];
      if (window.__user) return String(window.__user);
      if (window.Env && window.Env.USER_ID) return String(window.Env.USER_ID);
    } catch (e) {}
    return null;
  }

  /** Check whether a direct chat with targetId is currently open in the URL or a ChatTab. */
  function isChatOpenOnPage(targetId) {
    const clean = String(targetId || '').replace(/@msgr$/, '').trim();
    if (!clean) return false;
    try {
      const urlMatch = window.location.pathname.match(THREAD_ID_URL_RE);
      if (urlMatch && urlMatch[1]) {
        const urlId = urlMatch[1];
        if (urlId === clean || idResolutionMap.get(urlId) === clean || idResolutionMap.get(clean) === urlId) {
          return true;
        }
      }

      const myId = getCurrentUserId();
      const chatLinks = document.querySelectorAll(
        '[data-pagelet*="ChatTab"] a[href*="profile.php?id="], [data-pagelet*="ChatTab"] a[href*="/user/"]'
      );
      for (const a of chatLinks) {
        const m = (a.getAttribute('href') || '').match(PROFILE_URL_RE);
        if (m && m[1] && (!myId || String(m[1]) !== String(myId))) {
          if (m[1] === clean || idResolutionMap.get(clean) === m[1]) {
            return true;
          }
        }
      }
    } catch (e) {}
    return false;
  }

  function getManualTypingIds() {
    return [...manualTypingSessions.keys()];
  }

  function getLiveTypingSnapshot() {
    const list = [];
    for (const session of activeIncomingTyping.values()) {
      list.push({
        sessionId: session.sessionId,
        senderId: session.senderId,
        startedAt: session.startedAt,
        mirrored: !!session.mirrored
      });
    }
    return list;
  }

  /** Snapshot used by the popup to tell whether monitoring can actually work. */
  function getConnectionStatus() {
    let openSockets = 0;
    for (const ws of activeSockets) {
      if (ws.readyState === WebSocket.OPEN) openSockets++;
    }
    return {
      openSockets,
      sharedWorkers: sharedWorkerCount,
      loggedIn: !!getCurrentUserId(),
      manualTypingIds: getManualTypingIds(),
      liveTyping: getLiveTypingSnapshot(),
      openChatIds: getOpenChatIds()
    };
  }

  /**
   * Construct Meta LightSpeed DGW outgoing typing indicator binary packet.
   */
  function buildOutgoingTypingPacket(threadKey, isGroup = false, threadType = 1) {
    try {
      const threadNum = Number(threadKey);
      const inner = JSON.stringify({
        thread_key: isNaN(threadNum) ? String(threadKey) : threadNum,
        is_group_thread: isGroup ? 1 : 0,
        is_typing: 1,
        attribution: 0,
        sync_group: 1,
        thread_type: isGroup ? 2 : threadType
      });

      const middle = JSON.stringify({
        label: '3',
        payload: inner,
        version: '28761380846847381'
      });

      const outer = JSON.stringify({
        app_id: '2220391788200892',
        payload: middle,
        request_id: Math.floor(Math.random() * 80) + 10,
        type: 4
      });

      const jsonBytes = new TextEncoder().encode(outer);

      const part1 = [0x0f, 0x1b, 0x00, 0x02, 0x00, 0x00, 0x7b, 0x7d];
      const len = jsonBytes.length + 2;
      const part2 = [
        0x0d,
        0x1b,
        0x00,
        len & 0xff,
        (len >> 8) & 0xff,
        (len >> 16) & 0xff,
        (len >> 24) & 0xff,
        0x00
      ];

      const packet = new Uint8Array(16 + jsonBytes.length);
      packet.set(part1, 0);
      packet.set(part2, 8);
      packet.set(jsonBytes, 16);
      return packet;
    } catch (e) {
      debug('Error building outgoing typing packet:', e);
      return null;
    }
  }

  /**
   * Construct Meta Armadillo E2EE chat state message batch for MAW SharedWorker.
   * Includes syncMailboxKeysForContactsInWorker when starting typing, matching native composer behavior.
   */
  function buildWorkerChatStateMessage(targetUid, isTyping = true) {
    const rawUid = String(targetUid).replace(/@msgr$/, '').trim();
    const chatJid = `${rawUid}@msgr`;
    const clientId = activeClientId || Math.random().toString(36).substring(2, 8);
    const myId = getCurrentUserId();
    const batch = [];

    if (isTyping && myId) {
      batch.push({
        type: 'request',
        content: {
          requestId: `${clientId}_${++clientSeq}`,
          expectsResponse: false,
          namespace: 'backend',
          name: 'syncMailboxKeysForContactsInWorker',
          arg: {
            userFbIds: [rawUid, String(myId)]
          },
          silentLog: false,
          opts: {
            fromClientId: clientId,
            bridgeQPLInstanceKey: Math.floor(Math.random() * 2147483647)
          }
        }
      });
    }

    batch.push({
      type: 'request',
      content: {
        requestId: `${clientId}_${++clientSeq}`,
        expectsResponse: false,
        namespace: 'backend',
        name: 'sendChatStateFromComposer',
        arg: {
          chatJid,
          state: isTyping ? 'typing' : 'idle'
        },
        silentLog: false,
        opts: {
          fromClientId: clientId,
          bridgeQPLInstanceKey: Math.floor(Math.random() * 2147483647)
        }
      }
    });

    return batch;
  }

  function postToWorkerPort(port, msg) {
    if (!port) return false;
    try {
      if (origPortPostMessage && port instanceof MessagePort) {
        origPortPostMessage.call(port, msg);
      } else {
        port.postMessage(msg);
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  /** Send Armadillo E2EE chat state over active SharedWorker MessagePort. */
  function sendWorkerChatState(targetId, isTyping = true, allowFallback = true) {
    try {
      const raw = String(targetId || '').replace(/@msgr$/, '').trim();
      const myId = getCurrentUserId();
      const targets = new Set();

      if (CANONICAL_UID_RE.test(raw) && (!myId || raw !== String(myId))) {
        targets.add(raw);
      }

      if (idResolutionMap.has(raw)) {
        const mapped = idResolutionMap.get(raw);
        if (CANONICAL_UID_RE.test(mapped) && (!myId || mapped !== String(myId))) {
          targets.add(mapped);
        }
      }

      if (allowFallback && targets.size === 0 && !/^61\d{10,14}$/.test(raw)) {
        const chatTabUid = getOpenChatTabUid();
        if (chatTabUid) targets.add(chatTabUid);
        if (recentContactUids.length > 0) targets.add(recentContactUids[0]);
      }

      if (targets.size === 0) {
        return false;
      }

      let sent = 0;
      for (const uid of targets) {
        const msg = buildWorkerChatStateMessage(uid, isTyping);

        if (lastChatStatePort) {
          if (postToWorkerPort(lastChatStatePort, msg)) {
            sent++;
          } else {
            lastChatStatePort = null;
          }
        }

        if (activePorts.size > 0) {
          for (const port of activePorts) {
            if (port === lastChatStatePort) continue;
            if (postToWorkerPort(port, msg)) {
              sent++;
            }
          }
        }

        debug(`E2EE MIRROR: Sent state="${isTyping ? 'typing' : 'idle'}" -> ${uid}@msgr (ports=${sent})`, msg);
      }

      return sent > 0;
    } catch (e) {
      debug('Error sending worker chat state:', e);
      return false;
    }
  }

  /** Dispatch pure socket typing event to content script via postMessage. */
  function dispatchTypingEvent(data) {
    if (!data || !data.senderId) return;

    let senderId = String(data.senderId).replace(/@msgr$/, '').trim();
    if (!senderId || senderId === 'undefined' || senderId === 'null') return;

    let threadId = data.threadId ? String(data.threadId).replace(/@msgr$/, '').trim() : senderId;
    const isGroup = !!data.isGroup;

    // Resolve canonical UID, 6100... -> 1000...
    if (!isGroup) {
      const canonical = resolveThreadId(senderId);
      if (canonical && CANONICAL_UID_RE.test(canonical)) {
        senderId = canonical;
        threadId = canonical;
        rememberContactUid(canonical);
      }
    }

    const receiver = isGroup ? `Group (${threadId})` : 'You';
    const now = data.timestamp || Date.now();
    if (!data.sessionManaged) {
      const key = `${senderId}_${threadId}_${isGroup ? 'grp' : 'one'}`;
      const lastLogged = eventDeduplicationMap.get(key) || 0;
      if (now - lastLogged < DEDUP_WINDOW_MS) {
        return;
      }
      eventDeduplicationMap.set(key, now);
    }

    const payload = {
      id: data.id || `${now}_${Math.random().toString(36).substring(2, 9)}`,
      senderId,
      threadId,
      name: senderId,
      receiver,
      isGroup,
      isTyping: true,
      mirrored: !!data.mirrored,
      status: 'typing',
      timestamp: now,
      timeStr: formatTimeString(now)
    };

    debug(`INCOMING TYPING: sender=${payload.senderId} rawThread=${data.threadId || senderId}`);
    postToContent({ type: 'TYPING_EVENT', payload });
  }

  function getIgnoredUserSet() {
    const list = Array.isArray(settings.ignoredUserIds) ? settings.ignoredUserIds : [];
    const set = new Set();
    for (const id of list) {
      const clean = String(id || '').replace(/@msgr$/, '').trim();
      if (clean) set.add(clean);
    }
    return set;
  }

  function isUserIgnored(...ids) {
    const ignored = getIgnoredUserSet();
    if (ignored.size === 0) return false;

    for (const candidate of ids) {
      const clean = String(candidate || '').replace(/@msgr$/, '').trim();
      if (!clean) continue;
      if (ignored.has(clean)) return true;

      const mapped = idResolutionMap.get(clean);
      if (mapped && ignored.has(mapped)) return true;

      for (const [capturedId, canonicalId] of idResolutionMap.entries()) {
        if ((canonicalId === clean && ignored.has(capturedId)) || (capturedId === clean && ignored.has(canonicalId))) {
          return true;
        }
      }
    }
    return false;
  }

  function shouldAutoReply(isGroup, ...ids) {
    if (settings.autoReplyEnabled === false) return false;
    if (isUserIgnored(...ids)) return false;
    if (isGroup) return !!settings.typingWhenGroupParticipantIsTyping;
    return settings.typingWhenSomeoneIsTyping !== false;
  }

  function getThreadKey(threadId, isGroup) {
    return `${threadId}_${isGroup ? 'grp' : 'one'}`;
  }

  function stopDisallowedMirrors() {
    for (const mirror of [...activeTypingMirrors.values()]) {
      if (!shouldAutoReply(mirror.isGroup, mirror.threadId, mirror.rawId, mirror.senderId)) {
        stopTypingMirror(mirror.threadId, mirror.isGroup);
      }
    }
  }

  /**
   * Start or keep alive an outgoing typing mirror for a thread.
   * Sends an immediate pulse and then pulses on an interval.
   */
  function startTypingMirror(threadId, isGroup = false, senderId = null) {
    const raw = String(threadId || '').replace(/@msgr$/, '').trim();
    const cleanSender = senderId ? String(senderId).replace(/@msgr$/, '').trim() : raw;
    if (!raw || raw === 'undefined' || raw === 'null') return;

    const resolved = resolveThreadId(raw);
    const mirrorTarget = (resolved && CANONICAL_UID_RE.test(resolved)) ? resolved : raw;
    if (!shouldAutoReply(isGroup, mirrorTarget, raw, cleanSender)) {
      debug(`skipped auto-reply typing for thread ${mirrorTarget}`);
      return;
    }

    const key = getThreadKey(mirrorTarget, isGroup);
    const existing = activeTypingMirrors.get(key);
    if (existing) {
      clearTimeout(existing.inactivityTimerId);
      existing.inactivityTimerId = setTimeout(() => stopTypingMirror(mirrorTarget, isGroup), MIRROR_INACTIVITY_MS);
      return;
    }

    const sendPulse = () => {
      if (!shouldAutoReply(isGroup, mirrorTarget, raw, cleanSender)) {
        stopTypingMirror(mirrorTarget, isGroup);
        return;
      }
      debug(`mirror typing pulse -> thread ${mirrorTarget}`);
      sendWorkerChatState(mirrorTarget, true);
      sendRawTypingPacket(raw, isGroup);
    };

    sendPulse();
    const intervalId = setInterval(sendPulse, MIRROR_PULSE_INTERVAL_MS);
    const inactivityTimerId = setTimeout(() => stopTypingMirror(mirrorTarget, isGroup), MIRROR_INACTIVITY_MS);

    activeTypingMirrors.set(key, {
      intervalId,
      inactivityTimerId,
      threadId: mirrorTarget,
      rawId: raw,
      senderId: cleanSender,
      isGroup
    });
    debug(`auto-reply typing active for thread ${mirrorTarget}`);
  }

  function dispatchTypingState(senderId, threadId, isTyping, isGroup = false, extra = {}) {
    if (isGroup || !senderId) return;
    let cleanSender = String(senderId).replace(/@msgr$/, '').trim();
    if (!cleanSender || cleanSender === 'undefined' || cleanSender === 'null') return;
    const resolved = resolveThreadId(cleanSender);
    if (resolved && CANONICAL_UID_RE.test(resolved)) {
      cleanSender = resolved;
    }
    const cleanThread = threadId ? String(threadId).replace(/@msgr$/, '').trim() : cleanSender;
    postToContent({
      type: 'TYPING_STATE',
      payload: {
        senderId: cleanSender,
        threadId: cleanThread,
        isTyping: !!isTyping,
        isCurrentChat: isChatOpenOnPage(cleanSender),
        ...extra
      }
    });
  }

  function findIncomingTypingSession(...ids) {
    for (const candidate of ids) {
      const clean = String(candidate || '').replace(/@msgr$/, '').trim();
      if (!clean) continue;
      if (activeIncomingTyping.has(clean)) return activeIncomingTyping.get(clean);
      const mapped = idResolutionMap.get(clean);
      if (mapped && activeIncomingTyping.has(mapped)) return activeIncomingTyping.get(mapped);
      for (const session of activeIncomingTyping.values()) {
        if (session.rawSenderId === clean || session.senderId === clean || session.threadId === clean) {
          return session;
        }
      }
    }
    return null;
  }

  function finishIncomingTypingSession(session, reason = 'explicit') {
    if (!session) return;
    clearTimeout(session.timerId);
    activeIncomingTyping.delete(session.key);
    activeIncomingTyping.delete(session.senderId);
    if (session.rawSenderId) activeIncomingTyping.delete(session.rawSenderId);

    const now = Date.now();
    const endedAt = reason === 'timeout'
      ? Math.min(now, Math.max(session.startedAt + 1500, session.lastPulseAt + 2500))
      : now;
    const durationMs = Math.max(1000, endedAt - session.startedAt);

    dispatchTypingState(session.senderId, session.threadId, false, false, {
      sessionId: session.sessionId,
      startedAt: session.startedAt,
      endedAt,
      durationMs,
      mirrored: !!session.mirrored
    });

    postToContent({
      type: 'TYPING_SESSION_END',
      payload: {
        id: session.sessionId,
        senderId: session.senderId,
        rawSenderId: session.rawSenderId,
        startedAt: session.startedAt,
        endedAt,
        durationMs,
        mirrored: !!session.mirrored
      }
    });
  }

  function syncActiveIncomingMirrorFlags() {
    for (const session of activeIncomingTyping.values()) {
      const currentlyMirrored = hasActiveMirrorFor(session.senderId, session.rawSenderId, session.threadId);
      if (currentlyMirrored) session.mirrored = true;
      dispatchTypingState(session.senderId, session.threadId, true, false, {
        sessionId: session.sessionId,
        isNewSession: false,
        startedAt: session.startedAt,
        mirrored: currentlyMirrored
      });
    }
  }

  function migrateIncomingSessionUid(rawId, canonicalId) {
    const session = findIncomingTypingSession(rawId);
    if (!session || session.senderId === canonicalId) return;
    activeIncomingTyping.delete(session.key);
    session.key = canonicalId;
    session.senderId = canonicalId;
    session.threadId = canonicalId;
    const currentlyMirrored = hasActiveMirrorFor(canonicalId, rawId);
    if (currentlyMirrored) session.mirrored = true;
    activeIncomingTyping.set(canonicalId, session);
    dispatchTypingState(canonicalId, canonicalId, true, false, {
      previousSenderId: rawId,
      sessionId: session.sessionId,
      isNewSession: false,
      startedAt: session.startedAt,
      mirrored: currentlyMirrored
    });
  }

  function handleIncomingTypingStart(rawSenderId, rawThreadId, isGroup = false) {
    const cleanRawSender = String(rawSenderId || '').replace(/@msgr$/, '').trim();
    if (!cleanRawSender || cleanRawSender === 'undefined' || cleanRawSender === 'null') return;
    const cleanRawThread = rawThreadId ? String(rawThreadId).replace(/@msgr$/, '').trim() : cleanRawSender;

    startTypingMirror(cleanRawThread, isGroup, cleanRawSender);
    if (isGroup) return;

    const resolved = resolveThreadId(cleanRawSender);
    const senderId = resolved && CANONICAL_UID_RE.test(resolved) ? resolved : cleanRawSender;
    if (CANONICAL_UID_RE.test(senderId)) rememberContactUid(senderId);
    const threadId = CANONICAL_UID_RE.test(senderId) ? senderId : cleanRawThread;
    const currentlyMirrored = hasActiveMirrorFor(senderId, cleanRawSender, cleanRawThread);
    const now = Date.now();

    const existing = findIncomingTypingSession(senderId, cleanRawSender, cleanRawThread);
    if (existing) {
      existing.lastPulseAt = now;
      if (currentlyMirrored) existing.mirrored = true;
      clearTimeout(existing.timerId);
      existing.timerId = setTimeout(() => finishIncomingTypingSession(existing, 'timeout'), INCOMING_INACTIVITY_MS);
      dispatchTypingState(existing.senderId, existing.threadId, true, false, {
        sessionId: existing.sessionId,
        isNewSession: false,
        startedAt: existing.startedAt,
        mirrored: currentlyMirrored
      });
      return;
    }

    const sessionId = `${now}_${Math.random().toString(36).substring(2, 9)}`;
    const session = {
      key: senderId,
      sessionId,
      senderId,
      rawSenderId: cleanRawSender,
      threadId,
      startedAt: now,
      lastPulseAt: now,
      mirrored: currentlyMirrored,
      timerId: null
    };
    session.timerId = setTimeout(() => finishIncomingTypingSession(session, 'timeout'), INCOMING_INACTIVITY_MS);
    activeIncomingTyping.set(senderId, session);

    dispatchTypingState(senderId, threadId, true, false, {
      sessionId,
      isNewSession: true,
      startedAt: now,
      mirrored: currentlyMirrored
    });
    dispatchTypingEvent({
      id: sessionId,
      senderId,
      threadId,
      isGroup: false,
      mirrored: currentlyMirrored,
      timestamp: now,
      sessionManaged: true
    });
  }

  function handleIncomingTypingStop(rawSenderId, rawThreadId, isGroup = false) {
    const cleanRawSender = String(rawSenderId || '').replace(/@msgr$/, '').trim();
    const cleanRawThread = rawThreadId ? String(rawThreadId).replace(/@msgr$/, '').trim() : cleanRawSender;
    stopTypingMirror(cleanRawThread, isGroup);
    if (isGroup || !cleanRawSender) return;

    const existing = findIncomingTypingSession(cleanRawSender, cleanRawThread);
    if (existing) {
      finishIncomingTypingSession(existing, 'explicit');
    } else {
      dispatchTypingState(cleanRawSender, cleanRawThread, false, false);
    }
  }

  function hasManualTypingFor(...ids) {
    for (const id of ids) {
      const clean = String(id || '').replace(/@msgr$/, '').trim();
      if (!clean) continue;
      if (manualTypingSessions.has(clean)) return true;
      const mapped = idResolutionMap.get(clean);
      if (mapped && manualTypingSessions.has(mapped)) return true;
    }
    return false;
  }

  function hasActiveMirrorFor(...ids) {
    for (const id of ids) {
      const clean = String(id || '').replace(/@msgr$/, '').trim();
      if (!clean) continue;
      if (activeTypingMirrors.has(getThreadKey(clean, false))) return true;
      const mapped = idResolutionMap.get(clean);
      if (mapped && activeTypingMirrors.has(getThreadKey(mapped, false))) return true;
    }
    return false;
  }

  function startManualTyping(targetId) {
    const raw = String(targetId || '').replace(/@msgr$/, '').trim();
    if (!raw || raw === 'undefined' || raw === 'null') return false;

    const resolved = resolveThreadId(raw);
    const target = (resolved && CANONICAL_UID_RE.test(resolved)) ? resolved : raw;
    if (manualTypingSessions.has(target)) return true;

    const sendPulse = () => {
      debug(`manual typing pulse -> thread ${target}`);
      sendWorkerChatState(target, true, false);
      sendRawTypingPacket(target, false, false);
    };

    sendPulse();
    const intervalId = setInterval(sendPulse, MIRROR_PULSE_INTERVAL_MS);
    manualTypingSessions.set(target, { intervalId, threadId: target, rawId: raw });
    debug(`manual typing started for thread ${target}`);
    return true;
  }

  function stopManualTyping(targetId) {
    const raw = String(targetId || '').replace(/@msgr$/, '').trim();
    if (!raw) return false;

    const resolved = resolveThreadId(raw);
    const target = (resolved && CANONICAL_UID_RE.test(resolved)) ? resolved : raw;
    const keysToStop = new Set([raw, target]);
    for (const [key, session] of manualTypingSessions.entries()) {
      if (session.rawId === raw || session.threadId === target || key === raw || key === target) {
        keysToStop.add(key);
      }
    }

    let stopped = false;
    for (const key of keysToStop) {
      const session = manualTypingSessions.get(key);
      if (!session) continue;
      clearInterval(session.intervalId);
      manualTypingSessions.delete(key);
      stopped = true;
      debug(`manual typing stopped for thread ${session.threadId}`);
      if (!hasActiveMirrorFor(session.threadId, session.rawId)) {
        sendWorkerChatState(session.threadId, false, false);
      }
    }
    return stopped;
  }

  function stopTypingMirror(threadId, isGroup = false) {
    const raw = String(threadId || '').replace(/@msgr$/, '').trim();
    const resolved = resolveThreadId(raw);
    const mirrorTarget = (resolved && CANONICAL_UID_RE.test(resolved)) ? resolved : raw;
    const key = getThreadKey(mirrorTarget, isGroup);
    const existing = activeTypingMirrors.get(key) || activeTypingMirrors.get(getThreadKey(raw, isGroup));
    if (!existing) return;

    clearInterval(existing.intervalId);
    clearTimeout(existing.inactivityTimerId);
    activeTypingMirrors.delete(key);
    activeTypingMirrors.delete(getThreadKey(raw, isGroup));
    debug(`stopped typing mirror for thread ${mirrorTarget}`);
    if (!hasManualTypingFor(mirrorTarget, raw)) {
      sendWorkerChatState(mirrorTarget, false);
    }
  }

  /** Send raw DGW binary typing packet to legacy LightSpeed WebSockets. */
  function sendRawTypingPacket(threadId, isGroup = false, includeUrlTarget = true) {
    try {
      const raw = String(threadId).replace(/@msgr$/, '').trim();
      const targets = new Set([raw]);

      const resolved = resolveThreadId(raw);
      if (resolved && resolved !== raw) {
        targets.add(resolved);
      }

      for (const [capturedId, canonicalId] of idResolutionMap.entries()) {
        if (canonicalId === raw || capturedId === raw) {
          targets.add(capturedId);
          targets.add(canonicalId);
        }
      }

      if (includeUrlTarget) {
        const urlMatch = window.location.pathname.match(THREAD_ID_URL_RE);
        if (urlMatch && urlMatch[1]) {
          targets.add(urlMatch[1]);
          const canonicalFromUrl = resolveThreadId(urlMatch[1]);
          if (canonicalFromUrl) targets.add(canonicalFromUrl);
        }
      }

      let sent = 0;
      const typesToSend = isGroup ? [2] : [1, 15];

      for (const targetId of targets) {
        for (const tType of typesToSend) {
          const packet = buildOutgoingTypingPacket(targetId, isGroup, tType);
          if (!packet) continue;

          const binaryPayload = packet.buffer.slice(packet.byteOffset, packet.byteOffset + packet.byteLength);

          if (activeSockets.size > 0) {
            for (const ws of activeSockets) {
              if (ws && ws.readyState === WebSocket.OPEN) {
                if (ws.__url && ws.__url.includes('/ws/realtime')) {
                  continue;
                }
                try {
                  ws.send(binaryPayload);
                  sent++;
                } catch (err) {
                  debug('ws.send error:', err);
                }
              }
            }
          }
        }
      }

      return sent > 0;
    } catch (e) {
      debug('Error sending typing packet:', e);
      return false;
    }
  }

  /**
   * Send 3 successive pulses spaced by 2.2 seconds to maintain a ~6-7s typing
   * bubble on the recipient's screen.
   */
  function triggerTypingIndicator(eventData) {
    const threadId = eventData.threadId || eventData.senderId;
    const isGroup = !!eventData.isGroup;
    debug(`AUTO-REPLY typing active for thread ${threadId}`);

    const success1 = sendWorkerChatState(threadId, true) || sendRawTypingPacket(threadId, isGroup);
    debug(`Sent typing pulse 1/3 at t=0s, success=${success1}`);

    setTimeout(() => {
      const success2 = sendWorkerChatState(threadId, true) || sendRawTypingPacket(threadId, isGroup);
      debug(`Sent typing pulse 2/3 at t=2.2s, success=${success2}`);
    }, 2200);

    setTimeout(() => {
      const success3 = sendWorkerChatState(threadId, true) || sendRawTypingPacket(threadId, isGroup);
      debug(`Sent typing pulse 3/3 at t=4.4s, success=${success3}`);
    }, 4400);

    setTimeout(() => {
      sendWorkerChatState(threadId, false);
    }, 6600);
  }

  function extractPrintableStrings(bytes) {
    const strings = [];
    let cur = '';
    for (let i = 0; i < bytes.length; i++) {
      const b = bytes[i];
      if (b >= 32 && b <= 126) {
        cur += String.fromCharCode(b);
      } else {
        if (cur.length >= 3) strings.push(cur);
        cur = '';
      }
    }
    if (cur.length >= 3) strings.push(cur);
    return strings;
  }

  /** Stringify Worker objects while converting BigInt and Meta I64 [high32, low32] tuples to decimal strings. */
  function safeStringify(obj) {
    return JSON.stringify(obj, (key, val) => {
      if (typeof val === 'bigint') {
        return val.toString();
      }
      if (
        Array.isArray(val) &&
        val.length === 2 &&
        typeof val[0] === 'number' &&
        typeof val[1] === 'number' &&
        Number.isInteger(val[0]) &&
        Number.isInteger(val[1]) &&
        val[0] >= 200 &&
        val[0] <= 250000000 &&
        val[1] >= -2147483648 &&
        val[1] <= 4294967295
      ) {
        try {
          const i64 = ((BigInt(val[0]) << 32n) | BigInt(val[1] >>> 0)).toString();
          if (i64.length >= 13 && i64.length <= 18) {
            return i64;
          }
        } catch (e) {}
      }
      return val;
    });
  }

  /** Entry point for any data packet passing through WebSocket or MessagePort. */
  function inspectSocketData(data, sourceTag = 'SOCKET') {
    if (!data) return;

    try {
      if (typeof data === 'string') {
        inspectDecodedPayload(data, sourceTag);
      } else if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) {
        const buffer = data instanceof ArrayBuffer ? data : data.buffer;
        const bytes = new Uint8Array(buffer);
        const strings = extractPrintableStrings(bytes);
        const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
        inspectDecodedPayload(text, sourceTag, strings);
      } else if (data instanceof Blob) {
        data.arrayBuffer().then((buf) => {
          const bytes = new Uint8Array(buf);
          const strings = extractPrintableStrings(bytes);
          const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
          inspectDecodedPayload(text, sourceTag, strings);
        }).catch(() => {});
      } else if (typeof data === 'object') {
        inspectObjectPayload(data, sourceTag);
      }
    } catch (err) {}
  }

  /** Parse Meta's LightSpeed DGW & MAW Worker "updateTypingIndicator" payload. */
  function parseLightSpeedDGWPayload(rawText) {
    if (!rawText) return null;

    if (rawText.includes('updateTypingIndicator')) {
      // 1. Try structured JSON parse first (trimming any trailing null bytes)
      try {
        const jsonStart = rawText.indexOf('{');
        const jsonEnd = rawText.lastIndexOf('}');
        if (jsonStart !== -1 && jsonEnd > jsonStart) {
          const outer = JSON.parse(rawText.slice(jsonStart, jsonEnd + 1));
          if (outer && outer.payload) {
            const inner = typeof outer.payload === 'string' ? JSON.parse(outer.payload) : outer.payload;
            const steps = inner && Array.isArray(inner.step) ? inner.step : [];
            for (const item of steps) {
              if (Array.isArray(item) && item.includes('updateTypingIndicator')) {
                const idOf = (ref) => String((Array.isArray(ref) ? (ref[1] ?? ref[0]) : ref) || '').trim();
                const idA = idOf(item[2]);
                const idB = idOf(item[3]) || idA;
                if (/^\d{10,20}$/.test(idA)) {
                  return { idA, idB, isTyping: item[4] === true };
                }
              }
            }
          }
        }
      } catch (e) {}

      // 2. Exact regex match on the updateTypingIndicator tuple
      const stepRe = /updateTypingIndicator\\?",\s*(?:\[\s*19\s*,\s*\\?"(\d{10,20})\\?"\s*\]|\\?"(\d{10,20})\\?"|(\d{10,20}))\s*,\s*(?:\[\s*19\s*,\s*\\?"(\d{10,20})\\?"\s*\]|\\?"(\d{10,20})\\?"|(\d{10,20}))\s*,\s*(true|false)/;
      const m = rawText.match(stepRe);
      if (m) {
        const idA = m[1] || m[2] || m[3];
        const idB = m[4] || m[5] || m[6] || idA;
        return {
          idA,
          idB,
          isTyping: m[7] === 'true'
        };
      }
    }

    // 3. Incoming E2EE WA chatState from Worker (must explicitly contain chatState/ChatState and @msgr)
    if (
      !rawText.includes('sendChatStateFromComposer') &&
      (rawText.includes('chatState') || rawText.includes('ChatState')) &&
      rawText.includes('@msgr')
    ) {
      const jidMatch = rawText.match(/\b(1000\d{10,13})@msgr\b/);
      const stateMatch = rawText.match(/\b(typing|composing|idle|paused)\b/i);
      if (jidMatch && stateMatch) {
        const stateStr = stateMatch[1].toLowerCase();
        const isTyping = stateStr === 'typing' || stateStr === 'composing';
        return {
          idA: jidMatch[1],
          idB: jidMatch[1],
          isTyping
        };
      }
    }

    return null;
  }

  /**
   * Resolve DGW typing indicator fields into a normalized chat target.
   * Returns null when the event is self-typing or cannot be resolved.
   */
  function resolveDgwTypingTarget(dgw) {
    let isGroup = false;
    const myId = getCurrentUserId();

    if (window.location.pathname.includes('/group/') || window.location.pathname.includes('/groups/')) {
      isGroup = true;
    }

    const idA = String(dgw.idA || '').trim();
    const idB = String(dgw.idB || '').trim();

    // If one ID is myId, the other ID is the target
    let senderId = (myId && idB === String(myId)) ? idA : (idB || idA);
    let threadId = (myId && idA === String(myId)) ? idB : (idA || idB);

    const isTargetCanonical = (id) => CANONICAL_UID_RE.test(id) && (!myId || String(id) !== String(myId));

    if (isTargetCanonical(idA)) {
      senderId = idA;
      threadId = idA;
      rememberContactUid(idA);
      if (idB && idB !== idA && !CANONICAL_UID_RE.test(idB)) {
        idResolutionMap.set(idB, idA);
      }
    } else if (isTargetCanonical(idB)) {
      senderId = idB;
      threadId = idB;
      rememberContactUid(idB);
      if (idA && idA !== idB && !CANONICAL_UID_RE.test(idA)) {
        idResolutionMap.set(idA, idB);
      }
    }

    const resolved = resolveThreadId(senderId);
    if (resolved && isTargetCanonical(resolved)) {
      senderId = resolved;
      threadId = resolved;
    }

    if (myId && String(senderId) === String(myId)) return null;

    return { senderId, threadId, isGroup };
  }

  /** Inspect string and string tokens for typing indicators. */
  function inspectDecodedPayload(text, sourceTag, tokenStrings = []) {
    if (!text || typeof text !== 'string') return;

    // Ignore outgoing telemetry or self composer requests
    if (text.includes('sendChatStateFromComposer') || text.includes('send_typing_indicators')) {
      return;
    }

    const allText = tokenStrings.length > 0 ? (text + ' ' + tokenStrings.join(' ')) : text;
    const myId = getCurrentUserId();

    // 1. Direct LightSpeed DGW / MAW Worker updateTypingIndicator match
    const dgw = parseLightSpeedDGWPayload(text) || (tokenStrings.length > 0 ? parseLightSpeedDGWPayload(allText) : null);
    if (dgw) {
      const target = resolveDgwTypingTarget(dgw);
      if (!target) return;

      if (dgw.isTyping) {
        debug(`DGW updateTypingIndicator [${sourceTag}]: Sender=${target.senderId}, Thread=${target.threadId}`);
        handleIncomingTypingStart(target.senderId, target.threadId, target.isGroup);
      } else {
        handleIncomingTypingStop(target.senderId, target.threadId, target.isGroup);
      }
      return;
    }

    // 2. Fallback strictly for MQTT typing topics (/t_typ or /orca_typing_notifications)
    if (allText.includes('/t_typ') || allText.includes('/orca_typing_notifications')) {
      try {
        const matches = allText.match(/\{[^{}]*(?:"sender_fbid"|"sender_id"|"thread_fbid"|"from"|"st"|"state")[^{}]*\}/g);
        if (matches) {
          for (const m of matches) {
            try {
              const obj = JSON.parse(m);
              const state = obj.st !== undefined ? obj.st : (obj.state !== undefined ? obj.state : obj.is_typing);
              const isStart = state === 1 || state === true || obj.type === 'typ';
              const isStop = state === 0 || state === false;
              if (!isStart && !isStop) continue;

              const senderFbid = obj.sender_fbid || obj.sender_id || obj.from;
              if (!senderFbid) continue;
              if (myId && String(senderFbid) === String(myId)) {
                return;
              }
              const threadFbid = obj.thread_fbid || obj.thread_id || obj.to;
              if (threadFbid && senderFbid && String(threadFbid) !== String(senderFbid)) {
                return;
              }
              const senderId = String(senderFbid).replace(/@msgr$/, '');
              const threadId = threadFbid ? String(threadFbid) : senderId;

              if (isStart) {
                handleIncomingTypingStart(senderId, threadId, false);
              } else {
                handleIncomingTypingStop(senderId, threadId, false);
              }
              return;
            } catch (jsonErr) {}
          }
        }
      } catch (e) {}
    }
  }

  /** Inspect structured object payload from SharedWorker or MessagePort. */
  function inspectObjectPayload(obj, sourceTag) {
    if (!obj || typeof obj !== 'object') return;

    try {
      const str = safeStringify(obj);
      if (!str) return;
      if (
        str.includes('updateTypingIndicator') ||
        ((str.includes('chatState') || str.includes('ChatState')) && str.includes('@msgr')) ||
        str.includes('/t_typ') ||
        str.includes('/orca_typing_notifications')
      ) {
        if (debugEnabled) {
          debug(`[${sourceTag}] matching object payload:`, str.slice(0, 400));
        }
        inspectDecodedPayload(str, sourceTag);
      }
    } catch (e) {}
  }

  /** Hook WebSocket for wss://gateway.facebook.com/ws/lightspeed & wss://gateway.facebook.com/ws/realtime. */
  function hookWebSocket() {
    const OriginalWebSocket = window.WebSocket;
    if (!OriginalWebSocket) return;

    const WebSocketProxy = new Proxy(OriginalWebSocket, {
      construct(target, args) {
        const url = args[0] || '';
        debug('new WebSocket connection:', url);

        const ws = new target(...args);
        ws.__url = url;
        activeSockets.add(ws);

        ws.addEventListener('close', () => {
          activeSockets.delete(ws);
        });

        const origSend = ws.send;
        ws.send = function (payload) {
          if (this.readyState !== WebSocket.OPEN) {
            return;
          }
          if (debugEnabled) {
            try {
              if (payload instanceof ArrayBuffer || ArrayBuffer.isView(payload)) {
                const bytes = new Uint8Array(payload instanceof ArrayBuffer ? payload : payload.buffer);
                const str = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
                if (str.includes('is_typing') || str.includes('updateTypingIndicator') || str.includes('send_typing_indicators')) {
                  debug('WS_SEND typing payload:', str);
                }
              }
            } catch (e) {}
          }
          try {
            return origSend.apply(this, arguments);
          } catch (e) {}
        };

        ws.addEventListener('message', (event) => {
          inspectSocketData(event.data, 'WS_MESSAGE');
        }, true);

        return ws;
      }
    });

    WebSocketProxy.prototype = OriginalWebSocket.prototype;
    window.WebSocket = WebSocketProxy;
  }

  function ensurePortHooked(port) {
    if (!port || typeof port !== 'object' || hookedPorts.has(port)) return;
    hookedPorts.add(port);
    try {
      activePorts.add(port);
      const addListener = origPortAddEventListener || port.addEventListener;
      if (typeof addListener === 'function') {
        addListener.call(port, 'message', (event) => {
          if (event && event.ports && event.ports.length > 0) {
            for (const subPort of event.ports) {
              ensurePortHooked(subPort);
            }
          }
          inspectSocketData(event.data, 'PORT_INCOMING');
        }, true);
      }
    } catch (e) {}
  }

  function extractClientMetadataFromMessage(message, port) {
    const items = Array.isArray(message) ? message : [message];
    for (const item of items) {
      if (!item || typeof item !== 'object' || !item.content) continue;
      const content = item.content;
      if (content.opts && content.opts.fromClientId) {
        activeClientId = content.opts.fromClientId;
        if (port) lastChatStatePort = port;
      }
      if (content.name === 'syncMailboxKeysForContactsInWorker' && content.arg && Array.isArray(content.arg.userFbIds)) {
        for (const uid of content.arg.userFbIds) {
          rememberContactUid(uid);
        }
      } else if (content.name === 'sendChatStateFromComposer' && content.arg && content.arg.chatJid) {
        rememberContactUid(content.arg.chatJid);
      }
    }
  }

  /** Hook SharedWorker & MessagePort for Messenger's real-time worker pipeline. */
  function hookSharedWorkerAndPorts() {
    if (window.MessagePort && MessagePort.prototype) {
      origPortPostMessage = MessagePort.prototype.postMessage;
      origPortAddEventListener = MessagePort.prototype.addEventListener;

      MessagePort.prototype.postMessage = function (message, transfer) {
        try {
          ensurePortHooked(this);
          if (Array.isArray(transfer)) {
            for (const t of transfer) {
              if (t instanceof MessagePort) ensurePortHooked(t);
            }
          }
          extractClientMetadataFromMessage(message, this);
        } catch (e) {}
        return origPortPostMessage.apply(this, arguments);
      };

      MessagePort.prototype.addEventListener = function (type, listener, options) {
        try {
          ensurePortHooked(this);
        } catch (e) {}
        return origPortAddEventListener.apply(this, arguments);
      };

      try {
        const onmessageDesc = Object.getOwnPropertyDescriptor(MessagePort.prototype, 'onmessage');
        if (onmessageDesc && onmessageDesc.set) {
          Object.defineProperty(MessagePort.prototype, 'onmessage', {
            configurable: true,
            enumerable: true,
            get() {
              return onmessageDesc.get.call(this);
            },
            set(fn) {
              ensurePortHooked(this);
              return onmessageDesc.set.call(this, fn);
            }
          });
        }
      } catch (e) {}
    }

    const OriginalSharedWorker = window.SharedWorker;
    if (OriginalSharedWorker) {
      window.SharedWorker = function (scriptURL, options) {
        const worker = new OriginalSharedWorker(scriptURL, options);
        sharedWorkerCount++;
        try {
          if (worker.port) {
            ensurePortHooked(worker.port);
          }
        } catch (e) {}
        return worker;
      };
      window.SharedWorker.prototype = OriginalSharedWorker.prototype;
      Object.assign(window.SharedWorker, OriginalSharedWorker);
    }

    if (window.Worker && Worker.prototype) {
      const origWorkerPost = Worker.prototype.postMessage;
      Worker.prototype.postMessage = function (message) {
        try {
          activePorts.add(this);
          extractClientMetadataFromMessage(message, this);
        } catch (e) {}
        return origWorkerPost.apply(this, arguments);
      };
    }

    const OriginalWorker = window.Worker;
    if (OriginalWorker) {
      window.Worker = function (scriptURL, options) {
        const worker = new OriginalWorker(scriptURL, options);
        try {
          activePorts.add(worker);
        } catch (e) {}
        worker.addEventListener('message', (event) => {
          inspectSocketData(event.data, 'DEDICATED_WORKER');
        }, true);
        return worker;
      };
      window.Worker.prototype = OriginalWorker.prototype;
      Object.assign(window.Worker, OriginalWorker);
    }
  }

  window.__typingDetectorDebug = (enabled = true) => { debugEnabled = !!enabled; };

  window.__typingDetectorStatus = function () {
    return {
      activeSocketsCount: activeSockets.size,
      activePortsCount: activePorts.size,
      hasChatStatePort: !!lastChatStatePort,
      activeClientId,
      recentContactUids: [...recentContactUids],
      openChatIds: getOpenChatIds(),
      activeIncomingSessions: activeIncomingTyping.size,
      activeMirrors: activeTypingMirrors.size,
      manualTypingIds: getManualTypingIds(),
      currentUserId: getCurrentUserId(),
      settings,
      dedupMapSize: eventDeduplicationMap.size
    };
  };

  window.__typingDetectorInspect = function () {
    console.log('[TypingDetector]', window.__typingDetectorStatus());
  };

  window.__typingDetectorSendAutoReply = function (threadId, isGroup = false) {
    let target = threadId ? String(threadId).trim() : '';
    if (!target) {
      if (recentContactUids.length > 0) {
        target = recentContactUids[0];
      } else {
        const urlMatch = window.location.pathname.match(THREAD_ID_URL_RE);
        if (urlMatch && urlMatch[1]) {
          target = urlMatch[1];
        } else {
          const keys = Array.from(eventDeduplicationMap.keys());
          if (keys.length > 0) {
            target = keys[keys.length - 1].split('_')[0];
          } else {
            console.warn('[TypingDetector] No active chat thread found. Open a conversation or provide a threadId: __typingDetectorSendAutoReply("THREAD_ID")');
            return;
          }
        }
      }
    }
    console.log('[TypingDetector] Triggering auto-reply typing to thread: ' + target + ' (isGroup=' + isGroup + ')');
    triggerTypingIndicator({ threadId: target, senderId: target, isGroup });
  };

  window.__typingDetectorTestEvent = function (senderId, threadId, isGroup = false) {
    const sId = senderId || ('1000' + Math.floor(10000000000 + Math.random() * 90000000000));
    const tId = threadId || sId;
    dispatchTypingEvent({ senderId: sId, threadId: tId, isGroup });
  };

  window.__typingDetectorSendE2EETyping = function (uid, isTyping = true) {
    const target = uid || recentContactUids[0] || (window.location.pathname.match(THREAD_ID_URL_RE) || [])[1];
    console.log(`[TypingDetector] Testing E2EE chat state -> ${target}, isTyping=${isTyping}`);
    return sendWorkerChatState(target, isTyping);
  };

  window.__typingDetectorTestPacket = function () {
    const dummyId = recentContactUids[0] || ('1000' + Math.floor(10000000000 + Math.random() * 90000000000));
    const raw = `{"request_id":null,"payload":"{\\"name\\":null,\\"step\\":[1,[5,\\"updateTypingIndicator\\",[19,\\"${dummyId}\\"],[19,\\"${dummyId}\\"],true,[9]]]}","sp":["updateTypingIndicator"],"target":3}`;
    inspectDecodedPayload(raw, 'TEST_PACKET');
  };

  hookWebSocket();
  hookSharedWorkerAndPorts();
})();
