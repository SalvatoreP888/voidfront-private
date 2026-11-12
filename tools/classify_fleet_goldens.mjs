// Interpret immutable golden-tool JSON, which is not a "FAIL name" log line.
// Require the entire reported payload and observed fingerprint to match actual
// 905b642, as well as unchanged expected pins. Never rewrite the original proof.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

const root='_scratch/fleet-warfare',proofFile=path.resolve(root+'/inherited/inherited.json');
const proof=JSON.parse(fs.readFileSync(proofFile,'utf8'));assert(proof.complete);
const release=JSON.parse(fs.readFileSync(proof.candidateReport,'utf8'));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
function payload(file){const text=fs.readFileSync(file,'utf8'),rows=text.split('\n').flatMap(line=>{try{const row=JSON.parse(line);return row.ok===false&&Array.isArray(row.fingerprints)&&row.detail?[row]:[];}catch{return [];}});assert.equal(rows.length,1,'One complete failed golden payload required: '+file);return{row:rows[0],sha256:hash(Buffer.from(text))};}
const report={label:'Exact reported golden payload equality on candidate and actual frozen predecessor; older pins still fail',proofFile,releaseFile:proof.candidateReport,baseline:proof.baseline,originalSourceHashes:proof.candidateSourceHashes,cases:[],complete:false};
for(const [id,variant,file]of [['golden-rounds-default','default','tools/golden/rounds_cpu.json'],['golden-rounds-seekers','seekers','tools/golden/rounds_seekers.json'],['golden-rounds-ricochet','ricochet','tools/golden/rounds_ricochet.json']]){
 const c=proof.cases.find(c=>c.id===id);assert(c);assert.equal(c.candidateCode,1);assert.equal(c.baselineCode,1);
 assert.equal(c.testSHA256,release.sourceHashes['tools/golden_rounds.mjs']);
 const a=payload(c.candidateLog),b=payload(c.baselineLog);assert.deepEqual(a.row,b.row,'Observed golden payload changed: '+id);
 const row=a.row;assert.equal(row.variant,variant);assert.equal(row.fingerprints.length,1);assert.equal(row.fingerprints[0],hash(Buffer.from(JSON.stringify(canonical(row.detail)))));
 assert(row.problems.length>0&&row.problems.every(p=>/^run \d+: [a-f0-9]{64} != expected [a-f0-9]{64}$/.test(p)),'Do not classify a coverage or runtime failure as a simple inherited pin mismatch.');
 const pin=fs.readFileSync(file),frozen=execFileSync('git',['show',proof.baseline+':'+file]);assert.deepEqual(pin,frozen,'Do not repin a historical expectation.');
 const expected=JSON.parse(pin.toString().trim().split('\n').at(-1));assert.equal(row.expected,expected.fingerprint);assert.notEqual(row.fingerprints[0],row.expected);
 report.cases.push({id,variant,pin:file,pinSHA256:hash(pin),expected:row.expected,observed:row.fingerprints[0],payload:row,candidateLog:c.candidateLog,baselineLog:c.baselineLog,candidateLogSHA256:a.sha256,baselineLogSHA256:b.sha256,assertionSHA256:c.testSHA256,identical:true});
 console.log('INHERITED EXACT GOLDEN '+id+' '+row.fingerprints[0]);
}
report.provenInheritedIds=report.cases.map(c=>c.id);report.complete=true;report.classifierSHA256=hash(fs.readFileSync(new URL(import.meta.url)));
fs.writeFileSync(root+'/inherited/golden-failure-evidence.json',JSON.stringify(report,null,2)+'\n');
