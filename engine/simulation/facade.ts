import type {Kernel,KernelHost,LegacyKernel} from './core';
import type {TraceFrame} from '../presentation/trajectory-frame';
export interface SimulationState extends Record<string,unknown> {tick:number;sim:number;options:{speed:number}}
export interface PublicationSource extends Record<string,unknown> {
 runtime:{worldRevision:unknown};
 projectiles:TraceFrame;
 committed:Record<string,unknown>[];
 damage:unknown;
}
export interface KernelPorts {
 isPaused():boolean;
 pause(value:boolean):void;
 modelRate():number;
 missionFactor():number;
 missionTime():number;
 frameSource():PublicationSource;
 stamp(publish:(object:object,revision:unknown)=>void):void;
 physicsStatus():Record<string,unknown>;
 inspect(id:number):unknown;
 input(context:unknown):void;
 call(method:string,args:unknown[]):Promise<unknown>;
}
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object';
/** Typed authority ports over retained historical arithmetic. The legacy API
 * is private to the adapter and cold diagnostics, never a renderer dependency. */
export function restoreHostApi(api:Record<string,unknown>,before:PropertyDescriptorMap){for(const key of Reflect.ownKeys(api))if(!Object.hasOwn(before,key))Reflect.deleteProperty(api,key);Object.defineProperties(api,before);}
export function kernelFacade(kernel:LegacyKernel,host:KernelHost,before:PropertyDescriptorMap,onDispose?:()=>void):Kernel {
 let implementation:LegacyKernel|null=kernel,currentHost:KernelHost|null=host;
 let releaseOwner=onDispose;
 const ready=kernel.ready;
 const owned=()=>{if(!implementation)throw Error('Simulation core is disposed.');return implementation;};
 function invoke<T>(owner:string,name:string,args:unknown[]=[]):T {
  const api=owned().api,group=api[owner];
  if(!record(group)||typeof group[name]!=='function')throw Error('Missing simulation interface: '+owner+'.'+name);
  return Reflect.apply(group[name] as (...args:unknown[])=>unknown,group,args) as T;
 }
 return{
  ready,get api(){return owned().api;},
  state:()=>owned().state() as SimulationState,
  step:ticks=>owned().step(ticks),rng:()=>owned().rng(),viewport:size=>owned().viewport(size),
  invoke:(name,args,selection)=>owned().invoke(name,args,selection),resolve:value=>owned().resolve(value),
  isPaused:()=>invoke<boolean>('__studio','paused'),pause:value=>{invoke('__studio','pause',[value]);},
  modelRate:()=>invoke<number>('__battleTime','modelRate'),missionFactor:()=>invoke<number>('__battleTime','factor'),missionTime:()=>invoke<number>('__battleTime','missionTime'),
  frameSource:()=>invoke<PublicationSource>('__frameSource','read'),
  stamp:publish=>{const source=owned().api.__frameSource;if(record(source)&&typeof source.stamp==='function')Reflect.apply(source.stamp,source,[publish]);},
  physicsStatus:()=>invoke<Record<string,unknown>>('__physics','status'),
  inspect:id=>invoke('__shipSystems','inspect',[id]),
  input(context){
   owned();if(!record(context))return;
   if(context.controls){
    if(!record(context.controls))throw Error('Invalid command input context.');
    for(const [id,value]of Object.entries(context.controls)){
     if(!record(value))throw Error('Invalid command control value.');
     const row=currentHost?.control(id);if(!record(row))throw Error('Missing command input.');
     if(typeof value.value==='string')row.value=value.value;if(typeof value.checked==='boolean')row.checked=value.checked;
    }
   }
   if(context.view)invoke('__studio','view',[context.view]);
  },
  async call(method,args){
   const [owner,name,...rest]=method.split('.');
   if(!owner||!name||rest.length||!['__v3','__studio','__shipyard','__shipSystems','__catastrophe','__living','__debris'].includes(owner))throw Error('Unknown simulation command: '+method);
   return invoke(owner,name,args.map(value=>owned().resolve(value)));
  },
  dispose(){
   if(!implementation)return;
   try{implementation.dispose();}
   finally{
    const api=currentHost?.api;
    // A retained closed host must not retain the world's exported closures.
    if(api)restoreHostApi(api,before);
    implementation=null;currentHost=null;releaseOwner?.();releaseOwner=undefined;
   }
  }
 };
}
