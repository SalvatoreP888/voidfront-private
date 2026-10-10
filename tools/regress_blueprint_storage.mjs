// Storage corruption must not hide stock ships or overwrite recoverable data.
// Uses the normal visible editor controls with software CPU/Canvas backends.
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';
const {browser}=await launchBrowser(),{page,errors}=await openAppPage(browser),{check,summary,applyExit}=createReporter();
const designsKey='voidfront.shipyard.blueprints.v1',draftKey='voidfront.shipyard.draft.v1';
// Dialog close dispatches asynchronously; await its autosave before installing
// the next fixture so the previous user action cannot overwrite that fixture.
async function closeEditor(){await page.evaluate(()=>{window.__yardCloseDone=false;document.getElementById('shipyardDialog').addEventListener('close',()=>{window.__yardCloseDone=true;},{once:true});});await page.click('#yardClose');await page.waitForFunction('window.__yardCloseDone');}
try{
 await page.setViewport({width:1440,height:900});await gotoApp(page,new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 await page.evaluate(({designsKey,draftKey})=>{localStorage.removeItem(designsKey);localStorage.removeItem(draftKey);vf().__test.pause(true);},{designsKey,draftKey});
 await page.click('#shipyardOpen');const original=await page.evaluate(()=>vf().__shipyardUI.draft());await closeEditor();
 const malformedCases=[['object','{}'],['null','null'],['number','42'],['string','"legacy data"'],['malformed JSON','{broken'],['invalid entries',JSON.stringify([original,null,{}, {...original,parts:original.parts.concat(original.parts[0])}])]];
 for(const [label,raw]of malformedCases){
  await page.evaluate(({designsKey,draftKey,original,raw})=>{localStorage.setItem(designsKey,raw);localStorage.setItem(draftKey,JSON.stringify(original));},{designsKey,draftKey,original,raw});await page.click('#shipyardOpen');await page.click('#yardLoad');
  check(label+': library opens with stock designs and a visible storage warning',await page.evaluate(()=>document.getElementById('yardLibrarySelect').closest('dialog').open&&document.getElementById('yardLibrarySelect').options.length>=146&&!document.getElementById('yardLibraryStorageStatus').hidden&&document.getElementById('yardLibraryStorageMessage').textContent.includes('preserved')));
  if(label==='invalid entries')check('Valid saved entries remain available beside damaged entries',await page.evaluate(()=>document.getElementById('yardLibrarySelect').firstElementChild.label==='Your saved blueprints'&&document.getElementById('yardLibrarySelect').firstElementChild.children.length===1));
  await page.click('#yardLibraryUse');check(label+': stock design remains loadable',await page.evaluate(()=>!document.getElementById('yardDeploy').disabled));
  await page.click('#yardSave');check(label+': saving preserves the exact damaged collection',await page.evaluate(({designsKey,raw})=>localStorage.getItem(designsKey)===raw&&document.getElementById('yardNotice').textContent.includes('recovery'),{designsKey,raw}));
  await page.click('#yardLoad');await page.click('#yardLibraryRecoverStorage');
  check(label+': explicit recovery retains an exact raw backup and repairs the collection',await page.evaluate(({designsKey,raw,hasValid})=>{
   const backups=Object.keys(localStorage).filter(key=>key.startsWith(designsKey+'.recovery.'));const repaired=JSON.parse(localStorage.getItem(designsKey));return backups.some(key=>localStorage.getItem(key)===raw)&&Array.isArray(repaired)&&repaired.length===(hasValid?1:0)&&document.getElementById('yardLibraryStorageStatus').hidden;
  },{designsKey,raw,hasValid:label==='invalid entries'}));
  await page.click('#yardLibraryCancel');await page.click('#yardSave');check(label+': saving works after recovery',await page.evaluate(designsKey=>JSON.parse(localStorage.getItem(designsKey)).some(bp=>bp.id===vf().__shipyardUI.draft().id)&&document.getElementById('yardNotice').textContent.includes('saved'),designsKey));await closeEditor();
 }
 for(const [label,raw]of [['object','{}'],['null','null'],['array','[]'],['malformed JSON','{broken'],['invalid faction',JSON.stringify({...original,faction:'unknown'})]]){
  await page.evaluate(({designsKey,draftKey,raw})=>{localStorage.setItem(designsKey,'[]');localStorage.setItem(draftKey,raw);},{designsKey,draftKey,raw});await page.click('#shipyardOpen');
  check('Draft '+label+': damaged draft is reported without stopping the editor',await page.evaluate(()=>document.getElementById('shipyardDialog').open&&!document.getElementById('yardStorageStatus').hidden&&document.getElementById('yardStorageMessage').textContent.startsWith('Draft:')));
  await page.click('#yardLoad');await page.click('#yardLibraryUse');await closeEditor();check('Draft '+label+': load and close preserve the exact damaged draft',await page.evaluate(({draftKey,raw})=>localStorage.getItem(draftKey)===raw,{draftKey,raw}));
  await page.click('#shipyardOpen');await page.click('#yardRecoverStorage');
  check('Draft '+label+': explicit recovery backs up the raw draft before storing the current design',await page.evaluate(({draftKey,raw})=>Object.keys(localStorage).some(key=>key.startsWith(draftKey+'.recovery.')&&localStorage.getItem(key)===raw)&&JSON.parse(localStorage.getItem(draftKey)).id===vf().__shipyardUI.draft().id&&document.getElementById('yardStorageStatus').hidden,{draftKey,raw}));await closeEditor();
 }
 const healthy={...original,name:'Healthy remembered draft'};
 await page.evaluate(({draftKey,healthy})=>localStorage.setItem(draftKey,JSON.stringify(healthy)),{draftKey,healthy});await page.click('#shipyardOpen');
 check('Healthy draft is restored without a recovery warning',await page.evaluate(()=>vf().__shipyardUI.draft().name==='Healthy remembered draft'&&document.getElementById('yardStorageStatus').hidden));
 await page.click('#yardSave');await page.click('#yardSave');check('Repeated healthy saves keep one copy of the same normalized blueprint',await page.evaluate(designsKey=>JSON.parse(localStorage.getItem(designsKey)).filter(bp=>bp.id===vf().__shipyardUI.draft().id).length===1,designsKey));await closeEditor();
 await page.evaluate(draftKey=>localStorage.setItem(draftKey,JSON.stringify(VFComponents.blank('aegis','fighter'))),draftKey);await page.click('#shipyardOpen');
 check('An unfinished healthy draft remains editable after reopening',await page.evaluate(()=>vf().__shipyardUI.draft().parts.length===0&&document.getElementById('yardDeploy').disabled&&document.getElementById('yardStorageStatus').hidden));await closeEditor();
 // Recovery cannot replace corrupt data when even the raw backup cannot fit.
 await page.evaluate(({designsKey,draftKey,original})=>{localStorage.setItem(designsKey,'{}');localStorage.setItem(draftKey,JSON.stringify(original));window.__storageSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key.startsWith(designsKey+'.recovery.'))throw new DOMException('Backup quota exceeded','QuotaExceededError');return window.__storageSetItem.call(this,key,value);};},{designsKey,draftKey,original});await page.click('#shipyardOpen');await page.click('#yardRecoverStorage');
 check('Backup failure leaves the original corrupt collection untouched and reports the failure',await page.evaluate(designsKey=>localStorage.getItem(designsKey)==='{}'&&document.getElementById('yardNotice').textContent.includes('Could not recover')&&!document.getElementById('yardStorageStatus').hidden,designsKey));
 await page.evaluate(()=>{Storage.prototype.setItem=window.__storageSetItem;delete window.__storageSetItem;});await page.click('#yardRecoverStorage');await closeEditor();
 await page.setViewport({width:390,height:844});await page.evaluate(designsKey=>localStorage.setItem(designsKey,'{}'),designsKey);await page.click('#shipyardOpen');await page.click('#yardLoad');
 check('Mobile corruption warning keeps stock selection and recovery reachable',await page.evaluate(()=>{const dialog=document.getElementById('yardLibrarySelect').closest('dialog'),button=document.getElementById('yardLibraryRecoverStorage').getBoundingClientRect();return dialog.scrollWidth<=innerWidth&&button.width>0&&button.right<=innerWidth&&button.bottom<=innerHeight;}));await page.click('#yardLibraryCancel');await closeEditor();
 check('No browser or console errors',errors.length===0,JSON.stringify(errors));summary('Blueprint storage recovery (software CPU/Canvas)');
}finally{await browser.close();}
applyExit();
