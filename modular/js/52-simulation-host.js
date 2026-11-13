/* DOM-free view records and ordered RPC for the canonical battle worker. */
(function(root){'use strict';
 function createRecords(initial={}){
  const records=new Map();
  function control(id){if(records.has(id))return records.get(id);const tokens=new Set(),row={id,value:'',checked:false,hidden:false,dataset:{},style:{setProperty(k,v){this[k]=v;}},options:[],children:[],textContent:'',innerHTML:'',classList:{add(...a){a.forEach(x=>tokens.add(x));},remove(...a){a.forEach(x=>tokens.delete(x));},toggle(x,on=!tokens.has(x)){if(on)tokens.add(x);else tokens.delete(x);return on;},contains:x=>tokens.has(x)},setAttribute(){},getAttribute(){return null;},removeAttribute(){},replaceChildren(...a){this.children=a;},append(...a){this.children.push(...a);},querySelectorAll(){return[];},querySelector(){return null;},dispatchEvent(){},addEventListener(){},getBoundingClientRect(){return{x:0,y:0,width:1000,height:660};}};Object.assign(row,initial[id]||{});records.set(id,row);return row;}
  return{control,api:control('vf')};
 }
 function createHost({controls,storage={},viewport,search='',reducedMotion=false,view}={}){
  const records=createRecords(controls),values=new Map(Object.entries(storage));records.api.isConnected=true;
  return{...records,viewport,search,reducedMotion,view,storage:{getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k)},surface:(w,h)=>{if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(Math.max(1,w|0),Math.max(1,h|0));if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}return{width:Math.max(1,w|0),height:Math.max(1,h|0),hasPointerCapture(){return false;},releasePointerCapture(){}};},Event:class{constructor(type,options){this.type=type;this.detail=options?.detail;}}};
 }
 root.VFSimulationHost={create:createHost};
})(globalThis);
