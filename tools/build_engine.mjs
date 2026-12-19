import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
const require=createRequire(import.meta.url);
const root=fileURLToPath(new URL('../',import.meta.url));
const normalize={name:'canonical-newlines',setup(build){build.onLoad({filter:/\.(?:ts|js|json)$/},args=>({contents:fs.readFileSync(args.path,'utf8').replace(/\r\n?/g,'\n'),loader:path.extname(args.path)==='.ts'?'ts':path.extname(args.path)==='.json'?'json':'js'}));}};
const entries={'60-engine':'engine/compat/engine-entry.ts','47-routed-systems':'engine/compat/routed-entry.ts','46-living-physics':'engine/compat/physics-entry.ts','55-layered-damage':'engine/compat/layered-damage-entry.ts','56-fleet-tactics':'engine/compat/fleet-tactics-entry.ts','57-fleet-balance':'engine/compat/fleet-balance-entry.ts'};
const result=await build({absWorkingDir:root,entryPoints:entries,bundle:true,write:false,format:'iife',banner:{js:'"use strict";\nvar VFEngine;'},target:'es2022',platform:'browser',sourcemap:'external',sourcesContent:true,legalComments:'inline',metafile:true,plugins:[normalize],outdir:path.join(root,'modular/js'),logLevel:'silent'});
// CommonJS is a compatibility host, not another module system inside the
// simulation. Keep its owner outside esbuild's graph and preserve source maps.
const prefix='(function(__vfLegacyModule){\n',suffix='\n})(typeof module==="object"&&module.exports?module:null);\n';
const compatibilityEntries=new Set(Object.keys(entries).filter(name=>name!=='60-engine'));
for(const file of result.outputFiles){
 let contents=Buffer.from(file.contents);
 if(compatibilityEntries.has(path.basename(file.path).replace(/\.js(?:\.map)?$/,''))){
  if(file.path.endsWith('.js'))contents=Buffer.from(prefix+file.text+suffix);
  else if(file.path.endsWith('.js.map')){const map=JSON.parse(file.text);map.mappings=';'+map.mappings;contents=Buffer.from(JSON.stringify(map));}
 }
 if(process.argv.includes('--check')){if(!fs.existsSync(file.path)||!contents.equals(fs.readFileSync(file.path)))throw Error('Stale engine bundle: '+file.path);}else fs.writeFileSync(file.path,contents);
}
console.log('PASS strict-module engine bundle '+(process.argv.includes('--check')?'matches source':'built'));
const pins=JSON.parse(fs.readFileSync(path.join(root,'tools/package.json'),'utf8')).devDependencies;
const installed={typescript:JSON.parse(fs.readFileSync(require.resolve('typescript/package.json'),'utf8')).version,esbuild:JSON.parse(fs.readFileSync(require.resolve('esbuild/package.json'),'utf8')).version};
if(pins.typescript!==installed.typescript||pins.esbuild!==installed.esbuild)throw Error(`Installed toolchain differs from tools/package.json: ${JSON.stringify(installed)} vs tsc ${pins.typescript} esbuild ${pins.esbuild}`);
const hash=file=>createHash('sha256').update(fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n?/g,'\n')).digest('hex');
const modules=JSON.parse(fs.readFileSync(path.join(root,'engine/worker/dependencies.json'),'utf8'));
const scripts=[...fs.readFileSync(path.join(root,'modular/index.html'),'utf8').matchAll(/<script src="(js\/[^\"]+)"/g)].map(m=>m[1]),cut=scripts.indexOf('js/03-main.js');
const expected=scripts.slice(0,cut).filter(p=>!/^js\/(01-compute|02-renderer|18-input-controller|37-sci-fi-inspector|53-simulation-worker)\.js$/.test(p));
if(JSON.stringify(modules)!==JSON.stringify(expected))throw Error('Worker dependency catalogue and shipping module graph disagree.');
// Type-only imports are erased from esbuild's runtime graph. Include every
// strict-project source so changing a port/type also changes provenance.
const typeFiles=fs.readdirSync(path.join(root,'engine'),{recursive:true}).filter(file=>/\.(?:ts|json)$/.test(file)).map(file=>'engine/'+file.replaceAll('\\','/'));
const inputs=[...new Set([...Object.keys(result.metafile.inputs),...typeFiles,'engine/simulation/kernel.d.ts','engine/worker/diagnostics.d.ts','engine/tsconfig.json','tools/build_engine.mjs','tools/build_simulation_core.cjs','tools/package.json','tools/package-lock.json'])].sort();
const manifest=JSON.stringify({builder:'engine-headroom-v2',entries:Object.values(entries),target:'es2022',format:'iife',minified:false,toolchain:{typescript:installed.typescript,esbuild:installed.esbuild},inputs:Object.fromEntries(inputs.map(file=>[file,hash(file)]))},null,2)+'\n',file=path.join(root,'tools/engine_build_manifest.json');
if(process.argv.includes('--check')){if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==manifest)throw Error('Stale engine build manifest.');}else fs.writeFileSync(file,manifest);
