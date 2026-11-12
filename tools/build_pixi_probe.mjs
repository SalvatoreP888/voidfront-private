import fs from 'node:fs';import path from 'node:path';import {build} from 'esbuild';
const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf074/pixi';fs.mkdirSync(out,{recursive:true});
await build({entryPoints:['engine/render/pixi-probe.ts'],bundle:true,format:'iife',globalName:'VFRendererProbe',target:'es2022',platform:'browser',outfile:path.join(out,'pixi-probe.js'),sourcemap:true,logLevel:'silent'});
console.log('Built full-scene Pixi 8.23.0 probe; excluded from the production bundle.');
