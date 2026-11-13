import type {ArenaRelease,NumericArenaLayout} from './numeric-arena';
/** PRIVATE consumer contract. Not an authoritative round/save schema. */
export const visualNumbers=['x','y','px','py','vx','vy','r','age','maxAge','systemId','droneAngle','droneBlock0','droneBlock1','droneId','biterAngle','biterId'] as const;
export const visualFlags=['fragment','fighterRound','guided','pd','extraWeapon','ancientSpear','veyraDisc','_gone','_intercepted','ramDrone','biter','droneManual'] as const;
export interface VisualPacket {
 version:'projectile-visual-v1';generation:number;frame:number;time:number;arena:{buffer:ArrayBuffer;release:ArenaRelease;layout:NumericArenaLayout};
 keys:Float64Array;active:Float64Array;terminal:Float64Array;drones:Float64Array;biters:Float64Array;
 numbers:Float64Array;present:Uint32Array;flags:Uint32Array;
 kinds:(string|undefined)[];colors:(string|undefined)[];
 /** Per-row offset/count, time/end; every source sample remains ordered. */
 traces:Float64Array;points:Float64Array;paths:Float64Array;pathPoints:Float64Array;
}
export interface VisualRow {
 x?:number;y?:number;px?:number;py?:number;vx?:number;vy?:number;r?:number;age?:number;maxAge?:number;systemId?:number;
 kind?:string;color?:string;fragment?:boolean;fighterRound?:boolean;guided?:boolean;pd?:boolean;extraWeapon?:boolean;ancientSpear?:boolean;veyraDisc?:boolean;_gone?:boolean;_intercepted?:boolean;
 ramDrone?:{angle?:number;blocks:(number|undefined)[];id?:number;manual:boolean};biter?:{angle?:number;id?:number};path?:readonly {x:number;y:number}[];
}
export interface TraceSource {time:number;end:number;points:readonly {t:number;x:number;y:number;vx:number;vy:number}[]}
export interface TraceFrameSource {time:number;rows:readonly (readonly [object,TraceSource])[];terminal:readonly {round:object;row:TraceSource}[]}
export const sourceRecord=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object';
export const isRoundShape=(value:object)=>{const p=value as Record<string,unknown>;return typeof p.kind==='string'&&typeof p.damage==='number'&&typeof p.vx==='number';};

export interface SpecialistSource {drones:readonly object[];biters:readonly object[];pool:readonly object[];retired:readonly object[]}
