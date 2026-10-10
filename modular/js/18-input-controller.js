/* VF-059: browser input routing. World state, camera arithmetic and simulation
 * order remain owned by the host; this boundary only dispatches UI actions. */
(function(global){'use strict';
 const PAN_KEYS=new Set(['w','a','s','d','arrowleft','arrowright','arrowup','arrowdown']);
 function keyAction(event,context){
  const key=event.key.toLowerCase();
  if(context.modal)return null;
  // Placement cancellation remains available from its count/class controls.
  if(key==='escape'&&context.deployment)return{name:'cancelDeployment',prevent:true};
  if(context.editing||context.spaceButton||!context.scoped)return null;
  if(key==='escape')return{name:'escape'};
  if(!event.repeat){
   const actions={' ':'pause',c:'cinema',f:'follow',x:'cutter',home:'fit',h:'help','?':'help'};
   if(actions[key])return{name:actions[key],prevent:key===' '||key==='home'};
   if(key==='+'||key==='=')return{name:'zoom',factor:1.25};
   if(key==='-')return{name:'zoom',factor:1/1.25};
  }
  return PAN_KEYS.has(key)?{name:'pan',key,prevent:true}:null;
 }
 function create(options){
  const {root,canvas,help,helpButton,closeButton,keys,actions}=options;
  const document=root.ownerDocument,window=document.defaultView;
  const background=new Map();let opener=null,disposed=false;
  help.setAttribute('role','dialog');help.setAttribute('aria-modal','true');
  const heading=help.querySelector('h2');
  if(heading){if(!heading.id)heading.id='helpTitle';help.setAttribute('aria-labelledby',heading.id);}
  help.tabIndex=-1;
  const editable=element=>['INPUT','SELECT','TEXTAREA'].includes(element?.tagName)||!!element?.isContentEditable;
  const helpOpen=()=>!help.hidden;
  const modalOpen=()=>!!root.querySelector('dialog[open]')||!!options.interiorOpen?.();
  const focusables=()=>[...help.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]')].filter(element=>element.tabIndex>=0&&!element.closest('[inert]')&&element.getClientRects().length);
  function focusHelp(){(focusables().includes(closeButton)?closeButton:focusables()[0]||help).focus();}
  function restoreBackground(){for(const [element,inert] of background)element.inert=inert;background.clear();}
  function openHelp(){
   if(disposed||!root.isConnected||helpOpen())return;
   opener=document.activeElement;keys.clear();options.resetPointerInput?.();
   // Preserve every pre-existing inert binding. Only sibling branches of Help
   // are hidden, so the overlay itself never inherits an inert ancestor.
   for(let branch=help;branch&&branch!==root;branch=branch.parentElement){
    for(const sibling of branch.parentElement.children)if(sibling!==branch){background.set(sibling,sibling.inert);sibling.inert=true;}
   }
   help.hidden=false;focusHelp();
  }
  function closeHelp(restoreFocus=true){
   if(!helpOpen()&&!background.size)return;
   help.hidden=true;keys.clear();restoreBackground();
   const target=opener?.isConnected&&!opener.closest('[inert]')?opener:canvas;opener=null;
   if(restoreFocus&&root.isConnected)target.focus({preventScroll:true});
  }
  function containHelpKey(event){
   if(disposed||!root.isConnected||!helpOpen())return;
   // Capture at Window before the game's other document-level shortcuts.
   // Keep button activation and native article scrolling available inside Help.
   const inside=help.contains(event.target);
   if(event.key==='Escape'||!event.repeat&&!editable(event.target)&&['h','?'].includes(event.key.toLowerCase())){
    event.preventDefault();event.stopImmediatePropagation();closeHelp();return;
   }
   if(event.key==='Tab'){
    const controls=focusables(),first=controls[0]||help,last=controls.at(-1)||help,active=document.activeElement;
    if(!inside||!help.contains(active)||!controls.length||event.shiftKey&&active===first||!event.shiftKey&&active===last){
     event.preventDefault();(event.shiftKey?last:first).focus();
    }
   }else if(!inside){event.preventDefault();focusHelp();}
   event.stopImmediatePropagation();
  }
  function containFocus(event){
   if(disposed||!root.isConnected)return;
   if(helpOpen()&&!help.contains(event.target))focusHelp();
   else if(editable(event.target)||modalOpen())keys.clear();
  }
  function onKey(event){
   if(disposed||!root.isConnected)return;
   const tag=event.target?.tagName;
   const action=keyAction(event,{
    modal:helpOpen()||modalOpen(),
    deployment:!!options.deploymentActive?.()&&root.contains(event.target),
    editing:editable(event.target),spaceButton:tag==='BUTTON'&&event.key===' ',
    scoped:root.contains(document.activeElement)||document.activeElement===document.body
   });
   if(!action)return;
   if(action.prevent)event.preventDefault();
   if(action.name==='help')openHelp();
   else if(action.name==='pan'){keys.add(action.key);actions.manualCamera();}
   else if(action.name==='zoom')actions.zoom(action.factor);
   else actions[action.name]();
  }
  const onUp=event=>keys.delete(event.key.toLowerCase());
  const onBlur=()=>{keys.clear();options.resetPointerInput?.();};
  const onVisibility=()=>{if(document.hidden)onBlur();};
  const onHelpClick=()=>openHelp(),onCloseClick=()=>closeHelp();
  window.addEventListener('keydown',containHelpKey,true);
  window.addEventListener('keydown',onKey);
  window.addEventListener('keyup',onUp);
  window.addEventListener('blur',onBlur);
  document.addEventListener('focusin',containFocus,true);
  document.addEventListener('visibilitychange',onVisibility);
  helpButton.addEventListener('click',onHelpClick);
  closeButton.addEventListener('click',onCloseClick);
  function dispose(){
   if(disposed)return;closeHelp(false);disposed=true;keys.clear();
   window.removeEventListener('keydown',containHelpKey,true);
   window.removeEventListener('keydown',onKey);
   window.removeEventListener('keyup',onUp);
   window.removeEventListener('blur',onBlur);
   document.removeEventListener('focusin',containFocus,true);
   document.removeEventListener('visibilitychange',onVisibility);
   helpButton.removeEventListener('click',onHelpClick);
   closeButton.removeEventListener('click',onCloseClick);
  }
  return Object.freeze({openHelp,closeHelp,dispose});
 }
 const api=Object.freeze({keyAction,create});
 if(typeof module==='object'&&module.exports)module.exports=api;else global.VFInputController=api;
})(typeof globalThis==='object'?globalThis:this);
