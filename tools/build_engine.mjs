import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url));
const normalize={name:'canonical-newlines',setup(build){build.onLoad({filter:/\.(?:ts|js|json)$/},args=>({contents:fs.readFileSync(args.path,'utf8').replace(/\r\n?/g,'\n'),loader:path.extname(args.path)==='.ts'?'ts':path.extname(args.path)==='.json'?'json':'js'}));}};
const result=await build({absWorkingDir:root,entryPoints:['engine/index.ts'],bundle:true,write:false,format:'iife',globalName:'VFEngine',target:'es2022',platform:'browser',sourcemap:'external',sourcesContent:true,legalComments:'inline',metafile:true,plugins:[normalize],outfile:path.join(root,'modular/js/60-engine.js'),logLevel:'silent'});
for(const file of result.outputFiles){if(process.argv.includes('--check')){if(!fs.existsSync(file.path)||!Buffer.from(file.contents).equals(fs.readFileSync(file.path)))throw Error('Stale engine bundle: '+file.path);}else fs.writeFileSync(file.path,file.contents);}
console.log('PASS strict-module engine bundle '+(process.argv.includes('--check')?'matches source':'built'));
const pins=JSON.parse(fs.readFileSync(path.join(root,'tools/package.json'),'utf8')).devDependencies;
const hash=file=>createHash('sha256').update(fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n?/g,'\n')).digest('hex');
const modules=JSON.parse(fs.readFileSync(path.join(root,'engine/worker/dependencies.json'),'utf8'));
const scripts=[...fs.readFileSync(path.join(root,'modular/index.html'),'utf8').matchAll(/<script src="(js\/[^\"]+)"/g)].map(m=>m[1]),cut=scripts.indexOf('js/03-main.js');
const expected=scripts.slice(0,cut).filter(p=>!/^js\/(01-compute|02-renderer|18-input-controller|37-sci-fi-inspector|53-simulation-worker)\.js$/.test(p));
if(JSON.stringify(modules)!==JSON.stringify(expected))throw Error('Worker dependency catalogue and shipping module graph disagree.');
const inputs=[...Object.keys(result.metafile.inputs),'engine/simulation/kernel.d.ts','engine/worker/diagnostics.d.ts','engine/tsconfig.json','tools/build_engine.mjs','tools/build_simulation_core.cjs','tools/package.json','tools/package-lock.json'].sort();
const manifest=JSON.stringify({builder:'engine-headroom-v1',target:'es2022',format:'iife',minified:false,toolchain:{typescript:pins.typescript,esbuild:pins.esbuild},inputs:Object.fromEntries(inputs.map(file=>[file,hash(file)]))},null,2)+'\n',file=path.join(root,'tools/engine_build_manifest.json');
if(process.argv.includes('--check')){if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==manifest)throw Error('Stale engine build manifest.');}else fs.writeFileSync(file,manifest);
