/* VF065: finite controller boundary. The host owns contact ordering, material,
 * resources, motion and actor ownership; these owners retain their own state. */
(function(root,factory){const fleets=typeof module==='object'&&module.exports?require('./33-sci-fi-fleets.js'):root.VFSciFiFleets;const api=factory(fleets);if(typeof module==='object'&&module.exports)module.exports=api;else root.VFSciFiArsenal=api;})(typeof globalThis==='object'?globalThis:this,function(Fleets){
 'use strict';
 function create(host){
  const controllers=Object.freeze(Object.fromEntries(['freeworlds','sporehost','conclave','gravetide'].map(key=>[key,Fleets.modules[key].create(host)])));
  let graveRecorded=true;
  function capture(){return{version:Fleets.VERSION,freeworlds:controllers.freeworlds.capture(),sporehost:controllers.sporehost.capture(),conclave:controllers.conclave.capture(),...(graveRecorded?{gravetide:controllers.gravetide.capture()}:{})};}
  function restore(input){const next=Fleets.validateSnapshot(input);graveRecorded=Object.hasOwn(next,'gravetide');for(const key of Object.keys(controllers))controllers[key].restore(next[key]??Fleets.modules[key].empty());}
  function clear(options={}){graveRecorded=true;for(const c of Object.values(controllers))c.clear(options);}
  function update(){for(const [key,c] of Object.entries(controllers))if(key!=='gravetide'||graveRecorded)c.update();}
  function onHit(event){
   const fleet=event.round?.sciFi?.fleet||event.fleet,owner=controllers[fleet];
   if(owner&&fleet!=='conclave')owner.onHit(event);
   if(!event.skipLearning||fleet==='conclave'&&['tractorConduit','naniteBreachPod'].includes(event.kind))controllers.conclave.onHit(event);
  }
  function mitigate(target,category,amount,point){return controllers.conclave.mitigate(target,category,amount,point);}
  function onDeath(body,by){for(const [key,c] of Object.entries(controllers))if(c.onDeath&&(key!=='gravetide'||graveRecorded))c.onDeath(body,by);}
  function renderData(){return Object.fromEntries(Object.entries(controllers).map(([key,c])=>[key,c.renderData()]));}
  function powerScale(body,partIndex){return controllers.freeworlds.powerScale(body,partIndex);}
  function status(body){return Object.fromEntries(Object.entries(controllers).map(([key,c])=>[key,typeof c.status==='function'?c.status(body):null]));}
  return Object.freeze({controllers,capture,snapshot:capture,restore,clear,update,onHit,onDeath,mitigate,powerScale,status,renderData,validateSnapshot:Fleets.validateSnapshot});
 }
 return Object.freeze({VERSION:Fleets.VERSION,create,validateSnapshot:Fleets.validateSnapshot});
});
