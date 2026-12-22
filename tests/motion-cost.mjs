import {readFileSync as read} from 'node:fs'
const {attach,street,buildCity,moving}=await import(process.cwd()+'/dist/streets.js')
for(const key of ['tokyo','nyc','seattle','paris']){
 attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
 const s=street(key,key),c=buildCity(s)
 const ms=[];let primitives=0
 for(let i=0;i<125;i++){s.time+=1/60;s.target[0]+=.026;let t=performance.now(),b=moving(s,c,true);if(i>=15){ms.push(performance.now()-t);primitives+=(b.length-b[1])/16}}
 ms.sort((a,b)=>a-b)
 console.log(key,'latency median / p95 (ms)',ms[55].toFixed(2),ms[104].toFixed(2),'avg prim',Math.round(primitives/ms.length),'static',(c.static.length-c.static[1])/16)
}
