/** Rebuild ordered buckets without clearing/reallocating every live bucket. */
export interface GridItem {x:number;y:number;r?:number;alive?:boolean;transit?:unknown}
export type GridBucket<T>=T[]&{maxHull?:number;writeCount?:number};
export interface GridStorage<T extends GridItem> {
 cell:number;
 cells:Map<number,GridBucket<T>>;
 active:GridBucket<T>[];
 nextActive?:GridBucket<T>[];
 builds:number;
 maxOccupancy:number;
 key(x:number,y:number):number;
}
export function rebuildGrid<T extends GridItem>(grid:GridStorage<T>,items:readonly T[]):void {
 grid.builds++;
 const next=grid.nextActive??(grid.nextActive=[]);let activeCount=0;
 for(const bucket of grid.active){bucket.writeCount=0;bucket.maxHull=0;}
 for(const q of items){
  if(q.alive===false||q.transit)continue;
  const key=grid.key(Math.floor(q.x/grid.cell),Math.floor(q.y/grid.cell));
  let bucket=grid.cells.get(key);
  if(!bucket){bucket=[];grid.cells.set(key,bucket);}
  const index=bucket.writeCount||0;
  if(index===0)next[activeCount++]=bucket;
  // Keep the original expression, including unknown/negative radius behavior.
  bucket.maxHull=(q.r as number)<=(bucket.maxHull as number)?bucket.maxHull:Number.isFinite(q.r)?q.r:Infinity;
  bucket[index]=q;bucket.writeCount=index+1;
  if(index+1>grid.maxOccupancy)grid.maxOccupancy=index+1;
 }
 // The public active array keeps its identity. All live buckets are truncated
 // only after their new ordered membership has been written into retained slots.
 for(const bucket of grid.active)bucket.length=bucket.writeCount||0;
 for(let i=0;i<activeCount;i++){const bucket=next[i] as GridBucket<T>;bucket.length=bucket.writeCount||0;grid.active[i]=bucket;}
 grid.active.length=activeCount;next.length=activeCount;
 if(grid.cells.size>Math.max(256,grid.active.length*4)){
  const live=new Map<number,GridBucket<T>>();
  for(const bucket of grid.active)if(bucket.length){const first=bucket[0] as T;live.set(grid.key(Math.floor(first.x/grid.cell),Math.floor(first.y/grid.cell)),bucket);}
  grid.cells=live;
 }
}
