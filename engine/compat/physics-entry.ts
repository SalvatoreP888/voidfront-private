/** Historical browser/CommonJS owner supplied by the build. */
import {createPhysicsApi} from '../simulation/physics';
const api=createPhysicsApi();
declare const __vfLegacyModule:{exports:unknown}|null;
if(__vfLegacyModule?.exports)__vfLegacyModule.exports=api;
else(globalThis as unknown as {VFLivingPhysics:typeof api}).VFLivingPhysics=api;
