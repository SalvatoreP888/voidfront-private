import {ProjectileVisualStore} from './presentation/projectile-visual-store';
import {decoder,type FramePacket} from './transport/frame-packet';
import type {PublishedPacket} from './transport/view-frame';
/** Only the publication path writes this store. Consumers receive the latest
 * committed projection; authoritative save/inspection operations use the host. */
export class ViewStore {
 private readonly wire:ReturnType<typeof decoder>;
 private readonly projectileChecks:boolean;
 private assets:ReturnType<typeof decoder>|undefined;
 private visuals:ProjectileVisualStore|undefined;
 private generation=0;
 private version=0;
 private state:Readonly<Record<string,unknown>>|undefined;
 constructor(options:{programs?:boolean;projectileChecks?:boolean}={}){this.projectileChecks=options.projectileChecks!==false;this.wire=decoder({...options,resolveAsset:id=>this.visuals?.lookup(id)||this.assets?.lookup(id)});}
 apply(packet:PublishedPacket){
  if(packet.version===7){
   const lease=packet.visuals?.arena?.release,arena=packet.visuals?.arena?.buffer;
   if(!Number.isSafeInteger(packet.generation)||packet.generation<1||!Number.isSafeInteger(packet.frame)||packet.frame<1||!Number.isSafeInteger(packet.count)||packet.count<0||!(packet.numbers instanceof ArrayBuffer)||!(arena instanceof ArrayBuffer)||!lease||lease.generation!==packet.generation||!Number.isSafeInteger(lease.ticket)||lease.ticket<1||lease.capacity!==arena.byteLength||!arena.byteLength)throw Error('Invalid projectile visual counters or ownership.');
   if(packet.graph.generation!==packet.generation||packet.graph.frame!==packet.frame||packet.visuals.generation!==packet.generation||packet.visuals.frame!==packet.frame||packet.graph.numbers!==packet.numbers||packet.graph.count!==packet.count||packet.visuals.arena.buffer===packet.numbers)throw Error('Invalid projectile visual envelope.');
   if(packet.generation!==this.generation){if(packet.frame!==1)throw Error('Missing projectile visual generation start.');this.reset();this.generation=packet.generation;}
   const visuals=this.visuals??=new ProjectileVisualStore(this.projectileChecks);
   try{
    visuals.begin(packet.visuals);
    const state=this.wire.apply(packet.graph);if(!state)throw Error('Missing projectile visual root.');
    visuals.finish();
    if(state.projectileVisuals!==visuals.consumer)Object.defineProperty(state,'projectileVisuals',{value:visuals.consumer,enumerable:true,configurable:true});
    this.state=state;this.version=7;return this.state;
   }catch(error){this.reset();throw error;}
  }
  if(packet.version===5){
   if(packet.graph.generation!==packet.generation||packet.graph.frame!==packet.frame||packet.graph.numbers!==packet.numbers||packet.graph.count!==packet.count)throw Error('Invalid asset frame envelope.');
   if(packet.generation!==this.generation){this.reset();this.generation=packet.generation;}
   if(packet.assets)(this.assets??=decoder()).apply(packet.assets);
   this.state=this.wire.apply(packet.graph);
  }else this.state=this.wire.apply(packet as FramePacket);
  this.version=packet.version;return this.state;
 }
 read(){return this.state;}
 reset(){this.visuals?.reset();this.visuals=undefined;this.wire.reset();this.assets?.reset();this.assets=undefined;this.generation=this.version=0;this.state=undefined;}
 status(){const status=this.wire.status();if(this.version===7)return{...status,version:7,projectileVisuals:this.visuals!.status()};return this.version===5?{...status,version:5}:status;}
}
