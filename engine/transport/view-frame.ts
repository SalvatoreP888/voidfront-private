import type {FramePacket} from './frame-packet';

/** Asset records have an independent ordered namespace. Both numeric buffers
 * belong to transport; neither aliases authoritative game memory. */
export interface ViewFramePacket {
 version:5;
 generation:number;
 frame:number;
 numbers:ArrayBuffer;
 count:number;
 graph:FramePacket;
 assets?:FramePacket;
 created:unknown[][];
 removed:number[];
}
export type PublishedPacket=FramePacket|ViewFramePacket|import('../presentation/projectile-visual-frame').VisualEnvelope;
