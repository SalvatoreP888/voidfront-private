// Prepare exact prior/candidate sources outside the shipping graph.
import fs from 'node:fs';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';
const baseline='5591df0ee894448fe5b1a502c8900ee1a11337d8',out='_scratch/vf085/prototype',source=execFileSync('git',['show',baseline+':modular/js/13-combat-refinement.js'],{encoding:'utf8'});
const before=`    const p=field.rounds[ctKeep[k]],r=CT_ARENA+k*CT_SCAN_STRIDE;
    F[r/8]=p.x;F[(r+8)/8]=p.y;F[(r+16)/8]=p.vx;F[(r+24)/8]=p.vy;
    F[(r+32)/8]=(p.maxAge??Infinity)-(p.age||0);
    F[(r+40)/8]=s.r+(p.r||0)+6+(p.blastRadius||0)*.25;
    F[(r+48)/8]=(p.damage||0)/Math.max(1,s.d.hp);`;
const after=`    const p=field.rounds[ctKeep[k]],r=CT_ARENA/8+k*(CT_SCAN_STRIDE/8);
    F[r]=p.x;F[r+1]=p.y;F[r+2]=p.vx;F[r+3]=p.vy;
    F[r+4]=(p.maxAge??Infinity)-(p.age||0);
    F[r+5]=s.r+(p.r||0)+6+(p.blastRadius||0)*.25;
    F[r+6]=(p.damage||0)/Math.max(1,s.d.hp);`;
assert.equal(source.split(before).length,2);const candidate=source.replace(before,after),sha=s=>createHash('sha256').update(s).digest('hex');fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(out+'/baseline.cjs',source);fs.writeFileSync(out+'/element-index.cjs',candidate);fs.writeFileSync(out+'/sources.json',JSON.stringify({baseline,sourceSHA256:sha(source),candidateSHA256:sha(candidate),shippingEnabled:false},null,2)+'\n');console.log('Prepared source-only packing experiment; shipping files unchanged.');
