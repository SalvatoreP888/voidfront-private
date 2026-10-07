// Float64 transcription of VF-045's ordered steering-neighbor loop.
// No fastMath, f32, reciprocal approximation, actor cap, or independent RNG.
// Math.hypot stays the browser's original implementation through this import.
@external('vf', 'hypot')
declare function exactHypot(x: f64, y: f64): f64;

export function neighbors(base: usize, indices: usize, count: i32, owner: i32,
  pad: f64, small: bool, fighter: bool, battle: bool, tactical: bool,
  imperium: bool, goalX: f64, goalY: f64, goalDistance: f64, output: usize): void {
  const s = base + <usize>owner * 128;
  const sx = load<f64>(s), sy = load<f64>(s + 8);
  const svx = load<f64>(s + 16), svy = load<f64>(s + 24), sr = load<f64>(s + 32);
  const group = load<f64>(s + 72), system = load<f64>(s + 80), team = load<f64>(s + 88);
  let sepX: f64 = 0, sepY: f64 = 0, cohX: f64 = 0, cohY: f64 = 0;
  let avx: f64 = 0, avy: f64 = 0, n: i32 = 0, closeObstacle = false;
  for (let i = 0; i < count; i++) {
    const index = load<i32>(indices + <usize>i * 4);
    const o = base + <usize>index * 128;
    if (index == owner || load<f64>(o + 96) == 0 || load<f64>(o + 104) != 0) continue;
    const ox = sx - load<f64>(o), oy = sy - load<f64>(o + 8), radius = load<f64>(o + 32);
    const safe = sr + radius + pad;
    const reach = Math.max(small ? 240.0 : 0.0, safe + 180.0) + 1.0;
    if (Math.abs(ox) > reach || Math.abs(oy) > reach) continue;
    // The original axis guard retains the square's distant corners. All
    // contributors are inside safe+180 (or 240 for cohesion), including the
    // close-obstacle and hostile-hull tests. Keep its extra unit as a rounding
    // margin, then reject only a strictly outside squared-distance value.
    // No contributing arithmetic or ordered accumulation is changed.
    const d2 = ox * ox + oy * oy;
    if (d2 > reach * reach) continue;
    const closeReach = sr + radius + 22.0;
    if (tactical && !closeObstacle && Math.abs(ox) <= closeReach + 1.0 && Math.abs(oy) <= closeReach + 1.0 && exactHypot(ox, oy) < closeReach) closeObstacle = true;
    if (load<f64>(o + 112) > 0) continue;
    if (d2 < safe * safe) {
      const root = Math.sqrt(d2), od = root == 0 ? .1 : root, f = (safe - od) / safe;
      sepX += ox / od * f; sepY += oy / od * f;
    }
    if (d2 < (safe + 180.0) * (safe + 180.0)) {
      const rvx = svx - load<f64>(o + 16), rvy = svy - load<f64>(o + 24), rv2 = rvx * rvx + rvy * rvy;
      if (rv2 > 1) {
        const tau = Math.max(0.0, Math.min(2.3, -(ox * rvx + oy * rvy) / rv2));
        const xx = ox + rvx * tau, yy = oy + rvy * tau, dd2 = xx * xx + yy * yy;
        if (tau > .08 && dd2 < safe * safe) {
          const root = Math.sqrt(dd2), close = root == 0 ? 1.0 : root;
          const f = (1.0 - Math.min(1.0, close / safe)) * (fighter ? .60 : .45);
          sepX += (close > 1 ? xx / close : -goalY / goalDistance) * f;
          sepY += (close > 1 ? yy / close : goalX / goalDistance) * f;
        }
      }
    }
    if (fighter && battle && load<f64>(o + 88) != team && radius >= 20 && d2 < (radius + 170.0) * (radius + 170.0)) {
      const root = Math.sqrt(d2), od = root == 0 ? 1.0 : root;
      const f = (1.0 - Math.min(1.0, (od - radius) / 170.0)) * .55 * (imperium ? .35 : 1.0);
      sepX += ox / od * f; sepY += oy / od * f;
    }
    if (small && group != 0 && load<f64>(o + 72) == group && load<f64>(o + 80) == system && d2 < 240.0 * 240.0 && n < 20) {
      cohX += load<f64>(o + 40); cohY += load<f64>(o + 48);
      avx += load<f64>(o + 56); avy += load<f64>(o + 64); n++;
    }
  }
  store<f64>(output, sepX); store<f64>(output + 8, sepY);
  store<f64>(output + 16, cohX); store<f64>(output + 24, cohY);
  store<f64>(output + 32, avx); store<f64>(output + 40, avy);
  store<f64>(output + 48, <f64>n); store<f64>(output + 56, closeObstacle ? 1.0 : 0.0);
}


// VF-050 ordered Float64 contacts. Record fields: x,y,vx,vy,r,id,inverse
// structural mass,alive,transit,empty rectangle x0,x1,y0,y1,certificate flag.
// Pairs outside prepared rectangles, and singular vectors, return to the
// unchanged host sweep/trig math; unsuccessful stages replay all JS passes.

function circleTime(x:f64,y:f64,ex:f64,ey:f64,cx:f64,cy:f64,r:f64):f64 {
 const dx=ex-x,dy=ey-y,ox=x-cx,oy=y-cy,A=dx*dx+dy*dy,C=ox*ox+oy*oy-r*r;
 if(C<-.001)return 0;if(A<1e-14)return Infinity;const B=ox*dx+oy*dy;if(B>=0)return Infinity;const det=B*B-A*C;if(det<0)return Infinity;const t=(-B-Math.sqrt(det))/A;return t>=-1e-7&&t<=1?Math.max(0,t):Infinity;
}
// Exact host moveSafe(false) inside a certified rectangle. Local circles cover
// every possible hit; cell/ordinal rank reproduces StaticGrid.near's tie order.
// A center fallback or a segment leaving that rectangle returns to the host.
function contactMotion(q:usize,dx:f64,dy:f64,W:f64,H:f64,statics:usize):bool {
 let x=load<f64>(q),y=load<f64>(q+8);const r=load<f64>(q+32),x0=load<f64>(q+72),x1=load<f64>(q+80),y0=load<f64>(q+88),y1=load<f64>(q+96),list=<usize>load<f64>(q+112),count=<i32>load<f64>(q+120);
 for(let k=0;k<4&&Math.abs(dx)+Math.abs(dy)>.00001;k++){
  const ex=x+dx,ey=y+dy;if(!(x>=x0&&x<=x1&&y>=y0&&y<=y1&&ex>=x0&&ex<=x1&&ey>=y0&&ey<=y1))return false;
  let hit:usize=0,time:f64=Infinity,rank:f64=Infinity,ordinal:f64=Infinity;
  if(count){
   const mx=(x+ex)/2,my=(y+ey)/2,range=exactHypot(ex-x,ey-y)/2+r+2,lx=mx-range,hx=mx+range,ly=my-range,hy=my+range,ix0=Math.floor(lx/360),ix1=Math.floor(hx/360),iy0=Math.floor(ly/360),iy1=Math.floor(hy/360);
   for(let j=0;j<count;j++){
    const c=statics+<usize>load<i32>(list+<usize>j*4)*64,cx=load<f64>(c),cy=load<f64>(c+8),cr=load<f64>(c+16);
    if(!(cx+cr>=lx&&cx-cr<=hx&&cy+cr>=ly&&cy-cr<=hy&&load<f64>(c+24)<=ix1&&load<f64>(c+32)>=ix0&&load<f64>(c+40)<=iy1&&load<f64>(c+48)>=iy0))continue;
    const t=circleTime(x,y,ex,ey,cx,cy,cr+r+.6),key=Math.max(iy0,load<f64>(c+40))*16384+Math.max(ix0,load<f64>(c+24)),id=load<f64>(c+56);
    if(t<time||t==time&&t<Infinity&&(key<rank||key==rank&&id<ordinal)){time=t;rank=key;ordinal=id;hit=c;}
   }
  }
  if(!hit){x+=dx;y+=dy;break;}
  const t=Math.max(0,time-.00005);x+=dx*t;y+=dy*t;let nx=x-load<f64>(hit),ny=y-load<f64>(hit+8),len=exactHypot(nx,ny);if(len<1e-7)return false;nx/=len;ny/=len;
  const min=load<f64>(hit+16)+r+.9;if(len<min){x=load<f64>(hit)+nx*min;y=load<f64>(hit+8)+ny*min;}dx*=1-t;dy*=1-t;const dot=dx*nx+dy*ny;if(dot<0){dx-=dot*nx;dy-=dot*ny;}
 }
 store<f64>(q,Math.max(r+1,Math.min(W-r-1,x)));store<f64>(q+8,Math.max(r+1,Math.min(H-r-1,y)));return true;
}
function contactPair(base:usize,owner:i32,index:i32,W:f64,H:f64,statics:usize):i32 {
 const a=base+<usize>owner*128,b=base+<usize>index*128;
 if(index==owner||load<f64>(b+56)==0||load<f64>(b+64)!=0)return 0;
 const ar=load<f64>(a+32),br=load<f64>(b+32),aid=load<f64>(a+40),bid=load<f64>(b+40);
 if(ar<20?(br>=20||bid<=aid):(br>=20&&bid<=aid))return 0;
 const ax=load<f64>(a),ay=load<f64>(a+8),bx=load<f64>(b),by=load<f64>(b+8),dx=bx-ax,dy=by-ay,min=ar+br+1.2,len2=dx*dx+dy*dy;
 if(len2>=min*min)return 0;const len=Math.sqrt(len2);
 if(!(len>=1e-7))return 2;
 const nx=dx/len,ny=dy/len,wa=load<f64>(a+48),wb=load<f64>(b+48),sum=wa+wb,push=(min-len)*.985;
 if(!(wa>0&&wb>0))return 2;
 const adx=-nx*push*wa/sum,ady=-ny*push*wa/sum,bdx=nx*push*wb/sum,bdy=ny*push*wb/sum;
 if(!contactMotion(a,adx,ady,W,H,statics))return 2;
 if(!contactMotion(b,bdx,bdy,W,H,statics)){store<f64>(a,ax);store<f64>(a+8,ay);return 2;}
 let avx=load<f64>(a+16),avy=load<f64>(a+24),bvx=load<f64>(b+16),bvy=load<f64>(b+24);
 const vel=(bvx-avx)*nx+(bvy-avy)*ny;if(vel<0){const j=-vel/sum;avx-=j*wa*nx;avy-=j*wa*ny;bvx+=j*wb*nx;bvy+=j*wb*ny;}
 store<f64>(a+16,avx);store<f64>(a+24,avy);store<f64>(b+16,bvx);store<f64>(b+24,bvy);return 1;
}
// Sparse point grids preserve each cell's original list/insertion order. Keys
// are exact within the host-validated world domain; probing order is never the
// candidate order. Every entry has storage, including duplicate actor aliases.
function buildContactGrid(base:usize,list:usize,count:i32,next:usize,table:usize,capacity:i32,cell:f64,small:bool):void {
 for(let slot=0;slot<capacity;slot++){store<i32>(table+<usize>slot*12,i32.MIN_VALUE);store<i32>(table+<usize>slot*12+4,-1);store<i32>(table+<usize>slot*12+8,-1);}
 for(let i=0;i<count;i++){
  const q=base+<usize>load<i32>(list+<usize>i*4)*128;
  if(load<f64>(q+56)==0||load<f64>(q+64)!=0||small&&!(load<f64>(q+32)<20))continue;
  const key=<i32>Math.floor(load<f64>(q+8)/cell)*16384+<i32>Math.floor(load<f64>(q)/cell);let hash=(key^(key>>>16))*<i32>0x45d9f3b;hash=(hash^(hash>>>16))*<i32>0x45d9f3b;let slot=(hash^(hash>>>16))&(capacity-1);
  while(load<i32>(table+<usize>slot*12)!=i32.MIN_VALUE&&load<i32>(table+<usize>slot*12)!=key)slot=(slot+1)&(capacity-1);
  const at=table+<usize>slot*12,tail=load<i32>(at+8);store<i32>(next+<usize>i*4,-1);
  if(tail<0){store<i32>(at,key);store<i32>(at+4,i);}else store<i32>(next+<usize>tail*4,i);store<i32>(at+8,i);
 }
}
function contactCell(table:usize,capacity:i32,key:i32):i32 {
 let hash=(key^(key>>>16))*<i32>0x45d9f3b;hash=(hash^(hash>>>16))*<i32>0x45d9f3b;let slot=(hash^(hash>>>16))&(capacity-1);
 while(true){const found=load<i32>(table+<usize>slot*12);if(found==key)return load<i32>(table+<usize>slot*12+4);if(found==i32.MIN_VALUE)return -1;slot=(slot+1)&(capacity-1);}
 return -1;
}
function contactPeak(next:usize,table:usize,capacity:i32):i32 {
 let peak=0;for(let slot=0;slot<capacity;slot++){let entry=load<i32>(table+<usize>slot*12+4),n=0;while(entry>=0){n++;entry=load<i32>(next+<usize>entry*4);}if(n>peak)peak=n;}return peak;
}
// Header: pass contacts, pass, actor entry, cell x/y, next entry, query x0/x1/y1,
// blocked owner/other, done, grid builds, native contacts, candidates, new actor.
// Remaining slots retain occupancy and ordered query-count diagnostics.
export function contacts(base:usize,list:usize,count:i32,nextN:usize,nextS:usize,gridN:usize,gridS:usize,capacity:i32,W:f64,H:f64,maxR:f64,output:usize,resume:bool,statics:usize):void {
 if(!resume){for(let k=0;k<24;k++)store<f64>(output+<usize>k*8,0);store<f64>(output+168,-1);store<f64>(output+176,-1);store<f64>(output+120,1);buildContactGrid(base,list,count,nextN,gridN,capacity,220,false);buildContactGrid(base,list,count,nextS,gridS,capacity,64,true);store<f64>(output+128,Math.max(load<f64>(output+128),<f64>contactPeak(nextN,gridN,capacity)));store<f64>(output+136,Math.max(load<f64>(output+136),<f64>contactPeak(nextS,gridS,capacity)));store<f64>(output+96,1);}
 while(true){
  let actor=<i32>load<f64>(output+16);
  if(actor>=count){
   const pass=<i32>load<f64>(output+8)+1;if(load<f64>(output)==0||pass==3){store<f64>(output+88,1);return;}
   store<f64>(output,0);store<f64>(output+8,<f64>pass);store<f64>(output+16,0);store<f64>(output+120,1);buildContactGrid(base,list,count,nextN,gridN,capacity,220,false);buildContactGrid(base,list,count,nextS,gridS,capacity,64,true);store<f64>(output+128,Math.max(load<f64>(output+128),<f64>contactPeak(nextN,gridN,capacity)));store<f64>(output+136,Math.max(load<f64>(output+136),<f64>contactPeak(nextS,gridS,capacity)));store<f64>(output+96,load<f64>(output+96)+1);continue;
  }
  const owner=load<i32>(list+<usize>actor*4),a=base+<usize>owner*128;
  if(load<f64>(a+56)==0||load<f64>(a+64)!=0){store<f64>(output+16,<f64>(actor+1));store<f64>(output+120,1);continue;}
  const small=load<f64>(a+32)<20,cell=small?64.0:220.0,grid=small?gridS:gridN,next=small?nextS:nextN;
  if(load<f64>(output+120)!=0){
   const r=load<f64>(a+32)+(small?20.0:maxR)+4.0,x=load<f64>(a),y=load<f64>(a+8),x0=Math.floor((x-r)/cell),x1=Math.floor((x+r)/cell),y0=Math.floor((y-r)/cell),y1=Math.floor((y+r)/cell);
   store<f64>(output+24,x0);store<f64>(output+32,y0);store<f64>(output+40,-2);store<f64>(output+48,x0);store<f64>(output+56,x1);store<f64>(output+64,y1);store<f64>(output+120,0);store<f64>(output+160,0);
  }
  let ix=<i32>load<f64>(output+24),iy=<i32>load<f64>(output+32),entry=<i32>load<f64>(output+40);
  if(iy><i32>load<f64>(output+64)){store<f64>(output+(small?176:168),load<f64>(output+160));store<f64>(output+16,<f64>(actor+1));store<f64>(output+120,1);continue;}
  if(entry==-2)entry=contactCell(grid,capacity,iy*16384+ix);
  while(entry>=0){
   const other=load<i32>(list+<usize>entry*4);entry=load<i32>(next+<usize>entry*4);store<f64>(output+40,<f64>entry);store<f64>(output+112,load<f64>(output+112)+1);store<f64>(output+(small?152:144),load<f64>(output+(small?152:144))+1);store<f64>(output+160,load<f64>(output+160)+1);
   const result=contactPair(base,owner,other,W,H,statics);
   if(result==2){store<f64>(output+72,<f64>owner);store<f64>(output+80,<f64>other);return;}
   if(result==1){store<f64>(output,load<f64>(output)+1);store<f64>(output+104,load<f64>(output+104)+1);}
  }
  ix++;if(ix><i32>load<f64>(output+56)){ix=<i32>load<f64>(output+48);iy++;}store<f64>(output+24,<f64>ix);store<f64>(output+32,<f64>iy);store<f64>(output+40,-2);
 }
}
// Testable atomic motion primitive; production contacts call the same helper.
export function motion(q:usize,dx:f64,dy:f64,W:f64,H:f64,statics:usize):bool {
 return contactMotion(q,dx,dy,W,H,statics);
}
