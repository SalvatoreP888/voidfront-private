import {createKernel} from './kernel.js';
import type {SimulationCore} from '../contracts';
import {kernelFacade,restoreHostApi,type KernelPorts,type SimulationState} from './facade';
export interface KernelHost {
 api:Record<string,unknown>;
 control(id:string):unknown;
 surface(width:number,height:number):unknown;
 storage:{getItem(key:string):string|null;setItem(key:string,value:string):void;removeItem(key:string):void};
 viewport?:{width:number;height:number};
 search?:string;
 reducedMotion?:boolean;
 view?(name:string,args:unknown[]):unknown;
 sound?(event:unknown):void;
 Event?:unknown;
}
export interface LegacyKernel extends SimulationCore {
 readonly api:Record<string,unknown>;
 invoke(name:string,args:unknown[],selection?:number[]):unknown;
 resolve(value:unknown):unknown;
}
export interface Kernel extends LegacyKernel,KernelPorts {state():SimulationState}
const owners=new WeakSet<KernelHost>();
/** The retained JS kernel preserves historical arithmetic. Its typed boundary
 * owns lifetime and fixed stepping; it has no browser or rendering scheduler. */
export function createSimulation(host:KernelHost):Kernel {
 if(!host.api||typeof host.control!=='function'||typeof host.surface!=='function'||!host.storage)throw Error('Incomplete simulation host.');
 if(owners.has(host))throw Error('A simulation host already owns a live core.');
 const before=Object.getOwnPropertyDescriptors(host.api);
 owners.add(host);
 try{return kernelFacade(createKernel(host),host,before,()=>owners.delete(host));}
 catch(error){owners.delete(host);restoreHostApi(host.api,before);throw error;}
}
