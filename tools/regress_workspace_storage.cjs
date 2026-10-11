// Exercise the actual workspace storage opener without a browser or real DB.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../modular/js/08-v2-ui.js'),'utf8'),start=source.indexOf(' function openDatabase()'),end=source.indexOf(' async function databaseRead',start);
assert.ok(start>=0&&end>start,'Workspace storage opener was not found');
function harness(available=true){
 const requests=[],context={};
 if(available)context.indexedDB={open(name,version){assert.equal(name,'voidfront.battles.v2');assert.equal(version,1);const request={};requests.push(request);return request;}};
 vm.createContext(context);vm.runInContext('let database=null;'+source.slice(start,end)+';globalThis.openStorage=openDatabase;',context);
 const success=(request)=>{const db={closed:0,close(){this.closed++;}};request.result=db;request.onsuccess();return db;};
 return{requests,open:context.openStorage,success,context};
}
(async()=>{
 const retry=harness(),first=retry.open();assert.equal(retry.open(),first,'Concurrent operations should share the open request');retry.requests[0].onerror();await assert.rejects(first,/Could not open saved battles/);
 const second=retry.open();assert.notEqual(second,first);assert.equal(retry.requests.length,2);const db=retry.success(retry.requests[1]);assert.equal(await second,db);assert.equal(retry.open(),second);assert.equal(db.closed,0);
 const blocked=harness(),waiting=blocked.open();blocked.requests[0].onblocked();await assert.rejects(waiting,/Close it and retry/);const afterBlocked=blocked.open();assert.equal(blocked.requests.length,2);
 const late=blocked.success(blocked.requests[0]);assert.equal(late.closed,1,'A previously rejected request must not leak a DB connection');assert.equal(blocked.open(),afterBlocked,'Late completion must not replace the active retry');const recovered=blocked.success(blocked.requests[1]);assert.equal(await afterBlocked,recovered);
 const unavailable=harness(false);await assert.rejects(unavailable.open(),/Saved slots are unavailable/);unavailable.context.indexedDB={open(){const request={};unavailable.requests.push(request);return request;}};const installed=unavailable.open();assert.equal(unavailable.requests.length,1);const availableDB=unavailable.success(unavailable.requests[0]);assert.equal(await installed,availableDB);
 console.log('PASS Workspace storage shares opens, retries errors/blocked requests, closes abandoned connections and recovers when IndexedDB becomes available');
})().catch(error=>{console.error(error);process.exitCode=1;});
