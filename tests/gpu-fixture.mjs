import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {place,sunAt} from '../dist/stage.js'
import {points} from '../dist/sampling.js'
import {readPortrait,buildSubject,subjectBase} from '../dist/subjects.js'
import {pollinatorPose} from '../dist/garden.js'
import {seedBlooms} from '../dist/seasons.js'
import {garden,bindWorld,universe} from '../dist/continuum.js'
import {engine,generate,pack,formats} from '../dist/world.js'
import {fields,generateField,frameField} from '../dist/field.js'
import {attach,street,buildCity,moving,cameraTree} from '../dist/streets.js'
const e=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const [dir,mode='6',prime='0',spp='4']=process.argv.slice(2)
const city=mode==='6',type=+mode
let s,geo,items,texture
if(city){
 attach('tokyo',JSON.parse(read('dist/locations/tokyo.json')))
 s=street('tokyo','Shibuya','2026-06-14',20.5)
 const f=fields.find(f=>f.id===process.argv[6])
 if(f){
   attach(f.id,generateField(f.id,f.seed))
   s=frameField(street(f.id,f.name,'2026-06-14',f.hour,null,false),f.id)
   s.seed=f.seed
 }
 if(process.argv[6]==='fuji'){
   const {relief}=JSON.parse(read('dist/locations/fuji.json'))
   attach('fuji',{lat:35.5131,lon:138.7519,roads:[],green:[],water:[],buildings:[],wild:true,relief})
   s=street('fuji','Lake Kawaguchi','2026-06-14',6.3,-3.025,false)
   Object.assign(s,{target:[0,4,0],pitch:-.055,lens:48,focus:450,rain:.03,weather:.05})
 }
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
 if(type===7&&process.argv[6]==='wing'){
   const w=garden(universe())
   s=bindWorld(generate(7,w.seed),w)
   const bed=subjectBase(s)
   seedBlooms(s,bed)
   const target=pollinatorPose(bed,s.blooms.points,s.time)
   Object.assign(s,{target,distance:.33,lens:370,pitch:.31,yaw:-.17,stop:22,focus:.33})
 }
 if(type===10){s.echo=+prime?2:1;s.shutter=.36}
 geo=buildSubject(s);items=geo.dynamic;e.upload(geo.static,items,null,texture);
}else s=generate(type,[48713,2919,4200,7878,1558,7107][type])
s.optic=+prime;if(s.optic){s.lens=[0,50,22,250,10,58][s.optic];s.stop=5.6}
if(city){geo.static=cameraTree(geo.static,s,formats[0]);e.upload(geo.static)}
const film=pack(s)
if(process.env.SPECTRAL_CAPTURE==='1')film[1099]=1
e.set(film);let data=e.prepare()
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
