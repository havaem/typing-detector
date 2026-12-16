/**
 * Typing Detector - content script, isolated world.
 * Bridges the page script injected.js and the service worker background.js.
 * Author: havaem
 */

(() => {
  const MSG_FROM_INJECTED = 'TYPING_DETECTOR_INJECTED';
  const MSG_FROM_CONTENT = 'TYPING_DETECTOR_CONTENT';
  const DEFAULT_SETTINGS = { autoReplyEnabled: true, consoleLogEnabled: false, ignoredUserIds: [] };

  const postToPage = (message) => window.postMessage({ source: MSG_FROM_CONTENT, ...message }, '*');
  const sendToBackground = (message) => chrome.runtime.sendMessage(message);

  // Push settings down to the page context, now and whenever the popup changes them
  chrome.storage.local.get(['settings'], (res) => {
    postToPage({ type: 'SETTINGS_UPDATE', settings: res.settings || DEFAULT_SETTINGS });
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local' && changes.settings) {
      postToPage({ type: 'SETTINGS_UPDATE', settings: changes.settings.newValue });
    }
  });

  // Popup asks whether monitoring is actually alive in this tab
  const STATUS_TIMEOUT_MS = 800;
  const pendingStatus = new Map();
  let statusSeq = 0;

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!message || message.action !== 'GET_STATUS') return false;

    const id = ++statusSeq;
    const timer = setTimeout(() => {
      pendingStatus.delete(id);
      sendResponse(null); // injected.js did not answer
    }, STATUS_TIMEOUT_MS);
    pendingStatus.set(id, (status) => {
      clearTimeout(timer);
      sendResponse(status);
    });
    postToPage({ type: 'STATUS_REQUEST', id });
    return true; // async response
  });

  // Events from injected.js, already deduplicated there
  window.addEventListener('message', (event) => {
    if (event.source !== window) return;

    const data = event.data;
    if (!data || data.source !== MSG_FROM_INJECTED) return;

    if (data.type === 'STATUS_RESPONSE') {
      const respond = pendingStatus.get(data.id);
      if (respond) {
        pendingStatus.delete(data.id);
        respond(data.status);
      }
    } else if (data.type === 'TYPING_EVENT' && data.payload && data.payload.senderId) {
      // The worker may be waking up; a dropped message is acceptable
      sendToBackground({ action: 'LOG_TYPING_EVENT', payload: data.payload }).catch(() => {});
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
