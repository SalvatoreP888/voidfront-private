import {decoder,type FramePacket} from './transport/frame-packet';
import type {PublishedPacket} from './transport/view-frame';
/** Only the publication path writes this store. Consumers receive the latest
 * committed projection; authoritative save/inspection operations use the host. */
export class ViewStore {
 private readonly wire:ReturnType<typeof decoder>;
 private assets:ReturnType<typeof decoder>|undefined;
 private generation=0;
 private version=0;
 private state:Readonly<Record<string,unknown>>|undefined;
 constructor(options:{programs?:boolean}={}){this.wire=decoder({...options,resolveAsset:id=>this.assets?.lookup(id)});}
 apply(packet:PublishedPacket){
  if(packet.version===5){
   if(packet.graph.generation!==packet.generation||packet.graph.frame!==packet.frame||packet.graph.numbers!==packet.numbers||packet.graph.count!==packet.count)throw Error('Invalid asset frame envelope.');
   if(packet.generation!==this.generation){this.reset();this.generation=packet.generation;}
   if(packet.assets)(this.assets??=decoder()).apply(packet.assets);
   this.state=this.wire.apply(packet.graph);
  }else this.state=this.wire.apply(packet as FramePacket);
  this.version=packet.version;return this.state;
 }
 read(){return this.state;}
 reset(){this.wire.reset();this.assets?.reset();this.assets=undefined;this.generation=this.version=0;this.state=undefined;}
 status(){const status=this.wire.status();return this.version===5?{...status,version:5}:status;}
}
