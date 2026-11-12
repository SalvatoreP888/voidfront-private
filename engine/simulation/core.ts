import {createKernel} from './kernel.js';
import type {SimulationCore} from '../contracts';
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
export interface Kernel extends SimulationCore {
 readonly api:Record<string,unknown>;
 invoke(name:string,args:unknown[],selection?:number[]):unknown;
 resolve(value:unknown):unknown;
}
/** The retained JS kernel preserves historical arithmetic. Its typed boundary
 * owns lifetime and fixed stepping; it has no browser or rendering scheduler. */
export function createSimulation(host:KernelHost):Kernel {
 if(!host.api||typeof host.control!=='function'||typeof host.surface!=='function'||!host.storage)throw Error('Incomplete simulation host.');
 return createKernel(host);
}
