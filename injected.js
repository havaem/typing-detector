/**
 * Typing Detector For Messenger - Injected Script (MAIN world)
 * Socket, SharedWorker & MessagePort interceptor for Messenger & Facebook.
 * Detects incoming typing indicators (LightSpeed DGW, MQTT fallback) and mirrors
 * them back to the sender in direct chats.
 * Author: havaem
 */

window.__typingDetectorReady = true;
window.__typingDetectorVersion = '1.2.3 (Socket & Worker Interceptor)';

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
  // Cheap pre-filter: every typing signal we parse contains one of these
  const TYPING_HINT_RE = /typ|"st(?:ate)?": ?1/i;
  const TYPING_KEYWORD_RE = /\b(?:typ|typing|is_typing|isTyping|t_typ|set_typing|thread_typing)\b/i;
  const TYPING_STATE_MARKERS = [
    '"st":1', '"st": 1', '"state":1', '"state": 1',
    '"is_typing":true', '"is_typing": 1', '"isTyping":true', '"type":"typ"'
  ];

  const DEDUP_WINDOW_MS = 6000;
  const MIRROR_PULSE_INTERVAL_MS = 2200;
  const MIRROR_INACTIVITY_MS = 5000;

  // Verbose console output is opt-in: __typingDetectorDebug(true)
  let debugEnabled = false;
  const debug = (...args) => { if (debugEnabled) console.log('[TypingDetector]', ...args); };

  // Current extension settings (synced from content.js)
  let settings = { autoReplyEnabled: true };

  const eventDedupMap = new Map();   // key -> last logged timestamp
  const activeMirrors = new Map();   // threadId -> { intervalId, inactivityTimerId }
  const idResolutionMap = new Map(); // captured id (6100...) -> canonical UID (1000...)
  const activeSockets = new Set();
  const activePorts = new Set();
  let sharedWorkerCount = 0; // Messenger may keep its realtime connection in a SharedWorker

  const postToContent = (message) => window.postMessage({ source: MSG_FROM_INJECTED, ...message }, '*');

  // Settings and resolved UIDs arrive from the content script
  window.addEventListener('message', (event) => {
    const data = event.data;
    if (!data || data.source !== MSG_FROM_CONTENT) return;

    if (data.type === 'STATUS_REQUEST') {
      postToContent({ type: 'STATUS_RESPONSE', id: data.id, status: getConnectionStatus() });
    } else if (data.type === 'SETTINGS_UPDATE' && data.settings) {
      settings = { ...settings, ...data.settings };
      debug('settings updated', settings);
    } else if (data.type === 'RESOLVED_UID' && data.id && data.canonicalId) {
      idResolutionMap.set(String(data.id), String(data.canonicalId));
      debug(`cached canonical UID ${data.id} -> ${data.canonicalId}`);
      // Fire a pulse at the resolved canonical UID to make sure it is delivered
      sendRawTypingPacket(data.canonicalId);
    }
  });

  /** Resolve a captured ID (e.g. 6100...) into a canonical profile UID (1000...). */
  function resolveThreadId(capturedId) {
    if (!capturedId) return capturedId;
    const cleanId = String(capturedId).trim();
    if (idResolutionMap.has(cleanId)) return idResolutionMap.get(cleanId);
    if (CANONICAL_UID_RE.test(cleanId)) {
      idResolutionMap.set(cleanId, cleanId);
      return cleanId;
    }

    // 1. Current Messenger URL (/t/1000...)
    const urlMatch = window.location.pathname.match(THREAD_URL_RE);
    if (urlMatch) {
      idResolutionMap.set(cleanId, urlMatch[1]);
      return urlMatch[1];
    }

    // 2. Profile links visible in the DOM (chat header / conversation list)
    try {
      for (const a of document.querySelectorAll('a[href*="profile.php?id="], a[href*="/user/"]')) {
        const m = (a.getAttribute('href') || '').match(PROFILE_URL_RE);
        if (m) {
          idResolutionMap.set(cleanId, m[1]);
          return m[1];
        }
      }
    } catch (e) {}

    // 3. Ask the background worker to fetch the Facebook profile
    postToContent({ type: 'RESOLVE_UID', id: cleanId });
    return cleanId;
  }

  /** Current logged-in Facebook user id (cookie or page globals). */
  function getCurrentUserId() {
    try {
      const cookieMatch = document.cookie.match(/(?:^|;\s*)c_user=(\d+)/);
      if (cookieMatch) return cookieMatch[1];
      if (window.__user) return String(window.__user);
      if (window.Env && window.Env.USER_ID) return String(window.Env.USER_ID);
    } catch (e) {}
    return null;
  }

  /** Snapshot used by the popup to tell whether monitoring can actually work. */
  function getConnectionStatus() {
    let openSockets = 0;
    for (const ws of activeSockets) {
      if (ws.readyState === WebSocket.OPEN) openSockets++;
    }
    return { openSockets, sharedWorkers: sharedWorkerCount, loggedIn: !!getCurrentUserId() };
  }

  const isSelf = (id) => {
    const myId = getCurrentUserId();
    return !!myId && !!id && String(id) === String(myId);
  };

  const formatTimeString = (ts) => {
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  };

  /**
   * Build a Meta LightSpeed DGW outgoing typing-indicator binary packet
   * (dissected from a real Messenger network packet).
   * Header: 16 bytes (Part 1: 0f 1b 00 02 00 00 7b 7d, Part 2: 0d 1b 00 len 00)
   * Body: JSON { app_id, payload: { label: "3", payload: { thread_key, is_typing: 1, ... } }, ... }
   */
  function buildOutgoingTypingPacket(threadKey) {
    try {
      const threadNum = Number(threadKey);
      const inner = JSON.stringify({
        thread_key: isNaN(threadNum) ? String(threadKey) : threadNum,
        is_group_thread: 0,
        is_typing: 1,
        attribution: 0,
        sync_group: 1,
        thread_type: 1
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
      const len = jsonBytes.length + 2;
      const packet = new Uint8Array(16 + jsonBytes.length);
      // Part 1: {} message
      packet.set([0x0f, 0x1b, 0x00, 0x02, 0x00, 0x00, 0x7b, 0x7d], 0);
      // Part 2: length (LE) header
      packet.set([0x0d, 0x1b, 0x00, len & 0xff, (len >> 8) & 0xff, (len >> 16) & 0xff, (len >> 24) & 0xff, 0x00], 8);
      packet.set(jsonBytes, 16);
      return packet;
    } catch (e) {
      console.warn('[TypingDetector] Error building outgoing typing packet:', e);
      return null;
    }
  }

  /** Send the typing packet to all open WebSockets (or worker ports as fallback). */
  function sendRawTypingPacket(threadId) {
    try {
      const raw = String(threadId).trim();
      const targets = new Set([raw]);

      const resolved = resolveThreadId(raw);
      if (resolved && resolved !== raw) targets.add(resolved);

      // Also include the thread currently open in the page URL
      const urlMatch = window.location.pathname.match(THREAD_ID_URL_RE);
      if (urlMatch) {
        targets.add(urlMatch[1]);
        const canonicalFromUrl = resolveThreadId(urlMatch[1]);
        if (canonicalFromUrl) targets.add(canonicalFromUrl);
      }

      let sent = 0;
      for (const targetId of targets) {
        const packet = buildOutgoingTypingPacket(targetId);
        if (!packet) continue;
        const payload = packet.buffer;

        for (const ws of activeSockets) {
          if (ws.readyState !== WebSocket.OPEN) continue;
          try {
            ws.send(payload);
            sent++;
          } catch (err) {
            console.warn('[TypingDetector] ws.send error:', err);
          }
        }

        if (sent === 0) {
          for (const port of activePorts) {
            try {
              port.postMessage(payload);
              sent++;
            } catch (e) {}
          }
        }
      }
      return sent > 0;
    } catch (e) {
      console.warn('[TypingDetector] Error sending typing packet:', e);
      return false;
    }
  }

  /**
   * Start (or keep alive) the outgoing typing mirror for a thread: pulse now and
   * every MIRROR_PULSE_INTERVAL_MS. The inactivity timer stops it if we stop
   * receiving typing signals (safety net when an explicit "stopped" is missed).
   */
  function startTypingMirror(threadId) {
    const key = String(threadId || '').trim();
    if (!key || key === 'undefined' || key === 'null') return;
    if (settings.autoReplyEnabled === false) return;

    const scheduleStop = () => setTimeout(() => stopTypingMirror(key), MIRROR_INACTIVITY_MS);

    const existing = activeMirrors.get(key);
    if (existing) {
      clearTimeout(existing.inactivityTimerId);
      existing.inactivityTimerId = scheduleStop();
      return;
    }

    const pulse = () => {
      debug(`mirror pulse -> thread ${key}`);
      sendRawTypingPacket(key);
    };
    pulse();
    activeMirrors.set(key, {
      intervalId: setInterval(pulse, MIRROR_PULSE_INTERVAL_MS),
      inactivityTimerId: scheduleStop()
    });
    debug(`auto-reply typing active for thread ${key}`);
  }

  function stopTypingMirror(threadId) {
    const key = String(threadId || '').trim();
    const existing = activeMirrors.get(key);
    if (!existing) return;

    clearInterval(existing.intervalId);
    clearTimeout(existing.inactivityTimerId);
    activeMirrors.delete(key);
    debug(`stopped typing mirror for thread ${key}`);
  }

  /** Forward a detected typing event (deduplicated) to the content script. */
  function dispatchTypingEvent(senderId, threadId = senderId) {
    senderId = String(senderId || '').trim();
    if (!senderId || senderId === 'undefined' || senderId === 'null') return;

    // Resolve canonical UID (e.g. 6100... -> 1000...)
    const canonical = resolveThreadId(senderId);
    if (canonical && canonical !== senderId) {
      senderId = canonical;
      threadId = canonical;
    }
    threadId = String(threadId).trim();

    const key = `${senderId}_${threadId}`;
    const now = Date.now();
    if (now - (eventDedupMap.get(key) || 0) < DEDUP_WINDOW_MS) return;
    eventDedupMap.set(key, now);

    debug(`typing: sender=${senderId}`);
    postToContent({
      type: 'TYPING_EVENT',
      payload: {
        id: `${now}_${Math.random().toString(36).substring(2, 9)}`,
        senderId,
        threadId,
        name: senderId,
        receiver: 'You',
        isGroup: false,
        isTyping: true,
        status: 'typing',
        timestamp: now,
        timeStr: formatTimeString(now)
      }
    });
  }

  /** Parse Meta's LightSpeed DGW "updateTypingIndicator" payload. */
  function parseLightSpeedDGWPayload(rawText) {
    if (!rawText || !rawText.includes('updateTypingIndicator')) return null;

    try {
      const jsonStart = rawText.indexOf('{');
      if (jsonStart !== -1) {
        const outer = JSON.parse(rawText.slice(jsonStart));
        if (outer && outer.payload) {
          const inner = typeof outer.payload === 'string' ? JSON.parse(outer.payload) : outer.payload;
          const steps = inner && Array.isArray(inner.step) ? inner.step : [];
          for (const item of steps) {
            if (Array.isArray(item) && item.includes('updateTypingIndicator')) {
              // [ 5, 'updateTypingIndicator', [ 19, idA ], [ 19, idB ], isTyping, [ 9 ] ]
              const idOf = (ref) => String((ref && (ref[1] || ref[0])) || '').trim();
              return { idA: idOf(item[2]), idB: idOf(item[3]), isTyping: item[4] === true };
            }
          }
        }
      }
    } catch (e) {}

    // Regex fallback
    const match = rawText.match(/updateTypingIndicator.*?\[19,\s*"(\d+)"\].*?\[19,\s*"(\d+)"\],\s*(true|false)/s);
    return match ? { idA: match[1], idB: match[2], isTyping: match[3] === 'true' } : null;
  }

  /** Normalise DGW fields into a sender id; null when it is our own typing. */
  function resolveDgwTypingTarget(dgw) {
    let senderId = dgw.idB || dgw.idA;

    if (CANONICAL_UID_RE.test(dgw.idA)) senderId = dgw.idA;
    else if (CANONICAL_UID_RE.test(dgw.idB)) senderId = dgw.idB;

    const resolved = resolveThreadId(senderId);
    if (resolved && CANONICAL_UID_RE.test(resolved)) senderId = resolved;

    return isSelf(senderId) ? null : senderId;
  }

  function handleTypingStart(senderId, threadId = senderId) {
    dispatchTypingEvent(senderId, threadId);
    startTypingMirror(threadId);
  }

  /** Legacy MQTT frames: { st/state/is_typing, sender_fbid/from, thread_fbid/to ... } */
  function inspectLegacyPayload(text) {
    if (!TYPING_KEYWORD_RE.test(text) &&
        !text.includes('/t_typ') &&
        !text.includes('/orca_typing_notifications') &&
        !TYPING_STATE_MARKERS.some((marker) => text.includes(marker))) {
      return;
    }

    const objects = text.match(/\{[^{}]*(?:"sender_fbid"|"sender_id"|"thread_fbid"|"from"|"st"|"state")[^{}]*\}/g);
    for (const raw of objects || []) {
      let obj;
      try { obj = JSON.parse(raw); } catch (e) { continue; }

      const state = obj.st !== undefined ? obj.st : (obj.state !== undefined ? obj.state : obj.is_typing);
      const isStart = state === 1 || state === true || obj.type === 'typ';
      const isStop = state === 0 || state === false;
      if (!isStart && !isStop) continue;

      const senderFbid = obj.sender_fbid || obj.sender_id || obj.from;
      if (isSelf(senderFbid)) return;

      const threadFbid = obj.thread_fbid || obj.thread_id || obj.to;
      if (threadFbid && senderFbid && String(threadFbid) !== String(senderFbid)) return; // group: unsupported

      const senderId = String(senderFbid);
      const threadId = threadFbid ? String(threadFbid) : senderId;
      if (isStart) handleTypingStart(senderId, threadId);
      else stopTypingMirror(threadId);
      return;
    }

    const idMatches = text.match(UID_1000_GLOBAL_RE);
    if (idMatches) {
      const senderId = String(idMatches[0]);
      if (isSelf(senderId)) return;
      handleTypingStart(senderId);
    }
  }

  /** Inspect a decoded text frame for typing indicators. */
  function inspectDecodedPayload(text) {
    if (!text || typeof text !== 'string' || !TYPING_HINT_RE.test(text)) return;

    // 1. LightSpeed DGW (exact protocol match)
    const dgw = parseLightSpeedDGWPayload(text);
    if (dgw) {
      const senderId = resolveDgwTypingTarget(dgw);
      if (!senderId) return;

      if (dgw.isTyping) {
        debug(`DGW updateTypingIndicator: sender=${senderId}`);
        handleTypingStart(senderId);
      } else {
        stopTypingMirror(senderId);
      }
      return;
    }

    // 2. MQTT / legacy fallback
    try {
      inspectLegacyPayload(text);
    } catch (e) {}
  }

  /** Entry point for any data passing through a WebSocket or MessagePort. */
  function inspectSocketData(data) {
    if (!data) return;

    try {
      if (typeof data === 'string') {
        inspectDecodedPayload(data);
      } else if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) {
        const bytes = data instanceof ArrayBuffer ? new Uint8Array(data) : new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
        inspectDecodedPayload(new TextDecoder('utf-8', { fatal: false }).decode(bytes));
      } else if (data instanceof Blob) {
        data.arrayBuffer()
          .then((buf) => inspectDecodedPayload(new TextDecoder('utf-8', { fatal: false }).decode(buf)))
          .catch(() => {});
      } else if (typeof data === 'object') {
        // Structured payloads from SharedWorker / MessagePort
        const str = JSON.stringify(data);
        if (TYPING_HINT_RE.test(str)) inspectDecodedPayload(str);
      }
    } catch (err) {}
  }

  /** wss://gateway.facebook.com/ws/lightspeed & wss://edge-chat.messenger.com/chat */
  function hookWebSocket() {
    const OriginalWebSocket = window.WebSocket;
    if (!OriginalWebSocket) return;

    const WebSocketProxy = new Proxy(OriginalWebSocket, {
      construct(target, args) {
        debug('new WebSocket connection:', args[0]);
        const ws = new target(...args);
        activeSockets.add(ws);
        ws.addEventListener('close', () => activeSockets.delete(ws));
        ws.addEventListener('message', (event) => inspectSocketData(event.data), true);
        return ws;
      }
    });

    WebSocketProxy.prototype = OriginalWebSocket.prototype;
    window.WebSocket = WebSocketProxy;
  }

  /** Messenger's real-time worker pipeline. */
  function hookWorkersAndPorts() {
    // A. MessagePort prototype (catches all incoming worker communications)
    if (window.MessagePort && MessagePort.prototype) {
      const origPostMessage = MessagePort.prototype.postMessage;
      MessagePort.prototype.postMessage = function () {
        activePorts.add(this);
        return origPostMessage.apply(this, arguments);
      };

      const origAddEventListener = MessagePort.prototype.addEventListener;
      MessagePort.prototype.addEventListener = function (type, listener, options) {
        activePorts.add(this);
        if (type === 'message') {
          const wrapped = function (event) {
            inspectSocketData(event.data);
            return listener.apply(this, arguments);
          };
          return origAddEventListener.call(this, type, wrapped, options);
        }
        return origAddEventListener.apply(this, arguments);
      };
    }

    // B. SharedWorker constructor
    const OriginalSharedWorker = window.SharedWorker;
    if (OriginalSharedWorker) {
      window.SharedWorker = function (scriptURL, options) {
        const worker = new OriginalSharedWorker(scriptURL, options);
        sharedWorkerCount++;
        try {
          if (worker.port) {
            activePorts.add(worker.port);
            worker.port.addEventListener('message', (event) => inspectSocketData(event.data), true);
          }
        } catch (e) {}
        return worker;
      };
      window.SharedWorker.prototype = OriginalSharedWorker.prototype;
      Object.assign(window.SharedWorker, OriginalSharedWorker);
    }

    // C. Dedicated Worker constructor
    const OriginalWorker = window.Worker;
    if (OriginalWorker) {
      window.Worker = function (scriptURL, options) {
        const worker = new OriginalWorker(scriptURL, options);
        activePorts.add(worker);
        worker.addEventListener('message', (event) => inspectSocketData(event.data), true);
        return worker;
      };
      window.Worker.prototype = OriginalWorker.prototype;
      Object.assign(window.Worker, OriginalWorker);
    }
  }

  const randomUid = () => '1000' + Math.floor(10000000000 + Math.random() * 90000000000);

  window.__typingDetectorDebug = (enabled = true) => { debugEnabled = !!enabled; };

  window.__typingDetectorStatus = () => ({
    activeSocketsCount: activeSockets.size,
    activePortsCount: activePorts.size,
    activeMirrors: activeMirrors.size,
    currentUserId: getCurrentUserId(),
    settings,
    dedupMapSize: eventDedupMap.size
  });

  window.__typingDetectorInspect = () => console.log('[TypingDetector]', window.__typingDetectorStatus());

  /** Send a single typing pulse to a thread (defaults to the open chat). */
  window.__typingDetectorSendAutoReply = (threadId) => {
    let target = threadId ? String(threadId).trim() : '';
    if (!target) {
      const urlMatch = window.location.pathname.match(THREAD_ID_URL_RE);
      target = urlMatch ? urlMatch[1] : '';
    }
    if (!target) {
      console.warn('[TypingDetector] No active chat thread. Open a conversation or call __typingDetectorSendAutoReply("THREAD_ID")');
      return;
    }
    console.log('[TypingDetector] sending typing pulse to thread', target, '->', sendRawTypingPacket(target));
  };

  window.__typingDetectorTestEvent = (senderId, threadId) => {
    const id = senderId || randomUid();
    dispatchTypingEvent(id, threadId || id);
  };

  window.__typingDetectorTestPacket = () => {
    const id = randomUid();
    const raw = `{"request_id":null,"payload":"{\\"name\\":null,\\"step\\":[1,[5,\\"updateTypingIndicator\\",[19,\\"${id}\\"],[19,\\"${id}\\"],true,[9]]]}","sp":["updateTypingIndicator"],"target":3}`;
    inspectDecodedPayload(raw);
  };

  // Socket + worker hooks only: no DOM observation
  hookWebSocket();
  hookWorkersAndPorts();
})();
