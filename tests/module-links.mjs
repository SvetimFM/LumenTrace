// The page has no bundler, so nothing else notices a name that a module
// imports and its source no longer exports. The camera then stays on its
// loading screen. Linking happens before the first line of a module runs:
// whatever a module misses here besides that is only the browser.
// Nor would anything notice that a table is read before the file with it has run: many of
// them need each other, and it depends on who comes first. Each of those that stand in such a
// circle is the first one once, in a thread of its own; the others always find what they need.
import './credits.mjs' // A file or a host without a name in the credits is as wrong as a link to nowhere.
import {readdirSync,readFileSync} from 'node:fs'
import {availableParallelism} from 'node:os'
import {Worker} from 'node:worker_threads'
const broken=[]
const modules=readdirSync('dist').filter(f=>f.endsWith('.js'))
process.on('uncaughtException',()=>{})
process.on('unhandledRejection',()=>{})
for(const file of modules)await import('../dist/'+file).catch(error=>{
 if(error instanceof SyntaxError||error.code==='ERR_MODULE_NOT_FOUND')broken.push(file+': '+error.message)
})
const needs=new Map(modules.map(file=>[file,[...readFileSync('dist/'+file,'utf8').matchAll(/(?:^|[\n;}])\s*(?:import|export)\b[^'"()]*?['"]\.\/([\w.-]+\.js)['"]/g)].map(m=>m[1])]))
const circle=modules.filter(file=>{
 const seen=new Set(),todo=[...needs.get(file)]
 for(let next;next=todo.pop();)if(!seen.has(next)){seen.add(next);todo.push(...needs.get(next)||[])}
 return seen.has(file)
})
const waiting=[...circle],first=`import {parentPort,workerData} from 'node:worker_threads'
import(workerData).then(()=>parentPort.postMessage(''),e=>parentPort.postMessage(/before initialization/.test(e.message)?e.message:'')).finally(()=>process.exit())`
await Promise.all(Array.from({length:Math.max(4,availableParallelism()>>1)},async()=>{
 for(let file;file=waiting.pop();)await new Promise(done=>{
   const thread=new Worker(new URL('data:text/javascript,'+encodeURIComponent(first)),{workerData:new URL('../dist/'+file,import.meta.url).href,stdout:true,stderr:true})
   thread.on('message',said=>{if(said)broken.push(file+' cannot be loaded first: '+said)}).on('error',()=>{}).on('exit',done)
 })
}))
console.log(broken.join('\n')||modules.length+' modules link, whichever comes first ('+circle.length+' need each other)')
process.exit(broken.length?1:0)
