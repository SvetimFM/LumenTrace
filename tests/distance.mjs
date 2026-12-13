import {strict as assert} from 'node:assert';
import {readFileSync as read} from 'node:fs';
import {engine,pack,formats} from '../dist/world.js';
import {attach,street,buildCity,moving,cameraTree} from '../dist/streets.js';
const e=engine(new WebAssembly.Module(read('dist/lens.wasm')));
e.upload(null,null,read('dist/type.bin'));
const bench=process.argv.includes('--time');
const median=a=>a.slice().sort((x,y)=>x-y)[a.length>>1];
for(const key of ['tokyo','nyc','venice']){
 attach(key,JSON.parse(read('dist/locations/'+key+'.json')));
 const scene=street(key,key,'2026-06-14',17.5),staticGeo=buildCity(scene);
 for(let [optic,lens,pos] of [[0,28,0],[0,135,1],[3,250,1],[0,85,2]]){
   const s={...scene,optic,lens,stop:optic?5.6:1.4};
   if(pos){
     s.target=pos===1?[218,72,-238]:[-300,152,255];
     s.pitch=pos===1?.15:.34;s.yaw=pos===1?-.75:2.23;
     s.focus=pos===1?295:.3
   }
   const W=bench?224:88,H=bench?132:54;
   e.set(pack(s));e.upload(null,moving(s,staticGeo));
   const t=performance.now(),original=staticGeo.static,trimmed=cameraTree(original,s,formats[0]),ms=performance.now()-t;
   const times=[[],[]],data=[original,trimmed];
   let valid=null,reference;
   for(let it=0;it<(bench?8:1);it++)for(let j of it%2?[1,0]:[0,1]){
     e.upload(data[j]);
     const start=performance.now();
     valid=e.batch(W,H,0,H,0,2);
     if(it)times[j].push(performance.now()-start);
     if(!it){
       if(j===0)reference=valid;
       else{
         let mae=0,peak=0;
         for(let k=0;k<valid.length;k++){const err=Math.abs(valid[k]-reference[k]);mae+=err;peak=Math.max(peak,err)}
         mae/=valid.length;assert(mae<1e-6,key+' '+lens+' mismatch '+mae+' peak '+peak)
       }
     }
   }
   console.log(key,lens,original[0],trimmed[trimmed[2]],'nodes',ms.toFixed(2),'ms build',bench?times.map(a=>median(a).toFixed(2)).join(' → ')+' ms':'matched')
 }
}
