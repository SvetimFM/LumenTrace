// Run against any checkout's dist to preserve an independent before/after pair.
// node tests/reference/environment.mjs dist /tmp/water/head 448 8
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const root=resolve(process.argv[2]),out=resolve(process.argv[3])
const load=name=>import(pathToFileURL(join(root,name+'.js')))
const {generate,develop,engine}=await load('world')
const {sceneFrame}=await load('scene-frame')
const {frameSilk}=await load('nocturne')
const {street,buildCity,attach}=await load('streets')
const {generateField,frameField,fields}=await load('field')
const {bindWorld,seattle,universe,pier}=await load('continuum')
const {syntheticTile}=await load('pin-terrain')
const {sunlight}=await load('mapdata')
const atlas=read(join(root,'type.bin'))
const module=new WebAssembly.Module(read(join(root,'lens.wasm')))
const w=+(process.argv[4]||448),h=w*9/16,n=+(process.argv[5]||8)
const index=[]
function send(a){
 const bytes=Buffer.from(a.buffer,a.byteOffset,a.byteLength),size=Buffer.alloc(4)
 size.writeUInt32LE(bytes.length)
 process.stdout.write(size)
 process.stdout.write(bytes)
}
if(process.env.PACKETS)send(atlas)
mkdirSync(out,{recursive:true})
function place(key){
 if(key==='sea'){
   const home={lat:43.25,lon:-141.4,biome:'sea'}
   attach('open-sea',syntheticTile({home,seed:8322}))
   return Object.assign(street('open-sea','Sea','2026-06-14',19.5,0,false),
     {seed:8322,alt:.115,az:.49,ev:-1.4,pitch:.09,wind:.68,weather:.09,rain:0,lens:33,people:0,traffic:0,wildlife:0,time:2.37})
 }
 if(['seattle','pier','boardwalk','treads','guard','handrail','rainwood','plaza','fastener','weathered','bank','flowerpath','corolla','grasses','ankle','verge','pollenbed','lookingwest','meadow'].includes(key)){
   attach('seattle',JSON.parse(read(join(root,'locations/seattle.json'))))
   const s=bindWorld(street('seattle','Seattle waterfront','2026-06-14',20.08),seattle(universe(8322)))
   const [x,,z]=pier.anchor,yaw=Math.atan2(-42,23),c=Math.cos(yaw),d=Math.sin(yaw)
   const p=(u,y,v)=>[x+u*c+v*d,y,z-u*d+v*c]
   const view=key==='bank'?{target:p(-1.387,.81,-13.62),yaw:yaw-.82,pitch:.32,lens:32,focus:2.5,stop:11}:
     key==='corolla'?{target:p(-.403,1.339,.198),yaw:yaw-.255,pitch:.603,lens:62,focus:.39,stop:11}:
     key==='flowerpath'?{target:p(-.053,1.53,-4.35),yaw:yaw-.033,pitch:.19,lens:42,focus:4.3,stop:5.6}:
     key==='grasses'?{target:p(-2.145,.24,-12.06),yaw:yaw+.155,pitch:.49,lens:48,focus:.35,stop:11}:
     key==='ankle'?{target:p(-1.267,.16,-8.823),yaw:yaw-.557,pitch:.10,lens:37,focus:.8,stop:8}:
     key==='verge'?{target:p(-.27,1.6,-23.58),yaw:yaw-.58,pitch:.34,lens:29,focus:3.4}:
     key==='pollenbed'?{target:p(.105,1.119,-1.2),yaw:yaw-.082,pitch:.135,lens:57,focus:1.2,stop:8}:
     key==='lookingwest'?{target:p(-2.651,1.166,-15.35),yaw:yaw-1.568,pitch:.084,lens:33,focus:8}:
     key==='meadow'?{target:p(-3,.62,-18.91),yaw:yaw-.78,pitch:.475,lens:30,focus:1.6,stop:9}:
     key==='fastener'?{target:p(.026,.285,-14.211),yaw:yaw-.12,pitch:.94,lens:80,focus:.287,stop:13}:
     key==='weathered'?{target:p(.62,1.525,-14.61),yaw:yaw-.61,pitch:1.14,lens:43,focus:1.68,stop:8}:
     key==='treads'||key==='rainwood'?{target:p(.17,.51,-14.22),yaw:yaw+.22,pitch:.91,lens:41,focus:.59,stop:8}:
     key==='handrail'?{target:p(-.91,1.182,-17.61),yaw:yaw-.39,pitch:.307,lens:53,focus:.37,stop:9}:
     key==='guard'?{target:p(-.766,.648,-17.34),yaw:yaw-1.33,pitch:.028,lens:59,focus:.32,stop:6}:
     key==='plaza'?{target:p(.31,1.55,-28.73),yaw:yaw+.83,pitch:.062,lens:30,focus:4.6}:
     key==='boardwalk'?{target:p(-.47,1.28,-18.25),yaw:yaw-.29,pitch:.21,lens:34,focus:3.5}:
     key==='pier'?{target:[-256,1.18,-292],yaw:1.16,pitch:.048,lens:38,focus:45}:
     {target:[-171.35,.77,-222],yaw:.927,pitch:.071,lens:30,focus:5}
   Object.assign(s,view,{rain:key==='rainwood'?.97:.15,weather:.07,time:3.125,wind:.38})
   sunlight(s)
   return s
 }
 const {name,seed,hour}=fields.find(p=>p.id===key)
 attach(key,generateField(key,seed))
 const s=frameField(street(key,name,'2026-06-14',hour),key)
 Object.assign(s,{seed})
 if(key==='alpine')s.pitch=.018
 if(key==='estuary')s.pitch=.086
 return s
}
const shots={sun:[4,1558],pool:[4,8322],droplet:[4,1558],lagoon:[0,48713],glass:[1,5121],
 silk:[10,14032],rings:[10,14032],alpine:[],estuary:[],quay:[],sea:[],seattle:[],pier:[],boardwalk:[],canyon:[],
 treads:[],guard:[],handrail:[],rainwood:[],plaza:[],fastener:[],weathered:[],bank:[],flowerpath:[],corolla:[],grasses:[],ankle:[],verge:[],pollenbed:[],lookingwest:[],meadow:[]}
for(const [id,[type,seed]] of Object.entries(shots)){
 if(process.argv.length>6&&!process.argv.slice(6).includes(id))continue
 const s=type==null?place(id):generate(type,seed)
 const city=s.type===6?buildCity(s):null
 if(type===10)frameSilk(s,w,h)
 if(id==='rings')Object.assign(s,{pitch:.192,rings:[[.5,1.96,s.time-.78,1],[-.3,.5,s.time-.43,.8]]})
 if(id==='droplet')Object.assign(s,{time:1.16,ripple:[.061,.116,.69],wind:.18})
 const lens=engine(module)
 const t0=performance.now()
 const {geometry,dynamic,params}=sceneFrame(s,{aspect:w/h,side:1440,city,bounces:10})
 if(process.env.PACKETS){
   const label=Buffer.alloc(24)
   label.write(id)
   process.stdout.write(label)
   send(params)
   send(geometry?.source??geometry??new Float32Array(4))
   send(dynamic??new Float32Array(4))
   continue
 }
 lens.upload(geometry,dynamic,atlas)
 lens.set(params)
 const t1=performance.now()
 if(process.env.SITES){
   const hit=lens.pick(w*.5,h*.5,w,h,true)
   console.log(id,'centre',Array.from(hit).map(x=>+x.toFixed(5)).join(' '))
 }
 const film=new Float32Array(w*h*3)
 for(let y=0;y<h;y+=16)film.set(lens.batch(w,h,y,Math.min(16,h-y),0,n),3*y*w)
 const end=performance.now()
 assert(film.every(Number.isFinite)&&film.some(v=>v>.01),'Invalid '+id)
 const image=new Uint8ClampedArray(w*h*4)
 develop(image,film,w,h,n,s)
 const {target,distance,yaw,pitch,lens:mm,stop,focus,shutter,time}=s
 const camera={target,distance,yaw,pitch,mm,stop,focus,shutter,time}
 write(join(out,id+'.rgba'),image)
 write(join(out,id+'.f32'),film)
 const shot={id,type:s.type,seed:s.seed,w,h,n,camera,setupMs:t1-t0,traceMs:end-t1}
 index.push(shot)
 write(join(out,'environment.json'),JSON.stringify(index,null,2)+'\n')
 console.log(id,shot.seed,'setup, trace',Math.round(t1-t0),Math.round(end-t1))
}
