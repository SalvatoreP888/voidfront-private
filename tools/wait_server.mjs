// Readiness check shared by CI's detached static servers.
const urls=process.argv.slice(2);
if(!urls.length)throw new Error('Pass at least one server URL');
for(const url of urls){
 const deadline=Date.now()+15000;let ready=false;
 while(Date.now()<deadline){
  try{const response=await fetch(url);if(response.ok&&(await response.text()).includes('id="vf"')){ready=true;break;}}catch{}
  await new Promise(resolve=>setTimeout(resolve,100));
 }
 if(!ready)throw new Error('Voidfront server did not become ready: '+url);
 console.log('Ready: '+url);
}
