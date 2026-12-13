import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {place,sunAt} from '../dist/stage.js'
import {points} from '../dist/sampling.js'
import {readPortrait,buildSubject} from '../dist/subjects.js'
import {engine,generate,pack,formats} from '../dist/world.js'
import {attach,street,buildCity,moving,cameraTree} from '../dist/streets.js'
const e=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const [dir,mode='6',prime='0',spp='4']=process.argv.slice(2)
const city=mode==='6',type=+mode
let s,geo,items,texture
if(city){
 attach('tokyo',JSON.parse(read('dist/locations/tokyo.json')))
 s=street('tokyo','Shibuya','2026-06-14',20.5)
 if(process.argv[6]==='edit'){
   sunAt(s,4);
   place(s,128,80,39,40,null,'Chrome');
   place(s,128,80,64,40,null,'Crystal');
   const lamp=place(s,128,80,90,40);lamp.form=2;lamp.gel=1;lamp.energy=5;
 }
 geo=buildCity(s);items=moving(s,geo);e.upload(geo.static,items,read('dist/type.bin'))
}else if(type>=7){
 s=generate(type,1101*type)
 if(type===8){
   readPortrait(read('dist/portrait.glb').buffer);
   texture=execFileSync('convert',['dist/portrait.jpg','-depth','8','rgba:-'],{maxBuffer:5000000})
 }else texture=new Uint8Array(4);
 if(type===10){s.echo=+prime?2:1;s.shutter=.36}
 geo=buildSubject(s);items=geo.dynamic;e.upload(geo.static,items,null,texture);
}else s=generate(type,[48713,2919,4200,7878,1558,7107][type])
s.optic=+prime;if(s.optic){s.lens=[0,50,22,250,10,58][s.optic];s.stop=5.6}
if(city){geo.static=cameraTree(geo.static,s,formats[0]);e.upload(geo.static)}
e.set(pack(s));let data=e.prepare()
let {params:p}=data
p.set([128,80,0,80,0,+spp],1020)
points(p,0,+spp);
const files=type>=7?[geo.static,items,p,null,texture]:city?[geo.static,items,p,null,read('dist/type.bin')]:[data.planes,data.sky,p,null,data.wave,data.flux]
files.forEach((v,i)=>{if(v)write(dir+'/'+i+'.bin',v)})
write(dir+'/reference.bin',e.batch(128,80,0,80,0,+spp))
// Use the same per-frame lens tables, jitter and reprojection as the UI.
const {History}=await import('../dist/temporal.js')
const live=new History(),device={}
for(let i=0;i<2;i++){
 const frame=p.slice()
 frame.set([128,80,0,80,0,1,1,1,0,0,0,0],1020)
 if(live.write(frame,s,128,80,device,10+i*16)!==!!i)throw Error('History reset')
 points(frame,0,1)
 write(dir+'/live'+i+'.bin',frame)
}
