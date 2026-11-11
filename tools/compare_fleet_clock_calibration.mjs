// Check that changing viewing/mission time leaves every reported combat field
// unchanged under the same fixed ticks. Wall cost and derived mission time differ.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
const beforeFile=process.argv[2],afterFile=process.argv[3];assert(beforeFile&&afterFile,'Supply the two complete paid calibration reports.');
const before=JSON.parse(fs.readFileSync(beforeFile)),after=JSON.parse(fs.readFileSync(afterFile));
for(const r of [before,after]){assert(r.complete);assert.equal(r.trials.length,904);assert.equal(r.audit.length,226);}
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
assert.deepEqual(canonical(before.audit),canonical(after.audit));assert.deepEqual(canonical(before.tuning),canonical(after.tuning));
const key=r=>[r.faction,r.type,r.seed,r.mirror].join(':'),strip=r=>{const {wallMs,missionElapsed,...physics}=r;return canonical(physics);},old=new Map(before.trials.map(r=>[key(r),r]));assert.equal(old.size,904);
assert.equal(new Set(after.trials.map(key)).size,904);assert(after.trials.every(r=>old.has(key(r))));
const differences=after.trials.filter(r=>JSON.stringify(strip(r))!==JSON.stringify(strip(old.get(key(r))))).map(key);
const report={label:'All reported physical calibration fields; wall cost and derived mission time excluded',before:path.resolve(beforeFile),after:path.resolve(afterFile),beforeSource:before.sourceHash,afterSource:after.sourceHash,cases:904,differences,exact:!differences.length};
fs.writeFileSync(path.join(path.dirname(afterFile),'clock-parity.json'),JSON.stringify(report,null,2)+'\n');assert.deepEqual(differences,[]);console.log('PASS all 904 reported combat outcomes and physical fields match across naval clock rebasing');
