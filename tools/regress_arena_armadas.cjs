// Independent geometry and roster contracts; browser gates own real combat.
'use strict';
const assert=require('node:assert/strict'),A=require('../modular/js/40-arena-armadas.js');let checks=0;
const check=(name,condition)=>{assert.ok(condition,name);checks++;};
const types=['fighter','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship'];
const expected={fighter:96,bomber:24,frigate:12,destroyer:10,cruiser:8,battleship:6,carrier:4,flagship:2};
const fleet=A.stock(types),histogram=rows=>Object.fromEntries(types.map(t=>[t,rows.filter(r=>r.type===t).length]));
assert.deepEqual(histogram(fleet),expected);checks++;
check('Full stock armada has 162 individually simulated actors',fleet.length===162);
check('Organisms that require a broodship are never freely spawned',A.stock(['biter','cruiser']).every(r=>r.type!=='biter'));
check('Capital-only fleets do not gain forbidden craft',A.stock(['cruiser','battleship','carrier','flagship']).every(r=>!['fighter','bomber'].includes(r.type)));
check('Reinforcement task force includes strike craft and warships',A.stock(types,true).some(r=>r.type==='fighter')&&A.stock(types,true).some(r=>r.type==='battleship'));
for(const scale of [1,2,4])for(const a of [types,types.slice(2),['fighter','bomber','frigate','cruiser']])for(const b of [types,types.slice(2),['fighter','bomber','frigate','cruiser']]){
 const plans=[A.stock(a),A.stock(b)],radii=plans.map(rows=>rows.map(r=>scale*(r.type==='fighter'?3:r.type==='bomber'?8:35+types.indexOf(r.type)*9))),result=A.layout(plans,radii),actors=[];
 for(let team=0;team<2;team++){
  check('Every requested actor receives a finite, inside-bounds placement',result.positions[team].length===plans[team].length&&result.positions[team].every((p,i)=>A.inside(result.bounds,p.x,p.y,radii[team][i])));
  check('Each team starts on its own end with a clear approach corridor',result.positions[team].every(p=>team?p.x>71000+result.corridor/2:p.x<71000-result.corridor/2));
  result.positions[team].forEach((p,i)=>actors.push({...p,r:radii[team][i]}));
 }
 check('Physical hull circles never overlap',actors.every((s,i)=>actors.slice(i+1).every(t=>Math.hypot(s.x-t.x,s.y-t.y)>=s.r+t.r+10)));
 check('Arena remains within the real world',result.bounds.x>=0&&result.bounds.y>=0&&result.bounds.x+result.bounds.w<=144000&&result.bounds.y+result.bounds.h<=84000);
 assert.deepEqual(A.layout(plans,radii),result);checks++;
}
const bounds={x:0,y:0,w:2000,h:1000},obstacle={x:1000,y:500,r:100},clear=(x,y,r)=>Math.hypot(x-obstacle.x,y-obstacle.y)>=r+obstacle.r+10;
const slot=A.slot(bounds,1000,500,40,clear);check('Occupied cursor finds a clear local slot',slot&&A.inside(bounds,slot.x,slot.y,40)&&clear(slot.x,slot.y,40));
assert.deepEqual(A.slot(bounds,1000,500,40,clear),slot);checks++;
for(const point of [[-1,500],[2001,500],[1000,-1],[1000,1001],[NaN,500],[1000,Infinity]])check('Outside or nonfinite requests cannot place actors',A.slot(bounds,...point,40,()=>true)===null);
check('A full arena reports no slot instead of overlapping or escaping',A.slot(bounds,1000,500,40,()=>false)===null);
check('Oversize physical hull cannot enter a tiny arena',A.slot({x:0,y:0,w:100,h:100},50,50,80,()=>true)===null);
console.log(`PASS ${checks} arena armada roster, geometry and placement contracts`);
