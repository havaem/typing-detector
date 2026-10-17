/**
 * Typing Detector For Messenger - Injected Script (MAIN World)
 * Socket, SharedWorker & MessagePort interceptor for Messenger & Facebook.
 * Intercepts MQTT over WebSocket (/t_typ, /orca_typing_notifications) & worker MessagePort frames.
 * Author: havaem
 */

// Immediately expose debug functions on window (available at all times in Console)
window.__typingDetectorReady = true;
window.__typingDetectorVersion = '1.2.4 (Socket & Worker Interceptor)';

(() => {
  // Prevent duplicate execution
  if (window.__TYPING_DETECTOR_INJECTED__) {
    console.log('[TypingDetector] Injected script already active in MAIN world.');
    return;
  }
  window.__TYPING_DETECTOR_INJECTED__ = true;

  console.log('%c[TypingDetector] Active in MAIN world (v1.2.4 by havaem)', 'color: #0078FF; font-weight: bold; font-size: 13px;');

  const CANONICAL_UID_RE = /^1000\d{10,12}$/;
  const THREAD_URL_RE = /\/t\/(1000\d{10,12})/;
  const THREAD_ID_URL_RE = /\/t\/(\d+)/;
  const PROFILE_URL_RE = /(?:profile\.php\?id=|\/user\/)(1000\d{10,12})/;
  const UID_1000_GLOBAL_RE = /\b(1000\d{10,13})\b/g;
  const MIRROR_PULSE_INTERVAL_MS = 2200;
  const MIRROR_INACTIVITY_MS = 5000;

  // Current extension settings (synced from content.js)
  let settings = {
    autoReplyEnabled: true,
    typingWhenSomeoneIsTyping: true,
    typingWhenGroupParticipantIsTyping: false
  };

  // Deduplication, resolution, and live typing-mirror state
  const eventDeduplicationMap = new Map(); // key -> lastLoggedTimestamp
  const activeTypingMirrors = new Map();   // threadKey -> { intervalId, inactivityTimerId }
  const idResolutionMap = new Map();       // capturedId (e.g. 6100...) -> canonical UID (1000...)
  const activeSockets = new Set();
  const activePorts = new Set();

  // Listen for settings and resolved UIDs from content script
  window.addEventListener('message', (event) => {
    if (!event.data || event.data.source !== 'TYPING_DETECTOR_CONTENT') return;

    if (event.data.type === 'SETTINGS_UPDATE' && event.data.settings) {
      settings = { ...settings, ...event.data.settings };
      console.log('[TypingDetector] ⚙️ Updated settings:', settings);
    } else if (event.data.type === 'RESOLVED_UID' && event.data.id && event.data.canonicalId) {
      idResolutionMap.set(String(event.data.id), String(event.data.canonicalId));
      console.log(`[TypingDetector] 💡 Cached canonical UID: ${event.data.id} ➔ ${event.data.canonicalId}`);
      // Immediately fire a pulse to the resolved canonical UID to ensure delivery
      try {
        sendRawTypingPacket(event.data.canonicalId, false);
      } catch (e) {}
    }
  });

  /**
   * Helper: Resolve captured ID (e.g. 6100...) into canonical profile UID (1000...)
   */
  function resolveThreadId(capturedId) {
    if (!capturedId) return capturedId;
    const cleanId = String(capturedId).trim();
    if (idResolutionMap.has(cleanId)) {
      return idResolutionMap.get(cleanId);
    }
    if (CANONICAL_UID_RE.test(cleanId)) {
      idResolutionMap.set(cleanId, cleanId);
      return cleanId;
    }

    // 1. Check current Messenger URL (/t/1000... or /messages/t/1000...)
    const urlMatch = window.location.pathname.match(THREAD_URL_RE);
    if (urlMatch && urlMatch[1]) {
      idResolutionMap.set(cleanId, urlMatch[1]);
      return urlMatch[1];
    }

    // 2. Check DOM profile links if visible in chat header or conversation list
    try {
      const profileLinks = document.querySelectorAll('a[href*="profile.php?id="], a[href*="/user/"]');
      for (const a of profileLinks) {
        const m = (a.getAttribute('href') || '').match(PROFILE_URL_RE);
        if (m && m[1]) {
          idResolutionMap.set(cleanId, m[1]);
          return m[1];
        }
      }
    } catch (e) {}

    // 3. Request background resolution asynchronously via Facebook profile fetch
    window.postMessage({
      source: 'TYPING_DETECTOR_INJECTED',
      type: 'RESOLVE_UID',
      id: cleanId
    }, '*');

    return cleanId;
  }

  /**
   * Format timestamp into display string
   */
  function formatTimeString(ts) {
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  /**
   * Helper: Get current logged-in Facebook User ID from cookie or environment
   */
  function getCurrentUserId() {
    try {
      const cookieMatch = document.cookie.match(/(?:^|;\s*)c_user=(\d+)/);
      if (cookieMatch && cookieMatch[1]) return cookieMatch[1];
      if (window.__user) return String(window.__user);
      if (window.Env && window.Env.USER_ID) return String(window.Env.USER_ID);
    } catch (e) {}
    return null;
  }

  /**
   * Construct Meta LightSpeed DGW outgoing typing indicator binary packet
   * Dissected directly from real Facebook Messenger network packet:
   * Header: 16 bytes (Part 1: 0f 1b 00 02 00 00 7b 7d, Part 2: 0d 1b 00 len 00)
   * JSON payload: { app_id, payload: { label: "3", payload: { thread_key, is_group_thread, is_typing: 1, ... } }, ... }
   */
  function buildOutgoingTypingPacket(threadKey, isGroup = false) {
    try {
      const threadNum = Number(threadKey);
      const inner = JSON.stringify({
        thread_key: isNaN(threadNum) ? String(threadKey) : threadNum,
        is_group_thread: isGroup ? 1 : 0,
        is_typing: 1,
        attribution: 0,
        sync_group: 1,
        thread_type: isGroup ? 2 : 1
      });

      const middle = JSON.stringify({
        label: "3",
        payload: inner,
        version: "28761380846847381"
      });

      const outer = JSON.stringify({
        app_id: "2220391788200892",
        payload: middle,
        request_id: Math.floor(Math.random() * 80) + 10,
        type: 4
      });

      const jsonBytes = new TextEncoder().encode(outer);

      // Part 1: 8 bytes (0f 1b 00 02 00 00 7b 7d -> {} message)
      const part1 = [0x0f, 0x1b, 0x00, 0x02, 0x00, 0x00, 0x7b, 0x7d];

      // Part 2: 8 bytes (0d 1b 00 len_LE 00)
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
      console.warn('[TypingDetector] Error building outgoing typing packet:', e);
      return null;
    }
  }

  /**
   * Dispatch pure socket typing event to content script via postMessage
   * 100% Socket-driven, zero DOM inspection.
   */
  function dispatchTypingEvent(data) {
    if (!data || !data.senderId) return;

    let senderId = String(data.senderId).trim();
    if (!senderId || senderId === 'undefined' || senderId === 'null') return;

    let threadId = data.threadId ? String(data.threadId).trim() : senderId;
    const isGroup = !!data.isGroup;

    // Resolve canonical UID (e.g. 6100... -> 1000...)
    if (!isGroup) {
      const canonical = resolveThreadId(senderId);
      if (canonical && canonical !== senderId) {
        senderId = canonical;
        threadId = canonical;
      }
    }

    const receiver = isGroup ? `Group (${threadId})` : 'You';
    const key = `${senderId}_${threadId}_${isGroup ? 'grp' : 'one'}`;
    const now = Date.now();
    const lastLogged = eventDeduplicationMap.get(key) || 0;

    // Deduplicate: avoid logging same sender typing multiple times within 6 seconds
    if (now - lastLogged < 6000) {
      return;
    }
    eventDeduplicationMap.set(key, now);

    const payload = {
      id: `${now}_${Math.random().toString(36).substring(2, 9)}`,
      senderId,
      threadId,
      name: senderId,
      receiver,
      isGroup,
      isTyping: true,
      status: 'typing',
      timestamp: now,
      timeStr: formatTimeString(now)
    };

    console.log(`%c[TypingDetector] 🎯 Pure Socket Typing: Sender=${payload.senderId} ➔ ${payload.receiver}`, 'color: #10B981; font-weight: bold; font-size: 13px;');

    window.postMessage({
      source: 'TYPING_DETECTOR_INJECTED',
      type: 'TYPING_EVENT',
      payload
    }, '*');
  }

  /**
   * Return whether auto-reply typing mirroring is allowed for this chat type.
   */
  function shouldAutoReply(isGroup) {
    if (settings.autoReplyEnabled === false) return false;
    return isGroup
      ? settings.typingWhenGroupParticipantIsTyping
      : settings.typingWhenSomeoneIsTyping;
  }

  function getThreadKey(threadId, isGroup) {
    return `${threadId}_${isGroup ? 'grp' : 'one'}`;
  }

  /**
   * Start (or keep alive) an outgoing typing mirror for a thread.
   * Sends an immediate pulse and then pulses on an interval. An inactivity
   * timer stops the mirror if we stop receiving typing signals (safety net
   * in case an explicit "stopped" event is missed).
   */
  function startTypingMirror(threadId, isGroup) {
    const raw = String(threadId || '').trim();
    if (!raw || raw === 'undefined' || raw === 'null') return;
    if (!shouldAutoReply(isGroup)) return;

    const key = getThreadKey(raw, isGroup);
    const existing = activeTypingMirrors.get(key);
    if (existing) {
      // Refresh the inactivity timer while the other side keeps typing.
      clearTimeout(existing.inactivityTimerId);
      existing.inactivityTimerId = setTimeout(() => stopTypingMirror(raw, isGroup), MIRROR_INACTIVITY_MS);
      return;
    }

    const sendPulse = () => {
      console.log(`[TypingDetector] ⚡ Mirror typing pulse -> thread ${raw} (isGroup=${isGroup})`);
      sendRawTypingPacket(raw, isGroup);
    };

    sendPulse();
    const intervalId = setInterval(sendPulse, MIRROR_PULSE_INTERVAL_MS);
    const inactivityTimerId = setTimeout(() => stopTypingMirror(raw, isGroup), MIRROR_INACTIVITY_MS);

    activeTypingMirrors.set(key, { intervalId, inactivityTimerId });
    console.log(`%c[TypingDetector] ⚡ AUTO-REPLY typing active for thread ${raw} (isGroup: ${isGroup})`, 'color: #7B2CBF; font-weight: bold; font-size: 13px;');
  }

  /**
   * Stop the outgoing typing mirror for a thread immediately.
   */
  function stopTypingMirror(threadId, isGroup) {
    const raw = String(threadId || '').trim();
    const key = getThreadKey(raw, isGroup);
    const existing = activeTypingMirrors.get(key);
    if (!existing) return;

    clearInterval(existing.intervalId);
    clearTimeout(existing.inactivityTimerId);
    activeTypingMirrors.delete(key);
    console.log(`[TypingDetector] ✋ Stopped typing mirror for thread ${raw} (isGroup=${isGroup})`);
  }

  /**
   * Send raw DGW binary typing packet to open WebSockets (or worker ports)
   */
  function sendRawTypingPacket(threadId, isGroup) {
    try {
      const raw = String(threadId).trim();
      const targets = new Set([raw]);

      // If we have a resolved canonical UID (e.g. 6100... -> 1000...), include it!
      const resolved = resolveThreadId(raw);
      if (resolved && resolved !== raw) {
        targets.add(resolved);
      }

      // If active page URL has any thread ID, include it!
      const urlMatch = window.location.pathname.match(THREAD_ID_URL_RE);
      if (urlMatch && urlMatch[1]) {
        targets.add(urlMatch[1]);
        const canonicalFromUrl = resolveThreadId(urlMatch[1]);
        if (canonicalFromUrl) targets.add(canonicalFromUrl);
      }

      let sent = 0;
      for (const targetId of targets) {
        const packet = buildOutgoingTypingPacket(targetId, isGroup);
        if (!packet) continue;

        const binaryPayload = packet.buffer.slice(packet.byteOffset, packet.byteOffset + packet.byteLength);

        if (activeSockets.size > 0) {
          for (const ws of activeSockets) {
            if (ws && ws.readyState === WebSocket.OPEN) {
              try {
                ws.send(binaryPayload);
                sent++;
              } catch (err) {
                console.warn('[TypingDetector] ws.send error:', err);
              }
            }
          }
        }

        if (sent === 0 && activePorts.size > 0) {
          for (const port of activePorts) {
            try {
              port.postMessage(binaryPayload, [binaryPayload.slice(0)]);
              sent++;
            } catch (e) {
              try { port.postMessage(binaryPayload); sent++; } catch (e2) {}
            }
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
   * Trigger sustained typing indicator:
   * Sends 3 successive pulses spaced by 2.2 seconds (0s, 2.2s, 4.4s)
   * to maintain a realistic ~6-7s typing bubble on recipient's screen
   * WITHOUT touching the DOM.
   */
  function triggerTypingIndicator(eventData) {
    const threadId = eventData.threadId || eventData.senderId;
    const isGroup = !!eventData.isGroup;
    console.log(`%c[TypingDetector] ⚡ AUTO-REPLY typing active for thread ${threadId} (isGroup: ${isGroup})`, 'color: #7B2CBF; font-weight: bold; font-size: 13px;');

    // Pulse 1: Immediate (t = 0s)
    const success1 = sendRawTypingPacket(threadId, isGroup);
    console.log(`[TypingDetector] 🚀 Sent typing pulse 1/3 at t=0s (success=${success1})`);

    // Pulse 2: Sustains the indicator at t = 2.2s
    setTimeout(() => {
      const success2 = sendRawTypingPacket(threadId, isGroup);
      console.log(`[TypingDetector] 🚀 Sent typing pulse 2/3 at t=2.2s (success=${success2})`);
    }, 2200);

    // Pulse 3: Sustains the indicator at t = 4.4s
    setTimeout(() => {
      const success3 = sendRawTypingPacket(threadId, isGroup);
      console.log(`[TypingDetector] 🚀 Sent typing pulse 3/3 at t=4.4s (success=${success3})`);
    }, 4400);
  }

  /* ==========================================================================
     CORE INTERCEPTOR: WebSocket + SharedWorker + MessagePort Inspection
     ========================================================================== */

  /**
   * Helper: extract all printable ASCII strings (len >= 3) from raw binary bytes
   */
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

  /**
   * Central inspection function for any data packet passing through WebSocket or MessagePort
   */
  function inspectSocketData(data, sourceTag = 'SOCKET') {
    if (!data) return;

    try {
      // 1. Text payload
      if (typeof data === 'string') {
        inspectDecodedPayload(data, sourceTag);
      }
      // 2. Binary ArrayBuffer or View (LightSpeed DGW packets arrive here!)
      else if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) {
        const buffer = data instanceof ArrayBuffer ? data : data.buffer;
        const bytes = new Uint8Array(buffer);
        const strings = extractPrintableStrings(bytes);
        const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
        inspectDecodedPayload(text, sourceTag, strings);
      }
      // 3. Blob payload
      else if (data instanceof Blob) {
        data.arrayBuffer().then((buf) => {
          const bytes = new Uint8Array(buf);
          const strings = extractPrintableStrings(bytes);
          const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
          inspectDecodedPayload(text, sourceTag, strings);
        }).catch(() => {});
      }
      // 4. Object payload (MessagePort / SharedWorker messages)
      else if (typeof data === 'object') {
        inspectObjectPayload(data, sourceTag);
      }
    } catch (err) {}
  }

  /**
   * Dedicated Parser for Meta's LightSpeed DGW "updateTypingIndicator" binary payload
   */
  function parseLightSpeedDGWPayload(rawText) {
    if (!rawText || !rawText.includes('updateTypingIndicator')) return null;

    try {
      const jsonStart = rawText.indexOf('{');
      if (jsonStart !== -1) {
        const outer = JSON.parse(rawText.slice(jsonStart));
        if (outer && outer.payload) {
          const inner = typeof outer.payload === 'string' ? JSON.parse(outer.payload) : outer.payload;
          if (inner && inner.step) {
            const stepArray = Array.isArray(inner.step) ? inner.step : [];
            for (const item of stepArray) {
              if (Array.isArray(item) && item.includes('updateTypingIndicator')) {
                // Format: [ 5, 'updateTypingIndicator', [ 19, idA ], [ 19, idB ], isTyping, [ 9 ] ]
                const rawIdA = String(item[2] && (item[2][1] || item[2][0]) || '').trim();
                const rawIdB = String(item[3] && (item[3][1] || item[3][0]) || '').trim();
                const isTyping = item[4] === true;
                return { idA: rawIdA, idB: rawIdB, isTyping };
              }
            }
          }
        }
      }
    } catch (e) {}

    // Regex fallback
    try {
      const match = rawText.match(/updateTypingIndicator.*?\[19,\s*\"(\d+)\"\].*?\[19,\s*\"(\d+)\"\],\s*(true|false)/s);
      if (match) {
        return {
          idA: match[1],
          idB: match[2],
          isTyping: match[3] === 'true'
        };
      }
    } catch (err) {}

    return null;
  }

  /**
   * Resolve DGW typing indicator fields into a normalized chat target.
   * Returns null when the event is self-typing or cannot be resolved.
   */
  function resolveDgwTypingTarget(dgw) {
    let isGroup = false;
    let senderId = dgw.idB || dgw.idA;
    let threadId = dgw.idA || dgw.idB;

    if (window.location.pathname.includes('/group/') || window.location.pathname.includes('/groups/')) {
      isGroup = true;
    }

    if (CANONICAL_UID_RE.test(dgw.idA)) {
      senderId = dgw.idA;
      threadId = dgw.idA;
    } else if (CANONICAL_UID_RE.test(dgw.idB)) {
      senderId = dgw.idB;
      threadId = dgw.idB;
    }

    const resolved = resolveThreadId(senderId);
    if (resolved && CANONICAL_UID_RE.test(resolved)) {
      senderId = resolved;
      threadId = resolved;
    }

    const myId = getCurrentUserId();
    if (myId && String(senderId) === String(myId)) return null;

    return { senderId, threadId, isGroup };
  }

  /**
   * Inspect string and string tokens for typing indicators
   */
  function inspectDecodedPayload(text, sourceTag, tokenStrings = []) {
    if (!text || typeof text !== 'string') return;

    // 1. Direct LightSpeed DGW updateTypingIndicator Match (100% Exact Protocol Match!)
    const allText = text + ' ' + tokenStrings.join(' ');
    const dgw = parseLightSpeedDGWPayload(text) || parseLightSpeedDGWPayload(allText);
    if (dgw) {
      const target = resolveDgwTypingTarget(dgw);
      if (!target) return;

      if (dgw.isTyping) {
        console.log(`%c[TypingDetector] 🎯 DGW updateTypingIndicator: Sender=${target.senderId}, Thread=${target.threadId}, isGroup=${target.isGroup}`, 'color: #10B981; font-weight: bold; font-size: 13px;');

        dispatchTypingEvent({
          senderId: target.senderId,
          threadId: target.threadId,
          isGroup: target.isGroup,
          isTyping: true
        });
        startTypingMirror(target.threadId, target.isGroup);
      } else {
        stopTypingMirror(target.threadId, target.isGroup);
      }
      return;
    }

    // 2. Fallback to MQTT and legacy topics
    const hasTypingKeyword = /\b(?:typ|typing|is_typing|isTyping|t_typ|set_typing|thread_typing)\b/i.test(allText) ||
                             allText.includes('/t_typ') ||
                             allText.includes('/orca_typing_notifications');

    const hasTypingState = allText.includes('"st":1') ||
                           allText.includes('"st": 1') ||
                           allText.includes('"state":1') ||
                           allText.includes('"state": 1') ||
                           allText.includes('"is_typing":true') ||
                           allText.includes('"is_typing": 1') ||
                           allText.includes('"isTyping":true') ||
                           allText.includes('"type":"typ"');

    if (hasTypingKeyword || hasTypingState) {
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
              const myId = getCurrentUserId();
              if (myId && senderFbid && String(senderFbid) === String(myId)) {
                return;
              }
              const threadFbid = obj.thread_fbid || obj.thread_id || obj.to;
              const isGroup = !!(threadFbid && senderFbid && String(threadFbid) !== String(senderFbid));
              const senderId = String(senderFbid);
              const threadId = threadFbid ? String(threadFbid) : senderId;

              if (isStart) {
                dispatchTypingEvent({ senderId, threadId, isGroup });
                startTypingMirror(threadId, isGroup);
              } else {
                stopTypingMirror(threadId, isGroup);
              }
              return;
            } catch (jsonErr) {}
          }
        }

        const idMatches = allText.match(UID_1000_GLOBAL_RE);
        if (idMatches && idMatches.length > 0) {
          const senderId = String(idMatches[0]);
          const myId = getCurrentUserId();
          if (myId && String(senderId) === String(myId)) {
            return;
          }
          dispatchTypingEvent({ senderId, threadId: senderId, isGroup: false });
          startTypingMirror(senderId, false);
          return;
        }
      } catch (e) {}
    }
  }

  /**
   * Inspect structured object payload (from SharedWorker / MessagePort)
   */
  function inspectObjectPayload(obj, sourceTag) {
    if (!obj || typeof obj !== 'object') return;

    try {
      const str = JSON.stringify(obj);
      if (str.includes('/t_typ') || str.includes('typ') || str.includes('"st":1') || str.includes('"state":1')) {
        inspectDecodedPayload(str, sourceTag);
      }
    } catch (e) {}
  }

  /**
   * 1. Hook WebSocket (wss://gateway.facebook.com/ws/lightspeed & wss://edge-chat.messenger.com/chat)
   */
  function hookWebSocket() {
    const OriginalWebSocket = window.WebSocket;
    if (!OriginalWebSocket) return;

    const WebSocketProxy = new Proxy(OriginalWebSocket, {
      construct(target, args) {
        const url = args[0] || '';
        console.log('%c[TypingDetector] 🚀 New WebSocket connection established: ' + url, 'color: #0078FF; font-weight: bold;');

        const ws = new target(...args);
        ws.__url = url;
        activeSockets.add(ws);

        ws.addEventListener('close', () => {
          activeSockets.delete(ws);
        });

        ws.addEventListener('message', (event) => {
          inspectSocketData(event.data, 'WS_MESSAGE');
        }, true);

        return ws;
      }
    });

    WebSocketProxy.prototype = OriginalWebSocket.prototype;
    window.WebSocket = WebSocketProxy;
    console.log('[TypingDetector] WebSocket interceptor hooked.');
  }

  /**
   * 2. Hook SharedWorker & MessagePort (Messenger's real-time worker pipeline)
   */
  function hookSharedWorkerAndPorts() {
    // A. Hook MessagePort prototype (catches all incoming worker communications)
    if (window.MessagePort && MessagePort.prototype) {
      const origPostMessage = MessagePort.prototype.postMessage;
      MessagePort.prototype.postMessage = function (message, transfer) {
        try {
          activePorts.add(this);
        } catch (e) {}
        return origPostMessage.apply(this, arguments);
      };

      const origAddEventListener = MessagePort.prototype.addEventListener;
      MessagePort.prototype.addEventListener = function (type, listener, options) {
        try {
          activePorts.add(this);
        } catch (e) {}
        if (type === 'message') {
          const wrapped = function (event) {
            inspectSocketData(event.data, 'PORT_MESSAGE_EVENT');
            return listener.apply(this, arguments);
          };
          return origAddEventListener.call(this, type, wrapped, options);
        }
        return origAddEventListener.apply(this, arguments);
      };
      console.log('[TypingDetector] MessagePort interceptor hooked.');
    }

    // B. Hook SharedWorker constructor
    const OriginalSharedWorker = window.SharedWorker;
    if (OriginalSharedWorker) {
      window.SharedWorker = function (scriptURL, options) {
        console.log('[TypingDetector] New SharedWorker instantiated:', scriptURL);
        const worker = new OriginalSharedWorker(scriptURL, options);
        try {
          if (worker.port) {
            activePorts.add(worker.port);
            worker.port.addEventListener('message', (event) => {
              inspectSocketData(event.data, 'SHARED_WORKER_PORT');
            }, true);
          }
        } catch (e) {}
        return worker;
      };
      window.SharedWorker.prototype = OriginalSharedWorker.prototype;
      Object.assign(window.SharedWorker, OriginalSharedWorker);
      console.log('[TypingDetector] SharedWorker constructor hooked.');
    }

    // C. Hook Worker constructor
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
      console.log('[TypingDetector] Dedicated Worker constructor hooked.');
    }
  }

  // Developer Debug & Deep Inspection Tool
  window.__typingDetectorInspect = function () {
    console.log('%c=== [TypingDetector] DEEP DIAGNOSTIC INSPECTION ===', 'color: #0078FF; font-weight: bold; font-size: 14px;');
    console.log('1. Document Title:', document.title);
    console.log('2. Active WebSockets Tracked:', activeSockets.size);
    console.log('3. Active Ports Tracked:', activePorts.size);
    console.log('4. Current User ID:', getCurrentUserId());
    console.log('5. Dedup Map Size:', eventDeduplicationMap.size);
    console.log('6. Settings:', settings);
    console.log('%c=== INSPECTION COMPLETE ===', 'color: #0078FF; font-weight: bold;');
  };

  window.__typingDetectorSendAutoReply = function (threadId, isGroup = false) {
    let target = threadId ? String(threadId).trim() : '';
    if (!target) {
      // 1. Try to extract target ID from current Messenger URL (/t/... or /messages/t/...)
      const urlMatch = window.location.pathname.match(THREAD_ID_URL_RE);
      if (urlMatch && urlMatch[1]) {
        target = urlMatch[1];
      } else {
        // 2. Try last detected sender from event deduplication map
        const keys = Array.from(eventDeduplicationMap.keys());
        if (keys.length > 0) {
          target = keys[keys.length - 1].split('_')[0];
        } else {
          console.warn('[TypingDetector] ⚠️ No active chat thread found. Open a conversation or provide a threadId: __typingDetectorSendAutoReply("THREAD_ID")');
          return;
        }
      }
    }
    console.log('%c[TypingDetector] 🧪 Triggering auto-reply typing to thread: ' + target + ' (isGroup=' + isGroup + ')', 'color: #7B2CBF; font-weight: bold;');
    triggerTypingIndicator({ threadId: target, senderId: target, isGroup });
  };

  window.__typingDetectorTestEvent = function (senderId, threadId, isGroup = false) {
    const sId = senderId || ('1000' + Math.floor(10000000000 + Math.random() * 90000000000));
    const tId = threadId || sId;
    console.log('[TypingDetector] Emitting test event with Sender ID:', sId);
    dispatchTypingEvent({ senderId: sId, threadId: tId, isGroup });
  };

  window.__typingDetectorTestPacket = function () {
    const dummyId = '1000' + Math.floor(10000000000 + Math.random() * 90000000000);
    const raw = `{"request_id":null,"payload":"{\\"name\\":null,\\"step\\":[1,[5,\\"updateTypingIndicator\\",[19,\\"${dummyId}\\"],[19,\\"${dummyId}\\"],true,[9]]]}","sp":["updateTypingIndicator"],"target":3}`;
    console.log('[TypingDetector] Feeding exact LightSpeed updateTypingIndicator packet into parser...');
    inspectDecodedPayload(raw, 'TEST_PACKET');
  };

  window.__typingDetectorStatus = function () {
    return {
      activeSocketsCount: activeSockets.size,
      activePortsCount: activePorts.size,
      currentUserId: getCurrentUserId(),
      settings,
      dedupMapSize: eventDeduplicationMap.size
    };
  };

  // Initialize all interceptors (socket + workers only, 0% DOM noise)
  hookWebSocket();
  hookSharedWorkerAndPorts();
})();
