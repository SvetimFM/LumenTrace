import {estuary,terminator,quayBlock} from './architecture.js?v=0528f819f64b'
import {rng} from './world.js?v=0528f819f64b'
import {invented,shifted} from './relief.js?v=0528f819f64b'
// Fictional locations. Coordinates are lighting references only.
export const fields=[
 {id:'estuary',name:'Tidal City',lat:47.61,lon:-122.34,hour:20.65,seed:9413},
 {id:'orbit',name:'Far Meridian',lat:10,lon:0,hour:6.45,seed:7193},
 {id:'quay',name:'Glass Quay',lat:47.61,lon:-122.34,hour:21.35,seed:8220},
 {id:'alpine',name:'Mirror Lake',lat:46.82,lon:-121.74,hour:7.12,seed:8322},
 {id:'canyon',name:'Red Narrows',lat:36.13,lon:-112.11,hour:17.84,seed:7396},
 {id:'drop',name:'Living Drop',lat:18,lon:0,hour:10.8,seed:6739}
]
export function generateField(id,seed,ox=0,oz=0){
 const home=fields.find(f=>f.id===id)
 if(!home)throw Error('Unknown landscape')
 seed=seed||home.seed
 const [lat,lon]=shifted(home.lat,home.lon,ox,oz)
 const g={lat,lon,roads:[],water:[],green:[],buildings:[],trees:[],field:id,seed,ox,oz}
 function polygon(x,z,w,l){
   return [x-w-ox,z-l-oz,x+w-ox,z-l-oz,x+w-ox,z+l-oz,x-w-ox,z+l-oz]
 }
 if(id==='drop')return g
 if(id==='estuary')estuary(g)
 else if(id==='orbit'){terminator(g);g.relief=invented('orbit',seed,ox,oz)}
 else if(id==='quay'){
   // Global city lots, deterministic even when the camera crosses districts.
   for(let i=Math.round(ox/64)-8;i<=Math.round(ox/64)+8;i++){
     const x=i*64
     g.roads.push([i%3?7:11,[x-ox,-478,x-ox,478]])
     for(let j=Math.round(oz/64)-8;j<=Math.round(oz/64)+8;j++)quayBlock(g,i,j)
   }
   for(let j=Math.round(oz/64)-8;j<=Math.round(oz/64)+8;j++)g.roads.push([j%3?6:10,[-478,j*64-oz,478,j*64-oz]])
 }else{
   const lake=id==='alpine'
   g.relief=invented(id,seed,ox,oz)
   g.green.push([lake?'grass':'sand',polygon(ox,oz,306,306)])
   if(lake){
     const edge=[]
     for(let i=0;i<88;i++){
       const a=i*Math.PI/44
       edge.push(199*Math.sin(a)+7*Math.sin(7*a)-ox,137-133*Math.cos(a)+5*Math.sin(4*a)-oz)
     }
     g.water.push(['lake',edge])
   }
   for(let i=Math.floor(ox/40)-8;i<=Math.floor(ox/40)+8;i++)for(let j=Math.floor(oz/40)-8;j<=Math.floor(oz/40)+8;j++){
     let r=rng((Math.imul(i,193307)^Math.imul(j,1640531513)^seed)>>>0)
     r()
     const count=lake?Math.floor(4+10*r()):Math.floor(3*r())
     for(let b=0;b<count;b++){
       let x=(i+r())*40,z=(j+r())*40,h=4+r()**2*16
       if(Math.hypot(x-ox,z-oz)>290||Math.hypot(x,z)<14||lake&&((x/215)**2+((z-137)/142)**2)<1.012)continue
       g.trees.push([x-ox,z-oz,lake?h:.25+h*.09,r()])
     }
   }
 }
 return g
}
export function frameField(s,id){
 const lake=id==='alpine',quay=id==='quay'
 Object.assign(s,{rain:quay?.74:0,weather:quay?.14:.025,signs:quay?.17:0,
   target:quay?[4.4,1.63,4]:lake?[-2.25,2.6,-6.25]:[0,2.3,0],yaw:quay?.161:lake?.24:.36,
   pitch:quay?-.14:lake?-.089:-.145,lens:quay?30:lake?24:22,
   focus:quay?14:420,people:quay?.84:0,traffic:quay?.6:0,region:0,time:quay?5.7:0,
   field:id,stream:true})
 if(id==='estuary')Object.assign(s,{target:[-34.1,4.4,-34],lens:24,focus:43,yaw:.868,pitch:-.073,rain:.43,traffic:.53,people:.67,signs:.15})
 if(id==='orbit')Object.assign(s,{target:[3.76,2.25,-11],yaw:-.144,pitch:-.31,lens:23,focus:48,weather:0,fill:.78})
 if(id==='drop')Object.assign(s,{target:[0,5,0],lens:28,focus:9.4,stop:2.8,yaw:0,pitch:-.018,weather:0,wildlife:1,time:0})
 s.start=[...s.target,s.yaw,s.pitch,s.lens,s.focus]
 return s
}
