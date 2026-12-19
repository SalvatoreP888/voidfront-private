'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');
const { test } = require('node:test');

const hostDir = path.resolve(__dirname, '../electron');
const testResources = path.resolve(hostDir, '../_scratch/electron-policy-resources');
const mainSource = fs.readFileSync(path.join(hostDir, 'main.js'), 'utf8');

async function boot({ packaged = false, rejectExternal = false, throwExternal = false, rejectLoad = false, rejectReady = false,
  platform = 'linux', constructorFailureAt = 0, loadFailureAt = 0 } = {}) {
  const windows = [], external = [], warnings = [], appHandlers = new Map();
  let quitCount = 0, windowAttempts = 0, loadAttempts = 0;
  class BrowserWindow {
    constructor(options) {
      if (++windowAttempts === constructorFailureAt) throw new Error('window failed synchronously');
      this.options = options;
      this.handlers = new Map();
      this.webContents = {
        on: (name, handler) => this.handlers.set(name, handler),
        setWindowOpenHandler: handler => { this.openHandler = handler; },
      };
      windows.push(this);
    }
    loadFile(file) {
      this.loadedFile = file;
      if (++loadAttempts === loadFailureAt) throw new Error('load failed synchronously');
      return rejectLoad ? Promise.reject(new Error('load failed')) : Promise.resolve();
    }
    static getAllWindows() { return windows; }
  }
  const electron = {
    app: {
      isPackaged: packaged,
      whenReady: () => rejectReady ? Promise.reject(new Error('ready failed')) : Promise.resolve(),
      on: (name, handler) => appHandlers.set(name, handler),
      quit: () => { quitCount++; },
    },
    BrowserWindow,
    shell: { openExternal: url => {
      external.push(url);
      if (throwExternal) throw new Error('external failed synchronously');
      return rejectExternal ? Promise.reject(new Error('external failed')) : Promise.resolve();
    } },
    session: { defaultSession: {
      requestHandler: null, checkHandler: null, deviceHandler: null,
      setPermissionRequestHandler(handler) { this.requestHandler = handler; },
      setPermissionCheckHandler(handler) { this.checkHandler = handler; },
      setDevicePermissionHandler(handler) { this.deviceHandler = handler; },
    } },
  };
  vm.runInNewContext(mainSource, {
    require: name => name === 'electron' ? electron : name.startsWith('.') ? require(path.join(hostDir, name)) : require(name),
    __dirname: hostDir,
    process: { platform, resourcesPath: testResources },
    console: { warn: (...args) => warnings.push(args), error: (...args) => warnings.push(args) },
  }, { filename: path.join(hostDir, 'main.js') });
  await new Promise(resolve => setImmediate(resolve));
  return { window: windows[0], windows, external, warnings, appHandlers, session: electron.session.defaultSession, quitCount: () => quitCount };
}

function navigate(window, url, eventName = 'will-navigate') {
  let blocked = false;
  const event = { url, isMainFrame: true, preventDefault() { blocked = true; } };
  assert.equal(typeof window.handlers.get(eventName), 'function');
  window.handlers.get(eventName)(event, url);
  return blocked;
}

test('desktop host keeps isolated sandboxed renderer defaults', async () => {
  const { window } = await boot();
  assert.equal(window.options.webPreferences.contextIsolation, true);
  assert.equal(window.options.webPreferences.sandbox, true);
  assert.equal(window.options.webPreferences.nodeIntegration, false);
  assert.equal(window.options.webPreferences.preload, path.join(hostDir, 'preload.js'));
});

test('only exact development game URL and its fragments may navigate', async () => {
  const { window, external } = await boot();
  const gameURL = pathToFileURL(path.resolve(hostDir, '../modular/index.html')).href;
  assert.equal(window.loadedFile, path.resolve(hostDir, '../modular/index.html'));
  assert.equal(navigate(window, gameURL), false);
  assert.equal(navigate(window, gameURL + '#help'), false);
  for (const url of [gameURL + '?other=1', 'file:///etc/passwd', gameURL + '.other', 'file://remote-host/share/game.html', 'file:///tmp/index.html', 'javascript:alert(1)', 'data:text/html,bad', 'voidfront://action', 'about:blank', 'http://example.com', 'malformed', 'https://user:secret@example.com/']) {
    assert.equal(navigate(window, url), true, url);
  }
  assert.deepEqual(external, []);
});

test('packaged host opens only bundled extraResource entrypoint', async () => {
  const { window, external } = await boot({ packaged: true });
  const gameFile = path.join(testResources, 'modular', 'index.html');
  assert.equal(window.loadedFile, gameFile);
  assert.equal(navigate(window, pathToFileURL(gameFile).href + '#setup'), false);
  assert.equal(navigate(window, pathToFileURL(path.resolve(hostDir, '../modular/index.html')).href), true);
  assert.deepEqual(external, []);
});

test('redirects and new windows deny local/custom destinations; HTTPS goes to system browser', async () => {
  const { window, external } = await boot();
  const gameURL = pathToFileURL(window.loadedFile).href;
  assert.equal(navigate(window, gameURL, 'will-redirect'), false);
  assert.equal(navigate(window, 'file:///etc/passwd', 'will-redirect'), true);
  assert.equal(navigate(window, 'https://example.com/docs#desktop'), true);
  assert.deepEqual(external, ['https://example.com/docs#desktop']);
  for (const url of [gameURL, 'file:///etc/passwd', 'mailto:owner@example.com', 'http://example.com', 'javascript:alert(1)', 'data:text/html,bad', 'custom://handler']) {
    assert.equal(window.openHandler({ url }).action, 'deny');
  }
  assert.deepEqual(external, ['https://example.com/docs#desktop']);
  assert.equal(window.openHandler({ url: 'https://example.com/other' }).action, 'deny');
  assert.deepEqual(external, ['https://example.com/docs#desktop', 'https://example.com/other']);
});

test('OS external-open rejection is handled without unhandled promise rejection', async () => {
  const { window, warnings } = await boot({ rejectExternal: true });
  assert.equal(navigate(window, 'https://example.com/'), true);
  window.openHandler({ url: 'https://example.com/other' });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(warnings.length, 2);
});

test('subframes cannot navigate outside the game or open the OS browser via a redirect', async () => {
  const { window, external } = await boot();
  for (const name of ['will-frame-navigate', 'will-redirect']) {
    for (const url of ['file:///etc/passwd', 'https://example.com/iframe', 'custom://handler']) {
      let blocked = false;
      window.handlers.get(name)({ url, isMainFrame: false, preventDefault() { blocked = true; } }, url);
      assert.equal(blocked, true, name + ': ' + url);
    }
  }
  assert.deepEqual(external, []);
});

test('synchronous OS external-open failure is handled', async () => {
  const { window, warnings } = await boot({ throwExternal: true });
  assert.equal(navigate(window, 'https://example.com/'), true);
  assert.equal(window.openHandler({ url: 'https://example.com/other' }).action, 'deny');
  assert.equal(warnings.length, 2);
});

test('window load failure and application startup failure are handled', async () => {
  const load = await boot({ rejectLoad: true });
  assert.equal(load.warnings.length, 1);
  assert.equal(load.quitCount(), 1);
  const ready = await boot({ rejectReady: true });
  assert.equal(ready.warnings.length, 1);
  assert.equal(ready.windows.length, 0);
  assert.equal(ready.quitCount(), 1);
});

test('initial synchronous window and load failures are handled exactly once', async () => {
  for (const options of [{constructorFailureAt:1}, {loadFailureAt:1}]) {
    const host = await boot(options);
    assert.equal(host.warnings.length, 1);
    assert.equal(host.quitCount(), 1);
  }
});

test('macOS window recreation handles synchronous failures after the last window closes', async () => {
  for (const options of [{constructorFailureAt:2}, {loadFailureAt:2}]) {
    const host = await boot({platform:'darwin', ...options});
    host.windows.length = 0;
    host.appHandlers.get('window-all-closed')();
    assert.equal(host.quitCount(), 0);
    assert.doesNotThrow(() => host.appHandlers.get('activate')());
    assert.equal(host.warnings.length, 1);
    assert.equal(host.quitCount(), 1);
  }
});

test('desktop host denies every renderer permission and device request', async () => {
  const { session } = await boot();
  assert.equal(typeof session.requestHandler, 'function');
  assert.equal(typeof session.checkHandler, 'function');
  assert.equal(typeof session.deviceHandler, 'function');
  let granted = null;
  session.requestHandler({}, 'media', value => { granted = value; });
  assert.equal(granted, false);
  assert.equal(session.checkHandler({}, 'notifications'), false);
  assert.equal(session.deviceHandler({}, 'usb'), false);
});

test('macOS can recreate a healthy window while other platforms quit after closing', async () => {
  const mac = await boot({platform:'darwin'});
  mac.windows.length = 0;
  mac.appHandlers.get('window-all-closed')();
  mac.appHandlers.get('activate')();
  assert.equal(mac.windows.length, 1);
  assert.equal(mac.quitCount(), 0);
  const linux = await boot();
  linux.appHandlers.get('window-all-closed')();
  assert.equal(linux.quitCount(), 1);
});
