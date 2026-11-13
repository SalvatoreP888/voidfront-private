// Node owns the process/port adapter; all simulation code is the shipping worker source.
import vm from 'node:vm';
import {parentPort,workerData} from 'node:worker_threads';
if(!parentPort||typeof workerData?.source!=='string')throw Error('Missing headless worker source.');
globalThis.postMessage=(value,transfer)=>parentPort.postMessage(value,transfer);
globalThis.close=()=>parentPort.close();
parentPort.on('message',data=>globalThis.onmessage?.({data}));
parentPort.on('messageerror',error=>globalThis.onmessageerror?.(error));
new vm.Script(workerData.source,{filename:'voidfront-authority-worker.js'}).runInThisContext();
