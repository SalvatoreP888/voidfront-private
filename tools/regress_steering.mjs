// VF-038: adversarial direct steering comparisons with the pinned reference.
// Exact velocity, smoothing memory, route and side parity across edge cases.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';
const baseline=process.env.VF_BASELINE_URL;if(!baseline)throw new Error('VF_BASELINE_URL required');
const filename=process.env.VF_EVIDENCE_NAME||'vf038-steering-cases.json';
if(!/^[\w-]+\.json$/.test(filename))throw new Error('Invalid evidence filename');
const {browser}=await launchBrowser(),{page,errors}=await openAppPage(browser),{check,summary,applyExit}=createReporter();
const variants={},sources={};
try{
 await page.setViewport({width:1280,height:800});
 for(const [key,url]of [['baseline',baseline],['candidate',resolveBaseUrl()]]){
  await gotoApp(page,url);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(off=>{const t=vf().__test;t.pause(true);if(off)for(const key of ['agileFighters','squadrons','concordWarp','combatGuides','factionCues'])t.setSandboxOption?.(key,false);},process.env.VF_SANDBOX_OFF==='1');
  variants[key]=await page.evaluate(()=>{
   const t=vf().__test,out=[];
   for(const faction of ['aegis','militia','aurora','imperium','federation']){
    const select=document.getElementById('humanFaction');select.value=faction;select.dispatchEvent(new Event('change'));t.pause(true);
    for(const mode of ['classic','tactical'])for(const type of ['fighter','bomber','frigate','cruiser']){
     const st=t.state();for(const ship of st.ships)ship.alive=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();t.setPilotMode(mode);
     // Steering is a mathematical gate, independent of faction balance and
     // spawn legality. Concord legacy small craft remain covered as synthetic
     // host records; the all-faction gate tests the actual allowed roster.
     const craft=(type,x,y,group=null)=>{
      const legacy=faction==='federation'&&(type==='fighter'||type==='bomber');
      const o=t.spawn(legacy?1:0,type,x,y,false,group);if(!o)return null;
      if(legacy){o.team=0;o.factionKey=faction;o.d=vf().__triad.definition(0,type);}
      return o;
     };
     const s=craft(type,72000,42000),peer=t.spawn(1,'cruiser',72500,42000,false);if(!s||!peer)throw new Error('steering setup');
     const motion={fighter:{v:130,a:76},bomber:{v:64,a:26},frigate:{v:37,a:9},cruiser:{v:18,a:3}}[type];
     s.d={...s.d,...motion};
     const group={id:90001,members:[],phase:0};s.group=group;const flock=[];
     for(let i=0;i<25;i++){const p=craft('fighter',72000+i*40,42500,group);if(!p)throw new Error('flock setup');flock.push(p);}
     for(const battle of [false,true])for(const arriving of [false,true])for(const radius of [16,80,420])for(const edge of ['close','predictive','cohesion','far','coincident'])for(const delta of [-1e-7,0,1e-7]){
      s.x=72000;s.y=42000;s.vx=80;s.vy=-20;s.battle=battle;s.warp=0;s.route=null;s.order=null;s.retreating=false;s.target=battle?peer:null;delete s.pilot;s.aiVel=null;
      peer.r=radius;peer.alive=true;peer.transit=null;peer.warp=arriving?1:0;peer.vx=-80;peer.vy=20;
      const safe=s.r+peer.r+(type==='fighter'?(battle?70:26):(s.r<20&&battle?50:24));
      const distance=edge==='close'?s.r+peer.r+22:edge==='predictive'?safe+180:edge==='cohesion'?240:edge==='far'?1500:0;
      peer.x=s.x+distance+delta;peer.y=s.y+(edge==='coincident'?0:delta);
      for(let i=0;i<flock.length;i++){const p=flock[i];p.x=s.x+Math.cos(i*.41)*(240+delta);p.y=s.y+Math.sin(i*.41)*(240+delta);p.px=p.x-2;p.py=p.y+3;p.vx=i-12;p.vy=12-i;p.pvx=p.vx;p.pvy=p.vy;p.warp=i===24?1:0;}
      t.refreshSpatialIndex();const goal={x:s.x+900,y:s.y+700,stop:edge==='cohesion'},first=t.steeringVelocity(s,goal,s.d.v,s.r<20),second=t.steeringVelocity(s,goal,s.d.v,s.r<20);
      out.push({faction,mode,type,battle,arriving,radius,edge,delta,first,second,pilot:s.pilot||null,route:s.route,side:s.side});
     }
    }
   }return out;
  });
  sources[key]=crypto.createHash('sha256').update(await(await fetch(new URL('js/03-main.js',url))).text()).digest('hex');
  check(`${key}: finite velocities in all steering cases`,variants[key].every(x=>[x.first.vx,x.first.vy,x.second.vx,x.second.vy].every(Number.isFinite)),`${variants[key].length} cases`);
 }
 const a=variants.baseline,b=variants.candidate;let difference=null;for(let i=0;i<Math.max(a.length,b.length);i++)if(JSON.stringify(a[i])!==JSON.stringify(b[i])){difference={index:i,baseline:a[i],candidate:b[i]};break;}
 check('Exact baseline steering, smoothing memory and route parity',!difference,difference?JSON.stringify(difference):`${a.length} cases, two steering calls each`);
 check('No page/console errors',errors.length===0,errors.join(' | '));summary('steering edge cases');
 fs.writeFileSync(new URL(`./perf_evidence/${filename}`,import.meta.url),JSON.stringify({capturedAt:new Date().toISOString(),fixture:'canonical motion inputs; includes synthetic Concord legacy small craft',software:true,browser:await browser.version(),baselineCommit:process.env.VF_BASELINE_COMMIT||'unspecified',sources,resultSHA256:Object.fromEntries(Object.entries(variants).map(([k,v])=>[k,crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex')])),cases:a.length,equal:!difference,difference,errors},null,2)+'\n');
}finally{await browser.close();}
applyExit();
