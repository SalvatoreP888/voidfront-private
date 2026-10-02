import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:'new',args:['--no-sandbox','--disable-gpu-sandbox','--enable-unsafe-swiftshader']});
const p=await b.newPage();
await p.evaluateOnNewDocument(()=>{globalThis.vf=()=>document.getElementById('vf');});
await p.goto('http://127.0.0.1:8742/',{waitUntil:'load',timeout:90000});
await p.waitForFunction("vf()&&vf().__test",{timeout:90000});
const r=await p.evaluate(()=>{vf().__test.pause(true);document.getElementById('reset').click();vf().__test.pause(true);
 const snaps=[];for(let k=0;k<8;k++){vf().__test.step(1500);const st=vf().__test.state();
  snaps.push({sim:Math.round(st.sim),owner:[6,7,8].map(i=>st.sites[i].owner),contested:[6,7,8].filter(i=>st.sites[i].contested).length});}
 return snaps;});
console.log(JSON.stringify(r,null,1));
await b.close();
