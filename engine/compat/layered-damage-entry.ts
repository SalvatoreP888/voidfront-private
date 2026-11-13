import {createLayeredDamageApi} from '../simulation/layered-damage';
const api=createLayeredDamageApi();
const exported=api;
declare const __vfLegacyModule:{exports:unknown}|null;
if(__vfLegacyModule?.exports)__vfLegacyModule.exports=exported;
else(globalThis as unknown as {VFLayeredDamage:typeof exported}).VFLayeredDamage=exported;
