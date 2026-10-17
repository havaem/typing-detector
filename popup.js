/**
 * Typing Detector For Messenger - Modern Redesign (by havaem)
 * Pure vanilla JavaScript: zero frameworks, zero external libraries, CSP compliant.
 * Handles UI interactions, live search, iOS switches, i18n, and dynamic feed rendering.
 */

// Bilingual Localization Dictionary
const I18N = {
  vi: {
    appTitle: 'Typing Detector',
    statusLive: 'Đang chạy',
    btnSettings: 'Cài đặt',
    masterSwitch: 'Tự động phản hồi đang gõ',
    masterSwitchDesc: 'Tự động gửi tín hiệu gõ lại đối phương',
    labelSomeone: 'Cuộc trò chuyện 1-1',
    subSomeone: 'Gửi lại trạng thái trong tin nhắn trực tiếp',
    labelGroup: 'Nhóm chat',
    subGroup: 'Gửi lại trạng thái trong cuộc trò chuyện nhóm',
    searchPlaceholder: 'Tìm kiếm tên hoặc ID...',
    btnMore: 'Tùy chọn khác',
    menuLang: 'Ngôn ngữ: Tiếng Việt',
    menuTest: 'Thử nghiệm giả lập',
    menuReload: 'Làm mới dữ liệu',
    menuClear: 'Xóa lịch sử...',
    tabAll: 'Tất cả',
    tabYou: 'Trực tiếp',
    tabGroup: 'Nhóm',
    tagDirect: 'Trực tiếp',
    tagGroup: 'Nhóm',
    typingStatus: 'Đang gõ...',
    justNow: 'Vừa xong',
    minsAgo: 'ph trước',
    hoursAgo: 'h trước',
    emptyTitle: 'Chưa có hoạt động gõ',
    emptyDesc: 'Mở Messenger để theo dõi người đang gõ theo thời gian thực.',
    btnOpenMessenger: 'Mở Messenger',
    modalTitle: 'Xóa lịch sử?',
    modalDesc: 'Toàn bộ danh sách hoạt động đang gõ sẽ bị xóa vĩnh viễn.',
    btnCancel: 'Hủy',
    btnConfirm: 'Xóa tất cả',
    toastSettingsSaved: 'Đã lưu cài đặt',
    toastHistoryCleared: 'Đã xóa toàn bộ lịch sử',
    toastLogDeleted: 'Đã xóa mục này',
    toastRefreshed: 'Đã làm mới dữ liệu',
    toastLangChanged: 'Đã chuyển sang Tiếng Việt',
    toastTestTriggered: 'Đã tạo sự kiện thử nghiệm'
  },
  en: {
    appTitle: 'Typing Detector',
    statusLive: 'Monitoring',
    btnSettings: 'Settings',
    masterSwitch: 'Auto-reply when typing',
    masterSwitchDesc: 'Auto-send typing indicator back to sender',
    labelSomeone: '1-on-1 direct chats',
    subSomeone: 'Auto-send typing in direct conversations',
    labelGroup: 'Group chats',
    subGroup: 'Auto-send typing in group conversations',
    searchPlaceholder: 'Search name or ID...',
    btnMore: 'More options',
    menuLang: 'Language: English',
    menuTest: 'Test simulation',
    menuReload: 'Refresh logs',
    menuClear: 'Clear history...',
    tabAll: 'All',
    tabYou: 'Direct',
    tabGroup: 'Group',
    tagDirect: 'Direct',
    tagGroup: 'Group',
    typingStatus: 'Typing...',
    justNow: 'Just now',
    minsAgo: 'm ago',
    hoursAgo: 'h ago',
    emptyTitle: 'No typing activity yet',
    emptyDesc: 'Open Messenger or Facebook chat to see real-time typing indicators in action.',
    btnOpenMessenger: 'Open Messenger',
    modalTitle: 'Clear history?',
    modalDesc: 'All detected typing activity records will be permanently removed.',
    btnCancel: 'Cancel',
    btnConfirm: 'Clear all',
    toastSettingsSaved: 'Settings saved',
    toastHistoryCleared: 'All history cleared',
    toastLogDeleted: 'Log entry removed',
    toastRefreshed: 'Logs refreshed',
    toastLangChanged: 'Switched to English',
    toastTestTriggered: 'Simulated test event'
  }
};

// Application State
let currentLang = 'vi';
let currentFilter = 'all';
let searchQuery = '';
let logs = [];
let settings = {
  autoReplyEnabled: true,
  typingWhenSomeoneIsTyping: true,
  typingWhenGroupParticipantIsTyping: false
};
let isSettingsOpen = false;
let isMenuOpen = false;
let toastTimer = null;

// Avatar Color Gradients
const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #2563EB, #1D4ED8)',
  'linear-gradient(135deg, #059669, #10B981)',
  'linear-gradient(135deg, #D97706, #F59E0B)',
  'linear-gradient(135deg, #7C3AED, #8B5CF6)',
  'linear-gradient(135deg, #DB2777, #EC4899)',
  'linear-gradient(135deg, #0284C7, #38BDF8)'
];

// DOM Element Cache
const dom = {
  // Header
  textTitle: document.getElementById('text-title'),
  textStatusLive: document.getElementById('text-status-live'),
  btnSettings: document.getElementById('btn-settings'),
  // Automation settings
  textMasterSwitch: document.getElementById('text-master-switch'),
  textMasterSwitchDesc: document.getElementById('text-master-switch-desc'),
  checkMasterAutoReply: document.getElementById('check-master-auto-reply'),
  settingsPanel: document.getElementById('settings-panel'),
  labelSomeone: document.getElementById('label-someone'),
  subSomeone: document.getElementById('sub-label-someone'),
  checkSomeone: document.getElementById('check-someone'),
  labelGroup: document.getElementById('label-group'),
  subGroup: document.getElementById('sub-label-group'),
  checkGroup: document.getElementById('check-group'),
  // Toolbar & Search
  inputSearch: document.getElementById('input-search'),
  btnClearSearch: document.getElementById('btn-clear-search'),
  btnMore: document.getElementById('btn-more'),
  moreMenu: document.getElementById('more-menu'),
  textMenuLang: document.getElementById('text-menu-lang'),
  textMenuTest: document.getElementById('text-menu-test'),
  textMenuReload: document.getElementById('text-menu-reload'),
  textMenuClear: document.getElementById('text-menu-clear'),
  menuLang: document.getElementById('menu-lang'),
  menuTest: document.getElementById('menu-test'),
  menuReload: document.getElementById('menu-reload'),
  menuClear: document.getElementById('menu-clear'),
  // Segmented Tabs
  btnFilterAll: document.getElementById('btn-filter-all'),
  btnFilterYou: document.getElementById('btn-filter-you'),
  btnFilterGroup: document.getElementById('btn-filter-group'),
  tabTextAll: document.getElementById('tab-text-all'),
  tabTextYou: document.getElementById('tab-text-you'),
  tabTextGroup: document.getElementById('tab-text-group'),
  badgeCountAll: document.getElementById('badge-count-all'),
  badgeCountYou: document.getElementById('badge-count-you'),
  badgeCountGroup: document.getElementById('badge-count-group'),
  // Feed
  feedContainer: document.getElementById('feed-container'),
  // Toast
  toast: document.getElementById('toast'),
  toastText: document.getElementById('toast-text'),
  // Modal Confirm
  modalConfirm: document.getElementById('modal-confirm'),
  modalConfirmTitle: document.getElementById('modal-confirm-title'),
  modalConfirmDesc: document.getElementById('modal-confirm-desc'),
  btnModalCancel: document.getElementById('btn-modal-cancel'),
  btnModalConfirm: document.getElementById('btn-modal-confirm')
};

/**
 * Display floating toast notification
 */
function showToast(message) {
  if (toastTimer) clearTimeout(toastTimer);
  dom.toastText.textContent = message;
  dom.toast.classList.add('show');
  toastTimer = setTimeout(() => {
    dom.toast.classList.remove('show');
  }, 2200);
}

const TIME_UNITS_SRC = 'phút|giây|giờ|ngày|tháng|năm|m|h|d|s|min|mins|minute|minutes|hour|hours|day|days';
const TIME_LINE_UNITS_SRC = 'phút|giây|giờ|ngày|tháng|năm|m|h|d|s|min|mins|minute|minutes|hour|hours';
const TIME_AGO_SRC = '\\d+\\s*(?:' + TIME_UNITS_SRC + ')(?:\\s*trước|\\s*ago)?';
const TIME_LINE_RE = new RegExp('^\\d+\\s*(?:' + TIME_LINE_UNITS_SRC + ')', 'i');
const TIME_AGO_START_RE = new RegExp('^\\s*' + TIME_AGO_SRC + '\\s*', 'i');
const TIME_AGO_END_RE = new RegExp('\\s*(?:·|•|-)?\\s*' + TIME_AGO_SRC + '\\s*$', 'i');
const TIME_AGO_PAREN_RE = new RegExp('\\s*\\(\\s*' + TIME_AGO_SRC + '\\s*\\)\\s*', 'i');
const STATUS_START_RE = /^(?:hoạt động|active|đang hoạt động|online|active now)\s*/i;
const STATUS_END_RE = /\s*(?:hoạt động|active|đang hoạt động|online|active now).*$/i;
const LINE_STATUS_RE = /^(?:active|đang hoạt động|online|hoạt động|bạn:|you:)/i;
const BOGUS_NAMES_REGEX = /^(?:create story|tạo tin|messenger user|stories|reels)$/i;

/**
 * Clean person name from Facebook/Messenger DOM artifacts
 */
function cleanPersonName(rawName) {
  if (!rawName || typeof rawName !== 'string') return '';
  let name = rawName.trim();
  if (name.includes('\n')) {
    const lines = name.split('\n').map(l => l.trim()).filter(Boolean);
    for (const line of lines) {
      if (!TIME_LINE_RE.test(line) && !LINE_STATUS_RE.test(line)) {
        name = line;
        break;
      }
    }
  }
  name = name.replace(TIME_AGO_START_RE, '');
  name = name.replace(TIME_AGO_END_RE, '');
  name = name.replace(TIME_AGO_PAREN_RE, '');
  name = name.replace(STATUS_END_RE, '');
  name = name.replace(STATUS_START_RE, '');
  name = name.replace(/^[\s·•\-–|:]+/, '').replace(/[\s·•\-–|:]+$/, '').trim();
  return name;
}

function isBogusName(rawName) {
  if (!rawName) return true;
  const name = cleanPersonName(String(rawName)).trim();
  return BOGUS_NAMES_REGEX.test(name);
}

/**
 * Generate Avatar Background Gradient and Initials
 */
function getAvatarGradient(key) {
  const clean = String(key || '').trim();
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = clean.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % AVATAR_GRADIENTS.length;
  return AVATAR_GRADIENTS[index];
}

function getInitials(name) {
  const clean = cleanPersonName(name);
  if (!clean) return 'FB';
  const parts = clean.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Render Avatar: Silhouette icon for numeric FB IDs, initials for text names
 */
function renderAvatar(senderId, name) {
  const avatar = document.createElement('div');
  avatar.className = 'feed-avatar';
  avatar.style.background = getAvatarGradient(name || senderId);

  const clean = cleanPersonName(name);
  if (clean && !/^\d+$/.test(clean)) {
    avatar.textContent = getInitials(clean);
  } else {
    // Silhouette SVG icon for numeric ID
    avatar.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>`;
  }
  return avatar;
}

/**
 * Calculate Relative Time String
 */
function getRelativeTime(timestamp) {
  const t = I18N[currentLang] || I18N.vi;
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return t.justNow;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}${t.minsAgo}`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}${t.hoursAgo}`;
  return new Date(timestamp).toLocaleDateString();
}

/**
 * Apply localized strings to entire UI
 */
function applyLanguage(lang) {
  currentLang = lang;
  const t = I18N[lang] || I18N.vi;
  document.documentElement.lang = lang;

  // Header
  dom.textTitle.textContent = t.appTitle;
  dom.textStatusLive.textContent = t.statusLive;
  dom.btnSettings.setAttribute('aria-label', t.btnSettings);

  // Automation
  dom.textMasterSwitch.textContent = t.masterSwitch;
  dom.textMasterSwitchDesc.textContent = t.masterSwitchDesc;
  dom.labelSomeone.textContent = t.labelSomeone;
  dom.subSomeone.textContent = t.subSomeone;
  dom.labelGroup.textContent = t.labelGroup;
  dom.subGroup.textContent = t.subGroup;

  // Search & Menu
  dom.inputSearch.placeholder = t.searchPlaceholder;
  dom.btnMore.setAttribute('aria-label', t.btnMore);
  dom.textMenuLang.textContent = t.menuLang;
  dom.textMenuTest.textContent = t.menuTest;
  dom.textMenuReload.textContent = t.menuReload;
  dom.textMenuClear.textContent = t.menuClear;

  // Segmented Tabs
  dom.tabTextAll.textContent = t.tabAll;
  dom.tabTextYou.textContent = t.tabYou;
  dom.tabTextGroup.textContent = t.tabGroup;

  // Confirmation Modal
  dom.modalConfirmTitle.textContent = t.modalTitle;
  dom.modalConfirmDesc.textContent = t.modalDesc;
  dom.btnModalCancel.textContent = t.btnCancel;
  dom.btnModalConfirm.textContent = t.btnConfirm;

  renderFeed();
}

/**
 * Update Segmented Tab Badges
 */
function updateBadges() {
  let direct = 0;
  let group = 0;
  for (const log of logs) {
    if (log.isGroup) group++;
    else direct++;
  }

  dom.badgeCountAll.textContent = logs.length;
  dom.badgeCountYou.textContent = direct;
  dom.badgeCountGroup.textContent = group;
}

/**
 * Filter logs based on current filter & search query
 */
function getFilteredLogs() {
  const query = searchQuery.trim().toLowerCase();

  return logs.filter((item) => {
    // 1. Skip bogus names
    const senderId = String(item.senderId || item.name || '').trim();
    if (isBogusName(senderId)) return false;

    // 2. Tab filter
    if (currentFilter === 'you' && item.isGroup) return false;
    if (currentFilter === 'group' && !item.isGroup) return false;

    // 3. Search query filter
    if (query) {
      const sender = senderId.toLowerCase();
      const rawName = String(item.name || '').toLowerCase();
      const receiver = String(item.receiver || '').toLowerCase();
      const thread = String(item.threadId || '').toLowerCase();
      return sender.includes(query) || rawName.includes(query) || receiver.includes(query) || thread.includes(query);
    }

    return true;
  });
}

/**
 * Open external URL via chrome.tabs.create (safely handles extension sandbox)
 */
function openExternalUrl(url) {
  if (chrome?.tabs?.create) {
    chrome.tabs.create({ url });
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

/**
 * Render Feed List
 */
function renderFeed() {
  const t = I18N[currentLang] || I18N.vi;
  dom.feedContainer.innerHTML = '';
  updateBadges();

  const filtered = getFilteredLogs();

  // Render Empty State if no logs
  if (filtered.length === 0) {
    const emptyEl = document.createElement('div');
    emptyEl.className = 'empty-state';
    emptyEl.id = 'empty-state';
    emptyEl.innerHTML = `
      <div class="empty-icon-wrap" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
          <circle cx="9" cy="10" r="1"></circle>
          <circle cx="12" cy="10" r="1"></circle>
          <circle cx="15" cy="10" r="1"></circle>
        </svg>
      </div>
      <h3 class="empty-title">${t.emptyTitle}</h3>
      <p class="empty-desc">${t.emptyDesc}</p>
      <button type="button" class="btn-open-messenger" id="btn-empty-open-messenger">
        <span>${t.btnOpenMessenger}</span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
          <polyline points="15 3 21 3 21 9"></polyline>
          <line x1="10" y1="14" x2="21" y2="3"></line>
        </svg>
      </button>
    `;

    const openBtn = emptyEl.querySelector('#btn-empty-open-messenger');
    if (openBtn) {
      openBtn.addEventListener('click', () => {
        openExternalUrl('https://www.messenger.com');
      });
    }

    dom.feedContainer.appendChild(emptyEl);
    return;
  }

  // Populate Feed Rows
  filtered.forEach((log) => {
    const senderId = String(log.senderId || log.name || '').trim();
    const cleanName = cleanPersonName(log.name);
    const hasNamedText = cleanName && !/^\d+$/.test(cleanName);
    const displayName = hasNamedText ? cleanName : senderId;
    const profileUrl = `https://www.facebook.com/${encodeURIComponent(senderId)}`;

    const row = document.createElement('div');
    row.className = 'feed-row';
    row.setAttribute('role', 'article');

    // 1. Avatar
    const avatar = renderAvatar(senderId, cleanName);
    row.appendChild(avatar);

    // 2. Content Info
    const contentBox = document.createElement('div');
    contentBox.className = 'feed-content';

    // Name row
    const nameRow = document.createElement('div');
    nameRow.className = 'feed-name-row';

    const nameLink = document.createElement('a');
    nameLink.href = profileUrl;
    nameLink.className = `feed-name-link ${hasNamedText ? '' : 'is-id'}`;
    nameLink.title = `fb.com/${senderId}`;

    const nameSpan = document.createElement('span');
    nameSpan.textContent = displayName;
    nameLink.appendChild(nameSpan);

    nameLink.insertAdjacentHTML('beforeend', `
      <svg class="external-icon" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
        <polyline points="15 3 21 3 21 9"></polyline>
        <line x1="10" y1="14" x2="21" y2="3"></line>
      </svg>
    `);
    nameLink.addEventListener('click', (e) => {
      e.preventDefault();
      openExternalUrl(profileUrl);
    });
    nameRow.appendChild(nameLink);
    contentBox.appendChild(nameRow);

    // Meta row: Tag + Relative time
    const metaRow = document.createElement('div');
    metaRow.className = 'feed-meta-row';

    const tag = document.createElement('span');
    tag.className = `feed-tag ${log.isGroup ? 'group' : 'direct'}`;
    tag.textContent = log.isGroup ? t.tagGroup : t.tagDirect;
    metaRow.appendChild(tag);

    const timeSpan = document.createElement('span');
    timeSpan.className = 'feed-time';
    timeSpan.textContent = getRelativeTime(log.timestamp);
    metaRow.appendChild(timeSpan);

    contentBox.appendChild(metaRow);
    row.appendChild(contentBox);

    // 3. Typing Indicator (3 animated dots)
    const statusWrap = document.createElement('div');
    statusWrap.className = 'feed-status-wrap';
    const typingIndicator = document.createElement('div');
    typingIndicator.className = 'typing-indicator';
    typingIndicator.title = t.typingStatus;
    typingIndicator.setAttribute('aria-label', t.typingStatus);
    typingIndicator.innerHTML = `
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
    `;
    statusWrap.appendChild(typingIndicator);
    row.appendChild(statusWrap);

    // 4. Delete item button
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'feed-del-btn';
    delBtn.setAttribute('aria-label', t.toastLogDeleted);
    delBtn.innerHTML = `&times;`;
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteLogEntry(log.id);
    });
    row.appendChild(delBtn);

    dom.feedContainer.appendChild(row);
  });
}

/**
 * Delete a Single Log Entry
 */
function deleteLogEntry(id) {
  const t = I18N[currentLang] || I18N.vi;
  logs = logs.filter(l => l.id !== id);
  chrome.storage.local.set({ logs }, () => {
    renderFeed();
    showToast(t.toastLogDeleted);
  });
}

/**
 * Filter Selection
 */
function setFilter(filter) {
  currentFilter = filter;
  const tabs = [
    { el: dom.btnFilterAll, val: 'all' },
    { el: dom.btnFilterYou, val: 'you' },
    { el: dom.btnFilterGroup, val: 'group' }
  ];

  tabs.forEach(tab => {
    const isActive = tab.val === filter;
    tab.el.classList.toggle('active', isActive);
    tab.el.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });

  chrome.storage.local.set({ filter: currentFilter });
  renderFeed();
}

/**
 * Toggle Settings Panel
 */
function toggleSettingsPanel() {
  isSettingsOpen = !isSettingsOpen;
  dom.settingsPanel.classList.toggle('is-open', isSettingsOpen);
  dom.btnSettings.classList.toggle('active', isSettingsOpen);
  dom.btnSettings.setAttribute('aria-expanded', isSettingsOpen ? 'true' : 'false');
}

/**
 * Toggle More Menu
 */
function toggleMoreMenu(open) {
  isMenuOpen = typeof open === 'boolean' ? open : !isMenuOpen;
  dom.moreMenu.classList.toggle('show', isMenuOpen);
  dom.btnMore.classList.toggle('active', isMenuOpen);
  dom.btnMore.setAttribute('aria-expanded', isMenuOpen ? 'true' : 'false');
  dom.moreMenu.setAttribute('aria-hidden', isMenuOpen ? 'false' : 'true');
}

/**
 * Toggle Clear History Modal
 */
function toggleConfirmModal(show) {
  if (show) {
    dom.modalConfirm.style.display = 'flex';
    dom.btnModalCancel.focus();
  } else {
    dom.modalConfirm.style.display = 'none';
  }
}

/**
 * Setup All Event Listeners
 */
function setupEvents() {
  const t = () => I18N[currentLang] || I18N.vi;

  // Settings Panel Toggle
  dom.btnSettings.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleSettingsPanel();
  });

  // Master Switch: Auto-reply
  dom.checkMasterAutoReply.addEventListener('change', () => {
    settings.autoReplyEnabled = dom.checkMasterAutoReply.checked;
    chrome.storage.local.set({ settings }, () => {
      showToast(t().toastSettingsSaved);
    });
  });

  // Toggle 1: 1-on-1 auto-reply
  dom.checkSomeone.addEventListener('change', () => {
    settings.typingWhenSomeoneIsTyping = dom.checkSomeone.checked;
    chrome.storage.local.set({ settings }, () => {
      showToast(t().toastSettingsSaved);
    });
  });

  // Toggle 2: Group auto-reply
  dom.checkGroup.addEventListener('change', () => {
    settings.typingWhenGroupParticipantIsTyping = dom.checkGroup.checked;
    chrome.storage.local.set({ settings }, () => {
      showToast(t().toastSettingsSaved);
    });
  });

  // Search input
  dom.inputSearch.addEventListener('input', () => {
    searchQuery = dom.inputSearch.value;
    dom.btnClearSearch.style.display = searchQuery ? 'block' : 'none';
    renderFeed();
  });

  // Clear search button
  dom.btnClearSearch.addEventListener('click', () => {
    dom.inputSearch.value = '';
    searchQuery = '';
    dom.btnClearSearch.style.display = 'none';
    dom.inputSearch.focus();
    renderFeed();
  });

  // More Menu Button
  dom.btnMore.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleMoreMenu();
  });

  // Language Menu Item
  dom.menuLang.addEventListener('click', () => {
    toggleMoreMenu(false);
    const nextLang = currentLang === 'vi' ? 'en' : 'vi';
    currentLang = nextLang;
    chrome.storage.local.set({ language: currentLang }, () => {
      applyLanguage(currentLang);
      showToast(I18N[currentLang].toastLangChanged);
    });
  });

  // Test Simulation Menu Item
  dom.menuTest.addEventListener('click', () => {
    toggleMoreMenu(false);
    const sampleSenders = [
      '1000' + Math.floor(10000000000 + Math.random() * 90000000000),
      '1000' + Math.floor(10000000000 + Math.random() * 90000000000),
      '1000' + Math.floor(10000000000 + Math.random() * 90000000000)
    ];
    const sampleGroups = [
      '759' + Math.floor(100000000000 + Math.random() * 900000000000),
      '849' + Math.floor(100000000000 + Math.random() * 900000000000)
    ];
    const isGroup = Math.random() > 0.5;
    const senderId = sampleSenders[Math.floor(Math.random() * sampleSenders.length)];
    const threadId = isGroup ? sampleGroups[Math.floor(Math.random() * sampleGroups.length)] : senderId;
    const receiver = isGroup ? `Group (${threadId})` : 'You';

    const testPayload = {
      id: `${Date.now()}_test_${Math.random().toString(36).substring(2, 7)}`,
      senderId,
      threadId,
      name: senderId,
      receiver,
      isGroup,
      status: 'typing',
      timestamp: Date.now()
    };

    chrome.runtime.sendMessage({
      action: 'LOG_TYPING_EVENT',
      payload: testPayload
    }).then(() => {
      showToast(t().toastTestTriggered);
    }).catch(() => {});
  });

  // Reload Menu Item
  dom.menuReload.addEventListener('click', () => {
    toggleMoreMenu(false);
    const icon = dom.menuReload.querySelector('.spin-icon');
    if (icon) icon.classList.add('spinning');

    chrome.storage.local.get(['logs'], (data) => {
      const rawLogs = Array.isArray(data.logs) ? data.logs : [];
      logs = rawLogs.filter((log) => !isBogusName(log.senderId || log.name)).map((log) => ({
        ...log,
        senderId: String(log.senderId || log.name || '').trim()
      }));
      renderFeed();
      setTimeout(() => {
        if (icon) icon.classList.remove('spinning');
        showToast(t().toastRefreshed);
      }, 400);
    });
  });

  // Clear History Menu Item
  dom.menuClear.addEventListener('click', () => {
    toggleMoreMenu(false);
    toggleConfirmModal(true);
  });

  // Modal Cancel
  dom.btnModalCancel.addEventListener('click', () => {
    toggleConfirmModal(false);
  });

  // Modal Confirm Clear
  dom.btnModalConfirm.addEventListener('click', () => {
    logs = [];
    chrome.storage.local.set({ logs: [] }, () => {
      renderFeed();
      toggleConfirmModal(false);
      showToast(t().toastHistoryCleared);
      chrome.runtime.sendMessage({ action: 'CLEAR_HISTORY' }).catch(() => {});
    });
  });

  // Segmented Tabs
  dom.btnFilterAll.addEventListener('click', () => setFilter('all'));
  dom.btnFilterYou.addEventListener('click', () => setFilter('you'));
  dom.btnFilterGroup.addEventListener('click', () => setFilter('group'));

  // Global dismiss on click outside & Escape key
  document.addEventListener('click', (e) => {
    if (isMenuOpen && !dom.moreMenu.contains(e.target) && !dom.btnMore.contains(e.target)) {
      toggleMoreMenu(false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (dom.modalConfirm.style.display !== 'none') {
        toggleConfirmModal(false);
      } else if (isMenuOpen) {
        toggleMoreMenu(false);
      }
    }
  });

  // Real-time synchronization when background or content logs new events
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local') {
      if (changes.logs) {
        const rawLogs = changes.logs.newValue || [];
        logs = rawLogs.filter((log) => !isBogusName(log.senderId || log.name)).map((log) => ({
          ...log,
          senderId: String(log.senderId || log.name || '').trim()
        }));
        renderFeed();
      }
      if (changes.settings) {
        settings = { ...settings, ...changes.settings.newValue };
        dom.checkMasterAutoReply.checked = settings.autoReplyEnabled !== false;
        dom.checkSomeone.checked = !!settings.typingWhenSomeoneIsTyping;
        dom.checkGroup.checked = !!settings.typingWhenGroupParticipantIsTyping;
      }
    }
  });
}

/**
 * Load Initial State from Storage
 */
function initState() {
  chrome.storage.local.get(['settings', 'language', 'filter', 'logs'], (data) => {
    if (data.settings) {
      settings = { ...settings, ...data.settings };
    }
    dom.checkMasterAutoReply.checked = settings.autoReplyEnabled !== false;
    dom.checkSomeone.checked = !!settings.typingWhenSomeoneIsTyping;
    dom.checkGroup.checked = !!settings.typingWhenGroupParticipantIsTyping;

    if (data.language) {
      currentLang = data.language;
    }

    if (data.filter) {
      currentFilter = data.filter;
      setFilter(currentFilter);
    }

    if (Array.isArray(data.logs)) {
      let needsResave = false;
      const validLogs = data.logs.filter((log) => !isBogusName(log.senderId || log.name));
      if (validLogs.length !== data.logs.length) {
        needsResave = true;
      }
      logs = validLogs.map((log) => {
        let senderId = String(log.senderId || log.name || '').trim();
        let isGroup = !!log.isGroup;
        let receiver = log.receiver || 'You';

        // Direct 1-on-1 chats: ensure isGroup is false if receiver is 'You' or not a group
        if (isGroup && (!receiver || receiver === 'You' || !receiver.startsWith('Group'))) {
          isGroup = false;
          receiver = 'You';
          needsResave = true;
        }

        if (!log.senderId && senderId) {
          needsResave = true;
        }
        return { ...log, senderId, name: senderId, isGroup, receiver };
      });
      if (needsResave) {
        chrome.storage.local.set({ logs });
      }
    }

    applyLanguage(currentLang);
  });
}

// Boot on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  setupEvents();
  initState();
});
