from pathlib import Path
import re
p=Path('modular/js/44-unified-compute.js');s=p.read_text();a=s.index('const SHADER=String.raw`');b=s.index('`;',a);shader=s[a:b];assert 'let target=sign(error)' in shader and 'for(var pass=' in shader
shader=re.sub(r'\btarget\b','targetRate',shader);shader=re.sub(r'\bpass\b','iteration',shader);s=s[:a]+shader+s[b:];p.write_text(s)
p=Path('tools/regress_unified_gpu.mjs');s=p.read_text();old="const {browser}=await launchBrowser(['--enable-logging=stderr','--enable-unsafe-webgpu','--enable-features=Vulkan','--use-angle=vulkan','--use-vulkan=swiftshader','--use-webgpu-adapter=swiftshader','--disable-vulkan-surface']);";assert s.count(old)==1;s=s.replace(old,"const {browser}=await launchUnifiedGpuBrowser();");s="import {launchUnifiedGpuBrowser} from './unified-gpu-harness.mjs';\n"+s;s=s.replace("import './unified-stage/diagnose.mjs';\n",'');old="['fighter','frigate','cruiser','battleship'][i%4]),v=C.compile(bp)";assert s.count(old)==1;s=s.replace(old,"['fighter','frigate','cruiser','battleship'][i%4],VF2Assets),v=C.compile(bp)");p.write_text(s)
# Reviewed presentation corrections: meaningful core width, bounded caching,
# no new simulation work or artificial hit-radius changes.
p=Path('modular/js/45-weapon-art.js');s=p.read_text()
def change(old,new,count=1):
 global s
 assert s.count(old)==count,(old,s.count(old));s=s.replace(old,new)
change('function texture(type,fam,color){',"function texture(type,fam,color){\n if(!['round','mount','muzzle','beam'].includes(type))throw new TypeError('Unknown weapon sprite type');\n if(!Object.hasOwn(colors,fam))fam='bolt';")
change('cache.size>=MAX_TEXTURES','cache.size>=MAX_TEXTURES-44',2)
change("const length=clamp((tiny?9:missile?21:fam==='rail'?29:19),3.5/scale,52/scale),height=clamp(tiny?2:missile?5:fam==='plasma'||fam==='disc'?6:3.5,1.1/scale,14/scale);", "// Atlas padding must not shrink luminous cores into unreadable subpixels.\n const weight=tiny?1:clamp(.85+Math.log2(1+Math.max(0,p.damage||0))/12,.9,1.6);\n const length=clamp((tiny?9:missile?26:fam==='rail'?36:24)*weight,5/scale,72/scale),height=clamp((tiny?12:missile?24:fam==='plasma'||fam==='disc'?30:20)*weight,8/scale,48/scale);")
change('height=size*.9','height=size*3.2')
change('function beam(g,b,life,scale){',"function beam(g,b,life,scale){\n if(!enabled||!(scale>0)||!Number.isFinite(b.x0+b.x1+b.y0+b.y1+life))return false;")
change('g.drawImage(tex.canvas,0,-3/scale,length,6/scale)','g.drawImage(tex.canvas,0,-24/scale,length,48/scale)');p.write_text(s)
p=Path('tools/benchmark_unified.mjs');s=p.read_text();s=s.replace('const hash=s=>',"if(process.env.VF_NULL==='1')html.unified=html.baseline;\nconst outputPath=process.env.VF_OUTPUT||'_scratch/unified/benchmark.json';\nconst hash=s=>");s=s.replace("fs.writeFileSync('_scratch/unified/benchmark.json',",'fs.writeFileSync(outputPath,');p.write_text(s)
