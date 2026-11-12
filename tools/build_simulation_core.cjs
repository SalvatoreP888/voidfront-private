'use strict';
// Compatibility registration only. The maintained canonical engine is an ES
// module in engine/simulation, bundled for both worker and fallback hosts.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),hash=file=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n?/g,'\n')).digest('hex');
const sourceHash=hash('modular/js/03-main.js'),kernelHash=hash('engine/simulation/kernel.js');
const output=path.join(root,'modular/js/51-simulation-core.js');
const source=`/* Registration of the maintained DOM-free engine. UI adapter SHA-256: ${sourceHash}. Kernel SHA-256: ${kernelHash}. */\n(function(root){'use strict';root.VFSimulationCore={sourceHash:${JSON.stringify(sourceHash)},kernelHash:${JSON.stringify(kernelHash)},create:host=>root.VFEngine.createSimulation(host)};})(globalThis);\n`;
if(process.argv.includes('--check')){if(!fs.existsSync(output)||fs.readFileSync(output,'utf8')!==source){console.error('STALE simulation registration; run node tools/build_simulation_core.cjs');process.exitCode=1;}else console.log('PASS maintained simulation kernel '+kernelHash);}
else{fs.writeFileSync(output,source);console.log('Built maintained simulation registration '+kernelHash);}
