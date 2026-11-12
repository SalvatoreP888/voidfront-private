// Package actual recordings for viewing only after all timed measurements end.
// Resample video cadence without changing timestamps or playback duration.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

const root='_scratch/fleet-warfare',output=path.resolve(process.env.VF_ARTIFACT_DIR||'/workspace/artifacts');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
for(const name of ['presented-final','presented-late','stability-2048']){
 const report=read(root+'/'+name+'/benchmark.json');
 assert(!report.failure&&report.cases.every(c=>c.complete));
 if(name==='stability-2048')assert(report.cases.length===2&&report.cases.every(c=>c.wallSeconds>=900));
}
const footage=read(root+'/footage/footage.json');
assert.deepEqual(footage.cases.map(c=>c.name),['before','after']);
assert(footage.cases.every(c=>c.errors.length===0&&c.final.finite&&c.final.tick>c.initial.tick));
assert.equal(footage.cases[1].sourceHash,hash('modular/js/03-main.js'));
assert.equal(footage.cases[0].initial.requestedSpeed,1);
assert.equal(footage.cases[0].initial.clock.modelRate,1);
assert.equal(footage.cases[1].initial.requestedSpeed,30);
assert.equal(footage.cases[1].initial.clock.modelRate,1);
fs.mkdirSync(output,{recursive:true});
const before=path.resolve(root+'/footage/before.webm'),after=path.resolve(root+'/footage/after.webm');
function probe(file){
 const result=JSON.parse(execFileSync('ffprobe',['-v','error','-show_format','-show_streams','-of','json',file],{encoding:'utf8'}));
 const duration=Number(result.format.duration);
 if(Number.isFinite(duration)&&duration>0)return{...result,observedDurationSeconds:duration,durationMethod:'ffprobe format duration'};
 // MediaRecorder streams do not contain a finalized WebM duration header.
 // Demux packet timestamps rather than assuming the requested capture length.
 const {packets}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','packet=pts_time,duration_time','-of','json',file],{encoding:'utf8',maxBuffer:8*1024*1024}));
 const times=packets.filter(p=>Number.isFinite(Number(p.pts_time))),start=Math.min(...times.map(p=>Number(p.pts_time))),end=Math.max(...times.map(p=>Number(p.pts_time)+(Number(p.duration_time)||0)));
 assert(times.length&&Number.isFinite(end-start)&&end>start,'Recording must have finite packet timing.');
 return{...result,observedDurationSeconds:end-start,durationMethod:'Packet end minus initial packet timestamp; streaming WebM has no format duration',packetTiming:{start,end,packets:times.length}};
}
const commands=[];
function encode(args){commands.push(['ffmpeg',...args]);execFileSync('ffmpeg',args,{stdio:['ignore','ignore','pipe']});}
const common=['-y','-hide_banner','-loglevel','error'];
const codec=['-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p','-threads','2','-c:a','aac','-b:a','160k','-movflags','+faststart'];
const preview=path.join(output,'Voidfront_Fleet_Warfare_Preview.mp4'),comparison=path.join(output,'Voidfront_Fleet_Warfare_Before_After.mp4');
encode([...common,'-i',after,'-vf','fps=30',...codec,preview]);
const font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';assert(fs.existsSync(font));
const panel=(input,title,label)=>`[${input}:v]fps=30,scale=800:450,setsar=1,pad=800:520:0:60:color=0x080d12,drawtext=fontfile=${font}:text='${title}':fontcolor=white:fontsize=23:x=20:y=18[${label}]`;
const filter=[panel(0,'Clean Combat | 1x','before'),panel(1,'Fleet Warfare | 30x','after'),`[before][after]hstack=inputs=2,drawtext=fontfile=${font}:text='First contact - seed 54054 - different rosters - actual wall time - expansion audio':fontcolor=0xb9c4ce:fontsize=14:x=20:y=502[comparison]`].join(';');
encode([...common,'-i',before,'-i',after,'-filter_complex',filter,'-map','[comparison]','-map','1:a?',...codec,'-shortest',comparison]);
const raw=[before,after].map(file=>({file:path.basename(file),sha256:hash(file),probe:probe(file)}));
const duration=raw[1].probe.observedDurationSeconds,stillTime=Math.min(40,Math.max(0,duration-2));
const still=path.join(output,'Voidfront_Fleet_Warfare_Preview.png');
encode([...common,'-i',after,'-ss',String(stillTime),'-frames:v','1','-update','1',still]);
const media=[preview,comparison].map(file=>({file:path.basename(file),bytes:fs.statSync(file).size,sha256:hash(file),probe:probe(file)}));
assert(Math.abs(Number(media[0].probe.format.duration)-duration)<1,'Preview duration must preserve actual recorded time.');
assert(Math.abs(Number(media[1].probe.format.duration)-Math.min(...raw.map(r=>r.probe.observedDurationSeconds)))<2,'Comparison must preserve recorded playback duration.');
for(const name of ['Voidfront_Fleet_Warfare.html','Voidfront_Fleet_Warfare_Preview.html','Voidfront_Naval_Preview.html'])fs.copyFileSync('Voidfront_Ancients_Ascendant.html',path.join(output,name));
fs.copyFileSync(preview,path.join(output,'Voidfront_30x_Preview.mp4'));fs.copyFileSync(still,path.join(output,'Voidfront_30x_Preview.png'));
const releaseFile=fs.readFileSync(root+'/release-report.path','utf8').trim();
for(const [source,target]of [['fleet-battle.png','Voidfront_Fleet_Warfare_Battle.png'],['ship-systems.png','Voidfront_Fleet_Warfare_Systems.png']])fs.copyFileSync(path.join(path.dirname(releaseFile),source),path.join(output,target));
const report={createdAt:new Date().toISOString(),sourceHash:hash('modular/js/03-main.js'),standaloneHash:hash('Voidfront_Ancients_Ascendant.html'),encoderSHA256:hash(new URL(import.meta.url)),context:'Qualitative First contact comparison at seed 54054. The predecessor uses 1x and the expansion uses cinematic 30x; both request model rate 1. Rosters and mechanics differ. Actual recorded wall time is preserved; no inserted impacts or accelerated footage. The comparison uses expansion audio only. Raw recordings remain in the verification package. Video cadence is resampled to 30 FPS for distribution, not used as a performance measurement.',ffmpeg:execFileSync('ffmpeg',['-version'],{encoding:'utf8'}).split('\n')[0],commands,raw,media,still:{file:path.basename(still),atWallSeconds:stillTime,sha256:hash(still)}};
fs.writeFileSync(path.join(output,'Voidfront_Fleet_Warfare_Media.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,media:media.map(({file,bytes,sha256})=>({file,bytes,sha256})),context:report.context},null,2));
