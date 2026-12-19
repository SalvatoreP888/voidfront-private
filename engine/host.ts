import type {EngineHost,CommittedTick,ExecutionStatus} from './contracts';
export interface RpcChannel {call(method:string,...args:unknown[]):Promise<unknown>;close():void}
/** Both worker and MessageChannel fallback implement this same async API. */
export function engineHost<State=unknown,Save=unknown>(rpc:RpcChannel):EngineHost<State,Save>{
 return{start:configuration=>rpc.call('__v3.start',configuration),load:save=>rpc.call('__v3.load',save),capture:()=>rpc.call('__v3.capture') as Promise<Save>,
  advance:ticks=>rpc.call('advance',ticks) as Promise<CommittedTick>,barrier:()=>rpc.call('barrier') as Promise<ExecutionStatus>,committed:()=>rpc.call('committed') as Promise<ExecutionStatus>,inspect:id=>rpc.call('inspect',id),snapshot:()=>rpc.call('snapshot') as Promise<State>,close:()=>rpc.close()};
}
