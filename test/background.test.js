const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'background.js'), 'utf8');
const RAW_ID = '61550000000001';

function createArea() {
  const data = {};
  return {
    get: async (keys) => Object.fromEntries([].concat(keys).filter((k) => k in data).map((k) => [k, data[k]])),
    set: async (patch) => { Object.assign(data, patch); }
  };
}

function createBrowser(html) {
  const storage = { local: createArea(), session: createArea() };
  const browser = { fetches: 0, now: 1e12 };
  /** Each call is a fresh service worker sharing the same browser storage. */
  browser.startWorker = () => {
    let onMessage;
    const context = {
      console: { warn() {} }, setTimeout, clearTimeout,
      Date: class extends Date { static now() { return browser.now; } },
      fetch: async () => {
        browser.fetches++;
        return { url: '', text: async () => html };
      },
      chrome: {
        storage,
        action: { setBadgeText() {}, setBadgeBackgroundColor() {} },
        runtime: { onMessage: { addListener: (fn) => { onMessage = fn; } }, onInstalled: { addListener() {} } }
      }
    };
    vm.runInNewContext(source, context);
    return (message) => new Promise((resolve) => onMessage(message, {}, resolve));
  };
  return browser;
}

test('a failed UID lookup is not retried until the backoff ends, even after a worker restart', async () => {
  const browser = createBrowser('<html></html>');
  const message = { action: 'RESOLVE_UID', id: RAW_ID };

  let send = browser.startWorker();
  assert.equal((await send(message)).canonicalId, RAW_ID);
  await send(message);
  send = browser.startWorker();
  await send(message);
  assert.equal(browser.fetches, 1);

  browser.now += 15 * 60 * 1000;
  await send(message);
  assert.equal(browser.fetches, 2);
});

test('a successful UID lookup returns the canonical id', async () => {
  const send = createBrowser('"entity_id":"100000000000002"').startWorker();
  assert.equal((await send({ action: 'RESOLVE_UID', id: RAW_ID })).canonicalId, '100000000000002');
});
