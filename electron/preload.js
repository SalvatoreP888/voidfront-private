// electron/preload.js — the ONLY renderer↔main bridge.
// Exposes nothing today beyond a version tag. Save/load file access waits on
// VF-020 SaveCodec: no filesystem bridge is exposed until the save format,
// migration, and corrupt-input handling exist and are tested. Do not grow
// this surface ad hoc — every addition needs a documented IPC contract.
'use strict';
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('voidfrontDesktop', {
  packaged: true,
  hostVersion: '0.1.0',
});
