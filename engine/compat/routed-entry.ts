/** Historical browser/CommonJS surface; the build supplies the outer module
 * port so esbuild cannot accidentally synthesize a private CommonJS owner. */
import {VERSION,topology,blueprintPlan,create,serviceRefit} from '../simulation/routed-systems';
const api={VERSION,topology,blueprintPlan,create,serviceRefit};
declare const __vfLegacyModule:{exports:unknown}|null;
if(__vfLegacyModule?.exports)__vfLegacyModule.exports=api;
else(globalThis as unknown as {VFShipSystems:typeof api}).VFShipSystems=api;
