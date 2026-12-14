import {estuary,terminator,lotSeed} from './architecture.js?v=10be40eaa4b9'
import {rng} from './world.js?v=10be40eaa4b9'
import {invented,shifted} from './relief.js?v=10be40eaa4b9'
// Fictional locations. Coordinates are lighting references only.
export const fields=[
 {id:'estuary',name:'Tidal City',lat:47.61,lon:-122.34,hour:20.12,seed:9413},
 {id:'orbit',name:'Far Meridian',lat:10,lon:0,hour:17.9,seed:7193},
 {id:'quay',name:'Glass Quay',lat:47.61,lon:-122.34,hour:21.35,seed:8220},
 {id:'alpine',name:'Mirror Lake',lat:46.82,lon:-121.74,hour:7.12,seed:8322},
 {id:'canyon',name:'Red Narrows',lat:36.13,lon:-112.11,hour:17.84,seed:7396}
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
 if(id==='estuary')estuary(g)
 else if(id==='orbit')terminator(g)
 else if(id==='quay'){
   // Global city lots, deterministic even when the camera crosses districts.
   for(let i=Math.round(ox/64)-8;i<=Math.round(ox/64)+8;i++){
     const x=i*64
     g.roads.push([i%3?7:11,[x-ox,-478,x-ox,478]])
     for(let j=Math.round(oz/64)-8;j<=Math.round(oz/64)+8;j++){
       const z=j*64,r=rng((Math.imul(i,1654981)^Math.imul(j,726827)^seed)>>>0)
       r();r()
       const cut=r()>.6,park=r()<.069
       if(park&&i!==0){g.green.push(['wood',polygon(x+32,z+32,24,24)]);continue}
       for(let k=0;k<(cut?2:1);k++){
         const mid=x+32+(cut?(k?12:-12):0),w=cut?11:23
         const height=18+Math.round(r()**1.53*42)*3.78,style=.38+r()*.61
         const base=7.56+3.78*Math.floor(r()*3)
         g.buildings.push([base,polygon(mid,z+32,w,23),0,style])
         const side=17+r()*4
         const pattern=lotSeed(seed,i,j,k)%5
         if(pattern===0&&height>30){
           const y=base+height*.54
           g.buildings.push([y,polygon(mid,z+32,w-1.6,side),base,style])
           g.buildings.push([height+base,polygon(mid+w*.13,z+32,w*.77,side*.78),y,style])
         }else if(pattern===1&&!cut){
           const poly=[]
           for(let t=0;t<8;t++){
             const angle=(t+.5)*Math.PI/4
             poly.push(mid-ox+Math.cos(angle)*(w-1),z+32-oz+Math.sin(angle)*side)
           }
           g.buildings.push([height+base,poly,base,style])
         }else g.buildings.push([height+base,polygon(mid,z+32,w-1.6,side),base,style])
         if(height>48)g.buildings.push([height+base+3.78*(2+Math.round(r()*3)),polygon(mid,z+32,w*.6,12),height+base,style])
       }
     }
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
   target:quay?[4.4,1.63,4]:lake?[0,2.6,0]:[0,2.3,0],yaw:quay?.224:lake?.24:.36,
   pitch:quay?-.126:lake?-.089:-.145,lens:quay?28:lake?24:22,
   focus:quay?14:420,people:quay?.84:0,traffic:quay?.6:0,region:0,time:quay?4.53:0,
   field:id,stream:true})
 if(id==='estuary')Object.assign(s,{target:[-34,3.8,-25],lens:21,focus:32,yaw:1.01,pitch:-.064,rain:.43,traffic:.53,people:.67,signs:.15})
 if(id==='orbit')Object.assign(s,{target:[0,2.5,0],yaw:.017,pitch:-.336,lens:24,focus:112,weather:0,fill:.42})
 s.start=[...s.target,s.yaw,s.pitch,s.lens,s.focus]
 return s
}
