// Real placement interactions: scroll/focus, both themes, desktop/touch layouts.
// Browser plugin not available; use the repository's existing Chromium harness.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';
const {browser,args}=await launchBrowser(),reporter=createReporter(),cases=[];
const appURL=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href;
const reportPath=process.env.VF_REINFORCEMENT_UI_REPORT||path.join(os.tmpdir(),'vf057-reinforcement-ui.json');
const settle=page=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
try{
 for(const width of [1280,390])for(const modern of [true,false]){
  const {page,errors}=await openAppPage(browser),label=`${width} ${modern?'modern':'classic'}`,checks=[];
  const check=(name,ok,detail)=>{checks.push({name,ok:!!ok,detail});reporter.check(`${label}: ${name}`,ok,detail&&JSON.stringify(detail));};
  await page.setViewport({width,height:width===390?844:800,isMobile:width===390,hasTouch:width===390});
  await gotoApp(page,appURL);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(()=>vf().__test.pause(true));
  if(await page.$eval('#uxV2Toggle',e=>e.getAttribute('aria-checked')==='true')!==modern)await page.click('#uxV2Toggle');
  await page.click('[data-command-tab="command"]');
  check('page identity and meaningful rendered content',(await page.title()).includes('VOIDFRONT')&&page.url()===appURL&&await page.$eval('#vf',e=>e.innerText.includes('LOCAL REINFORCEMENTS')&&document.getElementById('space').getBoundingClientRect().height>0));
  check('no framework error overlay',!(await page.$('vite-error-overlay,nextjs-portal')));
  await page.click('[data-command-tab="command"]');await page.select('#humanFaction','militia');await page.select('#enemyFaction','veyra');await page.evaluate(()=>vf().__test.pause(true));
  check('visible faction choices update the real fleets',await page.evaluate(()=>{const s=vf().__test.state();return s.factionChoice[0]==='militia'&&s.factionChoice[1]==='veyra';}));
  const selectedID=await page.evaluate(()=>{const t=vf().__test,s=t.state().ships.find(s=>s.alive&&s.team===0&&s.type==='cruiser');t.select(s.id);return s.id;});
  await page.click('[data-command-tab="command"]');await page.click('[data-team="0"]');await page.select('#shiptype','fighter');
  await page.$eval('#quantity',e=>{e.value='2';e.dispatchEvent(new Event('input',{bubbles:true}));});
  const state=()=>page.evaluate(()=>{const a=document.querySelector('#vf aside'),t=vf().__test.state();return{windowY:scrollY,asideY:a.scrollTop,mode:t.mode,selected:t.selected,focus:document.activeElement.id,modern:vf().classList.contains('ux-v2'),button:document.getElementById('deploy').textContent,pressed:document.getElementById('deploy').getAttribute('aria-pressed')};});
  const clickArm=async()=>{await page.$eval('#deploy',e=>e.scrollIntoView({block:'center'}));const before=await state();await page.click('#deploy');return{before,after:await state()};};
  const armed=await clickArm();check('arming keeps page and panel scroll positions',Math.abs(armed.before.windowY-armed.after.windowY)<1&&Math.abs(armed.before.asideY-armed.after.asideY)<1,armed);
  check('placement exposes an explicit Cancel button',armed.after.mode==='deploy'&&armed.after.button==='Cancel placement'&&armed.after.pressed==='true'&&armed.after.modern===modern,armed.after);
  const pointer=await page.$eval('#deploy',e=>{const r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2};});
  const wheelBefore=await state();await page.mouse.move(pointer.x,pointer.y);await page.mouse.wheel({deltaY:-280});await page.waitForFunction(({windowY,asideY})=>scrollY<windowY-5||document.querySelector('#vf aside').scrollTop<asideY-5,{},wheelBefore);const wheelAfter=await state();
  check('real wheel scroll works while placement remains armed',wheelAfter.mode==='deploy'&&(wheelAfter.windowY<wheelBefore.windowY-5||wheelAfter.asideY<wheelBefore.asideY-5),{before:wheelBefore,after:wheelAfter});
  if(width===390){
   await page.$eval('#deploy',e=>e.scrollIntoView({block:'center'}));const touchBefore=await state();const p=await page.$eval('#deploy',e=>{const r=e.getBoundingClientRect(),a=document.querySelector('#vf aside').getBoundingClientRect(),x=a.left+5,y=r.top+r.height/2;return{x,y,target:document.elementFromPoint(x,y)?.tagName};});
   const touch=await page.touchscreen.touchStart(p.x,p.y);for(let i=1;i<=12;i++){await touch.move(p.x,p.y+i*14);await settle(page);}await touch.end();await settle(page);const touchAfter=await state();
   check('real touch scroll works while placement remains armed',touchAfter.mode==='deploy'&&(touchAfter.windowY<touchBefore.windowY-5||touchAfter.asideY<touchBefore.asideY-5),{before:touchBefore,after:touchAfter,point:p});
  }
  await page.focus('#quantity');await page.keyboard.press('Escape');let cancelled=await state();check('Escape from count input exits without clearing selection',cancelled.mode==='observe'&&cancelled.selected.includes(selectedID)&&cancelled.pressed==='false',cancelled);
  await clickArm();await page.focus('#shiptype');await page.keyboard.press('Escape');cancelled=await state();check('Escape from class select exits placement',cancelled.mode==='observe'&&cancelled.selected.includes(selectedID),cancelled);
  await clickArm();await page.select('#shiptype','cruiser');await page.click('[data-team="1"]');check('side and class controls remain usable while armed',await page.evaluate(()=>vf().__test.state().mode==='deploy'&&document.getElementById('shiptype').value==='cruiser'&&document.querySelector('[data-team="1"]').getAttribute('aria-pressed')==='true'));
  await page.click('#deploy');cancelled=await state();check('visible Cancel exits placement without changing selection',cancelled.mode==='observe'&&cancelled.selected.includes(selectedID)&&cancelled.button==='Place reinforcements',cancelled);
  await clickArm();await page.click('[data-command-tab="settings"]');check('changing panels cancels hidden placement and exposes controls',await page.evaluate(()=>vf().__test.state().mode==='observe'&&document.querySelector('[data-command-tab="settings"]').getAttribute('aria-selected')==='true'&&!document.getElementById('quality').closest('[data-command-panel]').hidden));
  await page.click('[data-command-tab="command"]');await page.click('[data-team="0"]');await page.select('#shiptype','fighter');await clickArm();await page.click('#v2Workspace');await page.waitForFunction(()=>document.getElementById('v2Dialog').open);
  check('battle dialog opens without leaving placement armed',await page.evaluate(()=>vf().__test.state().mode==='observe'));
  const dialogPoint=await page.$eval('#v2Dialog',e=>{const r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:Math.min(r.bottom-35,r.top+250)};});await page.mouse.move(dialogPoint.x,dialogPoint.y);await page.mouse.wheel({deltaY:320});await settle(page);
  check('battle dialog remains independently scrollable',await page.$eval('#v2Dialog',e=>e.scrollHeight<=e.clientHeight||e.scrollTop>0));
  await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.getElementById('v2Dialog').open);check('dialog Escape restores focus without rearming',await page.evaluate(()=>document.activeElement.id==='v2Workspace'&&vf().__test.state().mode==='observe'));
  await page.click('[data-command-tab="command"]');await clickArm();await page.click('#shipyardOpen');await page.waitForFunction(()=>document.getElementById('shipyardDialog').open);
  check('shipyard opens without hidden placement',await page.evaluate(()=>vf().__test.state().mode==='observe'));
  const customBefore=await page.evaluate(()=>vf().__test.state().ships.filter(s=>s.alive&&s.componentCustom).length);await page.click('#yardDeploy');check('custom shipyard deployment remains usable',await page.evaluate(n=>vf().__test.state().ships.filter(s=>s.alive&&s.componentCustom).length===n+1,customBefore));
  await page.click('#yardClose');check('shipyard close restores focus and playback',await page.evaluate(()=>!document.getElementById('shipyardDialog').open&&document.activeElement.id==='shipyardOpen'&&vf().__test.state().paused));
  await page.click('[data-command-tab="command"]');await page.click('[data-team="0"]');await page.select('#shiptype','fighter');await page.$eval('#quantity',e=>e.value='2');await clickArm();
  await page.$eval('#space',e=>e.scrollIntoView({block:'center'}));
  const point=await page.evaluate(()=>{const t=vf().__test,c=document.getElementById('space'),r=c.getBoundingClientRect(),o=t.screen(0,0),a=t.screen(1,1),scale=a.x-o.x;for(let y=.3;y<.7;y+=.1)for(let x=.3;x<.7;x+=.1){const px=r.width*x,py=r.height*y,cx=r.left+px,cy=r.top+py;if(cx>0&&cy>0&&cy<innerHeight&&document.elementFromPoint(cx,cy)===c&&t.clearAt((px-o.x)/scale,(py-o.y)/scale,100,false))return{x:cx,y:cy};}throw Error('No clear visible placement point');});
  const beforeDrag=await page.evaluate(()=>({ships:vf().__test.state().ships.length,camera:{...vf().__test.state().camera}}));await page.mouse.move(point.x,point.y);await page.mouse.down();await page.mouse.move(point.x+20,point.y+15,{steps:3});await page.mouse.up();
  check('drag still pans without deploying or exiting',await page.evaluate(b=>{const s=vf().__test.state();return s.mode==='deploy'&&s.ships.length===b.ships&&(s.camera.x!==b.camera.x||s.camera.y!==b.camera.y);},beforeDrag));
  const beforePlace=await page.evaluate(()=>vf().__test.state().ships.length);await page.keyboard.down('Shift');await page.mouse.click(point.x,point.y);await page.keyboard.up('Shift');
  check('Shift placement creates two full fighter wings and remains armed',await page.evaluate(n=>{const s=vf().__test.state(),born=s.ships.slice(n);return s.mode==='deploy'&&born.length===24&&born.every(s=>s.team===0&&s.type==='fighter'&&s.factionKey==='militia');},beforePlace));
  await page.mouse.click(point.x+35,point.y+25);check('normal placement creates two more wings and exits',await page.evaluate(n=>vf().__test.state().ships.length===n+48&&vf().__test.state().mode==='observe'&&document.getElementById('deploy').getAttribute('aria-pressed')==='false',beforePlace));
  await page.click('[data-command-tab="command"]');await clickArm();await page.$eval('#space',e=>e.scrollIntoView({block:'center'}));await page.mouse.click(point.x,point.y,{button:'right'});check('right-click cancels without removing selection',await page.evaluate(id=>vf().__test.state().mode==='observe'&&vf().__test.state().selected.includes(id),selectedID));
  const target=await page.evaluate(()=>{const t=vf().__test,s=t.state().ships.find(s=>s.alive&&s.team===0&&s.type==='fighter'&&s.factionKey==='militia');vf().__living.viewShip(s,false);return s.id;});await page.$eval('#space',e=>e.scrollIntoView({block:'center'}));const center=await page.$eval('#space',e=>{const r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2};});await page.mouse.click(center.x,center.y);check('actual battlefield click selects a ship after cancellation',await page.evaluate(id=>vf().__test.state().selected.includes(id),target));
  await page.screenshot({path:path.join(os.tmpdir(),`vf057-reinforcement-${width}-${modern?'modern':'classic'}.png`)});check('console remains free of application errors',errors.length===0,errors);
  cases.push({width,height:width===390?844:800,modern,url:page.url(),title:await page.title(),checks,errors});await page.close();
 }
}finally{await browser.close();reporter.summary('reinforcement UI');fs.mkdirSync(path.dirname(path.resolve(reportPath)),{recursive:true});fs.writeFileSync(reportPath,JSON.stringify({label:'Reinforcement placement UI',browserPlugin:'not available',browserPath:'existing repository Puppeteer/Chromium harness',rendering:'software Canvas/CPU',args,cases,result:{fails:reporter.fails,skips:reporter.skips,completed:cases.length===4}},null,2));reporter.applyExit();}
