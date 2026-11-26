'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const acorn=require('acorn'),baseline='2c11f73bfc8de65064ed5896644734f7b401a859',rows=[];
const integrated='4374fcd74827f9114d472c0c0ec8bb4fb7409062';
const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
for(const file of ['engine/simulation/kernel.js','modular/js/03-main.js']){
 const old=execFileSync('git',['show',baseline+':'+file],{encoding:'utf8',maxBuffer:4*1024*1024}),published=fs.readFileSync(file,'utf8'),shipped=execFileSync('git',['show',integrated+':'+file],{encoding:'utf8',maxBuffer:4*1024*1024}),current=file==='engine/simulation/kernel.js'?require('./spatial_source_contract.cjs').restoreSpatialExtraction(shipped,old):shipped;
 const begin=old.indexOf('function integrateFleetThrusters(s,velocity,facing){'),end=old.indexOf('function integrateLivingThrusters(',begin),original=old.slice(begin,end);assert(begin>0&&end>begin);
 const head=original.slice(0,original.indexOf(' const drive=cached.drive,')),line=original.slice(original.indexOf(' const drive=cached.drive,')).split('\n')[0],tail=original.slice(original.indexOf(' // A torque request may enlist many lateral jets.'));
 const helper=head.replace('function integrateFleetThrusters(','function integratePreparedFleetThrusters(')+line.split(',solve=fraction=>')[0]+';\n const force=routed.solvePriorityDrive(s,drive,fx,fy,torque,alpha*inertia*.25);\n'+tail;
 const flag="const preparedPropulsion=new URLSearchParams(location.search).get('propulsion')==='prepared-v1';\n",guard=' if(preparedPropulsion&&routedEnabled)return integratePreparedFleetThrusters(s,velocity,facing);\n';
 assert.equal(current.split(flag+helper).length,2,'Expected the exact additive flag/helper once.');assert.equal(current.split(guard).length,2,'Expected one entry guard.');
 assert.equal(current.replace(flag+helper,'').replace(guard,''),old,'Every prior byte must remain after removing only this optional integration.');
 assert.equal(published.split(helper).length,2,'Current prepared maneuver changed.');
 const maintained=published.slice(published.indexOf('function integrateFleetThrusters('),published.indexOf('function integrateLivingThrusters('));
 const selection=" if(routedEnabled&&(propulsionMode==='prepared-v1'||propulsionMode===null&&ships.length>=512))return integratePreparedFleetThrusters(s,velocity,facing);\n";
 assert.equal(maintained.replace(selection,''),original,'Current fallback force, throttle and commit arithmetic changed.');
 const tree=acorn.parse(old,{ecmaVersion:'latest',sourceType:'module'}),body=file.startsWith('engine/')?tree.body.find(n=>n.type==='ExportNamedDeclaration'&&n.declaration?.id?.name==='createKernel').declaration.body.body:null;
 rows.push({file,baselineSHA256:hash(old),candidateSHA256:hash(published),historicalIntegration:integrated,spatialExtractionIndependentlyProved:shipped!==current,historicalBytesRestored:true,currentManeuversExact:true,originalKernelStatements:body?.length??null,scope:'Whole-file historical integration and both maintained maneuver bodies.'});
}
const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf092/integration-proof';fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+'/integration-proof.json',JSON.stringify({complete:true,baseline,rows},null,2)+'\n');console.log('PASS exact additive propulsion integration in maintained kernel and local runtime; maintained force and fallback expressions match the historical integration.');
