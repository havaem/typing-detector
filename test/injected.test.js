const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'injected.js'), 'utf8');
const ME = '100000000000001';
const ALICE = '100000000000002';
const BOB = '100000000000003';

function boot(pathname) {
  const pageListeners = [];
  const posts = [];
  const rawTargets = [];
  const jids = [];

  class FakeWebSocket {
    constructor() {
      this.readyState = 1;
      this.messageListeners = [];
      FakeWebSocket.last = this;
    }
    addEventListener(type, fn) {
      if (type === 'message') this.messageListeners.push(fn);
    }
    send(packet) {
      const match = Buffer.from(packet).toString('latin1').match(/thread_key\D*(\d+)/);
      rawTargets.push(match[1]);
    }
  }
  FakeWebSocket.OPEN = 1;

  class FakeMessagePort {
    postMessage(message) {
      for (const item of Array.isArray(message) ? message : []) {
        if (item.content.name === 'sendChatStateFromComposer') jids.push(item.content.arg.chatJid);
      }
    }
    addEventListener() {}
  }

  const window = {
    location: { pathname },
    document: { cookie: `c_user=${ME}`, querySelectorAll: () => [] },
    addEventListener: (type, fn) => pageListeners.push(fn),
    postMessage: (message) => posts.push(message),
    WebSocket: FakeWebSocket,
    MessagePort: FakeMessagePort,
    console, TextEncoder, TextDecoder, ArrayBuffer, Uint8Array, Blob,
    setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}
  };
  window.window = window;
  vm.runInNewContext(source, window);
  new window.WebSocket('wss://gateway.facebook.com/ws/lightspeed');
  new window.MessagePort().postMessage({});

  return {
    posts,
    typingEvents: () => posts.filter((p) => p.type === 'TYPING_EVENT'),
    targets: () => [...new Set([...rawTargets, ...jids.map((jid) => jid.replace('@msgr', ''))])].sort(),
    fromContent: (message, eventSource = vm.runInContext('window', window)) => {
      for (const fn of pageListeners) {
        fn({ source: eventSource, data: { source: 'TYPING_DETECTOR_CONTENT', ...message } });
      }
    },
    receiveTyping: (idA, idB = idA) => {
      const payload = JSON.stringify({ step: [1, [5]].concat([[5, 'updateTypingIndicator', [19, idA], [19, idB], true]]) });
      for (const fn of FakeWebSocket.last.messageListeners) fn({ data: JSON.stringify({ payload }) });
    }
  };
}

test('auto-reply goes only to the person typing, not to the open chat', () => {
  const page = boot(`/messages/t/${BOB}`);
  page.receiveTyping(ALICE);
  assert.deepEqual(page.targets(), [ALICE]);
});

test('an unresolved sender never falls back to the open chat', () => {
  const page = boot(`/messages/t/${BOB}`);
  page.receiveTyping('7000000000000001');
  assert.deepEqual(page.targets(), ['7000000000000001']);
});

test('resolving an unrelated id does not send typing to it', () => {
  const page = boot('/');
  page.receiveTyping(ALICE);
  page.fromContent({ type: 'RESOLVED_UID', id: '7000000000000001', canonicalId: BOB });
  assert.deepEqual(page.targets(), [ALICE]);
});

test('resolving the typing sender sends typing to the canonical id', () => {
  const page = boot('/');
  page.receiveTyping('7000000000000001');
  page.fromContent({ type: 'RESOLVED_UID', id: '7000000000000001', canonicalId: ALICE });
  assert.deepEqual(page.targets(), [ALICE, '7000000000000001']);
});

test('control messages are accepted only from the page window itself', () => {
  const message = { type: 'MANUAL_TYPING_SET', id: 1, targetId: ALICE, active: true };
  const page = boot('/');
  page.fromContent(message, { foreign: true });
  assert.deepEqual(page.targets(), []);
  page.fromContent(message);
  assert.deepEqual(page.targets(), [ALICE]);
});

test('direct chats are still detected while browsing Facebook Groups', () => {
  const page = boot('/groups/123');
  page.receiveTyping(ALICE);
  assert.equal(page.typingEvents().length, 1);
  assert.deepEqual(page.targets(), [ALICE]);
});

test('repeated pulses from an unresolved id ask for resolution once', () => {
  const page = boot('/');
  for (let i = 0; i < 5; i++) page.receiveTyping('61550000000001');
  assert.equal(page.posts.filter((p) => p.type === 'RESOLVE_UID').length, 1);
});
