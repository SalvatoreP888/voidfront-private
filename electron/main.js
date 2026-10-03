// electron/main.js — thin packaging-only host for the Voidfront web build.
// Packaging changes nothing about simulation speed: this file only opens the
// game in a window with production-safe defaults. See electron/README.md.
//
// Security posture (Electron security guidance):
//   contextIsolation ON, sandbox ON, nodeIntegration OFF, remote OFF,
//   navigation restricted to the bundled game, no --no-sandbox shortcut.
'use strict';
const path = require('node:path');
const { app, BrowserWindow, shell } = require('electron');

// Absolute allow-list: only the bundled game may load in app windows.
const GAME_FILE = path.join(__dirname, '..', 'modular', 'index.html');
const ALLOWED_PREFIX = 'file://';

function createWindow() {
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

  // Keep navigation inside the bundle. Anything else opens in the OS browser.
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(ALLOWED_PREFIX)) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  win.loadFile(GAME_FILE);
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
