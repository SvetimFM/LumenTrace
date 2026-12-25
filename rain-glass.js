// The camera and pick API use metres. The local surface chart uses mm.
import {beads,tracks,capChart,capIdentity} from './meniscus.js?v=e4181a4310c5'
import {intrinsicSite,localMaterial} from './surface-material.js?v=e4181a4310c5'
import {here,instanceSeeds} from './continuum.js?v=e4181a4310c5'
import {rainPupil,rainLight} from './rain-light.js?v=e4181a4310c5'

export function rainSettings(seed){
 return {type:13,seed,style:0,objects:[],target:[0,0,0],yaw:0,pitch:0,distance:.21,
    lens:100,stop:11,focus:.2096,shutter:1/1000,optic:0,blades:0,wind:0,
    samplePupil:0,dropRadius:1.9,rate:1,fluid:0,density:1,tilt:90,wetting:.45,time:0,dabs:[],sheet:.12,lightField:5,glassMM:2.4}
}
// Approximate n_d, Abbe number and illustrative RGB absorption in 1/mm.
// Pigment acts on the actual travelled distance, including internal bounces.
const media=[
 [1.333,56,.00032,.00007,.00003],
 [1.473,55,.0002,.00033,.0008],
 [1.47,49,.038,.36,1.62],
 [1.345,54,.23,2.75,1.87]
]
// The direct-path cache is only valid near the plane of sharp focus.
const preintegrate=s=>s.lightField<3&&!s.samplePupil&&!s.optic&&Math.abs(s.focus-s.distance)<.006&&
 Math.cos(s.pitch)*Math.cos(s.yaw)>.988&&.0005*s.lens/(s.stop*s.focus)>.002
export function packRain(s,a){
 a.set([...intrinsicSite(s,-4,61),intrinsicSite(s,-4,62)[1]],1562)
 a.set([...media[s.fluid],s.glassMM,s.sheet,s.lightField,s.density,s.tilt,s.wetting,+preintegrate(s),.112*Math.sqrt(s.sheet)],48)
}

// CSR of swept footprints. The endpoints hold absolute float offsets. A
// ray visits only tiles touched within the liquid slab.
// At most 6,400 records, with coarser tiles as a bounded-memory fallback.
// The name of a cap in a moving picture, for dist/outline-rain-district.wgsl. It
// comes from where the drop was born, because its place in the list changes with
// every drop that slides. Names from 2048 on are for those that do. All of them
// are whole numbers in half precision.
export function capName({vx,vy},id){
 return vx||vy?2048+2*(id%1000):400+id%1600
}
export function indexCaps(caps,shutter,trails=new Float32Array(256*208),s){
 const {min,max,floor,abs,sqrt}=Math
 const extent=64,side=64,half=.5*min(.2,shutter)
 let tallest=.3
 const records=new Float32Array(12*caps.length)
 const bounds=new Float32Array(4*caps.length)
 // Keep the swept records at stride 12 for the visibility solver. After
 // the wetness texture, index two words per cap by its record offset.
 const material=new Float32Array(2*caps.length)
 // Last, one name each.
 const names=new Float32Array(caps.length)
 const seed=s&&instanceSeeds(here(s),'cap')
 const mode=s&&localMaterial(s,[-4,0,0,0,0,62]).mode
 let i=0
 for(const {x,y,rx,ry,h,vx,vy,sx,sy} of caps){
   const {r,R,a,b}=capChart({rx,ry,h,sx,sy})
   const origin=capIdentity(caps[i])
   material[2*i]=origin&&seed?seed(false,origin.ids[0],mode):0
   material[2*i+1]=origin?origin.radius/r:1
   names[i]=capName(caps[i],origin?origin.ids[0]:i)
   records.set([x,y,r/rx,r/ry,R-h,R,sx,sy,vx,vy,a,b],12*i)
   const w=rx*(1+abs(b*r)*(1+abs(a*r))**2)+half*abs(vx)+.001,extentY=ry*(1+abs(a*r))+half*abs(vy)+.001
   bounds.set([x-w,y-extentY,x+w,y+extentY],4*i++)
   tallest=max(tallest,h+.001)
 }
 for(let n=side;n>=1;n/=2){
   const scale=n/(2*extent),offset=4+n*n+1
   const range=new Int32Array(bounds.length),bins=new Int32Array(n*n)
   for(let j=0;j<range.length;j+=4){
     const x0=range[j]=max(0,floor((bounds[j]+extent)*scale))
     const y0=range[j+1]=max(0,floor((bounds[j+1]+extent)*scale))
     const x1=range[j+2]=min(n-1,floor((bounds[j+2]+extent)*scale))
     const y1=range[j+3]=min(n-1,floor((bounds[j+3]+extent)*scale))
     for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)bins[x+n*y]++
   }
   let end=offset
   for(let k=0;k<bins.length;k++)end+=bins[k]
   const whole=end+records.length+trails.length+material.length+names.length
   if(whole>179204)continue
   const grid=new Float32Array(whole)
   grid.set([n,scale,tallest,caps.length]);grid.set(records,end)
   grid.set(trails,end+records.length)
   grid.set(material,end+records.length+trails.length)
   grid.set(names,whole-names.length)
   let cursor=offset
   for(let k=0;k<bins.length;k++){grid[4+k]=cursor;cursor+=bins[k];bins[k]=grid[4+k]}
   grid[4+bins.length]=end
   for(let j=0;j<range.length;j+=4)
     for(let y=range[j+1];y<=range[j+3];y++)for(let x=range[j];x<=range[j+2];x++)
       grid[bins[x+n*y]++]=end+12*(j/4)
   return grid
 }
 throw RangeError('Excessive liquid geometry')
}

let last
export function wetSurface(s){
 const caps=beads(s),world=here(s)
 const key=JSON.stringify([world.root,world.path,s.setupId,s.fluid])
 if(last?.caps!==caps||last.shutter!==s.shutter||last.key!==key)
   last={caps,key,shutter:s.shutter,dynamic:indexCaps(caps,s.shutter,tracks(caps),s)}
 return last.dynamic
}
export function rainSubject(s){
 return {static:preintegrate(s)?rainPupil(s):rainLight(s.lightField,s.seed),dynamic:wetSurface(s)}
}
