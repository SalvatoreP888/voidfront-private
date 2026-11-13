import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
import {browserRuntimeIdentity,sourceManifest} from './engine_evidence.mjs';
import {launchBrowser} from './harness.mjs';
const sample={product:'Chrome/1.2.3.4',revision:'revision',jsVersion:'5.6.7',protocolVersion:'1.3'},state={detached:0};
const fake=(send,detach=async()=>{state.detached++;})=>({target:()=>({createCDPSession:async()=>({send,detach})})});
assert.equal((await browserRuntimeIdentity(fake(async method=>{assert.equal(method,'Browser.getVersion');return sample;}))).jsVersion,sample.jsVersion);assert.equal(state.detached,1);
await assert.rejects(browserRuntimeIdentity(fake(async()=>{throw Error('read failed');})),/read failed/);assert.equal(state.detached,2);
for(const key of Object.keys(sample))await assert.rejects(browserRuntimeIdentity(fake(async()=>({...sample,[key]:''}))),new RegExp('Missing browser runtime identity: '+key));
await assert.rejects(browserRuntimeIdentity(fake(async()=>sample,async()=>{throw Error('detach failed');})),/detach failed/);
await assert.rejects(browserRuntimeIdentity(fake(async()=>{throw Error('original failure');},async()=>{throw Error('cleanup failure');})),/original failure/);
let created=0;await assert.rejects(browserRuntimeIdentity({target:()=>({createCDPSession:async()=>{created++;throw Error('create failed');}})}),/create failed/);assert.equal(created,1);
const {browser}=await launchBrowser();let actual;
try{actual=await browserRuntimeIdentity(browser);assert.equal(actual.engine,'chromium-v8');assert(actual.product.includes('Chrome'));assert.match(actual.jsVersion,/^\d+\./);assert.equal(actual.controller.v8,process.versions.v8);}finally{await browser.close();}
const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf082/runtime-identity';fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'runtime-identity.json'),JSON.stringify({complete:true,provenance:sourceManifest(),actual,missingFieldsReject:true,sessionDisposalExact:true,primaryErrorsPreserved:true},null,2)+'\n');
console.log('PASS actual Chromium V8 identity, controller/runtime separation, required fields and session/error cleanup.');
