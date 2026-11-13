import {createFleetTacticsApi} from '../simulation/fleet-tactics';
const api=createFleetTacticsApi();
const exported=api;
declare const __vfLegacyModule:{exports:unknown}|null;
if(__vfLegacyModule?.exports)__vfLegacyModule.exports=exported;
else(globalThis as unknown as {VFFleetTactics:typeof exported}).VFFleetTactics=exported;
