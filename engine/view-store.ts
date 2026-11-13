import {decoder,type FramePacket} from './transport/frame-packet';
/** Only the publication path writes this store. Consumers receive the latest
 * committed projection; authoritative save/inspection operations use the host. */
export class ViewStore {
 private readonly wire:ReturnType<typeof decoder>;
 private state:Readonly<Record<string,unknown>>|undefined;
 constructor(options:{programs?:boolean}={}){this.wire=decoder(options);}
 apply(packet:FramePacket){this.state=this.wire.apply(packet);return this.state;}
 read(){return this.state;}
 reset(){this.wire.reset();this.state=undefined;}
 status(){return this.wire.status();}
}
