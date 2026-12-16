/**
 * Typing Detector - popup.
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
    menuIgnored: 'Danh sách bỏ qua',
    menuInPageToastOn: 'Thông báo Facebook: Bật',
    menuInPageToastOff: 'Thông báo Facebook: Tắt',
    toastPosLabel: 'Vị trí thông báo',
    posTopLeft: 'Trên trái',
    posTopRight: 'Trên phải',
    posBottomLeft: 'Dưới trái',
    posBottomRight: 'Dưới phải',
    toastPosSaved: 'Vị trí thông báo',
    menuConsoleLogOn: 'Log console: Bật',
    menuConsoleLogOff: 'Log console: Tắt',
    menuClear: 'Xóa lịch sử...',
    ignoredSummaryNone: 'Chưa bỏ qua ai',
    ignoredSummaryOne: 'Đang bỏ qua 1 người',
    ignoredSummaryMany: 'Đang bỏ qua {n} người',
    btnManageIgnored: 'Quản lý',
    btnManualTypingStart: 'Gửi đang gõ chủ động',
    btnManualTypingStop: 'Dừng gửi đang gõ',
    manualTypingBadge: 'Đang gửi gõ',
    btnIgnore: 'Bỏ qua phản hồi gõ',
    btnUnignore: 'Bật lại phản hồi gõ',
    ignoredBadge: 'Bỏ qua',
    ignoredModalTitle: 'Danh sách bỏ qua',
    ignoredModalDesc: 'Vẫn theo dõi đang gõ nhưng không tự động phản hồi những người này.',
    ignoredInputPlaceholder: 'Nhập ID hoặc link Facebook...',
    btnAddIgnored: 'Thêm',
    addingIgnored: 'Đang tìm...',
    ignoredEmpty: 'Chưa bỏ qua ai.',
    btnRemoveIgnored: 'Bỏ khỏi danh sách',
    btnClose: 'Đóng',
    typingStatus: 'Đang gõ...',
    typedTimes: 'lần gõ',
    justNow: 'Vừa xong',
    minsAgo: 'ph trước',
    hoursAgo: 'h trước',
    btnFetchName: 'Lấy tên',
    fetchingName: 'Đang lấy...',
    emptyTitle: 'Chưa có hoạt động gõ',
    emptyDesc: 'Mở Facebook để theo dõi người đang gõ theo thời gian thực.',
    modalTitle: 'Xóa lịch sử?',
    modalDesc: 'Toàn bộ danh sách hoạt động đang gõ sẽ bị xóa vĩnh viễn.',
    btnCancel: 'Hủy',
    btnConfirm: 'Xóa tất cả',
    toastSettingsSaved: 'Đã lưu cài đặt',
    toastHistoryCleared: 'Đã xóa toàn bộ lịch sử',
    toastLogDeleted: 'Đã xóa người này',
    toastLangChanged: 'Đã chuyển sang Tiếng Việt',
    toastNameFetched: 'Đã lưu tên',
    toastNameFetchFailed: 'Không lấy được tên',
    toastInPageToastOn: 'Đã bật thông báo trên Facebook',
    toastInPageToastOff: 'Đã tắt thông báo trên Facebook',
    toastManualStarted: 'Đang gửi tín hiệu gõ chủ động',
    toastManualStopped: 'Đã dừng gửi tín hiệu gõ',
    toastNeedFacebookTab: 'Cần mở tab Facebook đã kết nối',
    toastConsoleLogOn: 'Đã bật log trên console',
    toastConsoleLogOff: 'Đã tắt log trên console',
    toastUserIgnored: 'Đã bỏ qua phản hồi gõ',
    toastUserUnignored: 'Đã bật lại phản hồi gõ',
    toastAlreadyIgnored: 'Người này đã có trong danh sách bỏ qua',
    toastInvalidIgnoreInput: 'Không tìm thấy ID Facebook hợp lệ'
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
    menuIgnored: 'Ignored list',
    menuInPageToastOn: 'Facebook toast: On',
    menuInPageToastOff: 'Facebook toast: Off',
    toastPosLabel: 'Toast position',
    posTopLeft: 'Top left',
    posTopRight: 'Top right',
    posBottomLeft: 'Bottom left',
    posBottomRight: 'Bottom right',
    toastPosSaved: 'Toast position',
    menuConsoleLogOn: 'Console log: On',
    menuConsoleLogOff: 'Console log: Off',
    menuClear: 'Clear history...',
    ignoredSummaryNone: 'No ignored contacts',
    ignoredSummaryOne: 'Ignoring 1 person',
    ignoredSummaryMany: 'Ignoring {n} people',
    btnManageIgnored: 'Manage',
    btnManualTypingStart: 'Hold typing indicator',
    btnManualTypingStop: 'Stop holding typing',
    manualTypingBadge: 'Sending',
    btnIgnore: 'Ignore auto-reply',
    btnUnignore: 'Re-enable auto-reply',
    ignoredBadge: 'Ignored',
    ignoredModalTitle: 'Ignored list',
    ignoredModalDesc: 'Still detects typing, but will not auto-reply to these people.',
    ignoredInputPlaceholder: 'Enter Facebook ID or link...',
    btnAddIgnored: 'Add',
    addingIgnored: 'Finding...',
    ignoredEmpty: 'No ignored contacts yet.',
    btnRemoveIgnored: 'Remove from ignored list',
    btnClose: 'Close',
    typingStatus: 'Typing...',
    typedTimes: 'times',
    justNow: 'Just now',
    minsAgo: 'm ago',
    hoursAgo: 'h ago',
    btnFetchName: 'Get name',
    fetchingName: 'Fetching...',
    emptyTitle: 'No typing activity yet',
    emptyDesc: 'Open Facebook to see real-time typing indicators in action.',
    modalTitle: 'Clear history?',
    modalDesc: 'All detected typing activity records will be permanently removed.',
    btnCancel: 'Cancel',
    btnConfirm: 'Clear all',
    toastSettingsSaved: 'Settings saved',
    toastHistoryCleared: 'All history cleared',
    toastLogDeleted: 'Contact removed',
    toastLangChanged: 'Switched to English',
    toastNameFetched: 'Saved name',
    toastNameFetchFailed: 'Could not fetch name',
    toastInPageToastOn: 'Facebook toast enabled',
    toastInPageToastOff: 'Facebook toast disabled',
    toastManualStarted: 'Holding typing indicator',
    toastManualStopped: 'Stopped holding typing',
    toastNeedFacebookTab: 'Open a connected Facebook tab first',
    toastConsoleLogOn: 'Console logging enabled',
    toastConsoleLogOff: 'Console logging disabled',
    toastUserIgnored: 'Auto-reply ignored for this person',
    toastUserUnignored: 'Auto-reply re-enabled',
    toastAlreadyIgnored: 'Already in ignored list',
    toastInvalidIgnoreInput: 'Could not find a valid Facebook ID'
  }
};

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------
const TOAST_MS = 2200;
const LIVE_MS = 8000;          // typed this recently => shown as typing now
const REFRESH_MS = 5000;       // keeps relative times and live state fresh
const MAX_DETAIL_ROWS = 10;
const FACEBOOK_TAB_PATTERNS = ['https://facebook.com/*', 'https://*.facebook.com/*'];
const FACEBOOK_URL = 'https://www.facebook.com';
const BOGUS_NAME_RE = /^(?:create story|tạo tin|messenger user|stories|reels)$/i;

const SVG = {
  chevron: '<svg class="chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>',
  person: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>',
  manualTyping: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path><circle cx="9" cy="10" r="0.8" fill="currentColor"></circle><circle cx="12" cy="10" r="0.8" fill="currentColor"></circle><circle cx="15" cy="10" r="0.8" fill="currentColor"></circle></svg>',
  ignore: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line></svg>',
  fetchName: '<svg class="fetch-icon" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>',
  external: (size, width) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>`,
  emptyChat: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path><circle cx="9" cy="10" r="1"></circle><circle cx="12" cy="10" r="1"></circle><circle cx="15" cy="10" r="1"></circle></svg>'
};

const TOAST_POSITIONS = [
  ['top-left', 'btn-pos-top-left', 'posTopLeft'],
  ['top-right', 'btn-pos-top-right', 'posTopRight'],
  ['bottom-left', 'btn-pos-bottom-left', 'posBottomLeft'],
  ['bottom-right', 'btn-pos-bottom-right', 'posBottomRight']
];

let currentLang = 'vi';
let searchQuery = '';
let logs = [];
let savedNames = {};
let settings = {
  autoReplyEnabled: true,
  consoleLogEnabled: false,
  inPageToastEnabled: true,
  inPageToastPosition: 'bottom-left',
  ignoredUserIds: []
};
let isMenuOpen = false;
let isAddingIgnored = false;
let connection = { state: 'connecting', tabIds: [], connectedTabIds: [], manualTypingIds: [] };
const expanded = new Set(); // senderIds with open details
const fetchingNames = new Set(); // senderIds with active name lookups
let activeManualTyping = new Set(); // senderIds currently holding manual typing
let toastTimer = null;

const $ = (id) => document.getElementById(id);

const dom = {
  checkMasterAutoReply: $('check-master-auto-reply'),
  textIgnoredSummary: $('text-ignored-summary'),
  btnManageIgnored: $('btn-manage-ignored'),
  inputSearch: $('input-search'),
  btnClearSearch: $('btn-clear-search'),
  statusDot: $('status-dot'),
  statusLabel: $('text-status-live'),
  btnStatusAction: $('btn-status-action'),
  btnMore: $('btn-more'),
  moreMenu: $('more-menu'),
  menuLang: $('menu-lang'),
  menuIgnored: $('menu-ignored'),
  textMenuIgnored: $('text-menu-ignored'),
  menuInPageToast: $('menu-inpage-toast'),
  textMenuInPageToast: $('text-menu-inpage-toast'),
  toastPosPicker: $('toast-pos-picker'),
  posButtons: TOAST_POSITIONS.map(([pos, id, labelKey]) => ({ pos, el: $(id), labelKey })),
  menuConsoleLog: $('menu-console-log'),
  textMenuConsoleLog: $('text-menu-console-log'),
  menuClear: $('menu-clear'),
  feedContainer: $('feed-container'),
  toast: $('toast'),
  toastText: $('toast-text'),
  modalConfirm: $('modal-confirm'),
  btnModalCancel: $('btn-modal-cancel'),
  btnModalConfirm: $('btn-modal-confirm'),
  modalIgnored: $('modal-ignored'),
  btnIgnoredClose: $('btn-ignored-close'),
  formAddIgnored: $('form-add-ignored'),
  inputIgnoreId: $('input-ignore-id'),
  btnAddIgnored: $('btn-add-ignored'),
  ignoredList: $('ignored-list')
};

// element id to I18N key, applied as textContent
const TEXT_BINDINGS = [
  ['text-title', 'appTitle'],
  ['text-master-switch', 'masterSwitch'],
  ['text-master-switch-desc', 'masterSwitchDesc'],
  ['btn-manage-ignored', 'btnManageIgnored'],
  ['text-menu-lang', 'menuLang'],
  ['text-toast-pos-label', 'toastPosLabel'],
  ['btn-pos-top-left', 'posTopLeft'],
  ['btn-pos-top-right', 'posTopRight'],
  ['btn-pos-bottom-left', 'posBottomLeft'],
  ['btn-pos-bottom-right', 'posBottomRight'],
  ['text-menu-clear', 'menuClear'],
  ['modal-confirm-title', 'modalTitle'],
  ['modal-confirm-desc', 'modalDesc'],
  ['btn-modal-cancel', 'btnCancel'],
  ['btn-modal-confirm', 'btnConfirm'],
  ['modal-ignored-title', 'ignoredModalTitle'],
  ['modal-ignored-desc', 'ignoredModalDesc']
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

function isResolvedName(senderId, name) {
  return Boolean(name && name !== senderId && !/^\d+$/.test(name));
}

function getDisplayName(senderId, fallbackName) {
  const saved = savedNames[senderId];
  if (isResolvedName(senderId, saved)) return saved;
  if (isResolvedName(senderId, fallbackName)) return fallbackName;
  return senderId;
}

function normalizeLogs(rawLogs) {
  return (Array.isArray(rawLogs) ? rawLogs : [])
    .filter((log) => !BOGUS_NAME_RE.test(String(log.senderId || log.name || '').trim()))
    .map((log) => {
      const senderId = String(log.senderId || log.name || '').trim();
      const rawName = String(log.name || '').trim();
      return { ...log, senderId, name: getDisplayName(senderId, rawName) };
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
    const displayName = getDisplayName(log.senderId, log.name);
    if (
      query &&
      !String(log.senderId).toLowerCase().includes(query) &&
      !displayName.toLowerCase().includes(query)
    ) {
      continue;
    }

    let group = groups.get(log.senderId);
    if (!group) {
      group = { senderId: log.senderId, name: displayName, last: 0, entries: [] };
      groups.set(log.senderId, group);
    } else if (!isResolvedName(group.senderId, group.name) && isResolvedName(log.senderId, displayName)) {
      group.name = displayName;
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
function getIgnoredIds() {
  const list = Array.isArray(settings.ignoredUserIds) ? settings.ignoredUserIds : [];
  return [...new Set(list.map((id) => String(id || '').replace(/@msgr$/, '').trim()).filter(Boolean))];
}

function isIgnored(senderId) {
  const clean = String(senderId || '').replace(/@msgr$/, '').trim();
  return Boolean(clean && getIgnoredIds().includes(clean));
}

function parseIgnoredInput(rawInput) {
  const text = String(rawInput || '').trim();
  if (!text) return null;

  if (/^\d{6,20}$/.test(text)) {
    return { id: text };
  }

  const idMatch =
    text.match(/(?:[?&]id=|\/messages\/t\/|\/t\/|\/user\/)(\d{6,20})/) ||
    text.match(/facebook\.com\/(\d{6,20})(?:[/?#]|$)/i);
  if (idMatch && idMatch[1]) {
    return { id: idMatch[1] };
  }

  const userMatch = text.match(/facebook\.com\/([a-zA-Z0-9._-]+)(?:[/?#]|$)/i);
  if (userMatch && userMatch[1]) {
    const slug = userMatch[1];
    if (!/^(?:profile\.php|messages|groups|pages|watch|marketplace|gaming|stories|reels|home\.php)$/i.test(slug)) {
      return { username: slug };
    }
  }

  return null;
}

function getKnownNameForId(senderId) {
  const saved = savedNames[senderId];
  if (isResolvedName(senderId, saved)) return saved;
  const fromLog = logs.find((item) => item.senderId === senderId && isResolvedName(senderId, item.name));
  if (fromLog) return fromLog.name;
  return senderId;
}

function applyLanguage(lang) {
  currentLang = lang;
  const t = strings();
  document.documentElement.lang = lang;

  for (const [id, key] of TEXT_BINDINGS) $(id).textContent = t[key];
  dom.inputSearch.placeholder = t.searchPlaceholder;
  dom.btnMore.setAttribute('aria-label', t.btnMore);
  dom.inputIgnoreId.placeholder = t.ignoredInputPlaceholder;
  dom.btnIgnoredClose.setAttribute('aria-label', t.btnClose);
  dom.btnAddIgnored.textContent = isAddingIgnored ? t.addingIgnored : t.btnAddIgnored;

  syncSettingsToUi();
  renderStatus();
  renderFeed();
  if (dom.modalIgnored.style.display !== 'none') renderIgnoredList();
}

function createAvatar(senderId, displayName) {
  const avatar = document.createElement('div');
  avatar.className = 'feed-avatar';
  avatar.style.setProperty('--hue', getHue(senderId));
  if (isResolvedName(senderId, displayName)) {
    avatar.textContent = getInitials(displayName);
  } else {
    avatar.innerHTML = SVG.person;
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
  `;
  el.querySelector('.empty-title').textContent = t.emptyTitle;
  el.querySelector('.empty-desc').textContent = t.emptyDesc;
  return el;
}

function createGroupRow(group) {
  const t = strings();
  const { senderId, entries } = group;
  const displayName = getDisplayName(senderId, group.name);
  const hasName = isResolvedName(senderId, displayName);
  const count = entries.length;
  const isLive = Date.now() - group.last < LIVE_MS;
  const isOpen = count > 1 && expanded.has(senderId);
  const ignored = isIgnored(senderId);
  const isManual = activeManualTyping.has(senderId);
  const profileUrl = `https://www.facebook.com/${encodeURIComponent(senderId)}`;

  const wrap = document.createElement('div');
  wrap.className = 'feed-group';

  const row = document.createElement('div');
  row.className = 'feed-row';
  row.appendChild(createAvatar(senderId, displayName));

  const content = document.createElement('div');
  content.className = 'feed-content';

  const nameLink = document.createElement('a');
  nameLink.href = profileUrl;
  nameLink.className = `feed-name-link${hasName ? '' : ' is-id'}`;
  nameLink.title = `fb.com/${senderId}`;
  const nameSpan = document.createElement('span');
  nameSpan.textContent = displayName;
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

  if (!hasName) {
    const isFetching = fetchingNames.has(senderId);
    const fetchBtn = document.createElement('button');
    fetchBtn.type = 'button';
    fetchBtn.className = 'btn-fetch-name';
    fetchBtn.disabled = isFetching;
    fetchBtn.title = t.btnFetchName;
    fetchBtn.innerHTML = `${SVG.fetchName}<span></span>`;
    fetchBtn.querySelector('span').textContent = isFetching ? t.fetchingName : t.btnFetchName;
    if (isFetching) fetchBtn.querySelector('.fetch-icon')?.classList.add('spinning');
    fetchBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      fetchSenderName(senderId);
    });
    nameRow.appendChild(fetchBtn);
  }

  if (count > 1) {
    const badge = document.createElement('span');
    badge.className = 'count-badge';
    badge.textContent = count;
    badge.title = `${count} ${t.typedTimes}`;
    nameRow.appendChild(badge);
  }

  content.appendChild(nameRow);

  const meta = document.createElement('div');
  meta.className = 'feed-meta-row';
  const metaTime = document.createElement('span');
  metaTime.textContent = isLive ? t.typingStatus : getRelativeTime(group.last);
  meta.appendChild(metaTime);
  if (isLive) {
    const indicator = document.createElement('span');
    indicator.className = 'typing-indicator';
    indicator.setAttribute('aria-hidden', 'true');
    indicator.innerHTML = '<span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span>';
    meta.appendChild(indicator);
  }
  if (isManual) {
    const manualTag = document.createElement('span');
    manualTag.className = 'manual-tag';
    manualTag.textContent = t.manualTypingBadge;
    meta.appendChild(manualTag);
  }
  if (ignored) {
    const ignoredTag = document.createElement('span');
    ignoredTag.className = 'ignored-tag';
    ignoredTag.textContent = t.ignoredBadge;
    meta.appendChild(ignoredTag);
  }
  if (isLive) meta.classList.add('is-live');
  content.appendChild(meta);
  row.appendChild(content);

  const actions = document.createElement('div');
  actions.className = 'feed-actions';

  const manualBtn = document.createElement('button');
  manualBtn.type = 'button';
  manualBtn.className = `feed-manual-btn${isManual ? ' is-active' : ''}`;
  manualBtn.title = isManual ? t.btnManualTypingStop : t.btnManualTypingStart;
  manualBtn.setAttribute('aria-label', isManual ? t.btnManualTypingStop : t.btnManualTypingStart);
  manualBtn.setAttribute('aria-pressed', String(isManual));
  manualBtn.innerHTML = SVG.manualTyping;
  manualBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleManualTyping(senderId);
  });
  actions.appendChild(manualBtn);

  const ignoreBtn = document.createElement('button');
  ignoreBtn.type = 'button';
  ignoreBtn.className = `feed-ignore-btn${ignored ? ' is-ignored' : ''}`;
  ignoreBtn.title = ignored ? t.btnUnignore : t.btnIgnore;
  ignoreBtn.setAttribute('aria-label', ignored ? t.btnUnignore : t.btnIgnore);
  ignoreBtn.setAttribute('aria-pressed', String(ignored));
  ignoreBtn.innerHTML = SVG.ignore;
  ignoreBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleIgnoreSender(senderId);
  });
  actions.appendChild(ignoreBtn);

  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'feed-del-btn';
  delBtn.setAttribute('aria-label', t.toastLogDeleted);
  delBtn.innerHTML = '&times;';
  delBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    deleteSender(senderId);
  });
  actions.appendChild(delBtn);

  const chevronSlot = document.createElement('span');
  chevronSlot.className = 'feed-chevron-slot';
  chevronSlot.setAttribute('aria-hidden', 'true');
  if (count > 1) chevronSlot.innerHTML = SVG.chevron;
  actions.appendChild(chevronSlot);
  row.appendChild(actions);

  if (count > 1) {
    row.classList.add('is-expandable');
    row.setAttribute('role', 'button');
    row.tabIndex = 0;
    row.setAttribute('aria-expanded', String(isOpen));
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
  wrap.classList.toggle('is-ignored', ignored);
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
  if (tabs.length === 0) return { state: 'noTab', tabIds: [], connectedTabIds: [], manualTypingIds: [] };

  const tabIds = tabs.map((tab) => tab.id);
  const replies = await Promise.all(
    tabIds.map((id) => chrome.tabs.sendMessage(id, { action: 'GET_STATUS' }).catch(() => null))
  );

  const statuses = [];
  const connectedTabIds = [];
  const manualSet = new Set();

  replies.forEach((reply, idx) => {
    if (!reply) return;
    statuses.push(reply);
    if (reply.openSockets > 0 || reply.sharedWorkers > 0) {
      connectedTabIds.push(tabIds[idx]);
    }
    if (Array.isArray(reply.manualTypingIds)) {
      for (const uid of reply.manualTypingIds) {
        if (uid) manualSet.add(String(uid));
      }
    }
  });

  const manualTypingIds = [...manualSet];
  if (statuses.length === 0) return { state: 'reload', tabIds, connectedTabIds, manualTypingIds };
  if (connectedTabIds.length > 0) return { state: 'connected', tabIds, connectedTabIds, manualTypingIds };
  if (statuses.every((s) => !s.loggedIn)) return { state: 'loggedOut', tabIds, connectedTabIds, manualTypingIds };
  return { state: 'connecting', tabIds, connectedTabIds, manualTypingIds };
}

function renderStatus() {
  const t = strings();
  const view = STATUS_VIEW[connection.state] || STATUS_VIEW.connecting;

  dom.statusLabel.textContent = t[view.text];
  dom.statusDot.dataset.level = view.level;
  dom.btnStatusAction.hidden = !view.action;
  if (view.action) dom.btnStatusAction.textContent = t[view.action];
}

function syncManualTypingSet(nextIds) {
  const nextSet = new Set(Array.isArray(nextIds) ? nextIds.map(String) : []);
  if (nextSet.size === activeManualTyping.size && [...nextSet].every((id) => activeManualTyping.has(id))) {
    return false;
  }
  activeManualTyping = nextSet;
  return true;
}

async function refreshStatus() {
  connection = await detectConnection();
  const manualChanged = syncManualTypingSet(connection.manualTypingIds);
  renderStatus();
  if (manualChanged) renderFeed();
}

function onStatusAction() {
  if (connection.state === 'reload') {
    connection.tabIds.forEach((id) => chrome.tabs.reload(id));
  } else {
    openExternalUrl(FACEBOOK_URL);
  }
  setTimeout(refreshStatus, 1500);
}

function renderIgnoredList() {
  const t = strings();
  const ids = getIgnoredIds();
  const fragment = document.createDocumentFragment();

  if (ids.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'ignored-empty';
    empty.textContent = t.ignoredEmpty;
    fragment.appendChild(empty);
  } else {
    for (const id of ids) {
      const displayName = getKnownNameForId(id);
      const hasName = isResolvedName(id, displayName);
      const profileUrl = `https://www.facebook.com/${encodeURIComponent(id)}`;

      const item = document.createElement('div');
      item.className = 'ignored-item';

      const info = document.createElement('div');
      info.className = 'ignored-item-info';

      const link = document.createElement('a');
      link.href = profileUrl;
      link.className = `ignored-item-link${hasName ? '' : ' is-id'}`;
      link.title = `fb.com/${id}`;
      link.textContent = displayName;
      link.addEventListener('click', (e) => {
        e.preventDefault();
        openExternalUrl(profileUrl);
      });
      info.appendChild(link);

      if (hasName) {
        const sub = document.createElement('span');
        sub.className = 'ignored-item-sub';
        sub.textContent = id;
        info.appendChild(sub);
      }

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'ignored-remove-btn';
      removeBtn.title = t.btnRemoveIgnored;
      removeBtn.setAttribute('aria-label', t.btnRemoveIgnored);
      removeBtn.innerHTML = '&times;';
      removeBtn.addEventListener('click', () => removeIgnoredId(id));

      item.appendChild(info);
      item.appendChild(removeBtn);
      fragment.appendChild(item);
    }
  }

  dom.ignoredList.replaceChildren(fragment);
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------
function saveIgnoredIds(nextIds, toastMessage) {
  const cleaned = [...new Set(nextIds.map((id) => String(id || '').replace(/@msgr$/, '').trim()).filter(Boolean))];
  settings = { ...settings, ignoredUserIds: cleaned };
  chrome.storage.local.set({ settings }, () => {
    syncSettingsToUi();
    renderFeed();
    if (dom.modalIgnored.style.display !== 'none') renderIgnoredList();
    if (toastMessage) showToast(toastMessage);
  });
}

function toggleIgnoreSender(senderId) {
  const clean = String(senderId || '').replace(/@msgr$/, '').trim();
  if (!clean) return;
  const current = getIgnoredIds();
  if (current.includes(clean)) {
    saveIgnoredIds(current.filter((id) => id !== clean), strings().toastUserUnignored);
  } else {
    saveIgnoredIds([clean, ...current], strings().toastUserIgnored);
  }
}

function removeIgnoredId(senderId) {
  const clean = String(senderId || '').replace(/@msgr$/, '').trim();
  const current = getIgnoredIds();
  if (!current.includes(clean)) return;
  saveIgnoredIds(current.filter((id) => id !== clean), strings().toastUserUnignored);
}

async function handleAddIgnoredSubmit(e) {
  e.preventDefault();
  if (isAddingIgnored) return;

  const parsed = parseIgnoredInput(dom.inputIgnoreId.value);
  if (!parsed) {
    showToast(strings().toastInvalidIgnoreInput);
    return;
  }

  let targetId = parsed.id || null;
  if (!targetId && parsed.username) {
    isAddingIgnored = true;
    dom.btnAddIgnored.disabled = true;
    dom.btnAddIgnored.textContent = strings().addingIgnored;
    try {
      const res = await chrome.runtime.sendMessage({ action: 'FETCH_NAME', id: parsed.username });
      if (res && res.id && /^\d{6,20}$/.test(String(res.id))) {
        targetId = String(res.id);
        if (res.name) savedNames[targetId] = res.name;
      }
    } catch (err) {} finally {
      isAddingIgnored = false;
      dom.btnAddIgnored.disabled = false;
      dom.btnAddIgnored.textContent = strings().btnAddIgnored;
    }
  }

  if (!targetId) {
    showToast(strings().toastInvalidIgnoreInput);
    return;
  }

  const current = getIgnoredIds();
  if (current.includes(targetId)) {
    showToast(strings().toastAlreadyIgnored);
    return;
  }

  dom.inputIgnoreId.value = '';
  saveIgnoredIds([targetId, ...current], strings().toastUserIgnored);
}

async function fetchSenderName(senderId) {
  if (!senderId || fetchingNames.has(senderId)) return;
  fetchingNames.add(senderId);
  renderFeed();

  try {
    const res = await chrome.runtime.sendMessage({ action: 'FETCH_NAME', id: senderId });
    if (res && res.success && res.name) {
      savedNames[senderId] = res.name;
      if (res.id) savedNames[res.id] = res.name;
      logs = normalizeLogs(logs);
      showToast(`${strings().toastNameFetched}: ${res.name}`);
    } else {
      showToast(strings().toastNameFetchFailed);
    }
  } catch (e) {
    showToast(strings().toastNameFetchFailed);
  } finally {
    fetchingNames.delete(senderId);
    renderFeed();
  }
}

async function stopManualTypingOnTabs(senderId) {
  const targetTabs = connection.tabIds.length > 0 ? connection.tabIds : (await detectConnection()).tabIds;
  if (targetTabs.length === 0) return;
  await Promise.all(
    targetTabs.map((tabId) =>
      chrome.tabs.sendMessage(tabId, { action: 'SET_MANUAL_TYPING', targetId: senderId, active: false }).catch(() => null)
    )
  );
}

async function toggleManualTyping(senderId) {
  const clean = String(senderId || '').replace(/@msgr$/, '').trim();
  if (!clean) return;

  if (activeManualTyping.has(clean)) {
    await stopManualTypingOnTabs(clean);
    activeManualTyping.delete(clean);
    renderFeed();
    showToast(strings().toastManualStopped);
    return;
  }

  if (connection.connectedTabIds.length === 0) {
    connection = await detectConnection();
    renderStatus();
  }

  const targetTabId = connection.connectedTabIds[0];
  if (!targetTabId) {
    showToast(strings().toastNeedFacebookTab);
    return;
  }

  try {
    const res = await chrome.tabs.sendMessage(targetTabId, {
      action: 'SET_MANUAL_TYPING',
      targetId: clean,
      active: true
    });
    if (res && res.ok) {
      activeManualTyping.add(clean);
      renderFeed();
      showToast(strings().toastManualStarted);
      return;
    }
  } catch (e) {}

  showToast(strings().toastNeedFacebookTab);
}

function deleteSender(senderId) {
  if (activeManualTyping.has(senderId)) {
    activeManualTyping.delete(senderId);
    stopManualTypingOnTabs(senderId);
  }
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

function toggleIgnoredModal(show) {
  dom.modalIgnored.style.display = show ? 'flex' : 'none';
  if (show) {
    renderIgnoredList();
    dom.inputIgnoreId.focus();
  }
}

function syncSettingsToUi() {
  const t = strings();
  const ignoredCount = getIgnoredIds().length;

  const toastEnabled = settings.inPageToastEnabled !== false;
  const currentPos = TOAST_POSITIONS.some(([pos]) => pos === settings.inPageToastPosition)
    ? settings.inPageToastPosition
    : 'bottom-left';

  dom.checkMasterAutoReply.checked = settings.autoReplyEnabled !== false;
  if (dom.textMenuInPageToast) {
    dom.textMenuInPageToast.textContent = toastEnabled ? t.menuInPageToastOn : t.menuInPageToastOff;
  }
  if (dom.toastPosPicker) {
    dom.toastPosPicker.classList.toggle('is-disabled', !toastEnabled);
  }
  for (const btn of dom.posButtons) {
    if (!btn.el) continue;
    const isActive = btn.pos === currentPos;
    btn.el.classList.toggle('is-active', isActive);
    btn.el.setAttribute('aria-pressed', String(isActive));
    btn.el.disabled = !toastEnabled;
  }
  if (dom.textMenuConsoleLog) {
    dom.textMenuConsoleLog.textContent = settings.consoleLogEnabled ? t.menuConsoleLogOn : t.menuConsoleLogOff;
  }
  if (dom.textMenuIgnored) {
    dom.textMenuIgnored.textContent = ignoredCount > 0 ? `${t.menuIgnored} (${ignoredCount})` : t.menuIgnored;
  }
  if (dom.textIgnoredSummary) {
    dom.textIgnoredSummary.textContent = ignoredCount === 0
      ? t.ignoredSummaryNone
      : ignoredCount === 1
        ? t.ignoredSummaryOne
        : t.ignoredSummaryMany.replace('{n}', String(ignoredCount));
  }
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
    settings = { ...settings, autoReplyEnabled: dom.checkMasterAutoReply.checked };
    chrome.storage.local.set({ settings }, () => showToast(strings().toastSettingsSaved));
  });

  dom.btnManageIgnored.addEventListener('click', () => toggleIgnoredModal(true));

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

  dom.menuIgnored.addEventListener('click', () => {
    toggleMoreMenu(false);
    toggleIgnoredModal(true);
  });

  dom.menuInPageToast.addEventListener('click', () => {
    toggleMoreMenu(false);
    const nextEnabled = settings.inPageToastEnabled === false;
    settings = { ...settings, inPageToastEnabled: nextEnabled };
    chrome.storage.local.set({ settings }, () => {
      syncSettingsToUi();
      showToast(nextEnabled ? strings().toastInPageToastOn : strings().toastInPageToastOff);
    });
  });

  for (const btn of dom.posButtons) {
    btn.el.addEventListener('click', () => {
      if (settings.inPageToastEnabled === false) return;
      toggleMoreMenu(false);
      settings = { ...settings, inPageToastPosition: btn.pos };
      chrome.storage.local.set({ settings }, () => {
        syncSettingsToUi();
        const t = strings();
        showToast(`${t.toastPosSaved}: ${t[btn.labelKey]}`);
      });
    });
  }

  dom.menuConsoleLog.addEventListener('click', () => {
    toggleMoreMenu(false);
    settings = { ...settings, consoleLogEnabled: !settings.consoleLogEnabled };
    chrome.storage.local.set({ settings }, () => {
      syncSettingsToUi();
      showToast(settings.consoleLogEnabled ? strings().toastConsoleLogOn : strings().toastConsoleLogOff);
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

  dom.btnIgnoredClose.addEventListener('click', () => toggleIgnoredModal(false));
  dom.formAddIgnored.addEventListener('submit', handleAddIgnoredSubmit);
  dom.modalConfirm.addEventListener('click', (e) => {
    if (e.target === dom.modalConfirm) toggleConfirmModal(false);
  });
  dom.modalIgnored.addEventListener('click', (e) => {
    if (e.target === dom.modalIgnored) toggleIgnoredModal(false);
  });

  // Dismiss menu on outside click, close overlays with Escape
  document.addEventListener('click', (e) => {
    if (isMenuOpen && !dom.moreMenu.contains(e.target) && !dom.btnMore.contains(e.target)) {
      toggleMoreMenu(false);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (dom.modalIgnored.style.display !== 'none') toggleIgnoredModal(false);
    else if (dom.modalConfirm.style.display !== 'none') toggleConfirmModal(false);
    else if (isMenuOpen) toggleMoreMenu(false);
  });

  // Live sync when background/content scripts write new events
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;
    if (changes.names) {
      savedNames = changes.names.newValue || {};
      logs = normalizeLogs(logs);
      renderFeed();
      if (dom.modalIgnored.style.display !== 'none') renderIgnoredList();
    }
    if (changes.logs) {
      logs = normalizeLogs(changes.logs.newValue);
      renderFeed();
    }
    if (changes.settings) {
      settings = { ...settings, ...changes.settings.newValue };
      syncSettingsToUi();
      renderFeed();
      if (dom.modalIgnored.style.display !== 'none') renderIgnoredList();
    }
  });
}

function initState() {
  chrome.storage.local.get(['settings', 'language', 'logs', 'names'], (data) => {
    if (data.settings) settings = { ...settings, ...data.settings };
    syncSettingsToUi();
    if (data.language) currentLang = data.language;
    if (data.names && typeof data.names === 'object') savedNames = data.names;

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
