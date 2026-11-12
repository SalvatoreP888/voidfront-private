export interface WorkerPort {
 postMessage(value:unknown,transfer?:Transferable[]):void;
 onmessage:((event:MessageEvent)=>void)|null;
 start?():void;
 close?():void;
}
export function workerMain(port?:WorkerPort):()=>void;
