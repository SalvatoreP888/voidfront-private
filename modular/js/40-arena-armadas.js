/* Deterministic opening fleets and collision-safe local reinforcement slots.
 * This module plans positions only. Existing ships, weapons and fixed-step
 * motion own every actor and its combat; no presentation state drives physics. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFArenaArmadas=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const VERSION=3;
 const counts=Object.freeze({fighter:96,bomber:24,frigate:12,destroyer:10,cruiser:8,battleship:6,carrier:4,flagship:2,bastion:2,spear:4,dronetender:2,biterbroodship:2});
 const reserves=Object.freeze({fighter:12,bomber:6,frigate:2,destroyer:2,cruiser:2,battleship:2,carrier:1,flagship:1,bastion:1,spear:2,dronetender:1,biterbroodship:1});
 function stock(allowed,reinforcement=false){const rows=[];for(const type of allowed){if(type==='biter')continue;for(let i=0;i<((reinforcement?reserves:counts)[type]??2);i++)rows.push({type});}return rows;}
 function pack(rows,span,gap){
  const columns=[];let column=null;
  for(const row of rows){const h=row.r*2+gap;if(!column||column.height+h>span){column={rows:[],height:0,r:0};columns.push(column);}column.rows.push({...row,y:column.height+row.r});column.height+=h;column.r=Math.max(column.r,row.r);}
  let width=0,height=0;const points=[];
  for(const col of columns){for(const row of col.rows)points.push({...row,depth:width+col.r,y:row.y-(col.height-gap)/2});width+=col.r*2+gap;height=Math.max(height,col.height-gap);}
  return{points,width:Math.max(0,width-gap),height};
 }
 function layout(plans,radii){
  const maxR=Math.max(20,...radii.flat()),capitals=Math.max(...plans.map(rows=>rows.filter(row=>!['fighter','bomber'].includes(row.type)).length));
  const span=Math.max(4300,Math.ceil(Math.sqrt(capitals))*maxR*2.4),sides=[];
  for(let team=0;team<2;team++){
   const bands=[[],[],[]];plans[team].forEach((row,index)=>bands[['fighter','bomber'].includes(row.type)?0:['carrier','dronetender','biterbroodship'].includes(row.type)?2:1].push({index,r:radii[team][index]}));
   let depth=0,height=0;const points=new Array(plans[team].length);
   for(const band of bands){if(!band.length)continue;const p=pack(band,span,band===bands[0]?32:64);for(const row of p.points)points[row.index]={depth:depth+row.depth,y:row.y};depth+=p.width+180;height=Math.max(height,p.height);}
   sides.push({points,depth:Math.max(0,depth-180),height});
  }
  const depth=Math.max(...sides.map(s=>s.depth)),height=Math.max(6000,...sides.map(s=>s.height+1200)),width=Math.max(7600,6400+depth*2+1200),corridor=width-depth*2-1200;
  if(width>140000||height>80000)throw Error('This armada exceeds the physical arena. Reduce the requested fleet.');
  const bounds={x:71000-width/2,y:42000-height/2,w:width,h:height};
  const positions=sides.map((side,team)=>side.points.map(p=>({x:71000+(team?1:-1)*(corridor/2+p.depth),y:42000+p.y})));
  return{bounds,positions,corridor};
 }
 function inside(b,x,y,r,pad=20){return Number.isFinite(x)&&Number.isFinite(y)&&x-r>=b.x+pad&&y-r>=b.y+pad&&x+r<=b.x+b.w-pad&&y+r<=b.y+b.h-pad;}
 function slot(b,x,y,r,clear){
  if(!Number.isFinite(x)||!Number.isFinite(y)||x<b.x||x>b.x+b.w||y<b.y||y>b.y+b.h||b.w<r*2+40||b.h<r*2+40)return null;
  const clamp=(v,a,z)=>Math.max(a,Math.min(z,v)),cx=clamp(x,b.x+r+20,b.x+b.w-r-20),cy=clamp(y,b.y+r+20,b.y+b.h-r-20);
  if(clear(cx,cy,r))return{x:cx,y:cy};
  for(let ring=1;ring<=45;ring++){const distance=ring*(r*.65+22),steps=Math.min(80,12+ring*3);for(let i=0;i<steps;i++){const a=i/steps*Math.PI*2,px=cx+Math.cos(a)*distance,py=cy+Math.sin(a)*distance;if(inside(b,px,py,r)&&clear(px,py,r))return{x:px,y:py};}}
  return null;
 }
 return Object.freeze({VERSION,counts,reserves,stock,layout,inside,slot});
});
