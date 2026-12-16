import {sceneFrame} from '../dist/scene-frame.js'
import fs from 'node:fs';
import {afterRain} from '../dist/after-rain.js';
import {engine,develop} from '../dist/world.js';
import {attach,street,buildCity,moving} from '../dist/streets.js';
import {spots,sunlight} from '../dist/mapdata.js';
let e=engine(new WebAssembly.Module(fs.readFileSync('dist/lens.wasm')));
let [idx=0,w=750,h=425,n=1]=process.argv.slice(2).map(Number);
const [name,key,,,hour]=spots[idx];
attach(key,JSON.parse(fs.readFileSync('dist/locations/'+key+'.json')));
let s=street(key,name,'2026-06-14',hour);if(process.env.RAIN)afterRain(s);Object.assign(s,JSON.parse(process.env.TUNE||'{}'));sunlight(s);
console.time('prepare');let a=buildCity(s),b=moving(s,a);console.timeEnd('prepare');
console.log(key,a.static[0],b[0],s.target,s.yaw,s.alt);
const {geometry,dynamic,params}=sceneFrame(s,{city:a,actors:b,side:w,aspect:w/h})
e.upload(geometry,dynamic,fs.readFileSync('dist/type.bin'));e.set(params);
let sum=new Float32Array(w*h*3),frame=new Uint8ClampedArray(w*h*4);
console.time('render');
for(let i=0;i<n;i++)for(let y=0;y<h;y+=32){
 const rows=Math.min(32,h-y);
 e.render(w,h,y,rows,i,n===1?0:1);
 for(let j=0;j<w*rows*3;j++)sum[y*w*3+j]+=e.pixels[j];
}
console.timeEnd('render');develop(frame,sum,w,h,n,s);fs.writeFileSync('/tmp/c'+idx+'.rgba',frame);
if(process.env.DUMP){const put=(k,v)=>fs.writeFileSync('/tmp/'+k+'.bin',Buffer.from(v.buffer));put('static',geometry);put('moving',dynamic);put('params',params)}
