// electron/main.js — thin packaging-only host for the Voidfront web build.
// Packaging changes nothing about simulation speed: this file only opens the
// game in a window with production-safe defaults. See electron/README.md.
//
// Security posture (Electron security guidance):
//   contextIsolation ON, sandbox ON, nodeIntegration OFF, remote OFF,
//   navigation restricted to the bundled game, no --no-sandbox shortcut,
//   renderer permission checks/requests and device permissions all denied.
'use strict';
const path = require('node:path');
const { URL, pathToFileURL } = require('node:url');
const { app, BrowserWindow, shell, session } = require('electron');

// Absolute allow-list: only the bundled game may load in app windows.
const GAME_FILE = app.isPackaged
  ? path.join(process.resourcesPath, 'modular', 'index.html')
  : path.join(__dirname, '..', 'modular', 'index.html');
const GAME_URL = pathToFileURL(GAME_FILE).href;

function isGameURL(value) {
  try {
    const url = new URL(value);
    url.hash = '';
    return url.href === GAME_URL;
  } catch {
    return false;
  }
}

function openExternalHTTPS(value) {
  let url;
  try {
    url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return;
  } catch {
    return;
  }
  // OS handlers can fail (for example, no desktop browser is installed).
  // Handle both promise rejections and synchronous failures explicitly.
  try {
    Promise.resolve(shell.openExternal(url.href)).catch(error => {
      console.warn('Could not open external HTTPS link:', error.message);
    });
  } catch (error) {
    console.warn('Could not open external HTTPS link:', error.message);
  }
}

function failStartup(error) {
  console.error('Voidfront desktop could not start:', error.message);
  app.quit();
}

function createWindow() {
  // `activate` is an EventEmitter callback on macOS, outside whenReady's
  // promise chain. Constructor/loadFile failures must be handled here too.
  try {
    const win = new BrowserWindow({
      width: 1600,
      height: 900,
      backgroundColor: '#05070d',
      autoHideMenuBar: true,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        sandbox: true,
        nodeIntegration: false,
      },
    });

    // Only this game's exact file URL (with an optional fragment) stays in-app.
    // HTTPS links use the OS browser; other files/protocols are denied outright.
    const restrictNavigation = (event, legacyURL) => {
      const url = event.url ?? legacyURL;
      if (!isGameURL(url)) {
        event.preventDefault();
        if (event.isMainFrame !== false) openExternalHTTPS(url);
      }
    };
    win.webContents.on('will-navigate', restrictNavigation);
    win.webContents.on('will-redirect', restrictNavigation);
    win.webContents.on('will-frame-navigate', event => {
      if (!event.isMainFrame && !isGameURL(event.url)) event.preventDefault();
    });
    win.webContents.setWindowOpenHandler(({ url }) => {
      openExternalHTTPS(url);
      return { action: 'deny' };
    });

    win.loadFile(GAME_FILE).catch(failStartup);
  } catch (error) {
    failStartup(error);
  }
}

app.whenReady().then(() => {
  // The renderer is a self-contained game: it never needs camera, microphone,
  // notifications, USB/HID/serial, or any other permission or device grant.
  const ses = session.defaultSession;
  ses.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));
  ses.setPermissionCheckHandler(() => false);
  if (typeof ses.setDevicePermissionHandler === 'function') ses.setDevicePermissionHandler(() => false);

  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
}).catch(failStartup);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
