// VF-059: Help focus containment, input isolation and unchanged battle shortcuts.
// Run with --unit for DOM-free routing checks; browser runs use the shared harness.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';
const {keyAction}=createRequire(import.meta.url)('../modular/js/18-input-controller.js');
const baseContext={scoped:true,editing:false,spaceButton:false,modal:false,deployment:false};
const route=(key,context={},repeat=false)=>keyAction({key,repeat},{...baseContext,...context});
for(const key of ['Escape',' ','c','f','x','Home','+','-','h','?','w','ArrowUp'])assert.equal(route(key,{modal:true,deployment:true}),null);
assert.equal(route('Escape',{deployment:true,editing:true}).name,'cancelDeployment');
assert.equal(route('Escape',{editing:true}),null);
assert.equal(route(' ',{spaceButton:true}),null);
assert.equal(route('c',{scoped:false}),null);
assert.equal(route('Home').name,'fit');assert.equal(route('Home').prevent,true);
assert.equal(route('H').name,'help');assert.equal(route('?').name,'help');
assert.equal(route(' ',{},true),null);assert.equal(route('+',{},true),null);
assert.equal(route('W',{},true).name,'pan');assert.equal(route('ArrowDown',{},true).key,'arrowdown');
assert.equal(route('+').factor,1.25);assert.equal(route('-').factor,1/1.25);
assert.equal(route('Escape').name,'escape');assert.equal(route('Enter'),null);
console.log('PASS input routing: modal priority, editable/deployment rules, focus scope and repeat behavior');
if(!process.argv.includes('--unit')){
 const {browser,args}=await launchBrowser(),reporter=createReporter(),cases=[];
 const appURL=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href;
 const reportPath=process.env.VF_INPUT_UI_REPORT||path.join(os.tmpdir(),'vf059-input-ui.json');
 const reverseTab=async page=>{await page.keyboard.down('Shift');await page.keyboard.press('Tab');await page.keyboard.up('Shift');};
 const settle=(page,frames=3)=>page.evaluate(n=>new Promise(resolve=>{const step=()=>--n>0?requestAnimationFrame(step):resolve();requestAnimationFrame(step);}),frames);
 const snapshot=page=>page.evaluate(()=>{const s=vf().__test.state();return{paused:s.paused,mode:s.mode,selected:s.selected,camera:{tx:s.camera.tx,ty:s.camera.ty,tz:s.camera.tz},cinema:vf().classList.contains('cinema'),director:s.options.director,ships:s.ships.length};});
 try{
  for(const width of [1280,390])for(const modern of [true,false]){
   const {page,errors}=await openAppPage(browser),checks=[],label=`${width} ${modern?'modern':'classic'}`;
   const check=(name,ok,detail)=>{checks.push({name,ok:!!ok,detail});reporter.check(`${label}: ${name}`,ok,detail&&JSON.stringify(detail));};
   await page.setViewport({width,height:width===390?844:800,isMobile:width===390,hasTouch:width===390});
   await gotoApp(page,appURL);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
   if(await page.$eval('#uxV2Toggle',e=>e.getAttribute('aria-checked')==='true')!==modern)await page.click('#uxV2Toggle');
   const selected=await page.evaluate(()=>{vf().__test.pause(true);vf().__living.watch(false);const ship=vf().__test.state().ships.find(s=>s.alive&&s.team===0&&s.r>=20);vf().__test.select(ship.id);return ship.id;});
   await page.focus('#space');
   await page.keyboard.press('Space');check('ordinary Space still resumes',!(await snapshot(page)).paused);
   await page.keyboard.press('Space');check('ordinary Space still pauses',(await snapshot(page)).paused);
   const initial=await snapshot(page);
   await page.click('#helpbtn');
   check('Help opens as a named modal and focuses inside',await page.evaluate(()=>{const h=document.getElementById('help');return!h.hidden&&h.getAttribute('role')==='dialog'&&h.getAttribute('aria-modal')==='true'&&!!document.getElementById(h.getAttribute('aria-labelledby'))&&h.contains(document.activeElement);}));
   check('Help keeps existing pause and selection policy',JSON.stringify(await snapshot(page))===JSON.stringify(initial));
   check('Help controls are visible at both viewport widths',await page.$eval('#closehelp',e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}));
   for(let i=0;i<4;i++){await page.keyboard.press('Tab');check(`Tab ${i+1} stays in Help`,await page.evaluate(()=>document.getElementById('help').contains(document.activeElement)));}
   for(let i=0;i<4;i++){await reverseTab(page);check(`reverse Tab ${i+1} stays in Help`,await page.evaluate(()=>document.getElementById('help').contains(document.activeElement)));}
   await page.evaluate(()=>{const h=document.getElementById('help'),extra=document.createElement('button');extra.id='inputProbe';extra.textContent='Focus probe';h.querySelector('article').append(extra);document.getElementById('closehelp').focus();});
   await page.keyboard.press('Tab');check('dynamic modal controls remain reachable',await page.evaluate(()=>document.activeElement.id==='inputProbe'));
   await page.keyboard.press('Tab');check('last dynamic control wraps to first',await page.evaluate(()=>document.activeElement.id==='closehelp'));
   await reverseTab(page);check('first control reverse wraps to last',await page.evaluate(()=>document.activeElement.id==='inputProbe'));
   await page.evaluate(()=>document.getElementById('inputProbe').remove());await page.focus('#help');
   for(const key of ['Space','c','f','x','Home','+','-','w','a','s','d','ArrowUp','ArrowRight'])await page.keyboard.press(key);
   await settle(page,4);
   check('Help blocks pause, camera, selection and mode shortcuts',JSON.stringify(await snapshot(page))===JSON.stringify(initial));
   check('non-close shortcuts keep Help open',await page.$eval('#help',e=>!e.hidden));
   const blockedFocus=await page.evaluate(()=>{document.getElementById('space').focus();return document.getElementById('help').contains(document.activeElement);});
   check('inert background cannot steal focus',blockedFocus);
   await page.keyboard.press('Escape');
   check('Escape closes only Help and returns focus to opener',await page.evaluate(()=>document.getElementById('help').hidden&&document.activeElement.id==='helpbtn'));
   check('modal Escape preserves the selected fleet and pause',JSON.stringify(await snapshot(page))===JSON.stringify(initial));
   check('closing restores background interaction',await page.evaluate(()=>[...vf().children].every(e=>!e.inert)));
   await page.focus('#space');await page.keyboard.press('h');await page.keyboard.press('Escape');
   check('keyboard Help returns focus to battlefield',await page.evaluate(()=>document.getElementById('help').hidden&&document.activeElement.id==='space'));
   await page.keyboard.press('h');await page.keyboard.press('h');check('H retains its Help toggle',await page.$eval('#help',e=>e.hidden));
   await page.keyboard.press('?');check('question mark opens Help',await page.$eval('#help',e=>!e.hidden));await page.keyboard.press('?');check('question mark toggles Help closed',await page.$eval('#help',e=>e.hidden));
   await page.evaluate(()=>vf().querySelector('footer').inert=true);await page.click('#helpbtn');await page.click('#closehelp');
   check('Help preserves previously inert elements',await page.evaluate(()=>vf().querySelector('footer').inert));await page.evaluate(()=>vf().querySelector('footer').inert=false);
   await page.focus('#space');await page.keyboard.down('w');await settle(page,4);
   const beforeHeld=await snapshot(page);check('ordinary held camera keys still pan',beforeHeld.camera.ty!==initial.camera.ty);
   await page.click('#helpbtn');const heldModal=await snapshot(page);await settle(page,6);
   check('opening Help clears a previously held camera key',JSON.stringify((await snapshot(page)).camera)===JSON.stringify(heldModal.camera));await page.keyboard.up('w');
   await page.focus('#closehelp');await page.keyboard.press('Space');
   check('Space activates Return without resuming battle',await page.evaluate(()=>document.getElementById('help').hidden&&vf().__test.state().paused&&document.activeElement.id==='helpbtn'));
   await page.focus('#space');await page.keyboard.press('x');check('ordinary cutter shortcut remains available',(await snapshot(page)).mode==='cut');await page.keyboard.press('Escape');
   check('ordinary Escape still clears selection and cutter',(await snapshot(page)).mode==='observe'&&(await snapshot(page)).selected.length===0);
   await page.evaluate(id=>vf().__test.select(id),selected);await page.click('#helpbtn');
   await page.evaluate(()=>vf().__test.pause(false));const runningTick=await page.evaluate(()=>vf().__test.state().tick);await settle(page,5);
   check('Help does not automatically pause a running battle',await page.evaluate(t=>!vf().__test.state().paused&&vf().__test.state().tick>t,runningTick));await page.evaluate(()=>vf().__test.pause(true));
   await page.keyboard.press('Escape');await page.click('#v2Workspace');await page.waitForFunction(()=>document.getElementById('v2Dialog').open);
   const nativeBefore=await snapshot(page);await page.keyboard.press('c');await page.keyboard.press('w');await settle(page,3);
   check('native workspace dialog also isolates global shortcuts',JSON.stringify(await snapshot(page))===JSON.stringify(nativeBefore));await page.keyboard.press('Escape');
   await page.click('#helpbtn');await page.screenshot({path:path.join(os.tmpdir(),`vf059-help-${width}-${modern?'modern':'classic'}.png`)});
   await page.evaluate(()=>vf().__test.dispose());
   check('disposing an open Help restores inert state',await page.evaluate(()=>document.getElementById('help').hidden&&[...vf().children].every(e=>!e.inert)));
   await page.focus('#space');await page.keyboard.press('h');check('disposed routing no longer opens Help',await page.$eval('#help',e=>e.hidden));
   check('no application console errors',errors.length===0,errors);
   cases.push({width,modern,checks,errors});await page.close();
  }
 }finally{
  await browser.close();reporter.summary('input UI');
  fs.mkdirSync(path.dirname(path.resolve(reportPath)),{recursive:true});fs.writeFileSync(reportPath,JSON.stringify({rendering:'software Canvas/CPU',args,cases,result:{fails:reporter.fails,skips:reporter.skips,completed:cases.length===4}},null,2));reporter.applyExit();
 }
}
