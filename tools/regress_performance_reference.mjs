// Verify the versioned optimization oracle without running a browser or changing
// an assertion, golden, crop, actor count, or simulation input.
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {deriveReference, referenceBlocks, referenceFixtureVersion} from './performance_reference.mjs';

const baseline='905b6428ceda46454863c5248bd9f7496f490353';
const oldBytes=execFileSync('git',['show',baseline+':tools/performance_reference.mjs']);
const original=await import('data:text/javascript;base64,'+oldBytes.toString('base64'));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const report={version:referenceFixtureVersion,baseline,originalHelperSHA256:hash(oldBytes),baselineCases:[],candidateCases:[],checks:[]};
for(const key of Object.keys(referenceBlocks)){
 const old=execFileSync('git',['show',baseline+':modular/'+key]);
 const before=original.deriveReference(key,old),after=deriveReference(key,old);
 assert.deepEqual(after,before,'The frozen oracle must remain byte-identical: '+key);
 report.baselineCases.push({key,derivedSHA256:hash(after),identical:true});
 const current=fs.readFileSync('modular/'+key),reference=deriveReference(key,current);
 assert.notDeepEqual(reference,current,'An oracle must really reverse the optimizations: '+key);
 new vm.Script(reference.toString('utf8'),{filename:'reference/'+key});
 report.candidateCases.push({key,sourceSHA256:hash(current),derivedSHA256:hash(reference)});
}
const main=fs.readFileSync('modular/js/03-main.js','utf8'),reference=deriveReference('js/03-main.js',Buffer.from(main)).toString();
assert(!reference.includes('componentWeaponIndexCache'));
assert(!reference.includes('escalationDistanceCache'));
assert(!reference.includes('if(pose.x===s.x&&pose.y===s.y&&pose.angle===s.angle)'));
assert(reference.includes('function componentWeaponIndices(s){const parts=s.model.blueprint.parts,indices=[];'));
assert(reference.includes('internalBlast:fleetFailureBlast'));
assert(reference.includes('fleetWarfareEnabled?FleetBalance.magazine(b.type):WeaponFeel.magazine(b.type,enduranceEnabled)'));
assert(reference.includes('fleetWarfareEnabled?updateFleetMount(s,i,state,out,target,bp):updateLivingMount(s,i,state,out,target,bp)'));
const needle=referenceBlocks['js/03-main.js'][0].optimized;
assert.equal(main.split(needle).length,2);
assert.throws(()=>deriveReference('js/03-main.js',Buffer.from(main.replace(needle,''))),/Expected 1 optimized reference block/);
assert.throws(()=>deriveReference('js/03-main.js',Buffer.from(needle+'\n'+main)),/Expected 1 optimized reference block/);
report.baselineDerivedIdentical=true;
report.checks=['Frozen reference outputs remain byte-identical for every module','Current reversals construct and compile for every module','Mount and distance caches are actually removed','Expansion dispatch, ammunition policy and internal-blast rules remain','Missing and duplicate optimized blocks still reject'];
for(const name of report.checks)console.log('PASS '+name);
if(process.env.VF_EVIDENCE_DIR){fs.mkdirSync(process.env.VF_EVIDENCE_DIR,{recursive:true});fs.writeFileSync(process.env.VF_EVIDENCE_DIR+'/reference-contract.json',JSON.stringify(report,null,2)+'\n');}
