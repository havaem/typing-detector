/**
 * Typing Detector For Messenger - Modern Redesign (by havaem)
 * Handles the auto-reply switch, live search, i18n and the typing feed.
 */

// Bilingual Localization Dictionary
const I18N = {
  vi: {
    appTitle: 'Typing Detector',
    statusConnected: 'Đang theo dõi',
    statusConnecting: 'Đang kết nối...',
    statusNoTab: 'Chưa mở Facebook',
    statusReload: 'Cần tải lại tab Facebook',
    statusLoggedOut: 'Chưa đăng nhập Facebook',
    actionOpen: 'Mở',
    actionReload: 'Tải lại',
    masterSwitch: 'Tự động phản hồi đang gõ',
    masterSwitchDesc: 'Tự động gửi tín hiệu gõ lại đối phương',
    searchPlaceholder: 'Tìm kiếm tên hoặc ID...',
    btnMore: 'Tùy chọn khác',
    menuLang: 'Ngôn ngữ: Tiếng Việt',
    menuSample: 'Tạo dữ liệu mẫu',
    menuReload: 'Làm mới dữ liệu',
    menuClear: 'Xóa lịch sử...',
    typingStatus: 'Đang gõ...',
    typedTimes: 'lần gõ',
    justNow: 'Vừa xong',
    minsAgo: 'ph trước',
    hoursAgo: 'h trước',
    emptyTitle: 'Chưa có hoạt động gõ',
    emptyDesc: 'Mở Facebook để theo dõi người đang gõ theo thời gian thực.',
    btnOpenFacebook: 'Mở Facebook',
    modalTitle: 'Xóa lịch sử?',
    modalDesc: 'Toàn bộ danh sách hoạt động đang gõ sẽ bị xóa vĩnh viễn.',
    btnCancel: 'Hủy',
    btnConfirm: 'Xóa tất cả',
    toastSettingsSaved: 'Đã lưu cài đặt',
    toastHistoryCleared: 'Đã xóa toàn bộ lịch sử',
    toastLogDeleted: 'Đã xóa người này',
    toastSampleAdded: 'Đã thêm dữ liệu mẫu',
    toastRefreshed: 'Đã làm mới dữ liệu',
    toastLangChanged: 'Đã chuyển sang Tiếng Việt'
  },
  en: {
    appTitle: 'Typing Detector',
    statusConnected: 'Monitoring',
    statusConnecting: 'Connecting...',
    statusNoTab: 'Facebook is not open',
    statusReload: 'Reload your Facebook tab',
    statusLoggedOut: 'Not logged in to Facebook',
    actionOpen: 'Open',
    actionReload: 'Reload',
    masterSwitch: 'Auto-reply when typing',
    masterSwitchDesc: 'Auto-send typing indicator back to sender',
    searchPlaceholder: 'Search name or ID...',
    btnMore: 'More options',
    menuLang: 'Language: English',
    menuSample: 'Add sample data',
    menuReload: 'Refresh logs',
    menuClear: 'Clear history...',
    typingStatus: 'Typing...',
    typedTimes: 'times',
    justNow: 'Just now',
    minsAgo: 'm ago',
    hoursAgo: 'h ago',
    emptyTitle: 'No typing activity yet',
    emptyDesc: 'Open Facebook to see real-time typing indicators in action.',
    btnOpenFacebook: 'Open Facebook',
    modalTitle: 'Clear history?',
    modalDesc: 'All detected typing activity records will be permanently removed.',
    btnCancel: 'Cancel',
    btnConfirm: 'Clear all',
    toastSettingsSaved: 'Settings saved',
    toastHistoryCleared: 'All history cleared',
    toastLogDeleted: 'Contact removed',
    toastSampleAdded: 'Sample data added',
    toastRefreshed: 'Logs refreshed',
    toastLangChanged: 'Switched to English'
  }
};

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------
const TOAST_MS = 2200;
const LIVE_MS = 8000;          // typed this recently => shown as typing now
const REFRESH_MS = 5000;       // keeps relative times and live state fresh
const MAX_DETAIL_ROWS = 10;
const MAX_LOGS = 200;
const FACEBOOK_TAB_PATTERNS = ['https://facebook.com/*', 'https://*.facebook.com/*'];
const FACEBOOK_URL = 'https://www.facebook.com';
const BOGUS_NAME_RE = /^(?:create story|tạo tin|messenger user|stories|reels)$/i;

const SVG = {
  chevron: '<svg class="chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>',
  person: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>',
  external: (size, width) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>`,
  emptyChat: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path><circle cx="9" cy="10" r="1"></circle><circle cx="12" cy="10" r="1"></circle><circle cx="15" cy="10" r="1"></circle></svg>'
};

let currentLang = 'vi';
let searchQuery = '';
let logs = [];
let settings = { autoReplyEnabled: true };
let isMenuOpen = false;
let connection = { state: 'connecting', tabIds: [] };
const expanded = new Set(); // senderIds with open details
let toastTimer = null;

const $ = (id) => document.getElementById(id);

const dom = {
  checkMasterAutoReply: $('check-master-auto-reply'),
  inputSearch: $('input-search'),
  btnClearSearch: $('btn-clear-search'),
  statusDot: $('status-dot'),
  statusLabel: $('text-status-live'),
  btnStatusAction: $('btn-status-action'),
  btnMore: $('btn-more'),
  moreMenu: $('more-menu'),
  menuLang: $('menu-lang'),
  menuSample: $('menu-sample'),
  menuReload: $('menu-reload'),
  menuClear: $('menu-clear'),
  feedContainer: $('feed-container'),
  toast: $('toast'),
  toastText: $('toast-text'),
  modalConfirm: $('modal-confirm'),
  btnModalCancel: $('btn-modal-cancel'),
  btnModalConfirm: $('btn-modal-confirm')
};

// element id -> I18N key (textContent)
const TEXT_BINDINGS = [
  ['text-title', 'appTitle'],
  ['text-master-switch', 'masterSwitch'],
  ['text-master-switch-desc', 'masterSwitchDesc'],
  ['text-menu-lang', 'menuLang'],
  ['text-menu-sample', 'menuSample'],
  ['text-menu-reload', 'menuReload'],
  ['text-menu-clear', 'menuClear'],
  ['modal-confirm-title', 'modalTitle'],
  ['modal-confirm-desc', 'modalDesc'],
  ['btn-modal-cancel', 'btnCancel'],
  ['btn-modal-confirm', 'btnConfirm']
];

const strings = () => I18N[currentLang] || I18N.vi;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function showToast(message) {
  clearTimeout(toastTimer);
  dom.toastText.textContent = message;
  dom.toast.classList.add('show');
  toastTimer = setTimeout(() => dom.toast.classList.remove('show'), TOAST_MS);
}

function openExternalUrl(url) {
  if (chrome?.tabs?.create) {
    chrome.tabs.create({ url });
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

function normalizeLogs(rawLogs) {
  return (Array.isArray(rawLogs) ? rawLogs : [])
    .filter((log) => !BOGUS_NAME_RE.test(String(log.senderId || log.name || '').trim()))
    .map((log) => {
      const senderId = String(log.senderId || log.name || '').trim();
      return { ...log, senderId, name: senderId };
    });
}

/** Stable per-person hue so each avatar gets its own soft tint. */
function getHue(key) {
  let hash = 0;
  for (const ch of String(key)) hash = (hash * 31 + ch.charCodeAt(0)) % 360;
  return hash;
}

function getInitials(name) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getRelativeTime(timestamp) {
  const t = strings();
  const mins = Math.floor(Math.max(0, Date.now() - timestamp) / 60000);
  if (mins < 1) return t.justNow;
  if (mins < 60) return `${mins}${t.minsAgo}`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}${t.hoursAgo}`;
  return new Date(timestamp).toLocaleDateString();
}

/** Collapse log entries into one group per sender, most recent first. */
function getGroups() {
  const query = searchQuery.trim().toLowerCase();
  const groups = new Map();

  for (const log of logs) {
    if (log.isGroup) continue; // direct chats only
    if (query && !String(log.senderId).toLowerCase().includes(query)) continue;

    let group = groups.get(log.senderId);
    if (!group) {
      group = { senderId: log.senderId, last: 0, entries: [] };
      groups.set(log.senderId, group);
    }
    group.entries.push(log);
    group.last = Math.max(group.last, log.timestamp);
  }

  const result = [...groups.values()];
  for (const group of result) group.entries.sort((a, b) => b.timestamp - a.timestamp);
  return result.sort((a, b) => b.last - a.last);
}

function formatClock(timestamp) {
  const d = new Date(timestamp);
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  return d.toDateString() === new Date().toDateString() ? time : `${d.toLocaleDateString()} ${time}`;
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------
function applyLanguage(lang) {
  currentLang = lang;
  const t = strings();
  document.documentElement.lang = lang;

  for (const [id, key] of TEXT_BINDINGS) $(id).textContent = t[key];
  dom.inputSearch.placeholder = t.searchPlaceholder;
  dom.btnMore.setAttribute('aria-label', t.btnMore);

  renderStatus();
  renderFeed();
}

function createAvatar(senderId) {
  const avatar = document.createElement('div');
  avatar.className = 'feed-avatar';
  avatar.style.setProperty('--hue', getHue(senderId));
  if (/^\d+$/.test(senderId)) {
    avatar.innerHTML = SVG.person;
  } else {
    avatar.textContent = getInitials(senderId);
  }
  return avatar;
}

function createEmptyState() {
  const t = strings();
  const el = document.createElement('div');
  el.className = 'empty-state';
  el.id = 'empty-state';
  el.innerHTML = `
    <div class="empty-icon-wrap" aria-hidden="true">${SVG.emptyChat}</div>
    <h3 class="empty-title"></h3>
    <p class="empty-desc"></p>
    <button type="button" class="btn-open-facebook">
      <span></span>${SVG.external(12, 2.5)}
    </button>
  `;
  el.querySelector('.empty-title').textContent = t.emptyTitle;
  el.querySelector('.empty-desc').textContent = t.emptyDesc;
  el.querySelector('.btn-open-facebook span').textContent = t.btnOpenFacebook;
  el.querySelector('.btn-open-facebook').addEventListener('click', () => openExternalUrl(FACEBOOK_URL));
  return el;
}

function createGroupRow(group) {
  const t = strings();
  const { senderId, entries } = group;
  const count = entries.length;
  const isLive = Date.now() - group.last < LIVE_MS;
  const isOpen = count > 1 && expanded.has(senderId);
  const profileUrl = `https://www.facebook.com/${encodeURIComponent(senderId)}`;

  const wrap = document.createElement('div');
  wrap.className = 'feed-group';

  const row = document.createElement('div');
  row.className = 'feed-row';
  row.appendChild(createAvatar(senderId));

  const content = document.createElement('div');
  content.className = 'feed-content';

  const nameLink = document.createElement('a');
  nameLink.href = profileUrl;
  nameLink.className = `feed-name-link${/^\d+$/.test(senderId) ? ' is-id' : ''}`;
  nameLink.title = `fb.com/${senderId}`;
  const nameSpan = document.createElement('span');
  nameSpan.textContent = senderId;
  nameLink.appendChild(nameSpan);
  nameLink.insertAdjacentHTML('beforeend', SVG.external(10, 2.5).replace('<svg ', '<svg class="external-icon" '));
  nameLink.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    openExternalUrl(profileUrl);
  });
  const nameRow = document.createElement('div');
  nameRow.className = 'feed-name-row';
  nameRow.appendChild(nameLink);
  content.appendChild(nameRow);

  const meta = document.createElement('div');
  meta.className = 'feed-meta-row';
  meta.textContent = isLive ? t.typingStatus : getRelativeTime(group.last);
  if (isLive) meta.classList.add('is-live');
  content.appendChild(meta);
  row.appendChild(content);

  if (isLive) {
    const indicator = document.createElement('div');
    indicator.className = 'typing-indicator';
    indicator.setAttribute('aria-label', t.typingStatus);
    indicator.innerHTML = '<span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span>';
    row.appendChild(indicator);
  }

  if (count > 1) {
    const badge = document.createElement('span');
    badge.className = 'count-badge';
    badge.textContent = count;
    badge.title = `${count} ${t.typedTimes}`;
    row.appendChild(badge);
  }

  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'feed-del-btn';
  delBtn.setAttribute('aria-label', t.toastLogDeleted);
  delBtn.innerHTML = '&times;';
  delBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    deleteSender(senderId);
  });
  row.appendChild(delBtn);

  if (count > 1) {
    row.classList.add('is-expandable');
    row.setAttribute('role', 'button');
    row.tabIndex = 0;
    row.setAttribute('aria-expanded', String(isOpen));
    row.insertAdjacentHTML('beforeend', SVG.chevron);
    const toggle = () => {
      if (expanded.has(senderId)) expanded.delete(senderId);
      else expanded.add(senderId);
      renderFeed();
    };
    row.addEventListener('click', toggle);
    row.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target === row) {
        e.preventDefault();
        toggle();
      }
    });
  }
  wrap.classList.toggle('is-open', isOpen);
  wrap.classList.toggle('is-live', isLive);
  wrap.appendChild(row);

  if (isOpen) {
    const details = document.createElement('ul');
    details.className = 'feed-details';
    for (const entry of entries.slice(0, MAX_DETAIL_ROWS)) {
      const li = document.createElement('li');
      li.textContent = formatClock(entry.timestamp);
      details.appendChild(li);
    }
    wrap.appendChild(details);
  }

  return wrap;
}

function renderFeed() {
  const groups = getGroups();
  const fragment = document.createDocumentFragment();

  if (groups.length === 0) {
    fragment.appendChild(createEmptyState());
  } else {
    for (const group of groups) fragment.appendChild(createGroupRow(group));
  }

  dom.feedContainer.replaceChildren(fragment);
}

// ---------------------------------------------------------------------------
// Connection status
// ---------------------------------------------------------------------------
const STATUS_VIEW = {
  connected: { text: 'statusConnected', level: 'ok' },
  connecting: { text: 'statusConnecting', level: 'warn' },
  loggedOut: { text: 'statusLoggedOut', level: 'warn' },
  reload: { text: 'statusReload', level: 'off', action: 'actionReload' },
  noTab: { text: 'statusNoTab', level: 'off', action: 'actionOpen' }
};

/**
 * Work out whether monitoring can actually work: a Facebook tab must be open,
 * run our scripts, be logged in and hold a live socket.
 */
async function detectConnection() {
  let tabs = [];
  try {
    tabs = await chrome.tabs.query({ url: FACEBOOK_TAB_PATTERNS });
  } catch (e) {}
  if (tabs.length === 0) return { state: 'noTab', tabIds: [] };

  const tabIds = tabs.map((tab) => tab.id);
  const replies = await Promise.all(
    tabIds.map((id) => chrome.tabs.sendMessage(id, { action: 'GET_STATUS' }).catch(() => null))
  );
  const statuses = replies.filter(Boolean);

  if (statuses.length === 0) return { state: 'reload', tabIds };
  if (statuses.some((s) => s.openSockets > 0 || s.sharedWorkers > 0)) return { state: 'connected', tabIds };
  if (statuses.every((s) => !s.loggedIn)) return { state: 'loggedOut', tabIds };
  return { state: 'connecting', tabIds };
}

function renderStatus() {
  const t = strings();
  const view = STATUS_VIEW[connection.state] || STATUS_VIEW.connecting;

  dom.statusLabel.textContent = t[view.text];
  dom.statusDot.dataset.level = view.level;
  dom.btnStatusAction.hidden = !view.action;
  if (view.action) dom.btnStatusAction.textContent = t[view.action];
}

async function refreshStatus() {
  connection = await detectConnection();
  renderStatus();
}

function onStatusAction() {
  if (connection.state === 'reload') {
    connection.tabIds.forEach((id) => chrome.tabs.reload(id));
  } else {
    openExternalUrl(FACEBOOK_URL);
  }
  setTimeout(refreshStatus, 1500);
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------
/** Preview data: one person typing right now, a few with history, one from yesterday. */
function createSampleLogs() {
  const now = Date.now();
  const MIN = 60000;
  const uid = () => '1000' + Math.floor(10000000000 + Math.random() * 90000000000);
  // [minutes ago, ...] per person
  const plan = [
    [0.03, 2, 3, 9, 14, 26],
    [5, 11, 40],
    [18],
    [60 * 20, 60 * 20 + 3]
  ];
  return plan.flatMap((offsets) => {
    const senderId = uid();
    return offsets.map((mins, i) => ({
      id: `sample_${now}_${senderId}_${i}`,
      senderId,
      threadId: senderId,
      name: senderId,
      receiver: 'You',
      isGroup: false,
      status: 'typing',
      timestamp: now - mins * MIN
    }));
  });
}

function deleteSender(senderId) {
  logs = logs.filter((l) => l.senderId !== senderId);
  expanded.delete(senderId);
  chrome.storage.local.set({ logs }, () => {
    renderFeed();
    showToast(strings().toastLogDeleted);
  });
}

function toggleMoreMenu(open) {
  isMenuOpen = typeof open === 'boolean' ? open : !isMenuOpen;
  dom.moreMenu.classList.toggle('show', isMenuOpen);
  dom.btnMore.classList.toggle('active', isMenuOpen);
  dom.btnMore.setAttribute('aria-expanded', String(isMenuOpen));
  dom.moreMenu.setAttribute('aria-hidden', String(!isMenuOpen));
}

function toggleConfirmModal(show) {
  dom.modalConfirm.style.display = show ? 'flex' : 'none';
  if (show) dom.btnModalCancel.focus();
}

function syncSettingsToUi() {
  dom.checkMasterAutoReply.checked = settings.autoReplyEnabled !== false;
}

function setSearch(value) {
  searchQuery = value;
  dom.btnClearSearch.style.display = value ? 'block' : 'none';
  renderFeed();
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------
function setupEvents() {
  dom.checkMasterAutoReply.addEventListener('change', () => {
    settings.autoReplyEnabled = dom.checkMasterAutoReply.checked;
    chrome.storage.local.set({ settings }, () => showToast(strings().toastSettingsSaved));
  });

  dom.btnStatusAction.addEventListener('click', onStatusAction);

  dom.inputSearch.addEventListener('input', () => setSearch(dom.inputSearch.value));
  dom.btnClearSearch.addEventListener('click', () => {
    dom.inputSearch.value = '';
    setSearch('');
    dom.inputSearch.focus();
  });

  dom.btnMore.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleMoreMenu();
  });

  dom.menuLang.addEventListener('click', () => {
    toggleMoreMenu(false);
    currentLang = currentLang === 'vi' ? 'en' : 'vi';
    chrome.storage.local.set({ language: currentLang }, () => {
      applyLanguage(currentLang);
      showToast(strings().toastLangChanged);
    });
  });

  dom.menuSample.addEventListener('click', () => {
    toggleMoreMenu(false);
    logs = [...createSampleLogs(), ...logs].sort((a, b) => b.timestamp - a.timestamp).slice(0, MAX_LOGS);
    chrome.storage.local.set({ logs }, () => {
      renderFeed();
      showToast(strings().toastSampleAdded);
    });
  });

  dom.menuReload.addEventListener('click', () => {
    toggleMoreMenu(false);
    const icon = dom.menuReload.querySelector('.spin-icon');
    icon?.classList.add('spinning');

    chrome.storage.local.get(['logs'], (data) => {
      logs = normalizeLogs(data.logs);
      renderFeed();
      setTimeout(() => {
        icon?.classList.remove('spinning');
        showToast(strings().toastRefreshed);
      }, 400);
    });
  });

  dom.menuClear.addEventListener('click', () => {
    toggleMoreMenu(false);
    toggleConfirmModal(true);
  });

  dom.btnModalCancel.addEventListener('click', () => toggleConfirmModal(false));
  dom.btnModalConfirm.addEventListener('click', () => {
    logs = [];
    chrome.storage.local.set({ logs: [] }, () => {
      renderFeed();
      toggleConfirmModal(false);
      showToast(strings().toastHistoryCleared);
      chrome.runtime.sendMessage({ action: 'CLEAR_HISTORY' }).catch(() => { });
    });
  });

  // Dismiss menu on outside click, close overlays with Escape
  document.addEventListener('click', (e) => {
    if (isMenuOpen && !dom.moreMenu.contains(e.target) && !dom.btnMore.contains(e.target)) {
      toggleMoreMenu(false);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (dom.modalConfirm.style.display !== 'none') toggleConfirmModal(false);
    else if (isMenuOpen) toggleMoreMenu(false);
  });

  // Live sync when background/content scripts write new events
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;
    if (changes.logs) {
      logs = normalizeLogs(changes.logs.newValue);
      renderFeed();
    }
    if (changes.settings) {
      settings = { ...settings, ...changes.settings.newValue };
      syncSettingsToUi();
    }
  });
}

function initState() {
  chrome.storage.local.get(['settings', 'language', 'logs'], (data) => {
    if (data.settings) settings = { ...settings, ...data.settings };
    syncSettingsToUi();
    if (data.language) currentLang = data.language;

    if (Array.isArray(data.logs)) {
      logs = normalizeLogs(data.logs);
      const changed = logs.length !== data.logs.length || data.logs.some((log) => !log.senderId);
      if (changed) chrome.storage.local.set({ logs });
    }

    applyLanguage(currentLang);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  setupEvents();
  initState();
  refreshStatus();
  setInterval(() => {
    refreshStatus();
    if (!dom.feedContainer.contains(document.activeElement)) renderFeed();
  }, REFRESH_MS);
});
