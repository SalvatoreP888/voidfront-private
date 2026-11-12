/* VF065: original fleet registrations and canonical pure save validators.
 * Existing registrations and physical blueprints remain independent. */
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const ordered=node?['28-prismatic-synod.js','29-obsidian-dominion.js','30-free-worlds.js','31-sporehost-communion.js','32-assimilation-conclave.js','41-grave-tide.js'].map(name=>require('./'+name)):[root.VFPrismaticSynod,root.VFObsidianDominion,root.VFFreeWorlds,root.VFSporehost,root.VFAssimilationConclave,root.VFGraveTide];
 const built=factory(ordered),api=Object.freeze({...built,workerSource(){return '('+factory.toString()+')(['+ordered.map(m=>m.workerSource()).join(',')+'])';}});
 if(node)module.exports=api;else root.VFSciFiFleets=api;
})(typeof globalThis==='object'?globalThis:this,function(ordered){
 'use strict';
 const VERSION='sci-fi-v1',factionKeys=['synod','dominion','freeworlds','sporehost','conclave','gravetide'],classes=['fighter','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship'];
 if(ordered.length!==6||ordered.some((m,i)=>!m||m.faction?.key!==factionKeys[i]))throw Error('The science-fiction fleet modules are incomplete.');
 const modules=Object.freeze(Object.fromEntries(factionKeys.map((key,i)=>[key,ordered[i]]))),factions=Object.freeze(Object.fromEntries(factionKeys.map(key=>[key,modules[key].faction])));
 const specs=[],weapons={},owners=new Map();
 for(const key of factionKeys){const m=modules[key];if(m.classes.join('|')!==classes.join('|')||m.specs.length!==4||Object.keys(m.weapons).length!==4)throw Error('Invalid fleet registration: '+key);
  for(const spec of m.specs){if(owners.has(spec[0])||!m.weapons[spec[0]])throw Error('Duplicate or unsupported fleet mount: '+spec[0]);owners.set(spec[0],m);specs.push(spec);}
  for(const [kind,kit]of Object.entries(m.weapons)){if(kit.fleet!==key||kit.expansion!==true)throw Error('A fleet weapon has no physical owner.');weapons[kind]=kit;}
 }
 Object.freeze(specs);Object.freeze(weapons);Object.freeze(factionKeys);Object.freeze(classes);
 function moduleForFaction(key){return Object.hasOwn(modules,key)?modules[key]:null;}
 function moduleForWeapon(kind){return owners.get(kind)||null;}
 function initMount(kind){const m=moduleForWeapon(kind);if(!m)throw Error('Unknown fleet mount.');return m.initMount(kind);}
 function validateMount(m,kit,options={}){const owner=moduleForFaction(kit?.fleet);if(!owner)throw Error('A fleet mount has no registered owner.');const limit=options.maxCooldown;if(Number.isFinite(limit)){if(!m||!Number.isFinite(m.cooldown)||m.cooldown<0||m.cooldown>Math.max(kit.cd,limit))throw Error('Invalid fleet salvo cooldown.');owner.validateMount({...m,cooldown:0},kit);return m;}return owner.validateMount(m,kit);}
 function updateMount(m,kit,host){const owner=moduleForFaction(kit?.fleet);if(!owner)throw Error('A fleet mount has no registered owner.');return owner.updateMount(m,kit,host);}
 function validateSnapshot(input){
  if(!input||typeof input!=='object'||Array.isArray(input)||input.version!==VERSION||Object.keys(input).some(k=>!['version','freeworlds','sporehost','conclave','gravetide'].includes(k)))throw Error('Invalid science-fiction arsenal state.');
  for(const key of ['freeworlds','sporehost','conclave']){if(!Object.hasOwn(input,key))throw Error('A fleet controller is missing.');modules[key].validate(input[key]);}
  modules.gravetide.validate(input.gravetide??modules.gravetide.empty());return JSON.parse(JSON.stringify({...input,gravetide:input.gravetide??modules.gravetide.empty()}));
 }
 function definition(key,base,type){return moduleForFaction(key)?.definition(base,type)||base;}
 function nativeScale(ship){return moduleForFaction(ship.factionKey)?.nativeScale(ship)||1;}
 function goal(s,t,d,p,nearby,sim){return moduleForFaction(s.factionKey)?.goal(s,t,d,p,nearby,sim)||null;}
 function uses(bp){return bp?.parts?.some(p=>owners.has(p.kind))===true;}
 return Object.freeze({VERSION,factionKeys,keys:factionKeys,classes,modules,byKey:modules,factions,specs,weapons,moduleForFaction,moduleForWeapon,initMount,validateMount,updateMount,validateSnapshot,definition,nativeScale,goal,uses});
});
