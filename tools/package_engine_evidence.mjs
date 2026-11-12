import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {ENGINE_ORACLE,sourceManifest,sha256} from './engine_evidence.mjs';
import {profiles} from './test-manifest.mjs';
if(execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim())throw Error('Commit the reviewable candidate before packaging evidence.');
const target=path.resolve(process.env.VF_PACKAGE_DIR||'/workspace/artifacts/vf074-engine-headroom');
fs.mkdirSync(target,{recursive:true});
function latest(profile){
 const root='_scratch/vf059/test-runs',candidates=fs.readdirSync(root).sort().reverse();
 for(const name of candidates){const file=path.join(root,name,'run.json');if(!fs.existsSync(file))continue;const run=JSON.parse(fs.readFileSync(file,'utf8'));if(run.profile===profile&&(profile!=='engine'||run.result==='passed'))return{directory:path.dirname(file),run};}
 throw Error('No completed '+profile+' verification run.');
}
const engine=latest('engine'),core=latest('core');
if(engine.run.steps.map(s=>s.id).join()!==profiles.engine.join())throw Error('Engine verification must cover the current profile inventory.');
const provenance=sourceManifest();
for(const [file,hash] of Object.entries(provenance.source))if(engine.run.sourceHashes[file]!==hash)throw Error('Engine verification predates the current product: '+file);
const cases=['pairs-final','column-pairs','profile-final','final-profile','lifecycle-main-final','lifecycle-worker-fixed','lifecycle-worker-final','oracle-format1-complete','oracle-format2-complete','archives','packet-pixels','packet-standalone-workspace','pixi','pixi-shared','performance-final','performance-recovery','stability-legacy','stability-packet','stability-packet-v3','stability-final','completion-diagnostic','material-transport','footage-final','research'];
for(const name of cases){const source=path.join('_scratch/vf074',name);if(!fs.existsSync(source))throw Error('Missing evidence: '+source);fs.cpSync(source,path.join(target,'verification',name),{recursive:true});}
fs.cpSync(engine.directory,path.join(target,'verification','engine-profile'),{recursive:true});
fs.cpSync(core.directory,path.join(target,'verification','core-profile'),{recursive:true});
execFileSync('git',['archive','--format=tar.gz','--output='+path.join(target,'source.tar.gz'),'HEAD']);
execFileSync('git',['archive','--format=tar.gz','--output='+path.join(target,'frozen-oracle.tar.gz'),ENGINE_ORACLE]);
fs.copyFileSync('Voidfront_Ancients_Ascendant.html',path.join(target,'Voidfront_Ancients_Ascendant.html'));
fs.copyFileSync('docs/VF074_ENGINE_HEADROOM.md',path.join(target,'VERIFICATION.md'));
fs.copyFileSync('docs/evidence/VF074_ENGINE_RESULTS.json',path.join(target,'RESULTS.json'));
fs.writeFileSync(path.join(target,'PROVENANCE.json'),JSON.stringify(provenance,null,2)+'\n');
fs.writeFileSync(path.join(target,'README.md'),`# VF-074 verification package

The full performance contract remains unqualified. The production transport is
legacy; packet-v3 is opt-in and Pixi is excluded from the shipping bundle.
See VERIFICATION.md for measured failures and remaining migration work.

Source commit: ${provenance.commit}
Correctness oracle: ${ENGINE_ORACLE}
Engine profile: ${engine.run.result}; ${engine.run.steps.length} steps.
Core profile: ${core.run.result}; inherited failures remain in its raw record.

source.tar.gz contains the modular game, standalone, maintained sources,
lockfiles, source maps and reproducible commands. frozen-oracle.tar.gz preserves
the independent correctness source. Clone the private repository with history
before running Git-based oracle checks; these source archives do not contain
credentials or Git metadata. Set CHROME_BIN to the installed browser.

Install with PUPPETEER_SKIP_DOWNLOAD=1 npm ci --prefix tools, then run
npm run test:engine --prefix tools. The verification folders retain unprofiled
paired samples, separate instrumented profiles/traces, heap snapshots, completed
15-minute wall-clock runs, the failed final stability attempt, screenshots and
matched-start footage. Raw JSON paths refer to the original checkout; their
files are retained under the corresponding verification folders in this package.
The pixi-shared folder is a rejected experiment, with its original source;
it is not the maintained renderer probe. Cloud runs cannot qualify Iris Xe.
`);
const files={};
function index(directory){for(const entry of fs.readdirSync(directory,{withFileTypes:true})){const file=path.join(directory,entry.name);if(entry.isDirectory())index(file);else if(file!==path.join(target,'SHA256.json'))files[path.relative(target,file)]=sha256(fs.readFileSync(file));}}
index(target);fs.writeFileSync(path.join(target,'SHA256.json'),JSON.stringify(files,null,2)+'\n');
const archive=target+'.tar.gz';execFileSync('tar',['-czf',archive,'-C',path.dirname(target),path.basename(target)]);
console.log(JSON.stringify({directory:target,archive,files:Object.keys(files).length,sha256:sha256(fs.readFileSync(archive)),referenceHardwareQualified:false}));
