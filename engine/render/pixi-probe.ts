/** Full-scene renderer experiment, deliberately excluded from the production
 * bundle until the measured adoption gates pass. Shares the existing geometry
 * emitter, so this measures backend integration rather than easier artwork. */
import {WebGLRenderer,Container,Geometry,Buffer,BufferUsage,Mesh,Shader,GlProgram,Texture,Rectangle} from '../../tools/node_modules/pixi.js';
const vertex=`#version 300 es
precision highp float;
in vec2 aPosition; in vec2 aUV; in vec4 aColor; in float aMode;
uniform mat3 uProjectionMatrix; out vec2 vUV; out vec4 vColor; flat out float vMode;
void main(){gl_Position=vec4((uProjectionMatrix*vec3(aPosition,1.)).xy,0.,1.);vUV=aUV;vColor=aColor;vMode=aMode;}`;
const fragment=`#version 300 es
precision highp float;
in vec2 vUV;in vec4 vColor;flat in float vMode;uniform sampler2D uTexture;uniform vec2 uUVScale;out vec4 finalColor;
void main(){vec4 t=vec4(1.);if(vMode>.5){vec2 uv=vUV*uUVScale;if(vMode>1.5){vec2 s=vec2(textureSize(uTexture,0));uv=(floor(uv*s)+.5)/s;}t=texture(uTexture,uv);}finalColor=vec4(t.rgb*vColor.rgb*vColor.a,t.a*vColor.a);}`;
// The legacy emitter is a JS Canvas facade; the dynamic type is isolated here.
// Simulation, transport, ownership and the public host boundary remain strict.
type Emitter = Record<string,any>;
type EmitterConstructor = new(...args:any[])=>Emitter;
interface Page {texture:Texture;image:HTMLCanvasElement;width:number;height:number;version:number;lastFrame:number}
interface Batch {page:Page;blend:string;start:number;count:number}
export async function create(canvas:HTMLCanvasElement){
 const base=(globalThis as unknown as {VoidfrontGPU:{GPUCanvas2D:EmitterConstructor}}).VoidfrontGPU.GPUCanvas2D;
 const renderer=new WebGLRenderer();await renderer.init({canvas,width:canvas.width||1920,height:canvas.height||1080,resolution:1,antialias:true,backgroundColor:0x030710,preferWebGLVersion:2,preserveDrawingBuffer:false,clearBeforeRender:true});
 if(!(renderer.gl instanceof WebGL2RenderingContext)){renderer.destroy();throw Error('Pixi probe requires actual WebGL2.');}
 const gl=renderer.gl,program=GlProgram.from({name:'voidfront-canvas-geometry',vertex,fragment});
 class Backend extends base {
  renderer=renderer;backend='webgl2-pixi';stage=new Container();meshes:{mesh:Mesh<Geometry,Shader>;buffer:Buffer;storage:Float32Array}[]=[];
  textures=new Set<Page>();entries=new WeakMap<HTMLCanvasElement,Page>();white:Page;
  gl=gl;timerExtension=gl.getExtension('EXT_disjoint_timer_query_webgl2');queries:WebGLQuery[]=[];activeQuery:WebGLQuery|null=null;gpuMs:number[]=[];
  constructor(){
   super(canvas,{limits:{maxTextureDimension2D:gl.getParameter(gl.MAX_TEXTURE_SIZE)}},'rgba8unorm',null);
   this.atlasSize=4096;this.white={texture:Texture.WHITE,image:document.createElement('canvas'),width:1,height:1,version:0,lastFrame:0};this.pages=[this.white];this.currentPage=this.white;this.ready=true;this.stats.backend=this.backend;
  }
  beginFrame(width:number,height:number){
   this.frame++;this.used=0;this.batches.length=0;this.stack.length=0;this.beginPath();this.m=[1,0,0,1,0,0];this.globalAlpha=1;this.globalCompositeOperation='source-over';this.dashes=[];this.lineCap='butt';this.start=performance.now();this.stats.sprites=0;this.stats.textureUploads=0;this.currentPage=this.white;this.width=width;this.height=height;
   if(renderer.width!==width||renderer.height!==height)renderer.resize(width,height);
   this.pollGPU();if(this.timerExtension&&this.queries.length<8){this.activeQuery=gl.createQuery();gl.beginQuery(this.timerExtension.TIME_ELAPSED_EXT,this.activeQuery);}
  }
  texture(image:HTMLCanvasElement){
   const version=(image as HTMLCanvasElement&{__vfAtlasVersion?:number}).__vfAtlasVersion||0;let page=this.entries.get(image);
   if(!page||page.version!==version||page.width!==image.width||page.height!==image.height){
    // Upload eagerly: a later hull revision may repaint the source canvas
    // before submission. Previous/current textures remain distinct.
    const texture=Texture.from({resource:image,alphaMode:'premultiply-alpha-on-upload',scaleMode:'linear'},true);
    page={texture,image,width:image.width,height:image.height,version,lastFrame:this.frame};this.entries.set(image,page);this.textures.add(page);renderer.texture.bind(texture.source,0);this.stats.textureUploads++;
   }
   page.lastFrame=this.frame;
   return{page,x:0,y:0,width:page.width,height:page.height,u0:.5/this.atlasSize,v0:.5/this.atlasSize,u1:(page.width-.5)/this.atlasSize,v1:(page.height-.5)/this.atlasSize};
  }
  pin(){} unpin(){} flush(){throw Error('Unexpected WebGPU atlas operation in Pixi probe.');}
  endFrame(){
   const batches=this.batches as Batch[];
   for(let i=0;i<batches.length;i++){
    const b=batches[i] as Batch,length=b.count*9;let slot=this.meshes[i];
    if(!slot){
     const storage=new Float32Array(Math.max(1024,length)),buffer=new Buffer({data:storage,usage:BufferUsage.VERTEX|BufferUsage.COPY_DST});
     const geometry=new Geometry({attributes:{aPosition:{buffer,format:'float32x2',stride:36,offset:0},aUV:{buffer,format:'float32x2',stride:36,offset:8},aColor:{buffer,format:'float32x4',stride:36,offset:16},aMode:{buffer,format:'float32',stride:36,offset:32}}});
     const shader=new Shader({glProgram:program,resources:{uTexture:Texture.WHITE.source,local:{uView:{value:new Float32Array(2),type:'vec2<f32>'},uUVScale:{value:new Float32Array(2),type:'vec2<f32>'}}}});
     const mesh=new Mesh({geometry,shader});slot={mesh,buffer,storage};this.meshes[i]=slot;this.stage.addChild(mesh);
    }
    if(slot.storage.length<length)slot.storage=new Float32Array(Math.max(length,slot.storage.length*2));
    slot.storage.set(this.vertices.subarray(b.start*9,(b.start+b.count)*9));slot.buffer.data=slot.storage.subarray(0,length);slot.buffer.update();
    const shader=slot.mesh.shader as Shader;shader.resources.uTexture=b.page.texture.source;shader.resources.uSampler=b.page.texture.source.style;
    shader.resources.local.uniforms.uView[0]=this.width;shader.resources.local.uniforms.uView[1]=this.height;shader.resources.local.uniforms.uUVScale[0]=this.atlasSize/b.page.width;shader.resources.local.uniforms.uUVScale[1]=this.atlasSize/b.page.height;
    slot.mesh.visible=true;slot.mesh.blendMode=b.blend==='lighter'?'add':b.blend==='screen'?'screen':'normal';
   }
   for(let i=batches.length;i<this.meshes.length;i++)(this.meshes[i] as {mesh:Mesh<Geometry,Shader>}).mesh.visible=false;
   renderer.render({container:this.stage});if(this.activeQuery&&this.timerExtension){gl.endQuery(this.timerExtension.TIME_ELAPSED_EXT);this.queries.push(this.activeQuery);this.activeQuery=null;}
   for(const page of this.textures)if(page.lastFrame<this.frame-2){page.texture.destroy(true);this.textures.delete(page);if(this.entries.get(page.image)===page)this.entries.delete(page.image);}
   const bytes=[...this.textures].reduce((n,p)=>n+p.width*p.height*4,0);if(bytes>256*1024*1024)throw Error('Pixi texture budget exceeded; candidate cannot qualify.');
   this.totalFrames++;Object.assign(this.stats,{frames:this.totalFrames,triangles:this.used/27,drawCalls:batches.length,atlasMiB:bytes/1048576,cpuSubmitMs:performance.now()-this.start,meshCapacity:this.meshes.length});
  }
  pollGPU(){if(!this.timerExtension)return;const disjoint=gl.getParameter(this.timerExtension.GPU_DISJOINT_EXT);while(this.queries.length){const q=this.queries[0] as WebGLQuery;if(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))break;this.queries.shift();if(!disjoint)this.gpuMs.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);gl.deleteQuery(q);}}
  async snapshot(){const image=renderer.extract.canvas({target:this.stage,frame:new Rectangle(0,0,this.width,this.height)}) as HTMLCanvasElement;return new Promise<Blob>((resolve,reject)=>image.toBlob(blob=>blob?resolve(blob):reject(Error('Pixi PNG capture failed.')),'image/png'));}
  dispose(){if(this.disposed)return;this.disposed=true;this.ready=false;for(const q of this.queries)gl.deleteQuery(q);this.queries.length=0;for(const p of this.textures)p.texture.destroy(true);this.textures.clear();for(const s of this.meshes){s.mesh.geometry.destroy(true);s.mesh.shader?.destroy();s.mesh.destroy();}this.meshes.length=0;this.stage.destroy();renderer.destroy();this.textCache.clear();this.gradientCache.clear();}
 }
 return new Backend();
}
