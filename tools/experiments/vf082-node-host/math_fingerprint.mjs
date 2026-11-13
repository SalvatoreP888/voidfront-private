// Research evidence only. Do not change production arithmetic to force a pass.
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';
import {launchBrowser,openAppPage} from '../../harness.mjs';
import {sourceManifest,sha256} from '../../engine_evidence.mjs';
function probe(rows){return rows.map(([x,y])=>({sin:Math.sin(x),cos:Math.cos(x),tan:Math.tan(x),atan2:Math.atan2(y,x),hypot:Math.hypot(x,y),sqrt:Math.sqrt(Math.abs(x)),pow:Math.pow(Math.abs(x)||1,.73)}));}
const out=path.resolve(process.env.VF_EVIDENCE_DIR||'_scratch/vf082/math-fingerprint');fs.mkdirSync(out,{recursive:true});
let seed=82082;const next=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed|0)/1024;};const input=Array.from({length:8192},()=>[next(),next()]);
const actual=vm.runInNewContext('('+probe.toString()+')')(input),{browser}=await launchBrowser();
try{
 const {page,errors}=await openAppPage(browser),cdp=await page.createCDPSession(),version=await cdp.send('Browser.getVersion');
 const expected=await page.evaluate(async({input,source})=>{const uri=URL.createObjectURL(new Blob(['onmessage=e=>postMessage(('+source+')(e.data))'],{type:'text/javascript'})),worker=new Worker(uri);try{return await new Promise((resolve,reject)=>{worker.onmessage=e=>resolve(e.data);worker.onerror=e=>reject(Error(e.message));worker.postMessage(input);});}finally{worker.terminate();URL.revokeObjectURL(uri);}},{input,source:probe.toString()});
 const bytes=new DataView(new ArrayBuffer(8)),bits=n=>{bytes.setFloat64(0,n);return bytes.getBigUint64(0);},ordered=n=>{const b=bits(n);return b>>63n?~b&((1n<<64n)-1n):b|(1n<<63n);};
 const functions={};for(const name of Object.keys(expected[0])){let mismatches=0,maxULP=0n;const examples=[];for(let i=0;i<input.length;i++){const a=expected[i][name],b=actual[i][name];if(Object.is(a,b))continue;mismatches++;const d=ordered(a)>ordered(b)?ordered(a)-ordered(b):ordered(b)-ordered(a);if(d>maxULP)maxULP=d;if(examples.length<4)examples.push({index:i,input:input[i],chrome:a,node:b,chromeBits:bits(a).toString(16),nodeBits:bits(b).toString(16),ulp:String(d)});}functions[name]={mismatches,maxULP:String(maxULP),examples};}
 const report={complete:true,provenance:sourceManifest(),node:{version:process.version,v8:process.versions.v8,execArgv:process.execArgv},chrome:version,inputs:input.length,functions,errors,canonicalNodeBackendAdopted:false,hardwareQualified:false,useAsOptimizationEvidence:false};
 for(const [name,value]of [['inputs',input],['chrome',expected],['node',actual],['fingerprint',report]])fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(value,null,2)+'\n');
 console.log(JSON.stringify({nodeV8:report.node.v8,chromeV8:version.jsVersion,functions:Object.fromEntries(Object.entries(functions).map(([k,v])=>[k,{mismatches:v.mismatches,maxULP:v.maxULP}]))}));
}finally{await browser.close();}
