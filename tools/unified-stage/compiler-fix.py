from pathlib import Path
import re
p=Path('modular/js/44-unified-compute.js');s=p.read_text();a=s.index('const SHADER=String.raw`');b=s.index('`;',a);shader=s[a:b];assert 'let target=sign(error)' in shader and 'for(var pass=' in shader
# Rename complete WGSL identifiers, not only declarations; JS encoder variables
# outside the shader are deliberately left untouched.
shader=re.sub(r'\btarget\b','targetRate',shader);shader=re.sub(r'\bpass\b','iteration',shader)
s=s[:a]+shader+s[b:];p.write_text(s)
p=Path('tools/regress_unified_gpu.mjs');s=p.read_text();old="const {browser}=await launchBrowser(['--enable-logging=stderr','--enable-unsafe-webgpu','--enable-features=Vulkan','--use-angle=vulkan','--use-vulkan=swiftshader','--use-webgpu-adapter=swiftshader','--disable-vulkan-surface']);";assert s.count(old)==1;s=s.replace(old,"const {browser}=await launchUnifiedGpuBrowser();");s="import {launchUnifiedGpuBrowser} from './unified-gpu-harness.mjs';\n"+s;s=s.replace("import './unified-stage/diagnose.mjs';\n",'');p.write_text(s)
