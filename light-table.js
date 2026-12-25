// The optics lab is an authored instrument in Light Studio. Its measured
// pulse paths drive a 0.8 × 0.5 metre matrix of emitters. Pixel pitch is
// a property of the instrument, independent of camera or film resolution.
// The prescriptive 2D experiment and the annotated editor share engine.js.
// No UI canvas, presentation colours or photographic samples enter here.
import {generate} from './world.js?v=e4181a4310c5'
import {cities} from './puzzles.js?v=e4181a4310c5'
import {prepare,world,emit,clamp,C,rad} from './engine.js?v=e4181a4310c5'

const W=1600,H=1000,pitch=.0005
const maps=new Map(),loading=new Map()
export function registerPlan(data){
 if(!Object.hasOwn(cities,data.name))throw Error('Unknown optics plan')
 const map=prepare(data)
 maps.set(data.name,map)
 return map
}
export async function loadPlan(city){
 if(!Object.hasOwn(cities,city))throw Error('Unknown optics plan')
 if(maps.has(city))return maps.get(city)
 let task=loading.get(city)
 if(!task){
   task=fetch('./cities/'+city+'.json?v=e4181a4310c5').then(r=>{
     if(!r.ok)throw Error('Plan unavailable')
     return r.json()
   }).then(registerPlan).finally(()=>loading.delete(city))
   loading.set(city,task)
 }
 return task
}
// Old local prints can seek through earlier city changes. Resolve their
// small plans before exposing the first shutter interval in either direction.
export async function loadPlans(s){
 const history=[s,s.journal?.initial,...(s.journal?.events||[]).map(e=>e.changes)]
 const names=new Set(history.flatMap(row=>row?.experiment?[row.experiment.city]:[]))
 await Promise.all([...names].map(loadPlan))
}
export function experiment(city='paris'){
 const {x,y,angle,span}=cities[city]
 const light={id:1,x,y,a:rad(angle),mode:'point',color:0,rays:216,spread:46}
 return {city,x,y,span,plan:{lights:[light],selected:1,objects:[],hidden:[],bounces:6,reflect:68},
   buildings:true,bloom:true,labels:true,particles:true,phase:0,scan:null,pulse:null,epoch:0,speed:1}
}
export function lightTable(seed,settings=experiment()){
 return {...generate(2,seed),experiment:structuredClone(settings),objects:[],
   style:2,water:-.08,wind:0,lens:54,yaw:0,pitch:Math.PI/2,focus:1.2,
   distance:1.2,target:[0,0,0],stop:11,shutter:1/250,power:.28}
}
export function instrumentAt(e,time){
 const dt=(time-e.epoch)*e.speed
 return {phase:e.phase+dt*285,scan:e.scan==null?null:e.scan+dt/12.5,
    pulse:e.pulse==null?null:Math.max(0,e.pulse+dt*550)}
}

// The rows carry packed square-root RGB irradiances. Keep the top byte
// clear so that a storage-buffer copy through a float never produces NaN.
const colour=css=>css[0]==='#'?css.slice(1).match(/../g).map(x=>parseInt(x,16)):
   css.match(/\d+/g).map(Number)
const rgb=([r,g,b])=>r|g<<8|b<<16
function layout(map,e,scene){
 const words=new Uint32Array(W*H*85/64)
 words.fill(rgb([21,23,33]),0,W*H)
 let touched
 const scale=H/e.span
 const X=x=>W/2+(x-e.x)*scale,Y=y=>H/2+(y-e.y)*scale
 function fill(points,ink){
   const edges=[]
   let lo=H,hi=0
   for(let i=0,j=points.length-2;i<points.length;j=i,i+=2){
     const x=X(points[i]),y=Y(points[i+1]),u=X(points[j]),v=Y(points[j+1])
     if(v===y)continue
     edges.push([x,y,(u-x)/(v-y),Math.min(y,v),Math.max(y,v)])
     lo=Math.min(lo,y,v);hi=Math.max(hi,y,v)
   }
   const intersections=[]
   for(let y=Math.max(0,Math.ceil(lo-.5));y<Math.min(H,hi-.5);y++){
     const v=y+.5
     intersections.length=0
     for(const [x,a,dx,l,r] of edges)if(v>=l&&v<r)intersections.push(x+(v-a)*dx)
     intersections.sort((a,b)=>a-b)
     for(let i=1;i<intersections.length;i+=2){
       const a=Math.max(0,Math.round(intersections[i-1])),b=Math.min(W,Math.round(intersections[i]))
       if(b>a)words.fill(ink,y*W+a,y*W+b)
     }
   }
 }
 // Cover only a narrow band of cells along each segment, including
 // shallow diagonals. A path does not gain energy at the tile edges.
 function stroke(x,y,u,v,r,ink,energy=0){
   x=X(x);y=Y(y);u=X(u);v=Y(v)
   const steep=Math.abs(y-v)>Math.abs(x-u)
   if(steep){[x,y]=[y,x];[u,v]=[v,u]}
   if(u<x){[x,u]=[u,x];[y,v]=[v,y]}
   const a=steep?H:W,b=steep?W:H
   const dx=u-x,dy=v-y,dd=dx*dx+dy*dy||1,edge=r+.5
   if(x>a+edge||u< -edge||Math.max(y,v)< -edge||Math.min(y,v)>b+edge)return
   for(let i=Math.max(0,Math.floor(x-edge));i<Math.min(a,u+edge);i++){
     const cx=i+.5-x,m=y+dy*clamp(cx/(dx||1),0,1)
     for(let j=Math.max(0,Math.floor(m-edge*1.42));j<Math.min(b,m+edge*1.42);j++){
       const cy=j+.5-y,f=clamp((cx*dx+cy*dy)/dd,0,1)
       const d=(cx-dx*f)**2+(cy-dy*f)**2
       if(d>=edge*edge)continue
       const index=steep?i*W+j:j*W+i
       if(!energy){words[index]=ink;continue}
       const strength=Math.min(1,edge-Math.sqrt(d))*energy
       const prior=words[index]
       let light=0
       for(let c=0;c<=16;c+=8){
         const k=prior>>c&255,q=ink>>c&255
         light|=Math.min(255,Math.round(Math.sqrt(k*k+strength*q*q)))<<c
       }
       if(touched)touched.add(index)
       words[index]=light
     }
   }
 }
 function line(p,r,ink,closed){
   for(let i=closed?0:2,j=closed?p.length-2:0;i<p.length;j=i,i+=2)
     stroke(p[j],p[j+1],p[i],p[i+1],r,ink)
 }
 const materials=[[26,29,40],[22,42,43],[19,36,58]].map(rgb)
 for(const [kind,p] of map.terrain)fill(p,materials[kind])
 for(const [width,p] of map.roads){
   const size=Math.max(.3,width*scale/2)
   line(p,size+.6,rgb([36,45,63]))
   line(p,size,rgb([17,23,35]))
 }
 if(e.buildings)for(const b of map.buildings){
   if(scene.inactive.has(b.id)||X(b.x0)>W||X(b.x1)<0||Y(b.y0)>H||Y(b.y1)<0)continue
   fill(b.points,rgb([44,52,72]))
   line(b.points,.56,rgb([65,76,98]),true)
 }
 for(const edge of scene.objects)
   stroke(edge.x,edge.y,edge.u,edge.v,2,rgb(edge.kind==='prism'?[155,224,248]:[239,244,254]))
 return {words,stroke,mark(set){touched=set}}
}

// Three linear-light box reductions of the packed square-root irradiance.
// A moving source dirties only its ancestors. A full sweep uses dense rows.
function reduceRow(a,b,c,d){
 let v=0
 for(let k=0;k<=16;k+=8){
   const x=a>>k&255,y=b>>k&255,z=c>>k&255,u=d>>k&255
   v|=Math.round(Math.sqrt((x*x+y*y+z*z+u*u)*.25))<<k
 }
 return v
}
function reduce(words,dirty){
 let start=0,next=W*H
 for(let w=W;w>200;w>>=1){
   const end=next
   if(!dirty){
     for(let y=start;y<end;y+=2*w)for(let i=y;i<y+w;i+=2)
       words[next++]=reduceRow(words[i],words[i+1],words[i+w],words[i+w+1])
   }else{
     // Iterating a Set also visits its insertions. Accumulate one level
     // at a time in the same ordered set for subsequent transfer.
     for(const index of dirty){
       if(index>=end)break
       if(index<start)continue
       const n=index-start,y=Math.floor(n/w)&~1,x=(n%w)&~1
       const i=start+y*w+x,j=end+(y*w>>2)+(x>>1)
       if(!dirty.has(j)){
         dirty.add(j)
         words[j]=reduceRow(words[i],words[i+1],words[i+w],words[i+w+1])
       }
     }
     next=end+(end-start)/4
   }
   start=end
 }
}

let source
// Keep one map and path set. Replacing a city, recipe or time
// invalidates this layer, never world edits or exposures already in use.
function panel(map,e,time){
 const {phase,scan,pulse}=instrumentAt(e,time)
 const key=JSON.stringify([e.city,e.x,e.y,e.span,e.buildings,e.bloom,e.plan,scan!=null,pulse!=null])
 let slot=source
 if(slot?.key!==key||slot.map!==map){
   const scene=world(map,e.plan)
   const cells=layout(map,e,scene)
   const rays=e.plan.lights.flatMap(light=>emit(scene,scan==null?light:
      {...light,mode:'point',rays:clamp(light.rays*3,180,1080)}))
   for(const r of rays)r.ink=rgb(colour(r.color))
   slot=source={key,map,rays,...cells}
 }
 const stamp=JSON.stringify([scan,pulse,e.particles&&phase])
 if(slot.stamp===stamp)return slot.emission
 const {rays,words,stroke}=slot
 if(scan!=null){
   if(slot.base)words.set(slot.base)
   else slot.base=words.slice(0,W*H)
 }else if(slot.dirty){
   for(const i of slot.dirty)words[i]=slot.base[i]
   slot.dirty.clear()
 }
 const drawStatic=!slot.base||scan!=null
 if(drawStatic)for(const r of rays){
   const age=scan==null?0:((scan-r.index/r.samples)%1+1)%1
   if(age>.205)continue
   const gain=r.laser?1:r.fan?clamp(84/r.samples,.07,.82):clamp((210/r.samples)**.6,.12,1)
   let split=false
   for(const s of r.segments){
     if(s.n>1)split=true
     if(!split&&r.laser&&r.index)continue
     const ink=r.laser&&r.samples>1&&!split?0xffffff:r.ink
     const power=gain*s.power*Math.exp(-age*18-s.d/1700)*(pulse!=null?.032:1)
     if(power<.001)break
     if(e.bloom&&power>.06)stroke(s.x,s.y,s.u,s.v,3,ink,power*.024)
     stroke(s.x,s.y,s.u,s.v,r.laser?1.2:.63,ink,power*(s.bounce?.5:.95))
     if(s.e)stroke(s.u,s.v,s.u,s.v,1.65,ink,power*.38)
   }
 }
 if(drawStatic)for(const l of e.plan.lights){
   if(e.bloom)for(const r of [45,22,11])stroke(l.x,l.y,l.x,l.y,r,0xc1e4ff,3/r**2)
   stroke(l.x,l.y,l.x,l.y,4,0xffffff,1.8)
 }
 if(drawStatic)reduce(words)
 if(!slot.base){
   slot.base=words.slice()
   slot.mark(slot.dirty=new Set())
 }
 if(scan==null&&(pulse!=null||e.particles))for(const r of rays){
   if(pulse==null&&!r.laser&&r.index%Math.max(3,Math.round(rays.length/170)))continue
   const period=pulse==null?610:1e6
   let t=pulse??((phase+r.index*198.791)%period+period)%period
   for(const s of r.segments){
     const stop=s.t+s.len*s.n/C
     if(stop<=s.t)continue
     for(;t<=stop;t+=period){
       if(t<s.t)continue
       const f=(t-s.t)/(stop-s.t)
       const x=s.x+(s.u-s.x)*f,y=s.y+(s.v-s.y)*f
       stroke(x,y,x,y,pulse==null?1.5:2.8,r.ink,1.3*s.power)
     }
   }
 }
 slot.stamp=stamp
 if(slot.dirty)reduce(words,slot.dirty)
 // Never alias writable layout memory with a worker packet or a GPU
 // upload. Concurrent consumers can hold distinct shutter instants.
 return slot.emission=slot.dirty?
    {display:words.slice(),base:slot.base,cells:Uint32Array.from(slot.dirty)}:
    {display:words.slice()}
}
export function tableGeometry(s,params){
 const map=maps.get(s.experiment.city)
 if(!map)throw Error('Load the optics plan before observing the table.')
 const dynamic=panel(map,s.experiment,s.time)
 params.set([W,H,pitch],1349)
 return dynamic
}

// Only bounded controls from a public instrument can enter a link.
// No label strings, assets, private map coordinates or local save data.
const modes=['point','beam','laser'],plans=Object.keys(cities)
export function writePlan(e){
 const {plan:p}=e
 const packet=[1,plans.indexOf(e.city),e.x,e.y,e.span,e.phase,e.scan,e.pulse,e.epoch,e.speed,
   e.buildings,e.bloom,e.labels,e.particles,p.reflect,p.bounces,p.selected,p.hidden,
   p.lights.map(l=>[l.id,l.x,l.y,l.a,modes.indexOf(l.mode),l.color,l.rays,l.spread]),
   p.objects.map(o=>o.type==='prism'?[o.id,1,o.x,o.y,o.a,o.r]:[o.id,0,o.x,o.y,o.u,o.v])]
 const raw=JSON.stringify(packet)
 if(raw.length>7800||raw.includes('"'))return null
 const token=btoa(raw).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
 return readPlan(token)?token:null
}
export function readPlan(token){
 try{
   if(!token||token.length>10400)return null
   const [version,map,x,y,span,phase,scan,pulse,epoch,speed,buildings,bloom,labels,particles,
     reflect,bounces,selected,hidden,lights,objects]=JSON.parse(atob(token.replaceAll('-','+').replaceAll('_','/')))
   const range=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b
   const id=(n,max=1e8)=>Number.isInteger(n)&&range(n,0,max)
   const xy=(x,y)=>range(x,-4096,4096)&&range(y,-4096,4096)
   if(version!==1||!id(map,plans.length-1)||!xy(x,y)||!range(span,1,1e5)||
      !range(phase,-1e10,1e10)||!range(epoch,0,1e7)||![0,.25,.5,1,2,4].includes(speed)||
      scan!==null&&!range(scan,-1e8,1e8)||pulse!==null&&!range(pulse,0,1e10)||
      ![buildings,bloom,labels,particles].every(v=>typeof v==='boolean')||
      !id(reflect,100)||!id(bounces,24)||![lights,objects,hidden].every(Array.isArray)||
      lights.length<1||lights.length>7||objects.length>96||hidden.length>2048||hidden.some(v=>!id(v)))return null
   const ids=new Set()
   const unique=k=>id(k)&&!ids.has(k)&&ids.add(k)
   const plan={selected,reflect,bounces,hidden,lights:[],objects:[]}
   for(const [k,x,y,a,mode,color,rays,spread] of lights){
     if(!unique(k)||!xy(x,y)||!range(a,-1e4,1e4)||!id(mode,2)||!id(color,6)||!id(rays,720)||!rays||!range(spread,2,180))return null
     plan.lights.push({id:k,x,y,a,mode:modes[mode],color,rays,spread})
   }
   if(!ids.has(selected))return null
   for(const [k,kind,x,y,u,v] of objects){
     if(!unique(k)||!id(kind,1)||!xy(x,y)||!xy(u,v)||kind&&v<=0)return null
     plan.objects.push(kind?{type:'prism',id:k,x,y,a:u,r:v}:{type:'mirror',id:k,x,y,u,v})
   }
   return {city:plans[map],x,y,span,phase,scan,pulse,epoch,speed,buildings,bloom,labels,particles,plan}
 }catch{return null}
}
