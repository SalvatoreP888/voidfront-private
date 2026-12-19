'use strict';
const assert = require('node:assert/strict');
const V = require('../modular/js/45-cinematic-engine.js');
V.configure({enabled: false, reducedFlash: true, reducedMotion: true, clean: true});
assert.deepEqual(V.configure(), {enabled: false, reducedFlash: true, reducedMotion: true, clean: true});
V.configure({enabled: true, reducedFlash: false, reducedMotion: false, clean: false});
assert.deepEqual(V.configure(), {enabled: true, reducedFlash: false, reducedMotion: false, clean: false});
console.log('PASS cinematic engine configure reports clean mode');
