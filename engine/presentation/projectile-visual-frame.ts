import {encoder,type FramePacket} from '../transport/frame-packet';
import {FleetChannels} from './fleet-channels';
import {ProjectileVisualProducer} from './projectile-visual-producer';
import type {VisualPacket,TraceFrameSource,SpecialistSource} from './projectile-visual-schema';
import type {ArenaRelease} from './numeric-arena';
export interface VisualEnvelope {version:7;generation:number;frame:number;numbers:ArrayBuffer;count:number;graph:FramePacket;visuals:VisualPacket;created:unknown[][];removed:number[]}
export function projectileVisualEncoder(fleet=false){
 const fleetChannels=fleet?new FleetChannels():undefined;
 const producer=new ProjectileVisualProducer(),wire=encoder({omitUndefined:true,presentationOnly:true,numericCache:true,retained:true,scalarLanes:true,fleetChannels,external:value=>producer.reference(value),assertGeneric:value=>producer.assertGeneric(value)});
 return{
  prepare(rounds:readonly object[],trace:TraceFrameSource,specialists:SpecialistSource,bodies:readonly Record<string,unknown>[]){
   producer.begin(rounds,trace,specialists);
   // Restored mount targets can outlive all active/pool/retired lists.
   for(const body of bodies){fleetChannels?.body(body);for(const name of ['arsenal','extraArsenal','ancient','componentState']){
    const owner=body[name] as {mounts?:unknown[]}|undefined;
    for(const value of owner?.mounts||[]){const mount=value as {target?:Record<string,unknown>;targetGen?:unknown;targetType?:unknown;targetKind?:unknown}|null;
     if(mount)fleetChannels?.mount(mount);
     const target=mount?.target;if(target&&typeof target==='object'&&!('model'in target)&&('targetGen'in mount!||mount?.targetType==='round'||mount?.targetKind==='round')&&('_gen'in target||'_impactId'in target))producer.target(target);
    }
   }}
  },
  encode(source:object){const result=wire.encode(source),graph=result.packet,visual=producer.finish(wire.externalReferences());const packet:VisualEnvelope={version:7,generation:graph.generation,frame:graph.frame,numbers:graph.numbers,count:graph.count,graph,visuals:visual.packet,created:graph.created,removed:graph.removed};return{packet,transfer:[...result.transfer,...visual.transfer]};},
  reset(){wire.reset();producer.reset();fleetChannels?.reset();},recycle:(buffer:ArrayBuffer)=>wire.recycle(buffer),recycleVisual:(buffer:ArrayBuffer,release:ArenaRelease)=>producer.recycle(buffer,release),stamp:wire.stamp,mounts:wire.mounts,
  lookup:wire.lookup,externalReferences:wire.externalReferences,diagnostic:wire.diagnostic,status:()=>({...wire.status(),version:7,...(fleet?{fleetChannels:true}:{}),projectileVisuals:producer.status()})
 };
}
