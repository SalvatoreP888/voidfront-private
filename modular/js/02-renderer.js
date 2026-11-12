/* Voidfront WebGPU renderer — original, dependency-free implementation.
 * GPU-rasterized textured triangles + cached sprite/text atlases.
 * CPU: existing simulation, voxel sprite baking, path tessellation, text rasterization.
 * GPU: transforms to clip space, sampling, rasterization, MSAA, compositing.
 * This is NOT a Canvas-frame upload and does NOT move combat physics to the GPU.
 * Implements the subset of CanvasRenderingContext2D actually used by Voidfront.
 * Reference: https://gpuweb.github.io/gpuweb/ (WebGPU specification).
 */
(()=>{'use strict';
const TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const SHADER=`
struct View { size: vec2f, padding: vec2f };
@group(0) @binding(0) var<uniform> view: View;
@group(1) @binding(0) var sprite: texture_2d<f32>;
@group(1) @binding(1) var linearSampler: sampler;
@group(1) @binding(2) var nearestSampler: sampler;
struct In { @location(0) pos: vec2f, @location(1) uv: vec2f,
 @location(2) color: vec4f, @location(3) mode: f32 };
struct Out { @builtin(position) pos: vec4f, @location(0) uv: vec2f,
 @location(1) color: vec4f, @location(2) @interpolate(flat) mode: f32 };
@vertex fn vs(v: In) -> Out {
 var o: Out;
 o.pos=vec4f(v.pos.x/view.size.x*2.0-1.0,1.0-v.pos.y/view.size.y*2.0,0.0,1.0);
 o.uv=v.uv; o.color=v.color; o.mode=v.mode; return o;
}
@fragment fn fs(v: Out) -> @location(0) vec4f {
 var t=vec4f(1.0);
 if(v.mode>0.5){
  if(v.mode>1.5){t=textureSampleLevel(sprite,nearestSampler,v.uv,0.0);}
  else{t=textureSampleLevel(sprite,linearSampler,v.uv,0.0);}
 }
 // Atlas pixels are premultiplied; tint opacity must scale RGB and A equally.
 return vec4f(t.rgb*v.color.rgb*v.color.a,t.a*v.color.a);
}`;
// VF-021 step 3: resident quad-expansion shaders. Instance attributes carry
// precomputed data; the vertex shader expands each instance to 6 verts
// (0,1,2,0,2,3 over the rotated+translated local corners) and emits the SAME
// vertex fields the classic pipeline rasterizes (pos,uv,color,mode), so
// round pixels match the blit path. Ships expand to a team-color impostor
// quad (hx=r, hy=0.62r); rounds expand the packed local corners. The canvas
// transform m is snapshotted per draw request into an xform uniform at
// submit; round globalAlpha composition (paint.c[3]*globalAlpha, mode 0 —
const RESIDENT_WGSL_SHIPS=`
struct View { size: vec2f, padding: vec2f };
struct Xf { m: vec4f, t: vec2f, alpha: vec4f };
@group(0) @binding(0) var<uniform> view: View;
@group(0) @binding(1) var<uniform> xf: Xf;
struct In { @location(0) inst: vec4f, @location(1) inst2: vec4f };
struct Out { @builtin(position) pos: vec4f, @location(0) uv: vec2f,
 @location(1) color: vec4f, @location(2) @interpolate(flat) mode: f32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, v: In) -> Out {
 var o: Out;
 let px=v.inst.x; let py=v.inst.y; let ang=v.inst.z; let r=v.inst.w;
 let team=v.inst2.x;
 let hx=r; let hy=r*0.62;
 let ca=cos(ang); let sa=sin(ang);
 var lx=0.0; var ly=0.0;
 if(vi==1u||vi==4u){lx=hx;ly=-hy;}else if(vi==2u||vi==5u){lx=hx;ly=hy;}else if(vi==3u){lx=-hx;ly=hy;}else{lx=-hx;ly=-hy;}
 let wx=px+lx*ca-ly*sa; let wy=py+lx*sa+ly*ca;
 let dx=xf.m.x*wx+xf.m.z*wy+xf.t.x; let dy=xf.m.y*wx+xf.m.w*wy+xf.t.y;
 o.pos=vec4f(dx/view.size.x*2.0-1.0,1.0-dy/view.size.y*2.0,0.0,1.0);
 o.uv=vec2f(0.0,0.0);
 var c=vec3f(0.678,0.780,0.914);
 if(team>0.5){c=vec3f(0.675,0.847,0.533);}
 o.color=vec4f(c,1.0); o.mode=0.0; return o;
}`;
const RESIDENT_WGSL_ROUNDS=`
struct View { size: vec2f, padding: vec2f };
struct Xf { m: vec4f, t: vec2f, alpha: vec4f };
@group(0) @binding(0) var<uniform> view: View;
@group(0) @binding(1) var<uniform> xf: Xf;
struct In { @location(0) inst: vec4f, @location(1) inst2: vec4f, @location(2) inst3: vec4f };
struct Out { @builtin(position) pos: vec4f, @location(0) uv: vec2f,
 @location(1) color: vec4f, @location(2) @interpolate(flat) mode: f32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, v: In) -> Out {
 var o: Out;
 let px=v.inst.x; let py=v.inst.y; let ca=v.inst.z; let sa=v.inst.w;
 let lx0=v.inst2.x; let ly0=v.inst2.y; let lx1=v.inst2.z; let ly1=v.inst2.w;
 var lx=lx0; var ly=ly0;
 if(vi==1u||vi==4u){lx=lx1;ly=ly0;}else if(vi==2u||vi==5u){lx=lx1;ly=ly1;}else if(vi==3u){lx=lx0;ly=ly1;}
 let wx=px+lx*ca-ly*sa; let wy=py+lx*sa+ly*ca;
 let dx=xf.m.x*wx+xf.m.z*wy+xf.t.x; let dy=xf.m.y*wx+xf.m.w*wy+xf.t.y;
 o.pos=vec4f(dx/view.size.x*2.0-1.0,1.0-dy/view.size.y*2.0,0.0,1.0);
 o.uv=vec2f(0.0,0.0);
 let a=v.inst3.w*xf.alpha.x;
 o.color=vec4f(v.inst3.xyz,a); o.mode=0.0; return o;
}`;
const colorMemo=new Map();
function rgba(value){
 if(colorMemo.has(value))return colorMemo.get(value);
 let c=[1,1,1,1],s=String(value).trim();
 if(s[0]==='#'){
  s=s.slice(1);if(s.length===3||s.length===4)s=[...s].map(c=>c+c).join('');
  if(s.length===6||s.length===8)c=[parseInt(s.slice(0,2),16)/255,parseInt(s.slice(2,4),16)/255,parseInt(s.slice(4,6),16)/255,s.length===8?parseInt(s.slice(6,8),16)/255:1];
 }else if(/^rgba?\(/.test(s)){const a=s.match(/[\d.]+/g)?.map(Number)||[];c=[(a[0]||0)/255,(a[1]||0)/255,(a[2]||0)/255,a.length>3?a[3]:1];}
 else c=({white:[1,1,1,1],black:[0,0,0,1],transparent:[0,0,0,0]})[s]||c;
 if(colorMemo.size>4096)colorMemo.clear();colorMemo.set(value,c);return c;
}
function transform(m,x,y){return{x:m[0]*x+m[2]*y+m[4],y:m[1]*x+m[3]*y+m[5]};}
function transformInto(m,x,y,p){p.x=m[0]*x+m[2]*y+m[4];p.y=m[1]*x+m[3]*y+m[5];return p;}
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
function triangulate(points){
 const n=points.length;if(n<3)return[];
 let area=0;for(let i=0;i<n;i++){const a=points[i],b=points[(i+1)%n];area+=a.x*b.y-b.x*a.y;}
 const dir=area>=0?1:-1;let convex=true;
 for(let i=0;i<n;i++)if(cross(points[(i+n-1)%n],points[i],points[(i+1)%n])*dir<-.0001){convex=false;break;}
 const out=[];if(convex){for(let i=1;i<n-1;i++)out.push(0,i,i+1);return out;}
 const idx=Array.from({length:n},(_,i)=>i);let watchdog=n*n;
 while(idx.length>3&&watchdog-->0){let found=false;for(let j=0;j<idx.length;j++){
  const ia=idx[(j+idx.length-1)%idx.length],ib=idx[j],ic=idx[(j+1)%idx.length],a=points[ia],b=points[ib],c=points[ic];
  if(cross(a,b,c)*dir<=.00001)continue;
  let occupied=false;for(const k of idx){if(k===ia||k===ib||k===ic)continue;const p=points[k];if(cross(a,b,p)*dir>=0&&cross(b,c,p)*dir>=0&&cross(c,a,p)*dir>=0){occupied=true;break;}}
  if(!occupied){out.push(ia,ib,ic);idx.splice(j,1);found=true;break;}
 }if(!found)break;}
 if(idx.length===3)out.push(...idx);return out;
}
class LinearPaint{
 constructor(ctx,x0,y0,x1,y1){this.a=transform(ctx.m,x0,y0);this.b=transform(ctx.m,x1,y1);this.stops=[];}
 addColorStop(offset,color){this.stops.push([clamp(Number(offset),0,1),color]);this.stops.sort((a,b)=>a[0]-b[0]);}
}
// VF-021 step 3: resident instance path. Renderer-owned grow-only instance
// buffers (VERTEX|COPY_DST) fed once per tick by host upload calls, drawn via
// a NEW instanced pipeline with an instance-step vertex layout + tiny
// quad-expansion WGSL. The existing pipeline (buffers[0], stride 36) and all
// existing methods are byte-identical. Ships: 8 floats/row (RENDER_STRIDE
// mirror: x,y,angle,r,team,typeId,shieldFrac,flame). Rounds: 12 floats/quad
// (x,y,cosA,sinA,lx0,ly0,lx1,ly1,r,g,b,a) with precomputed local corners and
// linear rgb 0..1; alpha is the css alpha — the live canvas transform and the
// submit-time globalAlpha composition are applied at submit (same as
// rectDirect: paint.c[3]*globalAlpha — see paint() mode 0).
// Pixel contract: ROUNDS are pixel-exact vs rectDirect (same rotQuad corners
// in JS doubles, same canvas transform, fp32 upload, same fs shader path).
// SHIPS are approximate by construction (solid team-color impostor quads —
// the 8-float mirror carries no atlas UVs, and texture()/atlas placement is
// per-frame dynamic). Do NOT claim ship impostors are hull-sprite faithful.
// Ordering: draws are recorded in call order and emitted inside submitPass
// after the classic batches; ships[] / rounds[] order is preserved (one
// contiguous draw per contiguous first..first+count range is exact because
// each instance expands to its own 6 verts). Counters live in _instanced
// (residentShips/residentRounds/residentDraws/residentUploads) — never
// stats.*. Zero cost when unused: no buffer/pipeline creation until the first
// upload call; beginFrame/endFrame accounting untouched.
class GPUCanvas2D{
 constructor(canvas,device,format,context,ctx=null){
  this.canvas=canvas;this.device=device;this.format=format;this.context=context;this._ctx=ctx||null;this._ownsDevice=!ctx;this.ready=false;this.disposed=false;
  this.m=[1,0,0,1,0,0];this.stack=[];this.statePool=[];this.quadScratch=Array.from({length:4},()=>({x:0,y:0}));this.paths=[];this.path=null;
  this.fillStyle='#000';this.strokeStyle='#000';this.globalAlpha=1;this.globalCompositeOperation='source-over';this.lineWidth=1;this.lineCap='butt';this.font='10px sans-serif';this.textAlign='start';this.textBaseline='alphabetic';this.imageSmoothingEnabled=true;this.dashes=[];
  this.vertices=new Float32Array(9*16384);this.used=0;this.batches=[];this.frame=0;this.totalFrames=0;this.submitted=false;this.framePages=[];this.flushedDraws=0;
  this.pages=[];this.atlasSize=device.limits.maxTextureDimension2D>=8192?4096:Math.min(2048,device.limits.maxTextureDimension2D);this.maxPages=this.atlasSize>2048?4:6;this.entries=new WeakMap();this.currentPage=null;
  this.textCache=new Map();this.gradientCache=new Map();this.measureCanvas=document.createElement('canvas');this.measure=this.measureCanvas.getContext('2d');
  this.stats={frames:0,triangles:0,drawCalls:0,sprites:0,textureUploads:0,atlasMiB:0,cpuSubmitMs:0,atlasFlushes:0,atlasFallbacks:0,atlasEvictions:0};
 }
 // VF-010 compat factory: create(canvas) keeps the legacy owned-device path;
 // create(canvas, ctx) borrows the injected context and never destroys its
 // device on dispose(). ctx is a VoidfrontCompute.GpuContext when available,
 // else any {adapter, device, dispose/onLost/loseDevice} triple.
 static async create(canvas,maybeCtx){
  const C=(typeof window!=='undefined'&&window.VoidfrontCompute)||null;
  const borrowed=(C&&typeof C.isGpuContext==='function'&&C.isGpuContext(maybeCtx))?maybeCtx:((maybeCtx&&maybeCtx.device&&maybeCtx.adapter&&typeof maybeCtx.dispose==='function')?maybeCtx:null);
  if(borrowed){
   let renderer;
   try{
    const context=canvas.getContext('webgpu');if(!context)throw new Error('Could not create the WebGPU canvas context.');
    const gpu=(typeof navigator!=='undefined'&&navigator.gpu)||null;
    renderer=new GPUCanvas2D(canvas,borrowed.device,gpu?gpu.getPreferredCanvasFormat():'bgra8unorm',context,borrowed);renderer._ownsDevice=false;
    renderer.adapterInfo=borrowed.adapter.info?{vendor:borrowed.adapter.info.vendor||'',architecture:borrowed.adapter.info.architecture||'',description:borrowed.adapter.info.description||'',fallback:!!borrowed.adapter.info.isFallbackAdapter,contextId:borrowed.id}:{};
    await renderer.initialize();return renderer;
   }catch(e){if(renderer)renderer.dispose();throw e;}
  }
  if(!globalThis.isSecureContext)throw new Error('WebGPU needs a trusted origin. Use HTTPS or the included localhost launcher.');
  if(!navigator.gpu)throw new Error('This browser does not expose WebGPU. Canvas 2D remains available.');
  let ctx=null,renderer;
  try{
   if(C&&C.GpuContext)ctx=await C.GpuContext.create(navigator.gpu,{label:'Voidfront rendering device'});
  }catch(e){ctx=null;}
  if(ctx){
   try{
    const context=canvas.getContext('webgpu');if(!context)throw new Error('Could not create the WebGPU canvas context.');
    renderer=new GPUCanvas2D(canvas,ctx.device,navigator.gpu.getPreferredCanvasFormat(),context,ctx);renderer._ownsDevice=true;
    renderer.adapterInfo=ctx.adapter.info?{vendor:ctx.adapter.info.vendor||'',architecture:ctx.adapter.info.architecture||'',description:ctx.adapter.info.description||'',fallback:!!ctx.adapter.info.isFallbackAdapter,contextId:ctx.id}:{};
    await renderer.initialize();return renderer;
   }catch(e){if(renderer)renderer.dispose();else ctx.dispose();throw e;}
  }
  const adapter=await navigator.gpu.requestAdapter({powerPreference:'high-performance'});
  if(!adapter)throw new Error('No WebGPU adapter was available. Canvas 2D remains active.');
  const device=await adapter.requestDevice({label:'Voidfront rendering device'});
  try{
   const context=canvas.getContext('webgpu');if(!context)throw new Error('Could not create the WebGPU canvas context.');
   renderer=new GPUCanvas2D(canvas,device,navigator.gpu.getPreferredCanvasFormat(),context,null);
   renderer.adapterInfo=adapter.info?{vendor:adapter.info.vendor||'',architecture:adapter.info.architecture||'',description:adapter.info.description||'',fallback:!!adapter.info.isFallbackAdapter}:{};
   await renderer.initialize();return renderer;
  }catch(e){if(renderer)renderer.dispose();else device.destroy();throw e;}
 }
 async initialize(){
  const d=this.device;d.pushErrorScope('validation');
  this.viewBuffer=d.createBuffer({label:'Viewport dimensions',size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
  this.viewLayout=d.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:'uniform'}}]});
  this.textureLayout=d.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:'float'}},{binding:1,visibility:GPUShaderStage.FRAGMENT,sampler:{type:'filtering'}},{binding:2,visibility:GPUShaderStage.FRAGMENT,sampler:{type:'filtering'}}]});
  this.layout=d.createPipelineLayout({bindGroupLayouts:[this.viewLayout,this.textureLayout]});
  this.viewGroup=d.createBindGroup({layout:this.viewLayout,entries:[{binding:0,resource:{buffer:this.viewBuffer}}]});
  this.linear=d.createSampler({magFilter:'linear',minFilter:'linear',addressModeU:'clamp-to-edge',addressModeV:'clamp-to-edge'});
  this.nearest=d.createSampler({magFilter:'nearest',minFilter:'nearest',addressModeU:'clamp-to-edge',addressModeV:'clamp-to-edge'});
  const module=d.createShaderModule({label:'Voidfront textured triangle shader',code:SHADER});
  if(module.getCompilationInfo){const info=await module.getCompilationInfo();const errors=info.messages.filter(m=>m.type==='error');if(errors.length){await d.popErrorScope();throw new Error(errors.map(e=>e.message).join('; '));}}
  this.pipelines={};
  try{for(const samples of [1,4])for(const blend of ['source-over','screen','lighter']){
   const color=blend==='screen'?{srcFactor:'one',dstFactor:'one-minus-src',operation:'add'}:blend==='lighter'?{srcFactor:'one',dstFactor:'one',operation:'add'}:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'};
   this.pipelines[samples+':'+blend]=await d.createRenderPipelineAsync({label:'Voidfront '+blend+' '+samples+'x',layout:this.layout,
    vertex:{module,entryPoint:'vs',buffers:[{arrayStride:36,attributes:[{shaderLocation:0,offset:0,format:'float32x2'},{shaderLocation:1,offset:8,format:'float32x2'},{shaderLocation:2,offset:16,format:'float32x4'},{shaderLocation:3,offset:32,format:'float32'}]}]},
    fragment:{module,entryPoint:'fs',targets:[{format:this.format,blend:{color,alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'}}}]},
    primitive:{topology:'triangle-list',cullMode:'none'},multisample:{count:samples}});
  }}catch(e){await d.popErrorScope();throw e;}
  const error=await d.popErrorScope();if(error)throw new Error(error.message);
  this.vertexBuffer=d.createBuffer({label:'Dynamic scene vertices',size:this.vertices.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});this.gpuBufferBytes=this.vertices.byteLength;
  this.context.configure({device:d,format:this.format,alphaMode:'opaque',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_DST});
  this.newPage();this.ready=true;
 }
 newPage(){
  const page={texture:this.device.createTexture({label:'Sprite atlas '+this.pages.length,size:[this.atlasSize,this.atlasSize],format:'rgba8unorm',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT}),x:0,y:0,row:0,generation:1,usedFrame:-1,pinned:false};
  page.group=this.device.createBindGroup({layout:this.textureLayout,entries:[{binding:0,resource:page.texture.createView()},{binding:1,resource:this.linear},{binding:2,resource:this.nearest}]});
  this.pages.push(page);this.currentPage=page;return page;
 }
 fits(page,w,h){let x=page.x,y=page.y,row=page.row;if(x+w>this.atlasSize){x=0;y+=row;row=0;}return y+h<=this.atlasSize;}
 slot(page,w,h){if(page.x+w>this.atlasSize){page.x=0;page.y+=page.row;page.row=0;}if(page.y+h>this.atlasSize)return null;const out={x:page.x,y:page.y};page.x+=w;page.row=Math.max(page.row,h);return out;}
 texture(image){
  const width=image.width||image.naturalWidth,height=image.height||image.naturalHeight;
  if(!width||!height)return null;
  const version=image.__vfAtlasVersion|0;
  let old=this.entries.get(image);if(old&&old.version===version&&old.page.generation===old.generation&&old.width===width&&old.height===height){this.pin(old.page);return old;}
  if(width+4>this.atlasSize||height+4>this.atlasSize)throw new Error('A scene texture exceeded the WebGPU atlas dimensions.');
  let page=null,p=null;
  for(const candidate of this.pages){if(this.fits(candidate,width+4,height+4)){p=this.slot(candidate,width+4,height+4);if(p){page=candidate;break;}}}
  if(!page&&this.pages.length<this.maxPages){page=this.newPage();p=this.slot(page,width+4,height+4);}
  if(!page){page=this.reclaim();if(!page){this.flush();page=this.reclaim();}if(!page){this.stats.atlasFallbacks++;return null;}p=this.slot(page,width+4,height+4);}
  this.pin(page);const x=p.x+2,y=p.y+2;
  this.device.queue.copyExternalImageToTexture({source:image},{texture:page.texture,origin:[x,y],premultipliedAlpha:true,colorSpace:'srgb'},[width,height]);
  old={page,version,generation:page.generation,x,y,width,height,u0:(x+.5)/this.atlasSize,v0:(y+.5)/this.atlasSize,u1:(x+width-.5)/this.atlasSize,v1:(y+height-.5)/this.atlasSize};
  this.entries.set(image,old);this.stats.textureUploads++;return old;
 }
 pin(page){page.usedFrame=this.frame;if(!page.pinned){page.pinned=true;this.framePages.push(page);}}
 unpin(){for(const pg of this.framePages)pg.pinned=false;this.framePages.length=0;}
 reclaim(){let lru=null;for(const pg of this.pages){if(pg.pinned)continue;if(!lru||pg.usedFrame<lru.usedFrame)lru=pg;}if(!lru)return null;lru.x=lru.y=lru.row=0;lru.generation++;this.stats.atlasEvictions++;return lru;}
 invalidate(image){if(image)image.__vfAtlasVersion=((image.__vfAtlasVersion|0)+1)&0x7fffffff;return image;}
 atlasDebug(){return{pages:this.pages.length,atlasSize:this.atlasSize,maxPages:this.maxPages,frame:this.frame,batches:this.batches.length,flushes:this.stats.atlasFlushes,fallbacks:this.stats.atlasFallbacks,evictions:this.stats.atlasEvictions,uploads:this.stats.textureUploads,pinned:this.framePages.length,submitted:this.submitted};}
 beginFrame(w,h,high=true){
  if(!this.ready||this.disposed)throw new Error('WebGPU device is not ready.');
  this.frame++;this.used=0;this.batches.length=0;this.flushedDraws=0;this.stats.sprites=0;this.stats.textureUploads=0;this.start=performance.now();this.unpin();this.submitted=false;
  this.stack.length=0;this.beginPath();this.m=[1,0,0,1,0,0];this.globalAlpha=1;this.globalCompositeOperation='source-over';this.dashes=[];this.lineCap='butt';
  if(w>this.device.limits.maxTextureDimension2D||h>this.device.limits.maxTextureDimension2D)throw new Error('This viewport exceeds the GPU canvas limit.');
  const samples=high?4:1;
  if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}
  if(!this.target||this.width!==w||this.height!==h||this.samples!==samples){
   this.target?.destroy();this.msaa?.destroy();this.width=w;this.height=h;this.samples=samples;
   this.target=this.device.createTexture({label:'Scene + screenshot target',size:[w,h],format:this.format,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC});
   this.targetView=this.target.createView();this.msaa=samples>1?this.device.createTexture({label:'Antialiased scene',size:[w,h],format:this.format,sampleCount:samples,usage:GPUTextureUsage.RENDER_ATTACHMENT}):null;this.msaaView=this.msaa?.createView();
  }
  this.currentPage=this.pages[0];this.pin(this.currentPage);
 }
 endFrame(){
  this.uploadVertices();this.submitPass(true);this.unpin();
  this.totalFrames++;Object.assign(this.stats,{frames:this.totalFrames,triangles:this.used/27,drawCalls:this.flushedDraws+this.batches.length,atlasMiB:this.pages.length*this.atlasSize*this.atlasSize*4/1048576,cpuSubmitMs:performance.now()-this.start});
 }
 uploadVertices(){const d=this.device;if(this.used*4>this.gpuBufferBytes){this.vertexBuffer.destroy();this.gpuBufferBytes=this.vertices.byteLength;this.vertexBuffer=d.createBuffer({label:'Expanded scene vertices',size:this.gpuBufferBytes,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});}if(this.used)d.queue.writeBuffer(this.vertexBuffer,0,this.vertices.buffer,0,this.used*4);d.queue.writeBuffer(this.viewBuffer,0,new Float32Array([this.width,this.height,0,0]));}
 submitPass(final){
  const d=this.device,encoder=d.createCommandEncoder({label:'Voidfront frame '+this.frame+(final?'':' flush')});
  let attachment;
  if(this.msaaView&&!this.submitted){attachment={view:this.msaaView,loadOp:'clear',storeOp:'discard',clearValue:{r:.012,g:.028,b:.063,a:1}};attachment.resolveTarget=this.targetView;}
  else{attachment={view:this.targetView,loadOp:this.submitted?'load':'clear',storeOp:'store',clearValue:{r:.012,g:.028,b:.063,a:1}};}
  const pass=encoder.beginRenderPass({label:'Batched battlefield geometry',colorAttachments:[attachment]});
  pass.setVertexBuffer(0,this.vertexBuffer);pass.setBindGroup(0,this.viewGroup);
  let pipeline=null,page=null;for(const b of this.batches){const key=this.samples+':'+b.blend;if(key!==pipeline){pass.setPipeline(this.pipelines[key]);pipeline=key;}if(b.page!==page){pass.setBindGroup(1,b.page.group);page=b.page;}pass.draw(b.count,1,b.start,0);}
  pass.end();if(final&&this.__res&&this.__res.draws.length)this._submitResidentAfter(encoder);if(final)encoder.copyTextureToTexture({texture:this.target},{texture:this.context.getCurrentTexture()},[this.width,this.height]);d.queue.submit([encoder.finish()]);this.submitted=true;
 }
 flush(){if(!this.ready||this.disposed)return;if(!this.batches.length){this.unpin();return;}this.uploadVertices();this.submitPass(false);this.flushedDraws+=this.batches.length;this.batches.length=0;this.unpin();this.stats.atlasFlushes++;}
 ensure(n){if(this.used+n<=this.vertices.length)return;let size=this.vertices.length;while(size<this.used+n)size*=2;if(size*4>64*1024*1024)throw new Error('Scene exceeded the WebGPU geometry budget.');const a=new Float32Array(size);a.set(this.vertices.subarray(0,this.used));this.vertices=a;}
 batch(page,n){page=page||this.currentPage||this.pages[0];this.pin(page);this.currentPage=page;const blend=['screen','lighter'].includes(this.globalCompositeOperation)?this.globalCompositeOperation:'source-over',last=this.batches[this.batches.length-1];if(last&&last.page===page&&last.blend===blend)last.count+=n;else this.batches.push({page,blend,start:this.used/9,count:n});}
 vertex(p,u,v,c,mode){const a=this.vertices;let i=this.used;a[i++]=p.x;a[i++]=p.y;a[i++]=u;a[i++]=v;a[i++]=c[0];a[i++]=c[1];a[i++]=c[2];a[i++]=c[3];a[i++]=mode;this.used=i;}
 // VF-013 instanced fast path (additive; never touches atlas internals).
 // Batched sprite/rect emission without per-item transform-stack churn.
 // Each entry carries a precomputed world-space quad; this only calls the
 // existing texture()/batch()/ensure()/vertex() primitives, so VF-011 atlas
 // pinning/eviction semantics are unchanged. Texture exhaustion is
 // null-safe (entry skipped, like drawImage); no batch references are held
 // across calls (safe against mid-frame flush paths in endFrame).
 // Counters live in a separate instancedStats field (never in stats.*), so
 // beginFrame()/endFrame() accounting is untouched.
 instancedStats(){return this._instanced||(this._instanced={sprites:0,rects:0,calls:0,skipped:0});}
 blitSpriteDirect(img,sx,sy,sw,sh,quad,alpha=1,smoothing=false){
  // quad corners are WORLD space (same frame as drawShips callers). They
  // pass through the live canvas transform this.m to device space via the
  // same transform() primitive drawImage/fillRect use, so vertices are
  // bit-identical to the reference pipeline (JS-double corners, fp32
  // upload, same shader, same batch/page/blend accounting).
  if(!img||!(alpha>0)||!(sw>0)||!(sh>0)||!quad)return false;
  const m=this.m,dq=[transform(m,quad[0].x,quad[0].y),transform(m,quad[1].x,quad[1].y),transform(m,quad[2].x,quad[2].y),transform(m,quad[3].x,quad[3].y)];
  let minx=Infinity,maxx=-Infinity,miny=Infinity,maxy=-Infinity;
  for(let k=0;k<4;k++){const p=dq[k];if(p.x<minx)minx=p.x;if(p.x>maxx)maxx=p.x;if(p.y<miny)miny=p.y;if(p.y>maxy)maxy=p.y;}
  if(maxx<-2||maxy<-2||minx>this.width+2||miny>this.height+2){this.instancedStats().skipped++;return false;}
  const t=this.texture(img);if(!t){this.instancedStats().skipped++;return false;}
  const u0=(t.x+sx+.5)/this.atlasSize,u1=(t.x+sx+sw-.5)/this.atlasSize,v0=(t.y+sy+.5)/this.atlasSize,v1=(t.y+sy+sh-.5)/this.atlasSize,uv=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],c=[1,1,1,clamp(this.globalAlpha,0,1)*clamp(alpha,0,1)],mode=smoothing?1:2;
  this.ensure(54);this.batch(t.page,6);for(const i of [0,1,2,0,2,3])this.vertex(dq[i],uv[i][0],uv[i][1],c,mode);this.stats.sprites++;this.instancedStats().sprites++;return true;
 }
 rectDirect(quad,style,alpha=1){
  if(!quad||!(alpha>0))return false;
  const m=this.m,dq=[transform(m,quad[0].x,quad[0].y),transform(m,quad[1].x,quad[1].y),transform(m,quad[2].x,quad[2].y),transform(m,quad[3].x,quad[3].y)];
  let minx=Infinity,maxx=-Infinity,miny=Infinity,maxy=-Infinity;
  for(let k=0;k<4;k++){const p=dq[k];if(p.x<minx)minx=p.x;if(p.x>maxx)maxx=p.x;if(p.y<miny)miny=p.y;if(p.y>maxy)maxy=p.y;}
  if(maxx<-2||maxy<-2||minx>this.width+2||miny>this.height+2){this.instancedStats().skipped++;return false;}
  const g=this.globalAlpha;this.globalAlpha=clamp(g,0,1)*clamp(alpha,0,1);
  let paint;try{paint=this.paint(style);}catch(e){this.globalAlpha=g;throw e;}
  if(!paint||paint.c[3]<=0){this.globalAlpha=g;return false;}
  this.ensure(54);this.batch(paint.page,6);
  const uv0=paint.gradient?paint.tex.u0:0,vv0=paint.gradient?paint.tex.v0:0;
  for(const i of [0,1,2,0,2,3])this.vertex(dq[i],uv0,vv0,paint.c,paint.mode);
  this.globalAlpha=g;this.instancedStats().rects++;return true;
 }
 drawInstancedSprites(list){let n=0;if(!list||!list.length)return 0;this.instancedStats().calls++;for(const e of list){if(this.blitSpriteDirect(e.img,e.sx,e.sy,e.sw,e.sh,e.quad,e.alpha,e.smoothing))n++;}return n;}
 drawInstancedRects(list){let n=0;if(!list||!list.length)return 0;this.instancedStats().calls++;for(const e of list){if(this.rectDirect(e.quad,e.style,e.alpha))n++;}return n;}
 // VF-021 step 3: resident instance buffers + upload/draw contract. Ships:
 // 8 floats/row RENDER_STRIDE mirror rows in ships[] order. Rounds: 12
 // floats/quad [x,y,cosA,sinA,lx0,ly0,lx1,ly1,r,g,b,a] in rounds[] emission
 // order (2 quads per plain round). Buffers are renderer-owned grow-only
 // (VERTEX|COPY_DST, realloc idiom copied from uploadVertices); a single
 // writeBuffer carries count*stride floats per upload call. Draws record
 // {first,count,kind,order} in call order and emit inside submitPass AFTER
 // the classic batches (same pass, same attachment), honoring blend/batch
 // boundaries: solid mode-0 source-over on the current page, one contiguous
 // draw per recorded range. Culling is the host's job (eligibility +
 // extentVisible before packing); no per-instance culling here. Resident
 // draws apply the live canvas transform m at record time (world→device via
 // the same transform() primitive) and the globalAlpha composition at submit
 // time (paint.c[3]*globalAlpha, mode 0 — same as rectDirect), so a zero
 // globalAlpha frame emits nothing. Ship instances render as solid
 // team-color impostor quads (hx=r, hy=0.62r rotated by angle; team<0.5 →
 // #81c7e9 else #acd888, alpha 1): approximate by construction, see header.
 // Counters: residentShips/residentRounds (instances drawn), residentDraws
 // (draw calls), residentUploads (upload calls) in _instanced only.
 // Resident vertex layout (NEW pipeline, instance step): ships stride 8
 // floats (32 B), rounds stride 12 floats (48 B); quad expansion (6 verts:
 // 0,1,2,0,2,3 over the rotated+translated local corners) happens in WGSL,
 // emitting the SAME 9-float vertex fields the classic fs rasterizes, so
 // round pixels match the blit path. The existing pipeline declaration
 // (buffers[0], stride 36) is never altered.
 _resident(){return this.__res||(this.__res={shipBuf:null,shipCap:0,shipCount:0,roundBuf:null,roundCap:0,roundCount:0,draws:[],pipelines:null,seq:0});}
 _residentSt(){const s=this.instancedStats();if(s.residentShips===undefined){s.residentShips=0;s.residentRounds=0;s.residentDraws=0;s.residentUploads=0;}return s;}
 uploadResidentShips(data,count){
  const st=this._resident();this._residentSt().residentUploads++;
  const avail=data?(data.length/8|0):0,n=Math.max(0,Math.min(count|0,avail));st.shipCount=n;if(!n)return;
  const need=n*8*4;
  if(!st.shipBuf||st.shipCap<need){if(st.shipBuf)try{st.shipBuf.destroy();}catch{}st.shipCap=Math.max(need,st.shipCap*2||65536);st.shipBuf=this.device.createBuffer({label:'Resident ship instances',size:st.shipCap,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});}
  this.device.queue.writeBuffer(st.shipBuf,0,data,0,n*8);
 }
 uploadResidentRounds(data,count){
  const st=this._resident();this._residentSt().residentUploads++;
  const avail=data?(data.length/12|0):0,n=Math.max(0,Math.min(count|0,avail));st.roundCount=n;if(!n)return;
  const need=n*12*4;
  if(!st.roundBuf||st.roundCap<need){if(st.roundBuf)try{st.roundBuf.destroy();}catch{}st.roundCap=Math.max(need,st.roundCap*2||65536);st.roundBuf=this.device.createBuffer({label:'Resident round instances',size:st.roundCap,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});}
  this.device.queue.writeBuffer(st.roundBuf,0,data,0,n*12);
 }
 drawResidentShips(first,count){const st=this._resident();first|=0;if(count===undefined)count=st.shipCount-first;count|=0;count=Math.max(0,Math.min(count,st.shipCount-first));if(count<=0)return;this._residentSt().residentShips+=count;st.draws.push({first,count,kind:'ships',order:st.seq++,m:this.m.slice(),page:this.currentPage,alpha:clamp(this.globalAlpha,0,1),blend:['screen','lighter'].includes(this.globalCompositeOperation)?this.globalCompositeOperation:'source-over'});}
 drawResidentRounds(first,count){const st=this._resident();first|=0;if(count===undefined)count=st.roundCount-first;count|=0;count=Math.max(0,Math.min(count,st.roundCount-first));if(count<=0)return;this._residentSt().residentRounds+=count;st.draws.push({first,count,kind:'rounds',order:st.seq++,m:this.m.slice(),page:this.currentPage,alpha:clamp(this.globalAlpha,0,1),blend:['screen','lighter'].includes(this.globalCompositeOperation)?this.globalCompositeOperation:'source-over'});}
 // VF-021 step 3: lazy resident pipeline set. Built once on first resident
 // draw (never when unused): one xform uniform layout (view + xform) shared
 // by both resident shaders, one pipeline per (kind, samples, blend). Blend
 // factors mirror the classic pipelines exactly.
 _residentPipelines(){
  const st=this._resident();if(st.pipelines)return st.pipelines;
  const d=this.device;
  const xformLayout=d.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:'uniform'}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:'uniform'}}]});
  // Resident shaders sample no textures: the pipeline layout carries ONLY the
  // xform group. (Including textureLayout fails pipeline creation: declared
  // groups must be statically used by the shader — validated 2026-10-20.)
  const xformPipeLayout=d.createPipelineLayout({bindGroupLayouts:[xformLayout]});
  const fsMod=d.createShaderModule({label:'Voidfront resident fragment',code:'@fragment fn fs(@location(0) uv: vec2f,@location(1) color: vec4f,@location(2) @interpolate(flat) mode: f32) -> @location(0) vec4f { return vec4f(color.rgb*color.a,color.a); }'});
  const mk=(kind,code,attrs,stride)=>{const mod=d.createShaderModule({label:'Voidfront resident '+kind+' instances',code});
   const table={};
   for(const samples of [1,4])for(const blend of ['source-over','screen','lighter']){
    const color=blend==='screen'?{srcFactor:'one',dstFactor:'one-minus-src',operation:'add'}:blend==='lighter'?{srcFactor:'one',dstFactor:'one',operation:'add'}:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'};
    table[samples+':'+blend]=d.createRenderPipeline({label:'Voidfront resident '+kind+' '+blend+' '+samples+'x',layout:xformPipeLayout,
     vertex:{module:mod,entryPoint:'vs',buffers:[{arrayStride:stride,stepMode:'instance',attributes:attrs}]},
     fragment:{module:fsMod,entryPoint:'fs',targets:[{format:this.format,blend:{color,alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'}}}]},
     primitive:{topology:'triangle-list',cullMode:'none'},multisample:{count:samples}});
   }
   return table;};
  st.xformLayout=xformLayout;st.xformPipeLayout=xformPipeLayout;
  st.xformBuf=d.createBuffer({label:'Resident canvas transform',size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
  st.xformGroup=d.createBindGroup({layout:xformLayout,entries:[{binding:0,resource:{buffer:this.viewBuffer}},{binding:1,resource:{buffer:st.xformBuf}}]});
  st.pipelines={ships:mk('ships',RESIDENT_WGSL_SHIPS,[{shaderLocation:0,offset:0,format:'float32x4'},{shaderLocation:1,offset:16,format:'float32x4'}],32),
   rounds:mk('rounds',RESIDENT_WGSL_ROUNDS,[{shaderLocation:0,offset:0,format:'float32x4'},{shaderLocation:1,offset:16,format:'float32x4'},{shaderLocation:2,offset:32,format:'float32x4'}],48)};
  return st.pipelines;
 }
 // VF-021 step 3: emit recorded resident draws after the classic batches.
 // submitPass ends the classic pass (pass.end()), then this opens a SECOND
 // render pass (LOAD, same target) and draws the resident instances there —
 // queue.writeBuffer between the two passes is legal (never inside a pass).
 // One contiguous draw per recorded range (6 verts per instance); ranges are
 // recorded in call order so ships[]/rounds[] order is preserved. Per-draw
 // xform uploads happen inline before each draw. Mid-frame flush() never
 // reaches here (final only); requests are consumed after the draws.
 _submitResidentAfter(encoder){
  const st=this._resident();this._residentPipelines();
  // The classic pass already resolved MSAA into targetView (its storeOp is
  // discard, so the MSAA surface is undefined afterward). The resident pass
  // therefore renders DIRECTLY to targetView (no MSAA, samples:1 pipeline
  // key forced below) — never re-enters the MSAA surface.
  const att={view:this.targetView,loadOp:'load',storeOp:'store'};
  // One pass PER DISTINCT draw-time transform: each recorded draw carries its
  // draw-time canvas matrix m + alpha snapshot (r.m, r.alpha). Groups of
  // consecutive draws sharing m+alpha upload once and draw together; the pass
  // stays open across groups with the same xform (no writeBuffer inside a
  // pass allowed). In practice all resident draws in a frame share one
  // transform, so this is a single pass + single upload.
  const groups=[];
  for(const r of st.draws){
   const g=groups[groups.length-1];
   if(g&&g.m[0]===r.m[0]&&g.m[1]===r.m[1]&&g.m[2]===r.m[2]&&g.m[3]===r.m[3]&&g.m[4]===r.m[4]&&g.m[5]===r.m[5]&&(g.alpha===(r.alpha===undefined?1:r.alpha)))g.ranges.push(r);
   else groups.push({m:r.m.slice(),alpha:r.alpha===undefined?1:r.alpha,ranges:[r]});
  }
  let nd=0;
  for(const g of groups){
   // Xf layout {m:vec4f@0, t:vec2f@16, alpha:vec4f@32}: alpha.x lives at
   // float 8, NOT float 6 (t is followed by vec4 padding). Upload accordingly.
   this.device.queue.writeBuffer(st.xformBuf,0,new Float32Array([g.m[0],g.m[1],g.m[2],g.m[3],g.m[4],g.m[5],0,0,g.alpha,0,0,0]));
   const pass=encoder.beginRenderPass({label:'Resident instances',colorAttachments:[att]});
   for(const r of g.ranges){
    const buf=r.kind==='ships'?st.shipBuf:st.roundBuf;if(!buf)continue;
    const table=st.pipelines[r.kind],key='1:'+r.blend,pipe=table[key];if(!pipe)continue;
    pass.setPipeline(pipe);pass.setBindGroup(0,st.xformGroup);
    // No group 1: resident shaders sample no textures; the pipeline layout
    // carries only the xform group (setting a group the layout lacks is invalid).
    pass.setVertexBuffer(0,buf,r.first*(r.kind==='ships'?32:48));
    pass.draw(6,r.count,0,0);nd++;this._residentSt().residentDraws++;
   }
   pass.end();
  }
  st.draws.length=0;return nd;
 }
 paint(style){
  if(!(style instanceof LinearPaint)){const c=rgba(style);return{c:[c[0],c[1],c[2],c[3]*clamp(this.globalAlpha,0,1)],mode:0,page:this.currentPage};}
  const key=JSON.stringify(style.stops);let strip=this.gradientCache.get(key);
  if(!strip){strip=document.createElement('canvas');strip.width=256;strip.height=1;const g=strip.getContext('2d'),gradient=g.createLinearGradient(0,0,256,0);for(const [at,color]of style.stops)gradient.addColorStop(at,color);g.fillStyle=gradient;g.fillRect(0,0,256,1);if(this.gradientCache.size>128)this.gradientCache.clear();this.gradientCache.set(key,strip);}
  const t=this.texture(strip);if(!t)return{c:[1,1,1,clamp(this.globalAlpha,0,1)],mode:0,page:this.currentPage};return{c:[1,1,1,clamp(this.globalAlpha,0,1)],mode:1,page:t.page,gradient:style,tex:t};
 }
 point(p,paint){let u=0,v=0;if(paint.gradient){const gr=paint.gradient,dx=gr.b.x-gr.a.x,dy=gr.b.y-gr.a.y,f=clamp(((p.x-gr.a.x)*dx+(p.y-gr.a.y)*dy)/(dx*dx+dy*dy||1),0,1);u=paint.tex.u0+(paint.tex.u1-paint.tex.u0)*f;v=paint.tex.v0;}this.vertex(p,u,v,paint.c,paint.mode);}
 triangles(points,idx,paint){if(!idx.length||paint.c[3]<=0)return;this.ensure(idx.length*9);this.batch(paint.page,idx.length);for(const i of idx)this.point(points[i],paint);}
 boundsVisible(p){let minx=Infinity,maxx=-Infinity,miny=Infinity,maxy=-Infinity;for(const v of p){minx=Math.min(minx,v.x);maxx=Math.max(maxx,v.x);miny=Math.min(miny,v.y);maxy=Math.max(maxy,v.y);}return maxx>=-2&&maxy>=-2&&minx<=this.width+2&&miny<=this.height+2;}
 fillRect(x,y,w,h){if(!w||!h)return;const p=this.quadScratch;transformInto(this.m,x,y,p[0]);transformInto(this.m,x+w,y,p[1]);transformInto(this.m,x+w,y+h,p[2]);transformInto(this.m,x,y+h,p[3]);if(this.boundsVisible(p))this.triangles(p,[0,1,2,0,2,3],this.paint(this.fillStyle));}
 strokeRect(x,y,w,h){const old=this.paths,path=this.path;this.beginPath();this.moveTo(x,y);this.lineTo(x+w,y);this.lineTo(x+w,y+h);this.lineTo(x,y+h);this.closePath();this.stroke();this.paths=old;this.path=path;}
 drawImage(img,...args){
  const iw=img.width||img.naturalWidth,ih=img.height||img.naturalHeight;if(!iw||!ih)return;
  let sx=0,sy=0,sw=iw,sh=ih,x,y,w,h;
  if(args.length===2){[x,y]=args;w=iw;h=ih;}else if(args.length===4)[x,y,w,h]=args;else if(args.length===8)[sx,sy,sw,sh,x,y,w,h]=args;else throw new Error('Unsupported drawImage arguments.');
  if(!w||!h||this.globalAlpha<=0)return;
  const p=this.quadScratch;transformInto(this.m,x,y,p[0]);transformInto(this.m,x+w,y,p[1]);transformInto(this.m,x+w,y+h,p[2]);transformInto(this.m,x,y+h,p[3]);if(!this.boundsVisible(p))return;
  const t=this.texture(img),c=[1,1,1,clamp(this.globalAlpha,0,1)];
  if(!t){if(this.fallbackQuad(p,c))this.stats.sprites++;return;}
  const u0=(t.x+sx+.5)/this.atlasSize,u1=(t.x+sx+sw-.5)/this.atlasSize,v0=(t.y+sy+.5)/this.atlasSize,v1=(t.y+sy+sh-.5)/this.atlasSize,uv=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],mode=this.imageSmoothingEnabled?1:2;
  this.ensure(54);this.batch(t.page,6);for(const i of [0,1,2,0,2,3])this.vertex(p[i],uv[i][0],uv[i][1],c,mode);this.stats.sprites++;
 }
 fallbackQuad(p,c){const pg=this.currentPage||this.pages[0];if(!pg)return false;this.ensure(54);this.batch(pg,6);for(const i of [0,1,2,0,2,3])this.vertex(p[i],0,0,c,0);return true;}
 measureText(text){const g=this.measure;g.font=this.font;g.textAlign=this.textAlign;g.textBaseline=this.textBaseline;return g.measureText(String(text));}
 fillText(text,x,y){
  text=String(text);if(!text)return;const scale=Math.max(.00001,Math.hypot(this.m[0],this.m[1])),match=this.font.match(/([\d.]+)px/);if(!match)return;
  const requested=Number(match[1])*scale,px=clamp(Math.round(requested*4)/4,1,256),font=this.font.replace(/[\d.]+px/,px+'px'),baseline=this.textBaseline||'alphabetic',key=text+'|'+font+'|'+baseline;
  let glyph=this.textCache.get(key);if(!glyph){const g=this.measure;g.font=font;g.textAlign='left';g.textBaseline=baseline;const metric=g.measureText(text),left=Math.ceil(metric.actualBoundingBoxLeft||0),right=Math.ceil(metric.actualBoundingBoxRight||metric.width),up=Math.ceil(metric.actualBoundingBoxAscent||px),down=Math.ceil(metric.actualBoundingBoxDescent||px*.2),pad=2;
   const c=document.createElement('canvas');c.width=Math.max(1,left+right+pad*2);c.height=Math.max(1,up+down+pad*2);const cg=c.getContext('2d');cg.font=font;cg.fillStyle='#fff';cg.textBaseline=baseline;cg.fillText(text,pad+left,pad+up);glyph={canvas:c,left,up,width:metric.width,pad};if(this.textCache.size>1000)this.textCache.delete(this.textCache.keys().next().value);this.textCache.set(key,glyph);
  }
  const align=this.textAlign==='center'?.5:(this.textAlign==='right'||this.textAlign==='end')?1:0,dx=x-(glyph.left+glyph.pad+glyph.width*align)/scale,dy=y-(glyph.up+glyph.pad)/scale,w=glyph.canvas.width/scale,h=glyph.canvas.height/scale;
  const p=[transform(this.m,dx,dy),transform(this.m,dx+w,dy),transform(this.m,dx+w,dy+h),transform(this.m,dx,dy+h)];if(!this.boundsVisible(p))return;
  const t=this.texture(glyph.canvas);if(!t)return;const color=rgba(this.fillStyle),c=[color[0],color[1],color[2],color[3]*clamp(this.globalAlpha,0,1)],uv=[[t.u0,t.v0],[t.u1,t.v0],[t.u1,t.v1],[t.u0,t.v1]];this.ensure(54);this.batch(t.page,6);for(const i of [0,1,2,0,2,3])this.vertex(p[i],uv[i][0],uv[i][1],c,1);
 }
 save(){let s=this.statePool[this.stack.length];if(!s){s={m:new Array(6),dashes:[]};this.statePool[this.stack.length]=s;}for(let i=0;i<6;i++)s.m[i]=this.m[i];s.fillStyle=this.fillStyle;s.strokeStyle=this.strokeStyle;s.globalAlpha=this.globalAlpha;s.globalCompositeOperation=this.globalCompositeOperation;s.lineWidth=this.lineWidth;s.lineCap=this.lineCap;s.font=this.font;s.textAlign=this.textAlign;s.textBaseline=this.textBaseline;s.imageSmoothingEnabled=this.imageSmoothingEnabled;s.dashes.length=this.dashes.length;for(let i=0;i<this.dashes.length;i++)s.dashes[i]=this.dashes[i];this.stack.push(s);}
 restore(){const s=this.stack.pop();if(!s)return;for(let i=0;i<6;i++)this.m[i]=s.m[i];this.fillStyle=s.fillStyle;this.strokeStyle=s.strokeStyle;this.globalAlpha=s.globalAlpha;this.globalCompositeOperation=s.globalCompositeOperation;this.lineWidth=s.lineWidth;this.lineCap=s.lineCap;this.font=s.font;this.textAlign=s.textAlign;this.textBaseline=s.textBaseline;this.imageSmoothingEnabled=s.imageSmoothingEnabled;this.dashes.length=s.dashes.length;for(let i=0;i<s.dashes.length;i++)this.dashes[i]=s.dashes[i];}
 setTransform(a,b,c,d,e,f){this.m=[a,b,c,d,e,f];}
 translate(x,y){const m=this.m;m[4]+=m[0]*x+m[2]*y;m[5]+=m[1]*x+m[3]*y;}
 scale(x,y){const m=this.m;m[0]*=x;m[1]*=x;m[2]*=y;m[3]*=y;}
 rotate(r){const c=Math.cos(r),s=Math.sin(r),m=this.m,[a,b,d,e]=m;m[0]=a*c+d*s;m[1]=b*c+e*s;m[2]=d*c-a*s;m[3]=e*c-b*s;}
 setLineDash(a){this.dashes=a.filter(Number.isFinite).map(x=>Math.max(0,x));if(this.dashes.length%2)this.dashes=this.dashes.concat(this.dashes);}
 createLinearGradient(x,y,ex,ey){return new LinearPaint(this,x,y,ex,ey);}
 beginPath(){this.paths=[];this.path=null;}
 moveTo(x,y){this.path={p:[transform(this.m,x,y)],closed:false};this.paths.push(this.path);}
 lineTo(x,y){if(!this.path){this.moveTo(x,y);return;}const p=transform(this.m,x,y),last=this.path.p[this.path.p.length-1];if(!last||Math.hypot(p.x-last.x,p.y-last.y)>.00001)this.path.p.push(p);}
 closePath(){if(this.path)this.path.closed=true;}
 arc(x,y,r,start,end,ccw=false){this.ellipse(x,y,r,r,0,start,end,ccw);}
 ellipse(x,y,rx,ry,rotation,start,end,ccw=false){
  if(rx<=0||ry<=0||![x,y,rx,ry,start,end].every(Number.isFinite))return;
  let delta=end-start;if(!ccw){if(delta>=TAU)delta=TAU;else{delta%=TAU;if(delta<0)delta+=TAU;}}else{if(delta<=-TAU)delta=-TAU;else{delta%=TAU;if(delta>0)delta-=TAU;}}
  const m=this.m,pixelR=Math.max(rx*Math.hypot(m[0],m[1]),ry*Math.hypot(m[2],m[3])),count=clamp(Math.ceil(Math.abs(delta)*Math.sqrt(Math.max(1,pixelR)/.50)),2,512),cr=Math.cos(rotation),sr=Math.sin(rotation);
  for(let i=0;i<=count;i++){const a=start+delta*i/count,px=Math.cos(a)*rx,py=Math.sin(a)*ry;const xx=x+cr*px-sr*py,yy=y+sr*px+cr*py;if(i===0&&!this.path)this.moveTo(xx,yy);else this.lineTo(xx,yy);}
 }
 quadraticCurveTo(cx,cy,x,y){if(!this.path){this.moveTo(cx,cy);}const a=this.path.p[this.path.p.length-1],b=transform(this.m,cx,cy),c=transform(this.m,x,y),n=clamp(Math.ceil((Math.hypot(b.x-a.x,b.y-a.y)+Math.hypot(c.x-b.x,c.y-b.y))/8),4,80);for(let i=1;i<=n;i++){const t=i/n,u=1-t;this.path.p.push({x:u*u*a.x+2*u*t*b.x+t*t*c.x,y:u*u*a.y+2*u*t*b.y+t*t*c.y});}}
 fill(){const paint=this.paint(this.fillStyle);for(const sub of this.paths){let p=sub.p;if(p.length>3&&Math.hypot(p[0].x-p[p.length-1].x,p[0].y-p[p.length-1].y)<.01)p=p.slice(0,-1);if(p.length>2&&this.boundsVisible(p))this.triangles(p,triangulate(p),paint);}}
 stroke(){const scale=Math.sqrt(Math.abs(this.m[0]*this.m[3]-this.m[1]*this.m[2])),width=Math.max(.01,this.lineWidth*scale),paint=this.paint(this.strokeStyle),dashes=this.dashes.map(d=>d*scale).filter(d=>d>.001);
  for(const sub of this.paths){if(sub.p.length<2)continue;let p=sub.p.slice(),closed=sub.closed;if(p.length>2&&Math.hypot(p[0].x-p[p.length-1].x,p[0].y-p[p.length-1].y)<.01){closed=true;p.pop();}
   if(dashes.length){if(closed)p.push(p[0]);let di=0,remain=dashes[0],part=[p[0]];for(let j=1;j<p.length;j++){let a=p[j-1],b=p[j],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),done=0;while(done<len-1e-6){const n=Math.min(remain,len-done);done+=n;const q={x:a.x+dx*done/len,y:a.y+dy*done/len};if(di%2===0)part.push(q);remain-=n;if(remain<1e-5){if(di%2===0&&part.length>1)this.strokePiece(part,false,width,paint);di=(di+1)%dashes.length;remain=dashes[di];part=[q];}}}if(di%2===0&&part.length>1)this.strokePiece(part,false,width,paint);
   }else this.strokePiece(p,closed,width,paint);
  }
 }
 strokePiece(p,closed,width,paint){
  if(p.length<2||!this.boundsVisible(p))return;const n=p.length,half=width/2,offset=[];
  for(let i=0;i<n;i++){const a=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n];let dx=c.x-b.x,dy=c.y-b.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
   if(!closed&&i===n-1){dx=b.x-a.x;dy=b.y-a.y;len=Math.hypot(dx,dy)||1;nx=-dy/len;ny=dx/len;}
   if(closed||(i>0&&i<n-1)){const lx=b.x-a.x,ly=b.y-a.y,ll=Math.hypot(lx,ly)||1,ax=-ly/ll,ay=lx/ll,mx=ax+nx,my=ay+ny,ml=Math.hypot(mx,my);if(ml>1e-5){const ux=mx/ml,uy=my/ml,den=ux*nx+uy*ny,k=Math.abs(den)>.001?Math.min(4,1/den):1;nx=ux*k;ny=uy*k;}}
   offset.push({x:nx*half,y:ny*half});
  }
  const pts=[];for(let i=0;i<n;i++){pts.push({x:p[i].x+offset[i].x,y:p[i].y+offset[i].y},{x:p[i].x-offset[i].x,y:p[i].y-offset[i].y});}
  const idx=[];for(let i=0;i<(closed?n:n-1);i++){const a=i*2,b=((i+1)%n)*2;idx.push(a,a+1,b,a+1,b+1,b);}this.triangles(pts,idx,paint);
  if(!closed&&this.lineCap==='round'){for(const end of [0,n-1]){const center=p[end],next=p[end===0?1:n-2],a=Math.atan2(center.y-next.y,center.x-next.x),q=[center],segments=Math.max(5,Math.min(18,Math.ceil(width*1.2)));for(let i=0;i<=segments;i++){const angle=a-Math.PI/2+Math.PI*i/segments;q.push({x:center.x+Math.cos(angle)*half,y:center.y+Math.sin(angle)*half});}const tris=[];for(let j=1;j<q.length-1;j++)tris.push(0,j,j+1);this.triangles(q,tris,paint);}}
 }
 async snapshot(){
  if(!this.target)throw new Error('No rendered GPU frame is available.');const w=this.width,h=this.height,bytesPerRow=Math.ceil(w*4/256)*256;
  const buffer=this.device.createBuffer({label:'Screenshot readback',size:bytesPerRow*h,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
  try{const encoder=this.device.createCommandEncoder();encoder.copyTextureToBuffer({texture:this.target},{buffer,bytesPerRow,rowsPerImage:h},[w,h]);this.device.queue.submit([encoder.finish()]);await buffer.mapAsync(GPUMapMode.READ);const raw=new Uint8Array(buffer.getMappedRange()),pixels=new Uint8ClampedArray(w*h*4),bgra=this.format.startsWith('bgra');for(let y=0;y<h;y++){const row=raw.subarray(y*bytesPerRow,y*bytesPerRow+w*4);pixels.set(row,y*w*4);}if(bgra)for(let i=0;i<pixels.length;i+=4){const r=pixels[i];pixels[i]=pixels[i+2];pixels[i+2]=r;}
   const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').putImageData(new ImageData(pixels,w,h),0,0);return await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(new Error('PNG encoding failed.')),'image/png'));
  }finally{try{buffer.unmap();}catch{}buffer.destroy();}
 }
 // VF-010 injection hook: drops the device so the lost handler runs once.
 loseDevice(){if(this.disposed)return;try{this.device.destroy();}catch{}}
 // VF-010: release renderer resources; destroy the device only when this
 // renderer owns its context. Borrowed contexts survive renderer disposal,
 // so switching one backend never kills the peer backend's device.
 dispose(){if(this.disposed)return;this.disposed=true;this.ready=false;try{this.context.unconfigure();}catch{}for(const p of this.pages)try{p.texture.destroy();}catch{}this.pages=[];try{this.target?.destroy();}catch{}try{this.msaa?.destroy();}catch{}try{this.vertexBuffer?.destroy();}catch{}try{this.viewBuffer?.destroy();}catch{}try{this.__res?.shipBuf?.destroy();}catch{}try{this.__res?.roundBuf?.destroy();}catch{}try{this.__res?.xformBuf?.destroy();}catch{}this.__res=null;this.textCache.clear();this.gradientCache.clear();this.entries=new WeakMap();const c=this._ctx;this._ctx=null;if(c){if(this._ownsDevice){try{c.dispose();}catch{}}}else{try{this.device.destroy();}catch{}}}
}
window.VoidfrontGPU={GPUCanvas2D,shader:SHADER,version:'1.0.0'};
})();
