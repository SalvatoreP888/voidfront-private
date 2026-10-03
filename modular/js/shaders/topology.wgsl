// Exact six-neighbour BFS for the existing destructible voxel volumes.
// One invocation per volume; jobs own disjoint storage slices. Deterministic
// component order and queue order match the JavaScript reference implementation.
struct P { jobs:u32,total:u32,pad0:u32,pad1:u32 };
struct Job { nx:u32,ny:u32,nz:u32,offset:u32,n:u32,pad0:u32,pad1:u32,pad2:u32 };
@group(0) @binding(0) var<uniform> p:P;
@group(0) @binding(1) var<storage,read> jobs:array<Job>;
@group(0) @binding(2) var<storage,read> material:array<u32>;
@group(0) @binding(3) var<storage,read_write> result:array<u32>;
@compute @workgroup_size(1) fn components(@builtin(global_invocation_id) gid:vec3<u32>){
 let j=gid.x;if(j>=p.jobs){return;}let job=jobs[j];let off=job.offset;let plane=job.nx*job.ny;
 var tail=0u;var component=0u;
 for(var start=0u;start<job.n;start++){
  if(material[off+start]==0u||result[off+start]!=0u){continue;}
  component++;var head=tail;result[off+start]=component;result[p.total+off+tail]=start;tail++;
  loop {if(head>=tail){break;}let k=result[p.total+off+head];head++;
   let z=k/plane;let rem=k-z*plane;let y=rem/job.nx;let x=rem-y*job.nx;
   var neighbors:array<u32,6>;neighbors[0]=select(k,k-1u,x>0u);neighbors[1]=select(k,k+1u,x+1u<job.nx);
   neighbors[2]=select(k,k-job.nx,y>0u);neighbors[3]=select(k,k+job.nx,y+1u<job.ny);
   neighbors[4]=select(k,k-plane,z>0u);neighbors[5]=select(k,k+plane,z+1u<job.nz);
   for(var q=0u;q<6u;q++){let n=neighbors[q];if(n!=k&&material[off+n]!=0u&&result[off+n]==0u){result[off+n]=component;result[p.total+off+tail]=n;tail++;}}
  }
 }
 let info=2u*p.total+j*4u;result[info]=component;result[info+1u]=tail;
}
