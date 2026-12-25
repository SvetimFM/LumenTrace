// The district worker as the page has it, in a thread of its own: import this before
// anything of the page. `idle()` waits until it has answered everything. The thread
// keeps the process alive: `close()` at the end.
import {Worker as Thread,isMainThread,parentPort} from 'node:worker_threads'
let waiting=0
export const threads=[],workers=[]
export const idle=async()=>{do await new Promise(ok=>setTimeout(ok,2));while(waiting)}
export const jobs=[]
export const close=()=>{for(const t of threads)t.terminate()}
if(!isMainThread){
 globalThis.self={}
 globalThis.postMessage=(m,transfer)=>parentPort.postMessage(m,transfer)
 await import('../dist/district-worker.js')
 parentPort.on('message',data=>self.onmessage({data}))
}else globalThis.Worker=class{
 constructor(){
   this.thread=new Thread(new URL(import.meta.url));threads.push(this.thread);workers.push(this)
   this.thread.on('message',data=>{waiting--;this.onmessage({data})})
   this.thread.on('error',e=>{throw e})
 }
 postMessage(message,transfer){waiting++;jobs.push(message.job);this.thread.postMessage(message,transfer)}
 // Whoever is stopped answers nothing any more.
 terminate(){waiting=0;this.thread.terminate()}
}
