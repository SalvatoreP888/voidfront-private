/** Preserve the script API while ES modules own the dependency graph.
 * The build declares the historical var in its embedding scope before installing its value. */
import * as Engine from '../index';
const api={} as typeof Engine&{readonly __esModule:boolean};
Object.defineProperty(api,'__esModule',{value:true});
for(const name of Object.keys(Engine) as (keyof typeof Engine)[])Object.defineProperty(api,name,{get:()=>Engine[name],enumerable:true});
declare let VFEngine:typeof api;
VFEngine=api;
