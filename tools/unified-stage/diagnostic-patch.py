from pathlib import Path
p=Path('tools/regress_unified_gpu.mjs');s=p.read_text()
s=s.replace("const {browser}=await launchBrowser(","const {browser}=await launchBrowser(",1)
old="const initial=await page.evaluate(async()=>{const g=vf();g.__test.pause(true);await g.__compute.select('webgpu');await g.__graphics.select('webgpu');const a=await navigator.gpu.requestAdapter();"
new="const initial=await page.evaluate(async()=>{const g=vf();g.__test.pause(true);const a=await navigator.gpu.requestAdapter();"
assert s.count(old)==1;s=s.replace(old,new)
s=s.replace("const {browser}=await launchBrowser(['--enable-unsafe-webgpu'", "const {browser}=await launchBrowser(['--enable-logging=stderr','--enable-unsafe-webgpu'",1)
s=s.replace("function check(name,ok,detail)","let gpuStderr='';browser.process()?.stderr?.on('data',b=>gpuStderr+=b.toString());\nfunction check(name,ok,detail)",1)
s=s.replace("}finally{fs.writeFileSync(dir+'/gpu-validation.json'","}finally{result.gpuStderr=gpuStderr;fs.writeFileSync(dir+'/gpu-validation.json'",1)
p.write_text(s)
