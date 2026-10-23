/* Ordered Float64 CPU steering kernel; all caches are disposable. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFPerformanceCore=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 // BEGIN GENERATED STEERING WASM
 // Source SHA-256: c478ae55594451a3a20980754d8d8e1be570614694f08b553e981dc160bc7e8e; AssemblyScript 0.28.20; fastMath disabled.
 const STEERING_WASM=new Uint8Array([0,97,115,109,1,0,0,0,1,72,6,96,6,127,124,124,124,124,127,1,127,96,8,127,127,127,127,127,127,124,127,0,96,2,124,124,1,124,96,14,127,127,127,127,124,127,127,127,127,127,124,124,124,127,0,96,14,127,127,127,127,127,127,127,127,124,124,124,127,127,127,0,96,6,127,127,127,124,124,127,1,127,2,12,1,2,118,102,5,104,121,112,111,116,0,2,3,7,6,1,0,3,0,4,5,5,3,1,0,0,7,42,4,9,110,101,105,103,104,98,111,114,115,0,3,8,99,111,110,116,97,99,116,115,0,5,6,109,111,116,105,111,110,0,4,6,109,101,109,111,114,121,2,0,10,160,37,6,229,2,1,4,127,3,64,32,5,32,8,74,4,64,32,4,32,8,65,12,108,106,34,9,65,128,128,128,128,120,54,2,0,32,9,65,127,54,2,4,32,9,65,127,54,2,8,32,8,65,1,106,33,8,12,1,11,11,65,0,33,8,3,64,32,2,32,8,74,4,64,32,0,32,1,32,8,65,2,116,106,40,2,0,65,7,116,106,34,9,43,3,56,68,0,0,0,0,0,0,0,0,97,4,127,65,1,5,32,9,65,64,107,43,3,0,68,0,0,0,0,0,0,0,0,98,11,4,127,65,0,5,32,7,4,127,32,9,43,3,32,68,0,0,0,0,0,0,52,64,99,5,65,1,11,11,4,64,32,5,65,1,107,32,9,43,3,0,32,6,163,156,252,2,32,9,43,3,8,32,6,163,156,252,2,65,14,116,106,34,10,32,10,65,16,118,115,65,187,190,246,34,108,34,9,32,9,65,16,118,115,65,187,190,246,34,108,34,9,32,9,65,16,118,115,113,33,9,3,64,32,4,32,9,65,12,108,106,40,2,0,34,11,32,10,71,32,11,65,128,128,128,128,120,71,113,4,64,32,9,65,1,106,32,5,65,1,107,113,33,9,12,1,11,11,32,4,32,9,65,12,108,106,34,9,40,2,8,33,11,32,3,32,8,65,2,116,106,65,127,54,2,0,32,11,65,0,72,4,64,32,9,32,10,54,2,0,32,9,32,8,54,2,4,5,32,3,32,11,65,2,116,106,32,8,54,2,0,11,32,9,32,8,54,2,8,11,32,8,65,1,106,33,8,12,1,11,11,11,146,9,2,28,124,6,127,32,0,43,3,0,33,31,32,0,43,3,8,33,9,32,0,43,3,32,33,30,32,0,43,3,72,33,26,32,0,43,3,80,33,25,32,0,43,3,88,33,24,32,0,43,3,96,33,23,32,0,43,3,112,252,3,33,36,32,0,43,3,120,252,2,33,38,3,64,32,37,65,4,72,4,127,32,1,153,32,2,153,160,68,241,104,227,136,181,248,228,62,100,5,65,0,11,4,64,2,64,32,26,32,31,101,32,25,32,31,102,113,32,9,32,24,102,113,32,9,32,23,101,113,32,26,32,31,32,1,160,34,29,101,113,32,25,32,29,102,113,32,24,32,9,32,2,160,34,28,101,113,32,23,32,28,102,113,69,4,64,65,0,15,11,65,0,33,34,68,0,0,0,0,0,0,240,127,33,7,68,0,0,0,0,0,0,240,127,33,8,68,0,0,0,0,0,0,240,127,33,6,32,38,4,64,32,31,32,29,160,68,0,0,0,0,0,0,224,63,162,34,10,32,29,32,31,161,32,28,32,9,161,16,0,68,0,0,0,0,0,0,224,63,162,32,30,160,68,0,0,0,0,0,0,0,64,160,34,11,161,34,18,68,0,0,0,0,0,128,118,64,163,156,33,22,32,10,32,11,160,34,17,68,0,0,0,0,0,128,118,64,163,156,33,16,32,9,32,28,160,68,0,0,0,0,0,0,224,63,162,34,10,32,11,161,34,15,68,0,0,0,0,0,128,118,64,163,156,33,21,32,10,32,11,160,34,14,68,0,0,0,0,0,128,118,64,163,156,33,13,65,0,33,39,3,64,32,38,32,39,74,4,64,32,5,32,36,32,39,65,2,116,106,40,2,0,65,6,116,106,34,35,43,3,0,34,11,32,35,43,3,16,34,12,160,32,18,102,32,11,32,12,161,32,17,101,113,32,35,43,3,8,34,32,32,12,160,32,15,102,113,32,32,32,12,161,32,14,101,113,4,127,32,35,43,3,24,32,16,101,5,65,0,11,4,127,32,35,43,3,32,32,22,102,5,65,0,11,4,127,32,35,43,3,40,32,13,101,5,65,0,11,4,127,32,35,43,3,48,32,21,102,5,65,0,11,4,64,32,21,32,35,43,3,40,165,68,0,0,0,0,0,0,208,64,162,32,22,32,35,43,3,24,165,160,33,10,32,35,43,3,56,33,33,32,29,32,31,161,34,20,32,20,162,32,28,32,9,161,34,19,32,19,162,160,33,27,2,124,68,0,0,0,0,0,0,0,0,32,31,32,11,161,34,11,32,11,162,32,9,32,32,161,34,32,32,32,162,160,32,12,32,30,160,68,51,51,51,51,51,51,227,63,160,34,12,32,12,162,161,34,12,68,252,169,241,210,77,98,80,191,99,13,0,26,68,0,0,0,0,0,0,240,127,32,27,68,155,43,161,134,155,132,6,61,99,13,0,26,68,0,0,0,0,0,0,240,127,32,11,32,20,162,32,32,32,19,162,160,34,11,68,0,0,0,0,0,0,0,0,102,13,0,26,68,0,0,0,0,0,0,240,127,32,11,32,11,162,32,27,32,12,162,161,34,12,68,0,0,0,0,0,0,0,0,99,13,0,26,32,11,154,32,12,159,161,32,27,163,34,11,68,0,0,0,0,0,0,0,0,165,68,0,0,0,0,0,0,240,127,32,11,68,0,0,0,0,0,0,240,63,101,32,11,68,72,175,188,154,242,215,122,190,102,113,27,11,34,11,32,7,99,4,127,65,1,5,32,7,32,11,97,32,11,68,0,0,0,0,0,0,240,127,99,113,4,127,32,8,32,10,97,32,6,32,33,100,113,32,8,32,10,100,114,5,65,0,11,11,4,64,32,11,33,7,32,10,33,8,32,35,33,34,32,33,33,6,11,11,32,39,65,1,106,33,39,12,1,11,11,11,32,34,69,4,64,32,31,32,1,160,33,31,32,9,32,2,160,33,9,12,1,11,32,31,32,1,32,7,68,45,67,28,235,226,54,10,191,160,68,0,0,0,0,0,0,0,0,165,34,6,162,160,34,31,32,34,43,3,0,161,34,7,32,9,32,2,32,6,162,160,34,9,32,34,43,3,8,161,34,8,16,0,34,10,68,72,175,188,154,242,215,122,62,99,4,64,65,0,15,11,32,7,32,10,163,33,7,32,8,32,10,163,33,8,32,34,43,3,16,32,30,160,68,205,204,204,204,204,204,236,63,160,34,11,32,10,100,4,64,32,34,43,3,0,32,7,32,11,162,160,33,31,32,34,43,3,8,32,8,32,11,162,160,33,9,11,32,1,68,0,0,0,0,0,0,240,63,32,6,161,34,6,162,34,1,32,7,162,32,2,32,6,162,34,2,32,8,162,160,34,6,68,0,0,0,0,0,0,0,0,99,4,64,32,2,32,6,32,8,162,161,33,2,32,1,32,6,32,7,162,161,33,1,11,32,37,65,1,106,33,37,12,2,11,11,11,32,0,32,30,68,0,0,0,0,0,0,240,63,160,34,1,32,3,32,30,161,68,0,0,0,0,0,0,240,191,160,32,31,164,165,57,3,0,32,0,32,1,32,4,32,30,161,68,0,0,0,0,0,0,240,191,160,32,9,164,165,57,3,8,65,1,11,208,8,2,23,124,5,127,32,0,32,3,65,7,116,106,34,38,43,3,0,33,27,32,38,43,3,8,33,26,32,38,43,3,16,33,25,32,38,43,3,24,33,24,32,38,43,3,32,33,23,32,38,43,3,72,33,32,32,38,43,3,80,33,22,32,38,43,3,88,33,21,3,64,32,2,32,41,74,4,64,32,0,32,1,32,41,65,2,116,106,40,2,0,34,38,65,7,116,106,33,39,2,64,32,3,32,38,70,4,127,65,1,5,32,39,43,3,96,68,0,0,0,0,0,0,0,0,97,11,4,127,65,1,5,32,39,43,3,104,68,0,0,0,0,0,0,0,0,98,11,13,0,32,23,32,39,43,3,32,34,20,160,34,16,32,4,160,34,19,68,0,0,0,0,0,128,102,64,160,68,0,0,0,0,0,0,110,64,68,0,0,0,0,0,0,0,0,32,5,27,165,68,0,0,0,0,0,0,240,63,160,34,15,32,26,32,39,43,3,8,161,34,35,153,34,18,99,32,27,32,39,43,3,0,161,34,34,153,34,17,32,15,100,114,13,0,32,34,32,34,162,32,35,32,35,162,160,34,33,32,15,32,15,162,100,13,0,65,1,32,40,32,16,68,0,0,0,0,0,0,54,64,160,34,16,68,0,0,0,0,0,0,240,63,160,34,15,32,18,102,65,0,65,0,32,15,32,17,102,32,40,65,1,32,8,27,27,27,4,127,32,34,32,35,16,0,32,16,99,5,65,0,11,27,33,40,32,39,43,3,112,68,0,0,0,0,0,0,0,0,100,13,0,32,33,32,19,32,19,162,99,4,64,32,19,68,154,153,153,153,153,153,185,63,32,33,159,34,15,32,15,68,0,0,0,0,0,0,0,0,97,27,34,16,161,32,19,163,33,15,32,36,32,34,32,16,163,32,15,162,160,33,36,32,14,32,35,32,16,163,32,15,162,160,33,14,11,32,33,32,19,68,0,0,0,0,0,128,102,64,160,34,15,32,15,162,99,4,64,32,25,32,39,43,3,16,161,34,16,32,16,162,32,24,32,39,43,3,24,161,34,17,32,17,162,160,34,15,68,0,0,0,0,0,0,240,63,100,4,64,32,34,32,16,32,34,32,16,162,32,35,32,17,162,160,154,32,15,163,68,102,102,102,102,102,102,2,64,164,68,0,0,0,0,0,0,0,0,165,34,16,162,160,34,18,32,18,162,32,35,32,17,32,16,162,160,34,17,32,17,162,160,34,15,32,19,32,19,162,99,32,16,68,123,20,174,71,225,122,180,63,100,113,4,64,68,0,0,0,0,0,0,240,63,68,0,0,0,0,0,0,240,63,32,15,159,34,15,32,15,68,0,0,0,0,0,0,0,0,97,27,34,16,32,19,163,68,0,0,0,0,0,0,240,63,164,161,68,51,51,51,51,51,51,227,63,68,205,204,204,204,204,204,220,63,32,6,27,162,33,15,32,36,32,18,32,16,163,32,11,154,32,12,163,32,16,68,0,0,0,0,0,0,240,63,100,34,38,27,32,15,162,160,33,36,32,14,32,17,32,16,163,32,10,32,12,163,32,38,27,32,15,162,160,33,14,11,11,11,32,20,68,0,0,0,0,0,0,52,64,102,33,38,32,7,65,0,32,6,27,4,127,32,39,43,3,88,32,21,98,5,65,0,11,32,38,113,4,127,32,33,32,20,68,0,0,0,0,0,64,101,64,160,34,15,32,15,162,99,5,65,0,11,4,64,68,0,0,0,0,0,0,240,63,68,0,0,0,0,0,0,240,63,32,33,159,34,15,32,15,68,0,0,0,0,0,0,0,0,97,27,34,16,32,20,161,68,0,0,0,0,0,64,101,64,163,68,0,0,0,0,0,0,240,63,164,161,68,154,153,153,153,153,153,225,63,162,68,102,102,102,102,102,102,214,63,68,0,0,0,0,0,0,240,63,32,9,27,162,33,15,32,36,32,34,32,16,163,32,15,162,160,33,36,32,14,32,35,32,16,163,32,15,162,160,33,14,11,32,37,65,20,72,32,33,68,0,0,0,0,0,32,236,64,99,65,0,32,32,68,0,0,0,0,0,0,0,0,98,65,0,32,5,27,4,127,32,39,43,3,72,32,32,97,5,65,0,11,4,127,32,39,43,3,80,32,22,97,5,65,0,11,27,113,4,64,32,31,32,39,43,3,40,160,33,31,32,30,32,39,43,3,48,160,33,30,32,29,32,39,43,3,56,160,33,29,32,28,32,39,65,64,107,43,3,0,160,33,28,32,37,65,1,106,33,37,11,11,32,41,65,1,106,33,41,12,1,11,11,32,13,32,36,57,3,0,32,13,32,14,57,3,8,32,13,32,31,57,3,16,32,13,32,30,57,3,24,32,13,32,29,57,3,32,32,13,32,28,57,3,40,32,13,32,37,183,57,3,48,32,13,68,0,0,0,0,0,0,240,63,68,0,0,0,0,0,0,0,0,32,40,27,57,3,56,11,16,0,32,0,32,1,32,2,32,3,32,4,32,5,16,2,11,165,12,2,8,127,5,124,32,12,69,4,64,65,0,33,12,3,64,32,12,65,24,72,4,64,32,11,32,12,65,3,116,106,68,0,0,0,0,0,0,0,0,57,3,0,32,12,65,1,106,33,12,12,1,11,11,32,11,68,0,0,0,0,0,0,240,191,57,3,168,1,32,11,68,0,0,0,0,0,0,240,191,57,3,176,1,32,11,68,0,0,0,0,0,0,240,63,57,3,120,32,0,32,1,32,2,32,3,32,5,32,7,68,0,0,0,0,0,128,107,64,65,0,16,1,32,0,32,1,32,2,32,4,32,6,32,7,68,0,0,0,0,0,0,80,64,65,1,16,1,3,64,32,7,32,15,74,4,64,32,5,32,15,65,12,108,106,40,2,4,33,14,65,0,33,12,3,64,32,14,65,0,78,4,64,32,12,65,1,106,33,12,32,3,32,14,65,2,116,106,40,2,0,33,14,12,1,11,11,32,12,32,16,32,12,32,16,74,27,33,16,32,15,65,1,106,33,15,12,1,11,11,32,11,32,11,43,3,128,1,32,16,183,165,57,3,128,1,65,0,33,16,65,0,33,15,3,64,32,7,32,15,74,4,64,32,6,32,15,65,12,108,106,40,2,4,33,14,65,0,33,12,3,64,32,14,65,0,78,4,64,32,12,65,1,106,33,12,32,4,32,14,65,2,116,106,40,2,0,33,14,12,1,11,11,32,12,32,16,32,12,32,16,74,27,33,16,32,15,65,1,106,33,15,12,1,11,11,32,11,32,11,43,3,136,1,32,16,183,165,57,3,136,1,32,11,68,0,0,0,0,0,0,240,63,57,3,96,11,3,64,32,11,43,3,16,252,2,34,12,32,2,78,4,64,32,11,43,3,8,252,2,65,1,106,34,12,65,3,70,32,11,43,3,0,68,0,0,0,0,0,0,0,0,97,114,4,64,32,11,68,0,0,0,0,0,0,240,63,57,3,88,15,11,32,11,68,0,0,0,0,0,0,0,0,57,3,0,32,11,32,12,183,57,3,8,32,11,68,0,0,0,0,0,0,0,0,57,3,16,32,11,68,0,0,0,0,0,0,240,63,57,3,120,32,0,32,1,32,2,32,3,32,5,32,7,68,0,0,0,0,0,128,107,64,65,0,16,1,32,0,32,1,32,2,32,4,32,6,32,7,68,0,0,0,0,0,0,80,64,65,1,16,1,65,0,33,16,65,0,33,15,3,64,32,7,32,15,74,4,64,32,5,32,15,65,12,108,106,40,2,4,33,14,65,0,33,12,3,64,32,14,65,0,78,4,64,32,12,65,1,106,33,12,32,3,32,14,65,2,116,106,40,2,0,33,14,12,1,11,11,32,12,32,16,32,12,32,16,74,27,33,16,32,15,65,1,106,33,15,12,1,11,11,32,11,32,11,43,3,128,1,32,16,183,165,57,3,128,1,65,0,33,16,65,0,33,15,3,64,32,7,32,15,74,4,64,32,6,32,15,65,12,108,106,40,2,4,33,14,65,0,33,12,3,64,32,14,65,0,78,4,64,32,12,65,1,106,33,12,32,4,32,14,65,2,116,106,40,2,0,33,14,12,1,11,11,32,12,32,16,32,12,32,16,74,27,33,16,32,15,65,1,106,33,15,12,1,11,11,32,11,32,11,43,3,136,1,32,16,183,165,57,3,136,1,32,11,32,11,43,3,96,68,0,0,0,0,0,0,240,63,160,57,3,96,12,1,11,32,0,32,1,32,12,65,2,116,106,40,2,0,34,19,65,7,116,106,34,14,43,3,56,68,0,0,0,0,0,0,0,0,97,4,127,65,1,5,32,14,65,64,107,43,3,0,68,0,0,0,0,0,0,0,0,98,11,4,64,32,11,32,12,65,1,106,183,57,3,16,32,11,68,0,0,0,0,0,0,240,63,57,3,120,12,1,11,68,0,0,0,0,0,0,80,64,68,0,0,0,0,0,128,107,64,32,14,43,3,32,34,25,68,0,0,0,0,0,0,52,64,99,34,17,27,33,22,32,11,43,3,120,68,0,0,0,0,0,0,0,0,98,4,64,32,14,43,3,8,33,23,32,11,32,14,43,3,0,34,24,32,25,68,0,0,0,0,0,0,52,64,32,10,32,17,27,160,68,0,0,0,0,0,0,16,64,160,34,25,161,32,22,163,156,34,26,57,3,24,32,11,32,23,32,25,161,32,22,163,156,57,3,32,32,11,68,0,0,0,0,0,0,0,192,57,3,40,32,11,32,26,57,3,48,32,11,32,24,32,25,160,32,22,163,156,57,3,56,32,11,65,64,107,32,23,32,25,160,32,22,163,156,57,3,0,32,11,68,0,0,0,0,0,0,0,0,57,3,120,32,11,68,0,0,0,0,0,0,0,0,57,3,160,1,11,32,11,43,3,24,252,2,33,15,32,11,43,3,40,252,2,33,14,32,11,43,3,32,252,2,34,16,32,11,65,64,107,43,3,0,252,2,74,4,64,32,11,65,176,1,65,168,1,32,17,27,106,32,11,43,3,160,1,57,3,0,32,11,32,12,65,1,106,183,57,3,16,32,11,68,0,0,0,0,0,0,240,63,57,3,120,12,1,11,32,14,65,126,70,4,64,32,6,32,5,32,17,27,33,20,32,7,65,1,107,32,16,65,14,116,32,15,106,34,18,32,18,65,16,118,115,65,187,190,246,34,108,34,12,32,12,65,16,118,115,65,187,190,246,34,108,34,12,32,12,65,16,118,115,113,33,14,3,64,2,64,32,20,32,14,65,12,108,106,34,12,40,2,0,34,21,32,18,70,4,64,32,12,40,2,4,33,12,12,1,11,65,127,33,12,32,21,65,128,128,128,128,120,70,13,0,32,14,65,1,106,32,7,65,1,107,113,33,14,12,1,11,11,32,12,33,14,11,32,4,32,3,32,17,27,33,12,3,64,32,14,65,0,78,4,64,32,14,65,2,116,34,14,32,1,106,40,2,0,33,18,32,11,32,12,32,14,106,40,2,0,34,14,183,57,3,40,32,11,32,11,43,3,112,68,0,0,0,0,0,0,240,63,160,57,3,112,32,11,65,152,1,65,144,1,32,17,27,106,34,20,32,20,43,3,0,68,0,0,0,0,0,0,240,63,160,57,3,0,32,11,32,11,43,3,160,1,68,0,0,0,0,0,0,240,63,160,57,3,160,1,32,0,32,19,32,18,32,8,32,9,32,13,16,6,34,20,65,2,70,4,64,32,11,32,19,183,57,3,72,32,11,32,18,183,57,3,80,15,11,32,20,65,1,70,4,64,32,11,32,11,43,3,0,68,0,0,0,0,0,0,240,63,160,57,3,0,32,11,32,11,43,3,104,68,0,0,0,0,0,0,240,63,160,57,3,104,11,12,1,11,11,32,11,32,15,65,1,106,34,12,32,11,43,3,56,252,2,74,4,127,32,16,65,1,106,33,16,32,11,43,3,48,252,2,5,32,12,11,183,57,3,24,32,11,32,16,183,57,3,32,32,11,68,0,0,0,0,0,0,0,192,57,3,40,12,0,11,0,11,152,4,2,9,124,1,127,32,0,32,2,65,7,116,106,33,15,32,1,32,2,70,4,127,65,1,5,32,15,43,3,56,68,0,0,0,0,0,0,0,0,97,11,4,127,65,1,5,32,15,65,64,107,43,3,0,68,0,0,0,0,0,0,0,0,98,11,4,64,65,0,15,11,32,0,32,1,65,7,116,106,34,0,43,3,40,32,15,43,3,40,102,34,1,32,15,43,3,32,34,6,68,0,0,0,0,0,0,52,64,102,34,2,114,32,1,32,2,113,32,0,43,3,32,34,7,68,0,0,0,0,0,0,52,64,99,27,4,64,65,0,15,11,32,15,43,3,0,32,0,43,3,0,34,10,161,34,11,32,11,162,32,15,43,3,8,32,0,43,3,8,34,12,161,34,13,32,13,162,160,34,8,32,7,32,6,160,68,51,51,51,51,51,51,243,63,160,34,6,32,6,162,102,4,64,65,0,15,11,32,8,159,34,7,68,72,175,188,154,242,215,122,62,102,69,4,64,65,2,15,11,32,0,43,3,48,34,14,32,15,43,3,48,34,8,160,33,9,32,8,68,0,0,0,0,0,0,0,0,100,32,14,68,0,0,0,0,0,0,0,0,100,113,69,4,64,65,2,15,11,32,0,32,11,32,7,163,34,11,154,32,6,32,7,161,68,133,235,81,184,30,133,239,63,162,34,6,162,32,14,162,32,9,163,32,13,32,7,163,34,13,154,32,6,162,32,14,162,32,9,163,32,3,32,4,32,5,16,2,69,4,64,65,2,15,11,32,15,32,11,32,6,162,32,8,162,32,9,163,32,13,32,6,162,32,8,162,32,9,163,32,3,32,4,32,5,16,2,69,4,64,32,0,32,10,57,3,0,32,0,32,12,57,3,8,65,2,15,11,32,15,43,3,16,34,3,32,0,43,3,16,34,4,161,32,11,162,32,15,43,3,24,34,6,32,0,43,3,24,34,7,161,32,13,162,160,34,10,68,0,0,0,0,0,0,0,0,99,4,64,32,4,32,10,154,32,9,163,34,9,32,14,162,34,10,32,11,162,161,33,4,32,7,32,10,32,13,162,161,33,7,32,3,32,9,32,8,162,34,8,32,11,162,160,33,3,32,6,32,8,32,13,162,160,33,6,11,32,0,32,4,57,3,16,32,0,32,7,57,3,24,32,15,32,3,57,3,16,32,15,32,6,57,3,24,65,1,11]);
 // END GENERATED STEERING WASM
 let compiled=null;
 class SteeringKernel{
  constructor(systemOf,options={}){this.systemOf=systemOf;this.disabled=!!options.disabled;this.clear();}
  clear(){
   this.active=false;this.grid=null;this.actors=new WeakMap();this.groups=new WeakMap();this.buckets=new WeakMap();this.used=[];this.nextGroup=1;this.frame=0;this.capacity=0;this.count=0;
   this.counters={calls:0,candidates:0,jsCalls:0,invalidations:0,packed:0,appended:0,rebuilds:0};this.ready=false;this.reason='';this.instance=null;this.memory=null;this.records=this.indices=this.output=null;this._memoryViews=null;
   try{
    if(this.disabled||typeof WebAssembly==='undefined')throw Error('WebAssembly unavailable or disabled');
    if(!compiled)compiled=new WebAssembly.Module(STEERING_WASM);
    this.instance=new WebAssembly.Instance(compiled,{vf:{hypot:Math.hypot},env:{abort(){throw Error('Steering kernel rejected its input');}}});
    this.memory=this.instance.exports.memory;this.ready=true;
   }catch(error){this.reason=String(error.message||error);}
  }
  // Cached WASM-memory views. A view is rebuilt whenever the backing buffer
  // identity changes (memory.grow detaches the old one) or the requested base or
  // length differs, so the packed bytes are exactly what a fresh view would read
  // or write; only the per-call TypedArray allocation is removed.
  memoryView(Ctor,base,length,slot){
   const buffer=this.memory.buffer,cache=this._memoryViews||(this._memoryViews=new Map());let entry=cache.get(slot);
   if(!entry||entry.buffer!==buffer||entry.base!==base||entry.length!==length){const value=new Ctor(buffer,base,length);cache.set(slot,entry={buffer,base,length,value});}
   return entry.value;
  }
  reserve(count){
   if(count<=this.capacity)return;const retained=this.active?this.records.slice(0,this.count*16):null;this.capacity=Math.max(512,2**Math.ceil(Math.log2(count)));
   this.recordBase=65600;this.indexBase=this.recordBase+this.capacity*128;
   const bytes=this.indexBase+this.capacity*4,pages=Math.ceil(bytes/65536);
   const current=this.memory.buffer.byteLength/65536;if(pages>current)this.memory.grow(pages-current);
   this.records=new Float64Array(this.memory.buffer,this.recordBase,this.capacity*16);
   this.indices=new Uint32Array(this.memory.buffer,this.indexBase,this.capacity);
   this.output=new Float64Array(this.memory.buffer,65536,8);
   if(retained)this.records.set(retained);
  }
  groupTag(group){if(!group)return 0;let tag=this.groups.get(group);if(tag===undefined){tag=this.nextGroup++;this.groups.set(group,tag);}return tag;}
  write(q,index){
   const a=this.records,k=index*16;
   a[k]=q.x;a[k+1]=q.y;a[k+2]=q.vx;a[k+3]=q.vy;a[k+4]=q.r;
   a[k+5]=q.px;a[k+6]=q.py;a[k+7]=q.pvx;a[k+8]=q.pvy;a[k+9]=this.groupTag(q.group);a[k+10]=this.systemOf(q);a[k+11]=q.team;
   a[k+12]=q.alive?1:0;a[k+13]=q.transit?1:0;a[k+14]=q.warp;
  }
  begin(grid){
   // Actor/group/bucket keys are weak. Reused typed ordinals and records never
   // hold actors, never enter saves, and reset releases peak-size allocations.
   this.used.length=0;
   this.active=false;this.grid=grid;this.build=grid.builds;this.insert=grid.inserts;this.frame++;
   let count=0;for(const bucket of grid.active)count+=bucket.length;
   if(!this.ready||count<512)return;
   try{
    this.reserve(count);this.count=0;
    // Sparse neighborhoods never use the native loop. Pack actors on their
    // first dense query, then observe only those records already in use.
    this.active=true;
   }catch(error){this.reason=String(error.message||error);this.counters.invalidations++;}
  }
  observe(q){
   if(!this.active||!this.count)return;const slot=this.actors.get(q);if(slot?.frame!==this.frame)return;
   try{this.write(q,slot.index);}catch(error){this.reason=String(error.message||error);this.active=false;this.counters.invalidations++;}
  }
  end(){this.active=false;this.grid=null;}
  ordinal(q){
   let slot=this.actors.get(q);if(slot?.frame===this.frame)return slot.index;
   // Births append to the live grid during movement. Register them lazily,
   // after their caller has finished setting launch velocity/group/system.
   this.reserve(this.count+1);if(!slot){slot={frame:0,index:0};this.actors.set(q,slot);}
   slot.frame=this.frame;slot.index=this.count++;this.write(q,slot.index);this.counters.packed++;this.counters.appended++;return slot.index;
  }
  prepare(s,buckets,countHint){
   if(!this.active){this.counters.jsCalls++;return -1;}
   if(this.grid.builds!==this.build){const grid=this.grid;this.counters.rebuilds++;this.begin(grid);if(!this.active){this.counters.jsCalls++;return -1;}}
   let count=countHint;if(count===undefined){count=0;for(const bucket of buckets)count+=bucket.length;}
   // Tiny neighborhoods run the unchanged JS loop; this is a cost threshold,
   // not a cap. A large neighborhood always includes every ordered candidate.
   if(count<48){this.counters.jsCalls++;return -1;}
   try{
    // An unseen owner and every candidate can acquire a new ordinal. Reserve
    // the complete query first: growing later moves the index packet and
    // would discard buckets that this query has already copied.
    this.reserve(this.count+count+1);
    const owner=this.ordinal(s);this.write(s,owner);let at=0;
    for(const bucket of buckets){
     let row=this.buckets.get(bucket);
     if(!row||row.frame!==this.frame||row.view.length!==bucket.length){
      if(!row){row={frame:0,indices:new Uint32Array(0),view:null};this.buckets.set(bucket,row);}
      if(row.indices.length<bucket.length||row.indices.length>Math.max(64,bucket.length*4))row.indices=new Uint32Array(Math.max(32,2**Math.ceil(Math.log2(bucket.length))));
      for(let i=0;i<bucket.length;i++)row.indices[i]=this.ordinal(bucket[i]);
      if(row.frame!==this.frame)this.used.push(row);row.frame=this.frame;row.view=row.indices.subarray(0,bucket.length);
     }
     this.indices.set(row.view,at);at+=row.view.length;
    }
    this.queryCount=count;return owner;
   }catch(error){this.reason=String(error.message||error);this.counters.invalidations++;this.active=false;return -1;}
  }
  calculate(s,buckets,pad,small,fighter,tactical,goalX,goalY,goalDistance,countHint){
   const owner=this.prepare(s,buckets,countHint);if(owner<0)return null;
   this.instance.exports.neighbors(this.recordBase,this.indexBase,this.queryCount,owner,pad,small,fighter,!!s.battle,tactical,s.factionKey==='imperium',goalX,goalY,goalDistance,65536);
   this.counters.calls++;this.counters.candidates+=this.queryCount;return this.output;
  }
  stats(){return{...this.counters,ready:this.ready,active:this.active,reason:this.reason,capacity:this.capacity,packedActors:this.count,memoryBytes:this.memory?.buffer.byteLength||0,rows:this.used.length};}
 }
 class ContactKernel extends SteeringKernel{
  constructor(regionOf){super(()=>0);this.regionOf=regionOf;}
  clear(){super.clear();this.objects=[];this.snapshot=null;this.local=null;this.fighterKeys=null;this.fighterBucketKeys=new WeakMap();this.staticWords=0;this.staticPacket=null;this.staticIndex=new WeakMap();this.staticRevision=-1;this.localCapacity=0;this.stageRegions=new WeakMap();Object.assign(this.counters,{contacts:0,hostPairs:0,stages:0,stageFallbacks:0,gridBuilds:0});}
  reserve(count,localCount=0){
   const capacity=Math.max(512,2**Math.ceil(Math.log2(Math.max(1,count)))),locals=Math.max(32,2**Math.ceil(Math.log2(Math.max(1,localCount))));
   if(capacity<=this.capacity&&locals<=this.localCapacity&&this.staticWords===(this.staticPacket?.length||0))return;
   this.capacity=Math.max(this.capacity,capacity);this.localCapacity=Math.max(this.localCapacity,locals);this.staticWords=this.staticPacket?.length||0;this.hashCapacity=this.capacity*4;
   this.recordBase=65792;this.indexBase=this.recordBase+this.capacity*128;this.nextN=this.indexBase+this.capacity*4;this.nextS=this.nextN+this.capacity*4;
   this.gridN=this.nextS+this.capacity*4;this.gridS=this.gridN+this.hashCapacity*12;this.staticBase=this.gridS+this.hashCapacity*12;this.localBase=this.staticBase+this.staticWords*8;
   const pages=Math.ceil((this.localBase+this.localCapacity*4)/65536),current=this.memory.buffer.byteLength/65536;if(pages>current)this.memory.grow(pages-current);
   this.records=new Float64Array(this.memory.buffer,this.recordBase,this.capacity*16);this.indices=new Uint32Array(this.memory.buffer,this.indexBase,this.capacity);this.output=new Float64Array(this.memory.buffer,65536,24);this.snapshot=new Float64Array(this.capacity*4);this.local=new Uint32Array(this.memory.buffer,this.localBase,this.localCapacity);
  }
  prepareStatics(statics,revision){
   if(this.staticRevision===revision)return;this.staticIndex=new WeakMap();const values=[];
   for(const q of statics){if(q.alive===false||this.staticIndex.has(q))continue;const index=values.length/8;this.staticIndex.set(q,index);values.push(q.x,q.y,q.r,Math.floor((q.x-q.r)/360),Math.floor((q.x+q.r)/360),Math.floor((q.y-q.r)/360),Math.floor((q.y+q.r)/360),index);}
   this.staticPacket=new Float64Array(values);this.staticRevision=revision;
  }
  write(q,index){
   const a=this.records,k=index*16,r=this.stageRegions.get(q);a[k]=q.x;a[k+1]=q.y;a[k+2]=q.vx;a[k+3]=q.vy;a[k+4]=q.r;a[k+5]=q.id;a[k+6]=1/(q.d.mass*(.25+.75*q.structure));a[k+7]=q.alive?1:0;a[k+8]=q.transit?1:0;
   a[k+9]=r.x0;a[k+10]=r.x1;a[k+11]=r.y0;a[k+12]=r.y1;a[k+13]=r.empty?1:0;
  }
  ordinal(q){const index=super.ordinal(q);this.objects[index]=q;return index;}
  prepareAll(ships,W,H,maxR,statics,revision){
   if(!(W>0&&H>0&&W<1e6&&H<1e6&&maxR>=0&&maxR<10000))return false;
   // The bound clause re-tested q.x/q.y finiteness the outer clause had already
   // proved for the same untouched operands; only q.r needs its own test there.
   for(const q of ships){const x=q.x,y=q.y;if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(q.vx)||!Number.isFinite(q.vy)||typeof q.alive!=='boolean'||q.alive&&!q.transit&&(!Number.isFinite(q.r)||x<0||x>W||y<0||y>H||q.r<0||q.r>=10000))return false;}
   this.prepareStatics(statics,revision);this.stageRegions=new WeakMap();let localCount=0;
   for(const q of ships)if(!this.stageRegions.has(q)){const region=this.regionOf(q);this.stageRegions.set(q,region);localCount+=region.statics.length;}
   this.reserve(ships.length,localCount);this.memoryView(Float64Array,this.staticBase,this.staticWords,'static').set(this.staticPacket);this.stageLength=ships.length;
   let at=0;for(let i=0;i<ships.length;i++){const q=ships[i],fresh=this.actors.get(q)?.frame!==this.frame,index=this.ordinal(q);this.indices[i]=index;if(fresh){const r=this.stageRegions.get(q),k=index*16;this.records[k+14]=this.localBase+at*4;this.records[k+15]=r.statics.length;for(const circle of r.statics)this.local[at++]=this.staticIndex.get(circle);}}
   for(let i=0;i<this.count;i++){const q=this.objects[i],k=i*4;this.snapshot[k]=q.x;this.snapshot[k+1]=q.y;this.snapshot[k+2]=q.vx;this.snapshot[k+3]=q.vy;}return true;
  }
  publishGrids(sg,fighter,ships){
   const out=this.output,table=this.memoryView(Int32Array,this.gridS,this.hashCapacity*3,'grid'),next=this.memoryView(Int32Array,this.nextS,this.capacity,'next');
   if(!this.fighterKeys||this.fighterKeys.length<this.stageLength)this.fighterKeys=new Int32Array(this.capacity);
   for(let slot=0;slot<this.hashCapacity;slot++)for(let entry=table[slot*3+1];entry>=0;entry=next[entry])this.fighterKeys[entry]=table[slot*3];
   for(const bucket of fighter.active)bucket.length=0;fighter.active.length=0;
   for(let entry=0;entry<this.stageLength;entry++){const q=this.objects[this.indices[entry]];if(!q.alive||q.transit||!(q.r<20))continue;
    const key=this.fighterKeys[entry];let bucket=fighter.cells.get(key);if(!bucket){bucket=[];fighter.cells.set(key,bucket);}if(!bucket.length){fighter.active.push(bucket);this.fighterBucketKeys.set(bucket,key);}bucket.push(q);
   }
   if(fighter.cells.size>Math.max(256,fighter.active.length*4)){const live=new Map();for(const bucket of fighter.active)live.set(this.fighterBucketKeys.get(bucket),bucket);fighter.cells=live;}
   fighter.builds+=out[12];fighter.maxOccupancy=Math.max(fighter.maxOccupancy,out[17]);fighter.totalCandidates+=out[19];if(out[22]>=0)fighter.lastCandidates=out[22];
   sg.build(ships);
   sg.builds+=out[12]-1+(out[0]>0?1:0);sg.maxOccupancy=Math.max(sg.maxOccupancy,out[16]);sg.totalCandidates+=out[18];if(out[21]>=0)sg.lastCandidates=out[21];
  }
  restore(){for(let i=0;i<this.count;i++){const q=this.objects[i],k=i*4;q.x=this.snapshot[k];q.y=this.snapshot[k+1];q.vx=this.snapshot[k+2];q.vy=this.snapshot[k+3];}}
  solve(W,H,maxR,resume){
   try{
    this.instance.exports.contacts(this.recordBase,this.indexBase,this.stageLength,this.nextN,this.nextS,this.gridN,this.gridS,this.hashCapacity,W,H,maxR,65536,resume,this.staticBase);
    // Publish only successful calls. An unsuccessful stage restores the entry
    // snapshot and replays all original JS passes, including prior host pairs.
    for(let i=0;i<this.count;i++){const q=this.objects[i],k=i*16;q.x=this.records[k];q.y=this.records[k+1];q.vx=this.records[k+2];q.vy=this.records[k+3];}
    this.counters.calls++;return this.output;
   }catch(error){this.active=false;this.ready=false;this.reason=String(error.message||error);this.counters.invalidations++;return null;}
  }
  end(){super.end();this.objects.length=0;this.stageRegions=new WeakMap();}
 }
 return{SteeringKernel,ContactKernel};
});
