/** Ordered RPC ownership shared by worker and MessageChannel execution. */
export interface RpcPort {
 postMessage(message:unknown,transfer?:Transferable[]):void;
 onmessage:((event:MessageEvent)=>void)|null;
 onmessageerror:((event:MessageEvent)=>void)|null;
 onerror?:((event:ErrorEvent)=>void)|null;
 start?():void;
}
interface Pending {
 resolve(value:unknown):void;
 reject(error:Error):void;
 timer:ReturnType<typeof setTimeout>;
}
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object';
function remoteError(value:unknown):Error {
 if(!record(value)||typeof value.message!=='string')return Error('Invalid simulation error response.');
 const error=Error(value.message);if(typeof value.stack==='string')error.stack=value.stack;return error;
}
export class RpcClient {
 private readonly pending=new Map<number,Pending>();
 private serial=0;
 private closed=false;
 private failure:Error|null=null;
 constructor(private readonly port:RpcPort,private readonly callbacks:{
  decode(value:unknown):unknown;
  frame(message:Record<string,unknown>):void;
  error(error:Error):void;
 }){
  port.onmessage=event=>this.receive(event.data);
  port.onmessageerror=()=>this.fail(Error('Simulation message could not be decoded.'));
  port.onerror=event=>this.fail(Error('Simulation worker: '+event.message));
  port.start?.();
 }
 private rejectAll(error:Error){for(const p of this.pending.values()){clearTimeout(p.timer);p.reject(error);}this.pending.clear();}
 private fail(reason:unknown){
  if(this.failure||this.closed)return;
  const error=reason instanceof Error?reason:Error(String(reason));this.failure=error;
  this.rejectAll(error);this.callbacks.error(error);
 }
 private receive(value:unknown){
  if(this.closed||this.failure)return;
  try{
   if(!record(value))throw Error('Invalid simulation response.');
   if(value.type==='frames'){
    if(!Array.isArray(value.frames)||value.frames.length<1||value.frames.length>2)throw Error('Invalid fleet publication.');
    for(const frame of value.frames){if(!record(frame))throw Error('Invalid fleet frame.');this.callbacks.frame(frame);}
    return;
   }
   if(value.type==='frame'){this.callbacks.frame(value);return;}
   if(value.type==='fatal'){this.fail(remoteError(value.error));return;}
   if(!Number.isSafeInteger(value.id))throw Error('Invalid simulation response identity.');
   const id=value.id as number,p=this.pending.get(id);if(!p)return;
   if(value.error){this.pending.delete(id);clearTimeout(p.timer);p.reject(remoteError(value.error));return;}
   // Keep ownership until decoding completes. A decode failure must reject
   // this request as well as every later request, never leave it unsettled.
   const decoded=this.callbacks.decode(value.value);
   this.pending.delete(id);clearTimeout(p.timer);p.resolve(decoded);
  }catch(error){this.fail(error);}
 }
 call(method:string,...args:unknown[]):Promise<unknown>{
  if(this.closed||this.failure)return Promise.reject(this.failure||Error('Simulation worker is closed.'));
  const id=++this.serial;
  return new Promise((resolve,reject)=>{
   const timeout=['advance','profile','combatTrial'].includes(method)?3600000:120000;
   const timer=setTimeout(()=>this.fail(Error('Simulation command timed out: '+method)),timeout);
   this.pending.set(id,{resolve,reject,timer});
   try{this.port.postMessage({id,method,args});}catch(error){this.fail(error);}
  });
 }
 close(){
  if(this.closed)return;this.closed=true;
  this.port.onmessage=null;this.port.onmessageerror=null;this.port.onerror=null;
  this.rejectAll(Error('Simulation worker closed.'));
 }
 status(){return{sequence:this.serial,pending:this.pending.size,closed:this.closed,failed:this.failure?.message??null};}
}
