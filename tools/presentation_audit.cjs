'use strict';
const fs=require('node:fs'),acorn=require('acorn');
function walk(node,visit){if(!node||typeof node!=='object')return;visit(node);for(const [key,value]of Object.entries(node)){if(key==='loc')continue;if(Array.isArray(value))for(const child of value)walk(child,visit);else if(value&&typeof value.type==='string')walk(value,visit);}}
const parse=file=>acorn.parse(fs.readFileSync(file,'utf8'),{ecmaVersion:'latest',sourceType:'module',locations:true});
function audit(){
 const main=parse('modular/js/03-main.js'),functions=new Map();walk(main,node=>{if(node.type==='FunctionDeclaration')functions.set(node.id.name,node);});
 const roots=['render','renderScene','updateHUD','drawInterior','shipArt','engineArt','hullSprite','shipLabel','drawCombatGuides'];
 for(const name of functions.keys())if(/^(draw|film|director|showShip|updateInspector|renderShip)/.test(name))roots.push(name);
 const visited=new Set(),queue=[...roots],keys=new Set(['id','type','team','alive','isWreck','x','y','px','py','vx','vy','pvx','pvy','angle','pangle','turret','r','hp','shield','structure','model','modelKey','vox','d','bodyMass','bodyInertia','inertia','comX','comY','componentState','physical','_gen','factionKey','massReference','lastVelocityReason','velocityEvents']);
 const reads=[];
 function read(node,file,owner){if(node.type==='Literal'&&typeof node.value==='string'&&/^[A-Za-z_$][\w$]*$/.test(node.value)){keys.add(node.value);reads.push({file,line:node.loc.start.line,key:node.value});return;}if(node.type==='ObjectPattern'){for(const property of node.properties)if(property.type==='Property'){const key=property.key.name??property.key.value;if(typeof key==='string'){keys.add(key);reads.push({file,line:property.loc.start.line,key});}}return;}if(node.type!=='MemberExpression')return;const key=!node.computed?node.property.name:node.property.type==='Literal'&&typeof node.property.value==='string'?node.property.value:null;if(key){keys.add(key);reads.push({file,line:node.loc.start.line,key,receiver:node.object.type==='Identifier'?node.object.name:null,owner});}}
 while(queue.length){const name=queue.shift();if(visited.has(name)||!functions.has(name))continue;visited.add(name);walk(functions.get(name),node=>{read(node,'modular/js/03-main.js',name);if(node.type==='Identifier'&&functions.has(node.name)&&!visited.has(node.name))queue.push(node.name);});}
 // Include UI/property readers and faction presentation helpers conservatively;
 // these modules also contain non-view helpers, so extra fields are intentional.
 const modules=fs.readdirSync('modular/js').filter(name=>/art|presentation|cinematic|room|inspector|workspace|observatory|weapon-feel|ui\.js|input-controller|hud-metrics|^(14-|2[4-9]-|3[0-4]-|41-)/.test(name));
 for(const name of modules){const file='modular/js/'+name;walk(parse(file),node=>read(node,file));}
 return{version:1,roots:[...new Set(roots)].sort(),functions:[...visited].sort(),modules,fields:[...keys].sort(),reads};
}
module.exports={audit};
if(require.main===module){const result=audit();if(process.argv.includes('--write')){fs.mkdirSync('engine/presentation',{recursive:true});fs.writeFileSync('engine/presentation/actor-fields.json',JSON.stringify({version:1,fields:result.fields},null,2)+'\n');}console.log(JSON.stringify({functions:result.functions.length,modules:result.modules.length,fields:result.fields.length}));}
