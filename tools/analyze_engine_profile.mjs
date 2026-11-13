// Resolve CPU samples from the offline Blob worker back to maintained sources.
// Uses Node's source-map consumer; never guesses offsets from function names.
import fs from 'node:fs';
import path from 'node:path';
import {SourceMap} from 'node:module';
import {sha256} from './engine_evidence.mjs';
const directory=process.argv[2]||'_scratch/fleet-warfare/engine-milestone';
const report=JSON.parse(fs.readFileSync(path.join(directory,process.argv[3]||'milestone.json'),'utf8'));
const profile=JSON.parse(fs.readFileSync(path.join(directory,'worker.cpuprofile'),'utf8'));
const catalogue=JSON.parse(fs.readFileSync('engine/worker/dependencies.json','utf8'));
for(const file of ['engine/worker/dependencies.json','modular/js/53-simulation-worker.js'])if(sha256(fs.readFileSync(file,'utf8').replace(/\r\n?/g,'\n'))!==report.provenance.source[file])throw Error('Worker assembly no longer matches the profile: '+file);
let line=2; // source() prefixes exactly "globalThis.window=globalThis;\n".
const modules=catalogue.map(relative=>{
 const file=path.join('modular',relative),source=fs.readFileSync(file,'utf8'),hash=sha256(source.replace(/\r\n?/g,'\n'));
 if(hash!==report.provenance.source[file])throw Error('Profile source no longer matches: '+file);
 const row={file,sha256:hash,startLine:line,endLine:line+(source.match(/\n/g)||[]).length};
 line=row.endLine+2;return row;
});
const generated='modular/js/60-engine.js',mapFile=generated+'.map',map=new SourceMap(JSON.parse(fs.readFileSync(mapFile,'utf8')));
const nodes=new Map(profile.nodes.map(node=>[node.id,node])),samples=new Map();
let totalUs=0;
for(let i=0;i<profile.samples.length;i++){
 const id=profile.samples[i],duration=profile.timeDeltas[i];totalUs+=duration;samples.set(id,(samples.get(id)||0)+duration);
}
const rows=[...samples].map(([id,selfUs])=>{
 const frame=nodes.get(id).callFrame,workerLine=frame.lineNumber+1;
 const module=frame.url.startsWith('blob:')?modules.find(row=>workerLine>=row.startLine&&workerLine<=row.endLine):null;
 let source=module?.file??frame.url,sourceLine=module?workerLine-module.startLine+1:workerLine;
 if(module?.file===generated){const original=map.findEntry(sourceLine-1,frame.columnNumber);if(original.originalSource){source=path.relative(process.cwd(),path.resolve(path.dirname(mapFile),original.originalSource));sourceLine=original.originalLine+1;}}
 return{name:frame.functionName||'(anonymous)',selfMs:selfUs/1000,selfPercent:selfUs/totalUs*100,source,line:sourceLine,workerLine};
}).sort((a,b)=>b.selfMs-a.selfMs);
const output={label:'Instrumented CPU self-time, including GC/idle; not unprofiled speedup or hardware qualification',commit:report.provenance.commit,workerBundle:generated,modules,totalMs:totalUs/1000,rows};
fs.writeFileSync(path.join(directory,'resolved-profile.json'),JSON.stringify(output,null,2)+'\n');
for(const row of rows.slice(0,20))console.log(row.selfPercent.toFixed(1)+'% '+row.name+' — '+row.source+':'+row.line);
