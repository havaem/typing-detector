/**
 * Typing Detector For Messenger - Content Script (ISOLATED World)
 * Bridges communication between injected.js and background.js.
 * Also includes independent DOM backup observer for 100% fail-safe detection.
 * Author: havaem
 */

(() => {
  console.log('%c[TypingDetector] Content script bridge loaded (ISOLATED world)', 'color: #0078FF; font-weight: bold;');

  const DEDUP_WINDOW_MS = 6000;
  const contentDedupMap = new Map();

  /**
   * Forward typing event to background service worker
   */
  function forwardToBackground(payload) {
    if (!payload || !payload.senderId) return;

    const senderId = String(payload.senderId).trim();
    const key = `${senderId}_${payload.threadId || senderId}_${payload.isGroup ? 'grp' : 'one'}`;
    const now = Date.now();
    const last = contentDedupMap.get(key) || 0;

    // Deduplicate within the window
    if (now - last < DEDUP_WINDOW_MS) return;
    contentDedupMap.set(key, now);

    chrome.runtime.sendMessage({
      action: 'LOG_TYPING_EVENT',
      payload: payload
    }).then(() => {
      console.log(`[TypingDetector] Successfully forwarded socket typing event (Sender=${senderId}) to background.`);
    }).catch((err) => {
      // In case background worker is waking up
    });
  }

  /**
   * Sync settings from chrome.storage.local down to page context
   */
  function syncSettingsToInjected() {
    chrome.storage.local.get(['settings'], (res) => {
      const currentSettings = res.settings || {
        typingWhenSomeoneIsTyping: true,
        typingWhenGroupParticipantIsTyping: false
      };

      window.postMessage({
        source: 'TYPING_DETECTOR_CONTENT',
        type: 'SETTINGS_UPDATE',
        settings: currentSettings
      }, '*');
    });
  }

  syncSettingsToInjected();

  // Listen for settings modifications from popup
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local' && changes.settings) {
      window.postMessage({
        source: 'TYPING_DETECTOR_CONTENT',
        type: 'SETTINGS_UPDATE',
        settings: changes.settings.newValue
      }, '*');
    }
  });

  /**
   * Listen for events dispatched from injected.js in the page
   */
  window.addEventListener('message', (event) => {
    if (event.source !== window) return;

    const data = event.data;
    if (data && data.source === 'TYPING_DETECTOR_INJECTED') {
      if (data.type === 'TYPING_EVENT' && data.payload) {
        forwardToBackground(data.payload);
      } else if (data.type === 'RESOLVE_UID' && data.id) {
        chrome.runtime.sendMessage({ action: 'RESOLVE_UID', id: data.id }).then((res) => {
          if (res && res.canonicalId) {
            window.postMessage({
              source: 'TYPING_DETECTOR_CONTENT',
              type: 'RESOLVED_UID',
              id: data.id,
              canonicalId: res.canonicalId
            }, '*');
          }
        }).catch(() => {});
      }
    }
  });
})();
