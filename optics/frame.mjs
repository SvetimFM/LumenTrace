import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {engine,generate,pack,develop} from '../dist/world.js';
let e=engine(new WebAssembly.Module(fs.readFileSync('dist/lens.wasm')));
let [type=0,seed=48713,w=960,h=550,n=1]=process.argv.slice(2).map(Number);
let s=generate(type,seed);Object.assign(s,JSON.parse(process.env.TUNE||'{}'));
if(type>=7){
 const {buildSubject,readPortrait}=await import('../dist/subjects.js');
 if(type===8){readPortrait(fs.readFileSync('dist/portrait.glb').buffer);e.upload(null,null,null,execFileSync('convert',['dist/portrait.jpg','-depth','8','rgba:-'],{maxBuffer:5000000}))}
 if(type===10){let {cloth}=await import('../dist/drape.js');let r=cloth(s);for(let j=0;j<Number(process.env.STEPS||0);j++)r.tick(s)}
 const g=buildSubject(s);e.upload(g.static,g.dynamic)
}
Object.assign(s,JSON.parse(process.env.TUNE||'{}'));
console.time('setup');e.set(pack(s));console.timeEnd('setup');
let sum=new Float32Array(w*h*3),frame=new Uint8ClampedArray(w*h*4);
console.time('render');
for(let i=0;i<n;i++)for(let y=0;y<h;y+=32){
 const rows=Math.min(32,h-y);
 e.render(w,h,y,rows,i,n===1?0:1);
 for(let j=0;j<w*rows*3;j++)sum[y*w*3+j]+=e.pixels[j];
}
console.timeEnd('render');develop(frame,sum,w,h,n,s);
fs.writeFileSync('/tmp/view'+type+'.rgba',frame);
