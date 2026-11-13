import type {Kernel,KernelHost} from '../simulation/core';
export interface WorkerPort {
 postMessage(value:unknown,transfer?:Transferable[]):void;
 onmessage:((event:MessageEvent)=>void)|null;
 start?():void;
 close?():void;
}
export interface TransportPacket {numbers:ArrayBuffer;count:number;created?:readonly unknown[];removed?:readonly number[]}
export interface EncodedFrame {packet:TransportPacket;transfer:ArrayBuffer[];metadata?:Record<string,unknown>}
export interface WireEncoder {
 encode(state:object):EncodedFrame;
 recycle(buffer:ArrayBuffer):void;
 reset():void;
 status():Record<string,unknown>;
 stamp?(object:object,revision:unknown):void;
 mounts?(source:unknown[],slots:readonly number[]|null):void;
 diagnostic?():unknown;
 lookup?(value:object):number|undefined;
 externalReferences?():ReadonlyMap<number,number>;
}
export interface EncoderFactory {encoder(options:{omitUndefined:boolean;presentationOnly:boolean;numericCache?:boolean;retained?:boolean;scalarLanes?:boolean;lazyRecords?:boolean;compactBuffers?:boolean;external?:(value:object)=>number|undefined}):WireEncoder}
export interface RuntimeLibraries {
 VFSimulationHost:{create(options:unknown):KernelHost};
 VFSimulationCore:{create(host:KernelHost):Kernel;sourceHash:string;kernelHash:string};
 VFFrameWire:EncoderFactory;
 VFComponents:{weapons:Record<string,unknown>};
 VFEngine:{FramePacket:EncoderFactory};
}
/** Global legacy modules are resolved once at the worker bootstrap boundary. */
export function runtimeLibraries():RuntimeLibraries {
 const libraries=globalThis as unknown as RuntimeLibraries;
 if(!libraries.VFSimulationHost||!libraries.VFSimulationCore||!libraries.VFFrameWire||!libraries.VFEngine?.FramePacket||!libraries.VFComponents?.weapons)throw Error('Missing simulation runtime dependencies.');
 return libraries;
}
