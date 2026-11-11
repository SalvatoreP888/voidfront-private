// Summarize paid trials without converting censored timeouts into victories.
import fs from 'node:fs';
import path from 'node:path';
const directory=process.argv[2]||'_scratch/fleet-warfare/calibration-final';
const input=JSON.parse(fs.readFileSync(path.join(directory,'calibration.json'),'utf8'));
const band=type=>['fighter','bomber'].includes(type)?[5,15]:['frigate','destroyer'].includes(type)?[15,45]:[45,120];
const median=a=>{const v=a.toSorted((a,b)=>a-b);return v.length?v[Math.floor(v.length/2)]:null;};
const finished=t=>t.loss!==null&&t.firstDischarge!==null;
const within=t=>finished(t)&&t.elapsed>=band(t.type)[0]&&t.elapsed<=band(t.type)[1];
const classes=[...new Set(input.audit.map(r=>r.type))].map(type=>{
 const rows=input.trials.filter(t=>t.type===type),done=rows.filter(finished);
 return{type,band:band(type),trials:rows.length,finished:done.length,inBand:rows.filter(within).length,timeouts:rows.filter(t=>t.result==='timeout').length,noDischarge:rows.filter(t=>t.firstDischarge===null).length,medianFinishedSeconds:median(done.map(t=>t.elapsed)),maxFinishedSeconds:done.length?Math.max(...done.map(t=>t.elapsed)):null};
});
const designs=input.audit.map(r=>{
 const rows=input.trials.filter(t=>t.faction===r.faction&&t.type===r.type),done=rows.filter(finished);
 return{faction:r.faction,type:r.type,name:r.name,band:band(r.type),trials:rows.length,finished:done.length,inBand:rows.filter(within).length,timeouts:rows.filter(t=>t.result==='timeout').length,noDischarge:rows.filter(t=>t.firstDischarge===null).length,minFinishedSeconds:done.length?Math.min(...done.map(t=>t.elapsed)):null,maxFinishedSeconds:done.length?Math.max(...done.map(t=>t.elapsed)):null,shots:rows.map(t=>t.ships.map(s=>s.shots)),failures:rows.filter(t=>!t.invariants?.finite).length};
});
const report={label:input.label,complete:input.complete===true,sourceHash:input.sourceHash,clock:input.clock||null,expectedTrials:input.expectedTrials,trials:input.trials.length,seeds:input.seeds,limit:input.limit,classes,designs,auditFindings:input.findings??input.audit.filter(r=>!r.valid||r.isolated.length||!r.sameSilhouette||!r.inputUnchanged),nonfiniteTrials:input.trials.filter(t=>!t.invariants?.finite).length,allTargetBandsMet:input.complete===true&&input.trials.every(within)};
fs.writeFileSync(path.join(directory,'summary.json'),JSON.stringify(report,null,2)+'\n');
const seconds=n=>n===null?'—':n.toFixed(2),lines=['# Fleet Warfare paid calibration','',`${report.trials}/${report.expectedTrials} trials; complete: ${report.complete}. Seeds: ${input.seeds.join(', ')}. Limit: ${input.limit} model seconds.`, '',`Canonical engine SHA-256: \`${input.sourceHash}\`. Full dependency hashes and tuning are in calibration.json.`, '', ...(input.clock?[`Model seconds equal wall seconds at cinematic ${input.clock.cinematicSpeed}×. Mission time is ${input.clock.missionSecondsPerModelSecond} times longer.`, '']:[]),'Times start at the first real discharge. Disabled and hull-loss endpoints are recorded separately in the raw trials. Timeouts are censored findings. A target-band miss remains a miss regardless of role.', '', '| Class | Target seconds | Finished / trials | In band | Timeouts | Median finished |', '| --- | --- | --- | --- | --- | --- |', ...classes.map(r=>`| ${r.type} | ${r.band.join('–')} | ${r.finished} / ${r.trials} | ${r.inBand} | ${r.timeouts} | ${seconds(r.medianFinishedSeconds)} |`), '', `Layout findings: ${report.auditFindings.length}. Nonfinite trials: ${report.nonfiniteTrials}. All target bands met: ${report.allTargetBandsMet}.`, '', '## Designs requiring review', '', '| Faction / class | Finished / trials | In band | Timeouts | Finished range (seconds) |', '| --- | --- | --- | --- | --- |', ...designs.filter(r=>r.trials&&r.inBand!==r.trials).map(r=>`| ${r.faction} / ${r.type} | ${r.finished} / ${r.trials} | ${r.inBand} | ${r.timeouts} | ${seconds(r.minFinishedSeconds)}–${seconds(r.maxFinishedSeconds)} |`), ''];
fs.writeFileSync(path.join(directory,'summary.md'),lines.join('\n'));
console.log(JSON.stringify({complete:report.complete,trials:report.trials,expected:report.expectedTrials,classes,layoutFindings:report.auditFindings.length,nonfinite:report.nonfiniteTrials},null,2));
