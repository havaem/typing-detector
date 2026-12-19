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
    btnManualLauncher: 'Gửi đang gõ chủ động',
    menuLang: 'Ngôn ngữ: Tiếng Việt',
    menuInPageToastOn: 'Thông báo Facebook: Bật',
    menuInPageToastOff: 'Thông báo Facebook: Tắt',
    toastPosLabel: 'Vị trí thông báo',
    posTopLeft: 'Trên trái',
    posTopRight: 'Trên phải',
    posBottomLeft: 'Dưới trái',
    posBottomRight: 'Dưới phải',
    toastPosSaved: 'Vị trí thông báo',
    soundLabel: 'Âm báo đang gõ',
    soundOff: 'Tắt',
    soundAll: 'Tất cả',
    soundPinned: 'Đã ghim',
    menuConsoleLogOn: 'Log console: Bật',
    menuConsoleLogOff: 'Log console: Tắt',
    menuExport: 'Xuất lịch sử (.json)',
    menuClear: 'Xóa lịch sử...',
    ignoredSummaryNone: 'Chưa bỏ qua ai',
    ignoredSummaryOne: 'Đang bỏ qua 1 người',
    ignoredSummaryMany: 'Đang bỏ qua {n} người',
    btnManageIgnored: 'Quản lý',
    btnManualTypingStart: 'Gửi đang gõ chủ động',
    btnManualTypingStop: 'Dừng gửi đang gõ',
    manualTypingBadge: 'Đang gửi gõ',
    proactiveMeta: 'Chủ động',
    manualModalTitle: 'Gửi đang gõ chủ động',
    manualModalDesc: 'Chủ động giữ trạng thái đang gõ với bất kỳ ai trên Facebook.',
    manualInputPlaceholder: 'Nhập ID, username hoặc link...',
    btnStartManual: 'Gửi gõ',
    manualOpenLabel: 'Đang mở trên Facebook',
    manualActiveLabel: 'Đang gửi ({n})',
    btnStopAllManual: 'Dừng tất cả',
    manualEmpty: 'Chưa gửi đang gõ chủ động cho ai.',
    btnIgnore: 'Bỏ qua phản hồi gõ',
    btnUnignore: 'Bật lại phản hồi gõ',
    btnIgnoreShort: 'Bỏ qua',
    btnIgnoredShort: 'Đang bỏ qua',
    btnDelete: 'Xóa',
    ignoredBadge: 'Bỏ qua',
    ignoredModalTitle: 'Danh sách bỏ qua',
    ignoredModalDesc: 'Vẫn theo dõi đang gõ nhưng không tự động phản hồi những người này.',
    ignoredInputPlaceholder: 'Nhập ID, username hoặc link...',
    btnAddIgnored: 'Thêm',
    addingIgnored: 'Đang tìm...',
    ignoredEmpty: 'Chưa bỏ qua ai.',
    btnRemoveIgnored: 'Bỏ khỏi danh sách',
    btnClose: 'Đóng',
    btnOpenChat: 'Mở chat',
    btnRename: 'Đặt tên',
    btnPin: 'Ghim',
    btnPinned: 'Đã ghim',
    renamePlaceholder: 'Nhập tên gợi nhớ...',
    btnSaveName: 'Lưu',
    btnResetName: 'Mặc định',
    repliedBadge: 'Phản hồi',
    typingStatus: 'Đang gõ...',
    typedTimes: 'lần gõ',
    justNow: 'Vừa xong',
    minsAgo: 'ph trước',
    hoursAgo: 'h trước',
    btnFetchName: 'Lấy tên',
    fetchingName: 'Đang lấy...',
    emptyTitle: 'Chưa có hoạt động gõ',
    emptyDesc: 'Mở Facebook để theo dõi người đang gõ theo thời gian thực.',
    noResultsTitle: 'Không tìm thấy ai',
    noResultsDesc: 'Thử tên, biệt danh hoặc ID khác.',
    btnClearSearch: 'Xóa tìm kiếm',
    modalTitle: 'Xóa lịch sử?',
    modalDesc: 'Toàn bộ danh sách hoạt động đang gõ sẽ bị xóa vĩnh viễn.',
    btnCancel: 'Hủy',
    btnConfirm: 'Xóa tất cả',
    toastSettingsSaved: 'Đã lưu cài đặt',
    toastHistoryCleared: 'Đã xóa toàn bộ lịch sử',
    toastHistoryExported: 'Đã xuất tệp lịch sử',
    toastHistoryEmpty: 'Chưa có lịch sử để xuất',
    toastLogDeleted: 'Đã xóa người này',
    toastLangChanged: 'Đã chuyển sang Tiếng Việt',
    toastNameFetched: 'Đã lưu tên',
    toastNameFetchFailed: 'Không lấy được tên',
    toastCustomNameSaved: 'Đã lưu tên gợi nhớ',
    toastCustomNameReset: 'Đã khôi phục tên mặc định',
    toastContactPinned: 'Đã ghim lên đầu danh sách',
    toastContactUnpinned: 'Đã bỏ ghim liên hệ',
    toastSoundOff: 'Đã tắt âm báo đang gõ',
    toastSoundAll: 'Âm báo: Tất cả mọi người',
    toastSoundPinned: 'Âm báo: Chỉ người đã ghim',
    toastInPageToastOn: 'Đã bật thông báo trên Facebook',
    toastInPageToastOff: 'Đã tắt thông báo trên Facebook',
    toastManualStarted: 'Đang gửi tín hiệu gõ chủ động',
    toastManualStopped: 'Đã dừng gửi tín hiệu gõ',
    toastManualAlready: 'Đang gửi tín hiệu gõ cho người này',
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
    btnManualLauncher: 'Hold typing indicator',
    menuLang: 'Language: English',
    menuInPageToastOn: 'Facebook toast: On',
    menuInPageToastOff: 'Facebook toast: Off',
    toastPosLabel: 'Toast position',
    posTopLeft: 'Top left',
    posTopRight: 'Top right',
    posBottomLeft: 'Bottom left',
    posBottomRight: 'Bottom right',
    toastPosSaved: 'Toast position',
    soundLabel: 'Typing sound',
    soundOff: 'Off',
    soundAll: 'All',
    soundPinned: 'Pinned',
    menuConsoleLogOn: 'Console log: On',
    menuConsoleLogOff: 'Console log: Off',
    menuExport: 'Export history (.json)',
    menuClear: 'Clear history...',
    ignoredSummaryNone: 'No ignored contacts',
    ignoredSummaryOne: 'Ignoring 1 person',
    ignoredSummaryMany: 'Ignoring {n} people',
    btnManageIgnored: 'Manage',
    btnManualTypingStart: 'Hold typing indicator',
    btnManualTypingStop: 'Stop holding typing',
    manualTypingBadge: 'Sending',
    proactiveMeta: 'Proactive',
    manualModalTitle: 'Hold typing indicator',
    manualModalDesc: 'Continuously show a typing indicator to anyone on Facebook.',
    manualInputPlaceholder: 'Enter ID, username, or link...',
    btnStartManual: 'Hold typing',
    manualOpenLabel: 'Open on Facebook',
    manualActiveLabel: 'Active ({n})',
    btnStopAllManual: 'Stop all',
    manualEmpty: 'No active hold-typing sessions.',
    btnIgnore: 'Ignore auto-reply',
    btnUnignore: 'Re-enable auto-reply',
    btnIgnoreShort: 'Ignore',
    btnIgnoredShort: 'Ignored',
    btnDelete: 'Remove',
    ignoredBadge: 'Ignored',
    ignoredModalTitle: 'Ignored list',
    ignoredModalDesc: 'Still detects typing, but will not auto-reply to these people.',
    ignoredInputPlaceholder: 'Enter ID, username, or link...',
    btnAddIgnored: 'Add',
    addingIgnored: 'Finding...',
    ignoredEmpty: 'No ignored contacts yet.',
    btnRemoveIgnored: 'Remove from ignored list',
    btnClose: 'Close',
    btnOpenChat: 'Open chat',
    btnRename: 'Rename',
    btnPin: 'Pin',
    btnPinned: 'Pinned',
    renamePlaceholder: 'Enter custom nickname...',
    btnSaveName: 'Save',
    btnResetName: 'Reset',
    repliedBadge: 'Replied',
    typingStatus: 'Typing...',
    typedTimes: 'times',
    justNow: 'Just now',
    minsAgo: 'm ago',
    hoursAgo: 'h ago',
    btnFetchName: 'Get name',
    fetchingName: 'Fetching...',
    emptyTitle: 'No typing activity yet',
    emptyDesc: 'Open Facebook to see real-time typing indicators in action.',
    noResultsTitle: 'No matches',
    noResultsDesc: 'Try another name, nickname, or ID.',
    btnClearSearch: 'Clear search',
    modalTitle: 'Clear history?',
    modalDesc: 'All detected typing activity records will be permanently removed.',
    btnCancel: 'Cancel',
    btnConfirm: 'Clear all',
    toastSettingsSaved: 'Settings saved',
    toastHistoryCleared: 'All history cleared',
    toastHistoryExported: 'Exported history file',
    toastHistoryEmpty: 'No history to export',
    toastLogDeleted: 'Contact removed',
    toastLangChanged: 'Switched to English',
    toastNameFetched: 'Saved name',
    toastNameFetchFailed: 'Could not fetch name',
    toastCustomNameSaved: 'Nickname saved',
    toastCustomNameReset: 'Restored default name',
    toastContactPinned: 'Pinned contact to top',
    toastContactUnpinned: 'Unpinned contact',
    toastSoundOff: 'Typing sound disabled',
    toastSoundAll: 'Typing sound: Everyone',
    toastSoundPinned: 'Typing sound: Pinned only',
    toastInPageToastOn: 'Facebook toast enabled',
    toastInPageToastOff: 'Facebook toast disabled',
    toastManualStarted: 'Holding typing indicator',
    toastManualStopped: 'Stopped holding typing',
    toastManualAlready: 'Already holding typing for this contact',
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
const LIVE_MS = 8000;
const MAX_ACTIVE_AGE_MS = 45000;
const REFRESH_MS = 5000;
const TICK_MS = 1000;
const MAX_DETAIL_ROWS = 10;
const FACEBOOK_TAB_PATTERNS = ['https://facebook.com/*', 'https://*.facebook.com/*'];
const FACEBOOK_URL = 'https://www.facebook.com';
const BOGUS_NAME_RE = /^(?:create story|tạo tin|messenger user|stories|reels)$/i;
const SOUND_MODES = [
  ['off', 'btn-sound-off', 'toastSoundOff'],
  ['all', 'btn-sound-all', 'toastSoundAll'],
  ['pinned', 'btn-sound-pinned', 'toastSoundPinned']
];

const SVG = {
  chevron: '<svg class="chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>',
  person: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>',
  manualTyping: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path><circle cx="9" cy="10" r="0.8" fill="currentColor"></circle><circle cx="12" cy="10" r="0.8" fill="currentColor"></circle><circle cx="15" cy="10" r="0.8" fill="currentColor"></circle></svg>',
  ignore: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line></svg>',
  fetchName: '<svg class="fetch-icon" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>',
  chat: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>',
  edit: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>',
  pin: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="17" x2="12" y2="22"></line><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"></path></svg>',
  trash: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>',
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
let customNames = {};
let settings = {
  autoReplyEnabled: true,
  autoFetchNameEnabled: true,
  consoleLogEnabled: false,
  inPageToastEnabled: true,
  inPageToastPosition: 'bottom-left',
  soundAlertMode: 'off',
  pinnedUserIds: [],
  ignoredUserIds: []
};
let isMenuOpen = false;
let isAddingIgnored = false;
let isAddingManual = false;
let editingNameId = null;
let editingNameDraft = '';
let previewAudioCtx = null;
let connection = {
  state: 'connecting',
  tabIds: [],
  connectedTabIds: [],
  manualTypingIds: [],
  liveTyping: [],
  openChatIds: []
};
const expanded = new Set(); // senderIds with open details
const fetchingNames = new Set(); // senderIds with active name lookups
let activeManualTyping = new Set(); // senderIds currently holding manual typing
let liveTypingMap = new Map(); // senderId -> { startedAt, mirrored }
let toastTimer = null;
let modalOpener = null;

const $ = (id) => document.getElementById(id);

const dom = {
  checkMasterAutoReply: $('check-master-auto-reply'),
  textIgnoredSummary: $('text-ignored-summary'),
  btnManageIgnored: $('btn-manage-ignored'),
  inputSearch: $('input-search'),
  btnClearSearch: $('btn-clear-search'),
  btnManualLauncher: $('btn-manual-launcher'),
  manualLauncherBadge: $('manual-launcher-badge'),
  statusDot: $('status-dot'),
  statusLabel: $('text-status-live'),
  btnStatusAction: $('btn-status-action'),
  btnMore: $('btn-more'),
  moreMenu: $('more-menu'),
  menuLang: $('menu-lang'),
  menuInPageToast: $('menu-inpage-toast'),
  textMenuInPageToast: $('text-menu-inpage-toast'),
  toastPosPicker: $('toast-pos-picker'),
  posButtons: TOAST_POSITIONS.map(([pos, id, labelKey]) => ({ pos, el: $(id), labelKey })),
  soundButtons: SOUND_MODES.map(([mode, id, toastKey]) => ({ mode, el: $(id), toastKey })),
  menuConsoleLog: $('menu-console-log'),
  textMenuConsoleLog: $('text-menu-console-log'),
  menuExport: $('menu-export'),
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
  ignoredList: $('ignored-list'),
  modalManual: $('modal-manual'),
  btnManualClose: $('btn-manual-close'),
  formAddManual: $('form-add-manual'),
  inputManualId: $('input-manual-id'),
  btnAddManual: $('btn-add-manual'),
  manualOpenSection: $('manual-open-section'),
  manualOpenChips: $('manual-open-chips'),
  manualActiveHeader: $('manual-active-header'),
  textManualActiveLabel: $('text-manual-active-label'),
  btnStopAllManual: $('btn-stop-all-manual'),
  manualList: $('manual-list')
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
  ['text-sound-label', 'soundLabel'],
  ['btn-sound-off', 'soundOff'],
  ['btn-sound-all', 'soundAll'],
  ['btn-sound-pinned', 'soundPinned'],
  ['text-menu-export', 'menuExport'],
  ['text-menu-clear', 'menuClear'],
  ['modal-confirm-title', 'modalTitle'],
  ['modal-confirm-desc', 'modalDesc'],
  ['btn-modal-cancel', 'btnCancel'],
  ['btn-modal-confirm', 'btnConfirm'],
  ['modal-ignored-title', 'ignoredModalTitle'],
  ['modal-ignored-desc', 'ignoredModalDesc'],
  ['modal-manual-title', 'manualModalTitle'],
  ['modal-manual-desc', 'manualModalDesc'],
  ['text-manual-open-label', 'manualOpenLabel'],
  ['btn-stop-all-manual', 'btnStopAllManual']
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
  const custom = customNames[senderId];
  if (isResolvedName(senderId, custom)) return custom;
  const saved = savedNames[senderId];
  if (isResolvedName(senderId, saved)) return saved;
  if (isResolvedName(senderId, fallbackName)) return fallbackName;
  return senderId;
}

function playPreviewChime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!previewAudioCtx) previewAudioCtx = new Ctx();
    if (previewAudioCtx.state === 'suspended') {
      previewAudioCtx.resume().catch(() => {});
    }
    const now = previewAudioCtx.currentTime;
    [587.33, 880].forEach((freq, idx) => {
      const osc = previewAudioCtx.createOscillator();
      const gain = previewAudioCtx.createGain();
      const start = now + idx * 0.085;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.07, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);
      osc.connect(gain);
      gain.connect(previewAudioCtx.destination);
      osc.start(start);
      osc.stop(start + 0.19);
    });
  } catch (e) {}
}

function formatDuration(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return '';
  const totalSec = Math.max(1, Math.round(ms / 1000));
  if (totalSec < 60) return `${totalSec}s`;
  const mins = Math.floor(totalSec / 60);
  const secs = String(totalSec % 60).padStart(2, '0');
  const minUnit = currentLang === 'vi' ? 'p' : 'm';
  return `${mins}${minUnit} ${secs}s`;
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
  return new Date(timestamp).toLocaleDateString(dateLocale());
}

function getPinnedIds() {
  const list = Array.isArray(settings.pinnedUserIds) ? settings.pinnedUserIds : [];
  return [...new Set(list.map((id) => String(id || '').replace(/@msgr$/, '').trim()).filter(Boolean))];
}

function isPinned(senderId) {
  const clean = String(senderId || '').replace(/@msgr$/, '').trim();
  return Boolean(clean && getPinnedIds().includes(clean));
}

function getLiveTypingInfo(group) {
  const live = liveTypingMap.get(group.senderId);
  if (live) {
    return { isLive: true, startedAt: live.startedAt || group.last || Date.now() };
  }
  const latest = group.entries[0];
  if (!latest) return { isLive: false, startedAt: null };
  if (typeof latest.active === 'boolean') {
    if (latest.active && Date.now() - latest.timestamp < MAX_ACTIVE_AGE_MS) {
      return { isLive: true, startedAt: latest.timestamp };
    }
    return { isLive: false, startedAt: null };
  }
  if (Date.now() - latest.timestamp < LIVE_MS) {
    return { isLive: true, startedAt: latest.timestamp };
  }
  return { isLive: false, startedAt: null };
}

function matchesSearchQuery(senderId, displayName, query) {
  if (!query) return true;
  if (String(senderId).toLowerCase().includes(query)) return true;
  if (displayName.toLowerCase().includes(query)) return true;
  const originalName = savedNames[senderId];
  if (originalName && String(originalName).toLowerCase().includes(query)) return true;
  return false;
}

/** Keep the browser's regional format when it matches the chosen language. */
function dateLocale() {
  return navigator.language.startsWith(currentLang) ? undefined : currentLang;
}

/** Collapse log entries into one group per sender, pinned and most recent first. */
function getGroups(ignoreFilter = false) {
  const query = ignoreFilter ? '' : searchQuery.trim().toLowerCase();
  const groups = new Map();

  for (const log of logs) {
    if (log.isGroup) continue;
    const displayName = getDisplayName(log.senderId, log.name);
    if (!matchesSearchQuery(log.senderId, displayName, query)) {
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

  if (!ignoreFilter) {
    for (const manualId of activeManualTyping) {
      if (groups.has(manualId)) continue;
      const displayName = getKnownNameForId(manualId);
      if (!matchesSearchQuery(manualId, displayName, query)) continue;
      groups.set(manualId, {
        senderId: manualId,
        name: displayName,
        last: 0,
        entries: []
      });
    }
  }

  const pinnedSet = new Set(getPinnedIds());
  const result = [...groups.values()];
  for (const group of result) {
    group.isPinned = pinnedSet.has(group.senderId);
    group.entries.sort((a, b) => b.timestamp - a.timestamp);
  }
  return result.sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    const aManualOnly = a.entries.length === 0 && activeManualTyping.has(a.senderId);
    const bManualOnly = b.entries.length === 0 && activeManualTyping.has(b.senderId);
    if (aManualOnly !== bManualOnly) return aManualOnly ? -1 : 1;
    return b.last - a.last;
  });
}

function formatClock(timestamp) {
  const d = new Date(timestamp);
  const time = d.toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  return d.toDateString() === new Date().toDateString() ? time : `${d.toLocaleDateString(dateLocale())} ${time}`;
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

function parseFacebookTargetInput(rawInput) {
  const text = String(rawInput || '').trim().replace(/^@/, '');
  if (!text) return null;

  if (/^\d{6,20}$/.test(text)) {
    return { id: text };
  }

  const idMatch =
    text.match(/(?:[?&]id=|\/messages\/t\/|\/t\/|\/user\/)(\d{6,20})/) ||
    text.match(/(?:facebook|messenger)\.com\/(\d{6,20})(?:[/?#]|$)/i);
  if (idMatch && idMatch[1]) {
    return { id: idMatch[1] };
  }

  const urlUserMatch =
    text.match(/(?:facebook|messenger)\.com\/(?:messages\/t\/|t\/)?([a-zA-Z0-9._-]+)(?:[/?#]|$)/i);
  const candidateSlug = urlUserMatch && urlUserMatch[1]
    ? urlUserMatch[1]
    : (/^[a-zA-Z0-9.]{5,50}$/.test(text) && /[a-zA-Z]/.test(text) ? text : null);

  if (candidateSlug) {
    if (!/^(?:profile\.php|messages|groups|pages|watch|marketplace|gaming|stories|reels|home\.php)$/i.test(candidateSlug)) {
      return { username: candidateSlug };
    }
  }

  return null;
}

async function resolveTargetInput(rawInput) {
  const parsed = parseFacebookTargetInput(rawInput);
  if (!parsed) return null;

  if (parsed.id) {
    if (/^1000\d{10,12}$/.test(parsed.id)) return parsed.id;
    try {
      const res = await chrome.runtime.sendMessage({ action: 'RESOLVE_UID', id: parsed.id });
      if (res && res.canonicalId && /^\d{6,20}$/.test(String(res.canonicalId))) {
        return String(res.canonicalId);
      }
    } catch (e) {}
    return parsed.id;
  }

  if (parsed.username) {
    try {
      const res = await chrome.runtime.sendMessage({ action: 'FETCH_NAME', id: parsed.username });
      if (res && res.id && /^\d{6,20}$/.test(String(res.id))) {
        const targetId = String(res.id);
        if (res.name) savedNames[targetId] = res.name;
        return targetId;
      }
    } catch (e) {}
  }

  return null;
}

function getKnownNameForId(senderId) {
  const custom = customNames[senderId];
  if (isResolvedName(senderId, custom)) return custom;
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
  dom.btnClearSearch.setAttribute('aria-label', t.btnClearSearch);
  dom.btnMore.setAttribute('aria-label', t.btnMore);
  dom.btnManualLauncher.setAttribute('aria-label', t.btnManualLauncher);
  dom.btnManualLauncher.title = t.btnManualLauncher;
  dom.inputIgnoreId.placeholder = t.ignoredInputPlaceholder;
  dom.btnIgnoredClose.setAttribute('aria-label', t.btnClose);
  dom.btnAddIgnored.textContent = isAddingIgnored ? t.addingIgnored : t.btnAddIgnored;
  dom.inputManualId.placeholder = t.manualInputPlaceholder;
  dom.btnManualClose.setAttribute('aria-label', t.btnClose);
  dom.btnAddManual.textContent = isAddingManual ? t.addingIgnored : t.btnStartManual;

  syncSettingsToUi();
  renderStatus();
  renderFeed();
  if (dom.modalIgnored.style.display !== 'none') renderIgnoredList();
  if (dom.modalManual.style.display !== 'none') renderManualModal();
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
  el.querySelector('.empty-title').textContent = searchQuery.trim() ? t.noResultsTitle : t.emptyTitle;
  el.querySelector('.empty-desc').textContent = searchQuery.trim() ? t.noResultsDesc : t.emptyDesc;
  return el;
}

function formatLiveStatusText(startedAt) {
  const t = strings();
  if (!startedAt) return t.typingStatus;
  const elapsed = Math.max(1000, Date.now() - startedAt);
  return `${t.typingStatus} · ${formatDuration(elapsed)}`;
}

function createGroupRow(group) {
  const t = strings();
  const { senderId, entries } = group;
  const displayName = getDisplayName(senderId, group.name);
  const hasName = isResolvedName(senderId, displayName);
  const count = entries.length;
  const liveInfo = getLiveTypingInfo(group);
  const isLive = liveInfo.isLive;
  const isOpen = expanded.has(senderId);
  const ignored = isIgnored(senderId);
  const pinned = isPinned(senderId);
  const isManual = activeManualTyping.has(senderId);
  const profileUrl = `https://www.facebook.com/${encodeURIComponent(senderId)}`;
  const chatUrl = `https://www.facebook.com/messages/t/${encodeURIComponent(senderId)}`;

  const wrap = document.createElement('div');
  wrap.className = 'feed-group';
  wrap.dataset.senderId = senderId;

  const row = document.createElement('div');
  row.className = 'feed-row is-expandable';
  row.setAttribute('role', 'button');
  row.tabIndex = 0;
  row.dataset.focusKey = 'row';
  row.setAttribute('aria-expanded', String(isOpen));
  row.appendChild(createAvatar(senderId, displayName));

  const content = document.createElement('div');
  content.className = 'feed-content';

  const nameRow = document.createElement('div');
  nameRow.className = 'feed-name-row';

  if (pinned) {
    const pinIcon = document.createElement('span');
    pinIcon.className = 'pin-indicator';
    pinIcon.title = t.btnPinned;
    pinIcon.innerHTML = SVG.pin;
    nameRow.appendChild(pinIcon);
  }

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
  if (isLive) {
    metaTime.dataset.liveStart = String(liveInfo.startedAt);
    metaTime.textContent = formatLiveStatusText(liveInfo.startedAt);
  } else if (count > 0) {
    const latestDuration = entries[0] && entries[0].durationMs ? formatDuration(entries[0].durationMs) : '';
    const rel = getRelativeTime(group.last);
    metaTime.textContent = latestDuration ? `${rel} · ${latestDuration}` : rel;
  } else {
    metaTime.textContent = t.proactiveMeta;
  }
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
  manualBtn.dataset.focusKey = 'manual';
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

  const chevronSlot = document.createElement('span');
  chevronSlot.className = 'feed-chevron-slot';
  chevronSlot.setAttribute('aria-hidden', 'true');
  chevronSlot.innerHTML = SVG.chevron;
  actions.appendChild(chevronSlot);
  row.appendChild(actions);

  const toggleExpand = () => {
    if (expanded.has(senderId)) {
      expanded.delete(senderId);
      if (editingNameId === senderId) {
        editingNameId = null;
        editingNameDraft = '';
      }
    } else {
      expanded.add(senderId);
    }
    renderFeed();
  };
  row.addEventListener('click', toggleExpand);
  row.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target === row) {
      e.preventDefault();
      toggleExpand();
    }
  });

  wrap.classList.toggle('is-open', isOpen);
  wrap.classList.toggle('is-live', isLive);
  wrap.classList.toggle('is-ignored', ignored);
  wrap.appendChild(row);

  if (isOpen) {
    const drawer = document.createElement('div');
    drawer.className = 'feed-drawer';

    const drawerActions = document.createElement('div');
    drawerActions.className = 'drawer-actions';

    const openChatBtn = document.createElement('button');
    openChatBtn.type = 'button';
    openChatBtn.className = 'drawer-action-btn';
    openChatBtn.innerHTML = `${SVG.chat}<span></span>`;
    openChatBtn.querySelector('span').textContent = t.btnOpenChat;
    openChatBtn.addEventListener('click', () => openExternalUrl(chatUrl));
    drawerActions.appendChild(openChatBtn);

    const renameBtn = document.createElement('button');
    renameBtn.type = 'button';
    renameBtn.dataset.focusKey = 'rename';
    renameBtn.className = `drawer-action-btn${editingNameId === senderId ? ' is-active' : ''}`;
    renameBtn.innerHTML = `${SVG.edit}<span></span>`;
    renameBtn.querySelector('span').textContent = t.btnRename;
    renameBtn.addEventListener('click', () => {
      if (editingNameId === senderId) {
        editingNameId = null;
        editingNameDraft = '';
      } else {
        editingNameId = senderId;
        editingNameDraft = customNames[senderId] || (hasName ? displayName : '');
      }
      renderFeed();
      if (editingNameId === senderId) {
        const input = dom.feedContainer.querySelector('.drawer-rename-input');
        if (input) {
          input.focus();
          input.select();
        }
      }
    });
    drawerActions.appendChild(renameBtn);

    const pinBtn = document.createElement('button');
    pinBtn.type = 'button';
    pinBtn.dataset.focusKey = 'pin';
    pinBtn.className = `drawer-action-btn${pinned ? ' is-active' : ''}`;
    pinBtn.setAttribute('aria-pressed', String(pinned));
    pinBtn.innerHTML = `${SVG.pin}<span></span>`;
    pinBtn.querySelector('span').textContent = pinned ? t.btnPinned : t.btnPin;
    pinBtn.addEventListener('click', () => togglePinSender(senderId));
    drawerActions.appendChild(pinBtn);

    const ignoreBtn = document.createElement('button');
    ignoreBtn.type = 'button';
    ignoreBtn.dataset.focusKey = 'ignore';
    ignoreBtn.className = `drawer-action-btn${ignored ? ' is-active' : ''}`;
    ignoreBtn.title = ignored ? t.btnUnignore : t.btnIgnore;
    ignoreBtn.setAttribute('aria-pressed', String(ignored));
    ignoreBtn.innerHTML = `${SVG.ignore}<span></span>`;
    ignoreBtn.querySelector('span').textContent = ignored ? t.btnIgnoredShort : t.btnIgnoreShort;
    ignoreBtn.addEventListener('click', () => toggleIgnoreSender(senderId));
    drawerActions.appendChild(ignoreBtn);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'drawer-action-btn is-danger';
    delBtn.innerHTML = `${SVG.trash}<span></span>`;
    delBtn.querySelector('span').textContent = t.btnDelete;
    delBtn.addEventListener('click', () => deleteSender(senderId));
    drawerActions.appendChild(delBtn);

    drawer.appendChild(drawerActions);

    if (editingNameId === senderId) {
      const renameForm = document.createElement('form');
      renameForm.className = 'drawer-rename-form';

      const renameInput = document.createElement('input');
      renameInput.type = 'text';
      renameInput.className = 'drawer-rename-input';
      renameInput.maxLength = 80;
      renameInput.placeholder = t.renamePlaceholder;
      renameInput.value = editingNameDraft;
      renameInput.addEventListener('input', () => {
        editingNameDraft = renameInput.value;
      });
      renameInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          editingNameId = null;
          editingNameDraft = '';
          renderFeed();
        }
      });
      renameForm.appendChild(renameInput);

      const saveBtn = document.createElement('button');
      saveBtn.type = 'submit';
      saveBtn.className = 'drawer-rename-btn is-primary';
      saveBtn.textContent = t.btnSaveName;
      renameForm.appendChild(saveBtn);

      if (customNames[senderId]) {
        const resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.className = 'drawer-rename-btn';
        resetBtn.textContent = t.btnResetName;
        resetBtn.addEventListener('click', () => saveCustomName(senderId, ''));
        renameForm.appendChild(resetBtn);
      }

      renameForm.addEventListener('submit', (e) => {
        e.preventDefault();
        saveCustomName(senderId, renameInput.value);
      });
      drawer.appendChild(renameForm);
    }

    if (count > 0) {
      const details = document.createElement('ul');
      details.className = 'feed-details';
      for (let idx = 0; idx < Math.min(count, MAX_DETAIL_ROWS); idx++) {
        const entry = entries[idx];
        const li = document.createElement('li');
        li.className = 'detail-row';

        const timeSpan = document.createElement('span');
        timeSpan.className = 'detail-time';
        timeSpan.textContent = formatClock(entry.timestamp);
        li.appendChild(timeSpan);

        const badges = document.createElement('span');
        badges.className = 'detail-badges';

        const entryIsLive = idx === 0 && isLive;
        if (entryIsLive) {
          const dur = document.createElement('span');
          dur.className = 'detail-duration is-live';
          dur.dataset.liveBadgeStart = String(liveInfo.startedAt);
          dur.textContent = formatDuration(Math.max(1000, Date.now() - liveInfo.startedAt));
          badges.appendChild(dur);
        } else if (entry.durationMs) {
          const dur = document.createElement('span');
          dur.className = 'detail-duration';
          dur.textContent = formatDuration(entry.durationMs);
          badges.appendChild(dur);
        }

        if (entry.mirrored) {
          const mir = document.createElement('span');
          mir.className = 'detail-mirrored';
          mir.textContent = t.repliedBadge;
          badges.appendChild(mir);
        }

        if (badges.childNodes.length > 0) {
          li.appendChild(badges);
        }
        details.appendChild(li);
      }
      drawer.appendChild(details);
    }

    wrap.appendChild(drawer);
  }

  return wrap;
}

function tickLiveIndicators() {
  const liveMetaNodes = dom.feedContainer.querySelectorAll('[data-live-start]');
  const liveBadgeNodes = dom.feedContainer.querySelectorAll('[data-live-badge-start]');
  if (liveMetaNodes.length === 0 && liveBadgeNodes.length === 0) return;

  let hasExpired = false;
  const now = Date.now();

  for (const node of liveMetaNodes) {
    const start = Number(node.dataset.liveStart);
    if (!Number.isFinite(start)) continue;
    if (now - start >= MAX_ACTIVE_AGE_MS && !liveTypingMap.size) {
      hasExpired = true;
    } else {
      node.textContent = formatLiveStatusText(start);
    }
  }

  for (const node of liveBadgeNodes) {
    const start = Number(node.dataset.liveBadgeStart);
    if (Number.isFinite(start)) {
      node.textContent = formatDuration(Math.max(1000, now - start));
    }
  }

  if (hasExpired && !isEditingInlineInput()) {
    renderFeed();
  }
}

function isEditingInlineInput() {
  const active = document.activeElement;
  return Boolean(active && active.classList && active.classList.contains('drawer-rename-input'));
}

function renderFeed() {
  const groups = getGroups();
  const fragment = document.createDocumentFragment();

  if (groups.length === 0) {
    fragment.appendChild(createEmptyState());
  } else {
    for (const group of groups) fragment.appendChild(createGroupRow(group));
  }

  const focused = dom.feedContainer.contains(document.activeElement) ? document.activeElement : null;
  const focusedSender = focused?.closest('.feed-group')?.dataset.senderId;
  const focusKey = focused?.dataset.focusKey;

  dom.feedContainer.replaceChildren(fragment);

  // Re-rendering replaces every row, so put keyboard focus back where it was
  const group = [...dom.feedContainer.children].find((el) => focusedSender && el.dataset.senderId === focusedSender);
  const target = group && (group.querySelector(`[data-focus-key="${focusKey}"]`) || group.querySelector('.feed-row'));
  target?.focus({ preventScroll: true });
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
  if (tabs.length === 0) {
    return { state: 'noTab', tabIds: [], connectedTabIds: [], manualTypingIds: [], liveTyping: [], openChatIds: [] };
  }

  const tabIds = tabs.map((tab) => tab.id);
  const replies = await Promise.all(
    tabIds.map((id) => chrome.tabs.sendMessage(id, { action: 'GET_STATUS' }).catch(() => null))
  );

  const statuses = [];
  const connectedTabIds = [];
  const manualSet = new Set();
  const openChatSet = new Set();
  const liveBySender = new Map();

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
    if (Array.isArray(reply.openChatIds)) {
      for (const uid of reply.openChatIds) {
        if (uid) openChatSet.add(String(uid));
      }
    }
    if (Array.isArray(reply.liveTyping)) {
      for (const item of reply.liveTyping) {
        if (!item || !item.senderId) continue;
        const sid = String(item.senderId);
        const existing = liveBySender.get(sid);
        if (!existing || (item.startedAt && item.startedAt < existing.startedAt)) {
          liveBySender.set(sid, {
            senderId: sid,
            startedAt: item.startedAt || Date.now(),
            mirrored: Boolean((existing && existing.mirrored) || item.mirrored)
          });
        }
      }
    }
  });

  const manualTypingIds = [...manualSet];
  const openChatIds = [...openChatSet];
  const liveTyping = [...liveBySender.values()];
  if (statuses.length === 0) return { state: 'reload', tabIds, connectedTabIds, manualTypingIds, liveTyping, openChatIds };
  if (connectedTabIds.length > 0) return { state: 'connected', tabIds, connectedTabIds, manualTypingIds, liveTyping, openChatIds };
  if (statuses.every((s) => !s.loggedIn)) return { state: 'loggedOut', tabIds, connectedTabIds, manualTypingIds, liveTyping, openChatIds };
  return { state: 'connecting', tabIds, connectedTabIds, manualTypingIds, liveTyping, openChatIds };
}

function renderStatus() {
  const t = strings();
  const view = STATUS_VIEW[connection.state] || STATUS_VIEW.connecting;

  dom.statusLabel.textContent = t[view.text];
  dom.statusDot.dataset.level = view.level;
  dom.btnStatusAction.hidden = !view.action;
  if (view.action) dom.btnStatusAction.textContent = t[view.action];
}

function syncManualLauncherBadge() {
  const count = activeManualTyping.size;
  dom.btnManualLauncher.classList.toggle('is-active', count > 0);
  dom.manualLauncherBadge.hidden = count === 0;
  if (count > 0) {
    dom.manualLauncherBadge.textContent = String(count);
  }
}

function syncManualTypingSet(nextIds) {
  const nextSet = new Set(Array.isArray(nextIds) ? nextIds.map(String) : []);
  const changed = nextSet.size !== activeManualTyping.size || ![...nextSet].every((id) => activeManualTyping.has(id));
  activeManualTyping = nextSet;
  syncManualLauncherBadge();
  return changed;
}

function syncLiveTypingMap(nextList) {
  const nextMap = new Map();
  if (Array.isArray(nextList)) {
    for (const item of nextList) {
      if (item && item.senderId) {
        nextMap.set(String(item.senderId), {
          startedAt: item.startedAt || Date.now(),
          mirrored: !!item.mirrored
        });
      }
    }
  }
  const changed = nextMap.size !== liveTypingMap.size || ![...nextMap.keys()].every((k) => liveTypingMap.has(k));
  liveTypingMap = nextMap;
  return changed;
}

async function refreshStatus() {
  connection = await detectConnection();
  const manualChanged = syncManualTypingSet(connection.manualTypingIds);
  const liveChanged = syncLiveTypingMap(connection.liveTyping);
  renderStatus();
  if ((manualChanged || liveChanged) && !isEditingInlineInput()) {
    renderFeed();
  }
  if (dom.modalManual.style.display !== 'none') {
    ensureNamesForIds([...activeManualTyping, ...connection.openChatIds]);
    renderManualModal();
  }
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

function ensureNamesForIds(ids) {
  for (const raw of ids) {
    const id = String(raw || '').trim();
    if (!id || fetchingNames.has(id)) continue;
    const known = getKnownNameForId(id);
    if (isResolvedName(id, known)) continue;
    fetchingNames.add(id);
    chrome.runtime.sendMessage({ action: 'FETCH_NAME', id })
      .then((res) => {
        if (res && res.success && res.name) {
          savedNames[id] = res.name;
          if (res.id) savedNames[res.id] = res.name;
          if (dom.modalManual.style.display !== 'none') renderManualModal();
          if (!isEditingInlineInput()) renderFeed();
        }
      })
      .catch(() => {})
      .finally(() => fetchingNames.delete(id));
  }
}

function renderManualModal() {
  const t = strings();
  const openIds = Array.isArray(connection.openChatIds) ? connection.openChatIds : [];
  const activeIds = [...activeManualTyping];

  dom.manualOpenSection.hidden = openIds.length === 0;
  if (openIds.length > 0) {
    const chipsFrag = document.createDocumentFragment();
    for (const id of openIds) {
      const displayName = getKnownNameForId(id);
      const isActive = activeManualTyping.has(id);
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `manual-chip${isActive ? ' is-active' : ''}`;
      chip.title = isActive ? t.btnManualTypingStop : t.btnManualTypingStart;
      chip.innerHTML = `${SVG.manualTyping}<span></span>`;
      chip.querySelector('span').textContent = displayName;
      chip.addEventListener('click', () => toggleManualTyping(id));
      chipsFrag.appendChild(chip);
    }
    dom.manualOpenChips.replaceChildren(chipsFrag);
  }

  dom.manualActiveHeader.hidden = activeIds.length === 0;
  if (activeIds.length > 0) {
    dom.textManualActiveLabel.textContent = t.manualActiveLabel.replace('{n}', String(activeIds.length));
  }

  const listFrag = document.createDocumentFragment();
  if (activeIds.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'ignored-empty';
    empty.textContent = t.manualEmpty;
    listFrag.appendChild(empty);
  } else {
    for (const id of activeIds) {
      const displayName = getKnownNameForId(id);
      const hasName = isResolvedName(id, displayName);
      const chatUrl = `https://www.facebook.com/messages/t/${encodeURIComponent(id)}`;

      const item = document.createElement('div');
      item.className = 'ignored-item';

      const info = document.createElement('div');
      info.className = 'ignored-item-info';

      const link = document.createElement('a');
      link.href = chatUrl;
      link.className = `ignored-item-link${hasName ? '' : ' is-id'}`;
      link.title = t.btnOpenChat;
      link.textContent = displayName;
      link.addEventListener('click', (e) => {
        e.preventDefault();
        openExternalUrl(chatUrl);
      });
      info.appendChild(link);

      if (hasName) {
        const sub = document.createElement('span');
        sub.className = 'ignored-item-sub';
        sub.textContent = id;
        info.appendChild(sub);
      }

      const stopBtn = document.createElement('button');
      stopBtn.type = 'button';
      stopBtn.className = 'ignored-remove-btn';
      stopBtn.title = t.btnManualTypingStop;
      stopBtn.setAttribute('aria-label', t.btnManualTypingStop);
      stopBtn.innerHTML = '&times;';
      stopBtn.addEventListener('click', () => toggleManualTyping(id));

      item.appendChild(info);
      item.appendChild(stopBtn);
      listFrag.appendChild(item);
    }
  }

  dom.manualList.replaceChildren(listFrag);
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------
function togglePinSender(senderId) {
  const clean = String(senderId || '').replace(/@msgr$/, '').trim();
  if (!clean) return;
  const current = getPinnedIds();
  const willPin = !current.includes(clean);
  const nextPinned = willPin ? [clean, ...current] : current.filter((id) => id !== clean);
  settings = { ...settings, pinnedUserIds: nextPinned };
  chrome.storage.local.set({ settings }, () => {
    renderFeed();
    showToast(willPin ? strings().toastContactPinned : strings().toastContactUnpinned);
  });
}

async function saveCustomName(senderId, rawName) {
  const clean = String(senderId || '').replace(/@msgr$/, '').trim();
  if (!clean) return;
  const trimmed = String(rawName || '').replace(/\s+/g, ' ').trim().slice(0, 80);

  editingNameId = null;
  editingNameDraft = '';

  try {
    const res = await chrome.runtime.sendMessage({ action: 'SET_CUSTOM_NAME', id: clean, name: trimmed });
    if (res && res.success) {
      if (res.customName) customNames[clean] = res.customName;
      else delete customNames[clean];
    } else if (trimmed) {
      customNames[clean] = trimmed;
      await chrome.storage.local.set({ customNames });
    } else {
      delete customNames[clean];
      await chrome.storage.local.set({ customNames });
    }
  } catch (e) {
    if (trimmed) customNames[clean] = trimmed;
    else delete customNames[clean];
    chrome.storage.local.set({ customNames });
  }

  logs = normalizeLogs(logs);
  renderFeed();
  if (dom.modalIgnored.style.display !== 'none') renderIgnoredList();
  if (dom.modalManual.style.display !== 'none') renderManualModal();
  showToast(trimmed ? strings().toastCustomNameSaved : strings().toastCustomNameReset);
}

function exportHistoryJson() {
  if (logs.length === 0) {
    showToast(strings().toastHistoryEmpty);
    return;
  }

  const allGroups = getGroups(true);
  const payload = {
    exportedAt: new Date().toISOString(),
    version: chrome.runtime?.getManifest?.()?.version || '1.4.0',
    totalEvents: logs.length,
    totalContacts: allGroups.length,
    contacts: allGroups.map((g) => ({
      senderId: g.senderId,
      displayName: g.name,
      customName: customNames[g.senderId] || null,
      facebookName: savedNames[g.senderId] || null,
      pinned: isPinned(g.senderId),
      ignored: isIgnored(g.senderId),
      typingCount: g.entries.length,
      totalDurationMs: g.entries.reduce((sum, e) => sum + (Number(e.durationMs) || 0), 0),
      lastTypedAt: g.last ? new Date(g.last).toISOString() : null
    })),
    events: logs.map((entry) => ({
      id: entry.id,
      senderId: entry.senderId,
      displayName: getDisplayName(entry.senderId, entry.name),
      timestamp: entry.timestamp,
      isoTime: new Date(entry.timestamp).toISOString(),
      durationMs: entry.durationMs || null,
      mirrored: !!entry.mirrored
    }))
  };

  const datePart = new Date().toISOString().slice(0, 10);
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `typing-detector-history-${datePart}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(strings().toastHistoryExported);
}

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

  isAddingIgnored = true;
  dom.btnAddIgnored.disabled = true;
  dom.btnAddIgnored.textContent = strings().addingIgnored;

  let targetId = null;
  try {
    targetId = await resolveTargetInput(dom.inputIgnoreId.value);
  } finally {
    isAddingIgnored = false;
    dom.btnAddIgnored.disabled = false;
    dom.btnAddIgnored.textContent = strings().btnAddIgnored;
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
  ensureNamesForIds([targetId]);
  saveIgnoredIds([targetId, ...current], strings().toastUserIgnored);
}

async function handleAddManualSubmit(e) {
  e.preventDefault();
  if (isAddingManual) return;

  isAddingManual = true;
  dom.btnAddManual.disabled = true;
  dom.btnAddManual.textContent = strings().addingIgnored;

  let targetId = null;
  try {
    targetId = await resolveTargetInput(dom.inputManualId.value);
  } finally {
    isAddingManual = false;
    dom.btnAddManual.disabled = false;
    dom.btnAddManual.textContent = strings().btnStartManual;
  }

  if (!targetId) {
    showToast(strings().toastInvalidIgnoreInput);
    return;
  }

  if (activeManualTyping.has(targetId)) {
    showToast(strings().toastManualAlready);
    return;
  }

  const started = await startManualTypingOnTab(targetId);
  if (started) {
    dom.inputManualId.value = '';
    ensureNamesForIds([targetId]);
  }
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

async function startManualTypingOnTab(senderId) {
  const clean = String(senderId || '').replace(/@msgr$/, '').trim();
  if (!clean) return false;

  if (connection.connectedTabIds.length === 0) {
    connection = await detectConnection();
    renderStatus();
  }

  const targetTabId = connection.connectedTabIds[0];
  if (!targetTabId) {
    showToast(strings().toastNeedFacebookTab);
    return false;
  }

  try {
    const res = await chrome.tabs.sendMessage(targetTabId, {
      action: 'SET_MANUAL_TYPING',
      targetId: clean,
      active: true
    });
    if (res && res.ok) {
      activeManualTyping.add(clean);
      syncManualLauncherBadge();
      renderFeed();
      if (dom.modalManual.style.display !== 'none') renderManualModal();
      showToast(strings().toastManualStarted);
      return true;
    }
  } catch (e) {}

  showToast(strings().toastNeedFacebookTab);
  return false;
}

async function stopAllManualTyping() {
  const ids = [...activeManualTyping];
  if (ids.length === 0) return;
  await Promise.all(ids.map((id) => stopManualTypingOnTabs(id)));
  activeManualTyping.clear();
  syncManualLauncherBadge();
  renderFeed();
  if (dom.modalManual.style.display !== 'none') renderManualModal();
  showToast(strings().toastManualStopped);
}

async function toggleManualTyping(senderId) {
  const clean = String(senderId || '').replace(/@msgr$/, '').trim();
  if (!clean) return;

  if (activeManualTyping.has(clean)) {
    await stopManualTypingOnTabs(clean);
    activeManualTyping.delete(clean);
    syncManualLauncherBadge();
    renderFeed();
    if (dom.modalManual.style.display !== 'none') renderManualModal();
    showToast(strings().toastManualStopped);
    return;
  }

  await startManualTypingOnTab(clean);
}

function deleteSender(senderId) {
  const wasManualOnly = !logs.some((l) => l.senderId === senderId) && activeManualTyping.has(senderId);
  if (activeManualTyping.has(senderId)) {
    activeManualTyping.delete(senderId);
    syncManualLauncherBadge();
    stopManualTypingOnTabs(senderId);
  }
  logs = logs.filter((l) => l.senderId !== senderId);
  expanded.delete(senderId);
  if (editingNameId === senderId) {
    editingNameId = null;
    editingNameDraft = '';
  }
  if (wasManualOnly) {
    renderFeed();
    showToast(strings().toastManualStopped);
    return;
  }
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

/** Show or hide a dialog, keeping keyboard focus inside it and returning it on close. */
function setModalOpen(modal, show) {
  if (show) modalOpener = document.activeElement;
  modal.style.display = show ? 'flex' : 'none';
  for (const el of modal.parentElement.children) {
    if (!el.classList.contains('modal-overlay') && el !== dom.toast) el.inert = show;
  }
  if (!show) modalOpener?.focus();
}

function toggleConfirmModal(show) {
  setModalOpen(dom.modalConfirm, show);
  if (show) dom.btnModalCancel.focus();
}

function toggleIgnoredModal(show) {
  setModalOpen(dom.modalIgnored, show);
  if (show) {
    renderIgnoredList();
    dom.inputIgnoreId.focus();
  }
}

function toggleManualModal(show) {
  setModalOpen(dom.modalManual, show);
  if (show) {
    ensureNamesForIds([...activeManualTyping, ...(connection.openChatIds || [])]);
    renderManualModal();
    refreshStatus();
    dom.inputManualId.focus();
  }
}

function getSoundMode() {
  return SOUND_MODES.some(([mode]) => mode === settings.soundAlertMode) ? settings.soundAlertMode : 'off';
}

function syncSettingsToUi() {
  const t = strings();
  const ignoredCount = getIgnoredIds().length;
  const soundMode = getSoundMode();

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
  for (const btn of dom.soundButtons) {
    const isActive = btn.mode === soundMode;
    btn.el.classList.toggle('is-active', isActive);
    btn.el.setAttribute('aria-pressed', String(isActive));
  }
  if (dom.textMenuConsoleLog) {
    dom.textMenuConsoleLog.textContent = settings.consoleLogEnabled ? t.menuConsoleLogOn : t.menuConsoleLogOff;
  }
  if (dom.textIgnoredSummary) {
    dom.textIgnoredSummary.textContent = ignoredCount === 0
      ? t.ignoredSummaryNone
      : ignoredCount === 1
        ? t.ignoredSummaryOne
        : t.ignoredSummaryMany.replace('{n}', String(ignoredCount));
  }
  syncManualLauncherBadge();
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

  dom.btnManualLauncher.addEventListener('click', () => {
    toggleMoreMenu(false);
    toggleManualModal(true);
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

  for (const btn of dom.soundButtons) {
    btn.el.addEventListener('click', () => {
      settings = { ...settings, soundAlertMode: btn.mode };
      chrome.storage.local.set({ settings }, () => {
        syncSettingsToUi();
        if (btn.mode !== 'off') playPreviewChime();
        showToast(strings()[btn.toastKey]);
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

  dom.menuExport.addEventListener('click', () => {
    toggleMoreMenu(false);
    exportHistoryJson();
  });

  dom.menuClear.addEventListener('click', () => {
    toggleMoreMenu(false);
    dom.btnMore.focus();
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
  dom.btnManualClose.addEventListener('click', () => toggleManualModal(false));
  dom.formAddManual.addEventListener('submit', handleAddManualSubmit);
  dom.btnStopAllManual.addEventListener('click', stopAllManualTyping);
  dom.modalConfirm.addEventListener('click', (e) => {
    if (e.target === dom.modalConfirm) toggleConfirmModal(false);
  });
  dom.modalIgnored.addEventListener('click', (e) => {
    if (e.target === dom.modalIgnored) toggleIgnoredModal(false);
  });
  dom.modalManual.addEventListener('click', (e) => {
    if (e.target === dom.modalManual) toggleManualModal(false);
  });

  // Dismiss menu on outside click, close overlays with Escape
  document.addEventListener('click', (e) => {
    if (isMenuOpen && !dom.moreMenu.contains(e.target) && !dom.btnMore.contains(e.target)) {
      toggleMoreMenu(false);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (dom.modalManual.style.display !== 'none') toggleManualModal(false);
    else if (dom.modalIgnored.style.display !== 'none') toggleIgnoredModal(false);
    else if (dom.modalConfirm.style.display !== 'none') toggleConfirmModal(false);
    else if (isMenuOpen) toggleMoreMenu(false);
  });

  // Live sync when background/content scripts write new events
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;
    if (changes.names) {
      savedNames = changes.names.newValue || {};
      logs = normalizeLogs(logs);
      if (!isEditingInlineInput()) renderFeed();
      if (dom.modalIgnored.style.display !== 'none') renderIgnoredList();
      if (dom.modalManual.style.display !== 'none') renderManualModal();
    }
    if (changes.customNames) {
      customNames = changes.customNames.newValue || {};
      logs = normalizeLogs(logs);
      if (!isEditingInlineInput()) renderFeed();
      if (dom.modalIgnored.style.display !== 'none') renderIgnoredList();
      if (dom.modalManual.style.display !== 'none') renderManualModal();
    }
    if (changes.logs) {
      logs = normalizeLogs(changes.logs.newValue);
      for (const item of logs) {
        if (item.active === false && liveTypingMap.has(item.senderId)) {
          const live = liveTypingMap.get(item.senderId);
          if (!live || Math.abs((live.startedAt || 0) - item.timestamp) < 5000) {
            liveTypingMap.delete(item.senderId);
          }
        }
      }
      if (!isEditingInlineInput()) renderFeed();
    }
    if (changes.settings) {
      settings = { ...settings, ...changes.settings.newValue };
      syncSettingsToUi();
      if (!isEditingInlineInput()) renderFeed();
      if (dom.modalIgnored.style.display !== 'none') renderIgnoredList();
    }
  });
}

function initState() {
  chrome.storage.local.get(['settings', 'language', 'logs', 'names', 'customNames'], (data) => {
    if (data.settings) settings = { ...settings, ...data.settings };
    syncSettingsToUi();
    if (data.language) currentLang = data.language;
    if (data.names && typeof data.names === 'object') savedNames = data.names;
    if (data.customNames && typeof data.customNames === 'object') customNames = data.customNames;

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
  setInterval(tickLiveIndicators, TICK_MS);
  setInterval(() => {
    refreshStatus();
    if (!dom.feedContainer.contains(document.activeElement)) renderFeed();
  }, REFRESH_MS);
});
