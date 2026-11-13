import {createFleetBalanceApi} from '../simulation/fleet-balance';
const api=createFleetBalanceApi();
const exported=api as typeof api & {workerSource():string};
exported.workerSource=()=>'('+createFleetBalanceApi.toString()+')()';
declare const __vfLegacyModule:{exports:unknown}|null;
if(__vfLegacyModule?.exports)__vfLegacyModule.exports=exported;
else(globalThis as unknown as {VFFleetBalance:typeof exported}).VFFleetBalance=exported;
