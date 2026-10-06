// Frozen VF-045 reference algorithms (f1fef09), deliberately unoptimized.
// Tests compare exact candidate order and every voxel contact field.
export function makeGridReference(){
 const v2Engine={queryCache:false};
class Grid{constructor(cell){this.cell=cell;this.cells=new Map();this.active=[];this.builds=0;this.inserts=0;this.maxOccupancy=0;this.totalCandidates=0;this.lastCandidates=0;}key(x,y){return y*16384+x;}build(items){this.builds++;for(const a of this.active)a.length=0;this.active.length=0;for(const q of items){if(q.alive===false||q.transit)continue;const k=this.key(Math.floor(q.x/this.cell),Math.floor(q.y/this.cell));let bucket=this.cells.get(k);if(!bucket){bucket=[];this.cells.set(k,bucket);}if(!bucket.length)this.active.push(bucket);bucket.push(q);if(bucket.length>this.maxOccupancy)this.maxOccupancy=bucket.length;}
 // Release abandoned buckets from visited-but-now-empty cells so the Map cannot grow with the world's
 // traversed area. Live buckets stay untouched (same rule as the biter grid's prune).
 if(this.cells.size>Math.max(256,this.active.length*4)){const live=new Map();for(const a of this.active)if(a.length)live.set(this.key(Math.floor(a[0].x/this.cell),Math.floor(a[0].y/this.cell)),a);this.cells=live;}}insert(q){if(q.alive===false||q.transit)return;this.inserts++;const k=this.key(Math.floor(q.x/this.cell),Math.floor(q.y/this.cell));let a=this.cells.get(k);if(!a){a=[];this.cells.set(k,a);}if(!a.length)this.active.push(a);a.push(q);}near(x,y,r,out=[]){if(v2Engine.queryCache&&r>=this.cell*2)return V2Core.gridNear(this,x,y,r,out);out.length=0;const c=this.cell,iy0=Math.floor((y-r)/c),iy1=Math.floor((y+r)/c),ix0=Math.floor((x-r)/c),ix1=Math.floor((x+r)/c);for(let iy=iy0;iy<=iy1;iy++)for(let ix=ix0;ix<=ix1;ix++){const b=this.cells.get(this.key(ix,iy));if(b)for(const q of b)out.push(q);}this.lastCandidates=out.length;this.totalCandidates+=out.length;return out;}nearHull(x,y,r,reach,out=[]){out.length=0;const c=this.cell,iy0=Math.floor((y-r)/c),iy1=Math.floor((y+r)/c),ix0=Math.floor((x-r)/c),ix1=Math.floor((x+r)/c);for(let iy=iy0;iy<=iy1;iy++)for(let ix=ix0;ix<=ix1;ix++){const b=this.cells.get(this.key(ix,iy));if(b)for(const q of b){const limit=q.r*1.25+reach;if(Math.abs(q.x-x)>limit||Math.abs(q.y-y)>limit)continue;out.push(q);}}this.lastCandidates=out.length;this.totalCandidates+=out.length;return out;}}
 return Grid;
}
export function makeTraceReference(hullData,clamp){
function slabTrace(ax,ay,bx,by,left,top,right,bottom){
 const dx=bx-ax,dy=by-ay;let lo=0,hi=1,nx=0,ny=0;
 if(Math.abs(dx)<1e-12){if(ax<left||ax>right)return null;}else{let a=(left-ax)/dx,b=(right-ax)/dx,n=-1;if(a>b){[a,b]=[b,a];n=1;}if(a>lo){lo=a;nx=n;ny=0;}hi=Math.min(hi,b);}
 if(Math.abs(dy)<1e-12){if(ay<top||ay>bottom)return null;}else{let a=(top-ay)/dy,b=(bottom-ay)/dy,n=-1;if(a>b){[a,b]=[b,a];n=1;}if(a>lo){lo=a;nx=0;ny=n;}hi=Math.min(hi,b);}
 if(lo>hi||hi<0||lo>1)return null;if(!nx&&!ny){const d=Math.hypot(dx,dy)||1;nx=-dx/d;ny=-dy/d;}
 return{t:Math.max(0,lo),exit:Math.min(1,hi),nx,ny};
}
function traceHullWide(s,p,ex,ey,t0=0,t1=1){
 const v=hullData(s),ca=Math.cos(s.angle),sa=Math.sin(s.angle),px=(s.px??s.x)+(s.x-(s.px??s.x))*t0,py=(s.py??s.y)+(s.y-(s.py??s.y))*t0,qx=(s.px??s.x)+(s.x-(s.px??s.x))*t1,qy=(s.py??s.y)+(s.y-(s.py??s.y))*t1;
 const ax=((p.x-px)*ca+(p.y-py)*sa)/v.cs+v.nx/2,ay=(-(p.x-px)*sa+(p.y-py)*ca)/v.cs+v.ny/2,bx=((ex-qx)*ca+(ey-qy)*sa)/v.cs+v.nx/2,by=(-(ex-qx)*sa+(ey-qy)*ca)/v.cs+v.ny/2,r=(p.r||0)/v.cs;
 if(Math.max(ax,bx)+r<0||Math.min(ax,bx)-r>v.nx||Math.max(ay,by)+r<0||Math.min(ay,by)-r>v.ny)return null;
 const x0=clamp(Math.floor(Math.min(ax,bx)-r),0,v.nx-1),x1=clamp(Math.floor(Math.max(ax,bx)+r),0,v.nx-1),y0=clamp(Math.floor(Math.min(ay,by)-r),0,v.ny-1),y1=clamp(Math.floor(Math.max(ay,by)+r),0,v.ny-1);
 let best=null;
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const z=v.top[x+y*v.nx];if(z<0)continue;const h=slabTrace(ax,ay,bx,by,x-r,y-r,x+1+r,y+1+r);if(h&&(!best||h.t<best.t))best={...h,i:x+y*v.nx+z*v.plane,x,y,z};}
 if(best){const nx=best.nx,ny=best.ny;best.nx=nx*ca-ny*sa;best.ny=nx*sa+ny*ca;}
 return best;
}
 return traceHullWide;
}

export function makeNeighborReference(systemOf){
 return function(s,near,small,fighter,tacticalPilot,safetyPad,dx,dy,dd){
  const sysS=systemOf(s),grp=s.group;
  let sepX=0,sepY=0,cohX=0,cohY=0,avx=0,avy=0,n=0,closeObstacle=false;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 for(const o of near){if(o===s||!o.alive||o.transit)continue;
  const ox=s.x-o.x,oy=s.y-o.y,safe=s.r+o.r+safetyPad;
  // VF-038: coarse buckets include distant ships. Every steering influence is
  // inside safe+180, except cohesion's fixed 240 radius. The extra unit makes
  // this axis-only rejection conservative at floating-point boundaries. Keep
  // original candidate order and exact hypot/squared-distance tests below;
  // arriving ships still participate in the smoothing safety check.
  const reach=Math.max(small?240:0,safe+180)+1;
  if(Math.abs(ox)>reach||Math.abs(oy)>reach)continue;
  const closeReach=s.r+o.r+22;
  if(tacticalPilot&&!closeObstacle&&Math.abs(ox)<=closeReach+1&&Math.abs(oy)<=closeReach+1&&dist(s,o)<closeReach)closeObstacle=true;
  if(o.warp>0)continue;
  const d2=ox*ox+oy*oy;
  if(d2<safe*safe){const od=Math.sqrt(d2)||.1,f=(safe-od)/safe;sepX+=ox/od*f;sepY+=oy/od*f;}
  // Relative motion contributes only inside this radius. Keep the original
  // arithmetic and iteration order for contributors; avoid it for other cells.
  if(d2<(safe+180)**2){const rvx=s.vx-o.vx,rvy=s.vy-o.vy,rv2=rvx*rvx+rvy*rvy;
   if(rv2>1){const tau=clamp(-(ox*rvx+oy*rvy)/rv2,0,2.3),xx=ox+rvx*tau,yy=oy+rvy*tau,dd2=xx*xx+yy*yy;
    if(tau>.08&&dd2<safe*safe){const close=Math.sqrt(dd2)||1,f=(1-Math.min(1,close/safe))*(fighter?.60:.45);sepX+=(close>1?xx/close:-dy/dd)*f;sepY+=(close>1?yy/close:dx/dd)*f;}}}
  if(fighter&&s.battle&&o.team!==s.team&&o.r>=20&&d2<(o.r+170)**2){const od=Math.sqrt(d2)||1,f=(1-Math.min(1,(od-o.r)/170))*.55*(s.factionKey==='imperium'?.35:1);sepX+=ox/od*f;sepY+=oy/od*f;}
  if(small&&o.group&&grp&&o.group===grp&&systemOf(o)===sysS&&d2<240*240&&n<20){cohX+=o.px;cohY+=o.py;avx+=o.pvx;avy+=o.pvy;n++;}
 }
  return[sepX,sepY,cohX,cohY,avx,avy,n,closeObstacle?1:0];
 };
}

export function makeContactReference(moveSafe){
 return function(a,candidates){
 let contacts=0;
 for(const b of candidates){
if(b===a||!b.alive||b.transit)continue;if(a.r<20?(b.r>=20||b.id<=a.id):(b.r>=20&&b.id<=a.id))continue;let dx=b.x-a.x,dy=b.y-a.y,min=a.r+b.r+1.2,len2=dx*dx+dy*dy;if(len2>=min*min)continue;contacts++;let len=Math.sqrt(len2);if(len<1e-7){dx=Math.cos(a.id*1.9);dy=Math.sin(a.id*1.9);len=1;}const nx=dx/len,ny=dy/len,wa=1/(a.d.mass*(.25+.75*a.structure)),wb=1/(b.d.mass*(.25+.75*b.structure)),sum=wa+wb,push=(min-len)*.985;moveSafe(a,-nx*push*wa/sum,-ny*push*wa/sum,false);moveSafe(b,nx*push*wb/sum,ny*push*wb/sum,false);const vel=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(vel<0){const j=-vel/sum;a.vx-=j*wa*nx;a.vy-=j*wa*ny;b.vx+=j*wb*nx;b.vy+=j*wb*ny;}
 }
 return contacts;
 };
}
