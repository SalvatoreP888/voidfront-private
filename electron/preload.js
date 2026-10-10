// electron/preload.js — the ONLY renderer↔main bridge.
// Exposes nothing beyond a version tag. The game's existing browser save/load
// workflow needs no filesystem bridge. Do not grow this surface ad hoc — every
// addition needs a documented IPC contract.
'use strict';
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('voidfrontDesktop', {
  packaged: true,
  hostVersion: '0.1.0',
});
