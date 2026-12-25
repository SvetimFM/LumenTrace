// The ground of a mapped city: streets of their mapped surface, sidewalks
// behind kerbs, crossings from kerb to kerb, bridges and steps at their height.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street,buildCity,places} from '../dist/streets.js'
import {floorAt,usual} from '../dist/pavement.js'
import {substanceId} from '../dist/substance.js'
import {onBridge} from '../dist/famous.js'
import {inside} from '../dist/mapdata.js'
const {abs,cos,sin,hypot,atan2,min,max}=Math
const over=(q,x,z,m=0)=>{const dx=x-q[0],dz=z-q[2];return abs(dx*q[7]-dz*q[8])<=q[4]+m&&abs(dx*q[8]+dz*q[7])<=q[6]+m}
const steps=function*(p,gap){for(let i=2;i<p.length;i+=2){const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1],l=hypot(dx,dz);for(let d=min(gap,l)/2;d<l;d+=gap)yield [p[i-2]+dx*d/l,p[i-1]+dz*d/l,dx/l,dz/l]}}
const own={tokyo:'Tokyo',seattle:'Seattle',nyc:'New York',paris:'Paris',london:'London',venice:'Venice'}
let low=0,stones=0,bends=0,surfaces=0,kerbs=0,painted=0,decks=0,stairs=0,studs=0,spans=0,views=0,beams=0,fenced=0,barred=0
for(const key of ['tokyo','seattle','nyc','paris','london','venice']){
 attach(key,JSON.parse(readFileSync('dist/locations/'+key+'.json')))
 const g=places.get(key),s=street(key,key),city=buildCity(s),a=city.static,of={}
 for(let k=a[1];k+16<=a.length;k+=16)(of[a[k+3]]??=[]).push(a.subarray(k,k+16))
 const [x0,,z0]=s.target,near=(x,z,r)=>hypot(x-x0,z-z0)<r,roads=of[3]??[],marks=of[16]??[]
 // 1. A street is made of what the map says.
 for(const [,p,,,f] of g.roads)if(f?.surface!=null)for(const [x,z] of steps(p,40)){
   if(max(abs(x),abs(z))>480)continue
   assert(roads.some(q=>q[14]===200+f.surface&&over(q,x,z,.1)),key+': a street of '+f.surface+' has another surface')
   surfaces++
 }
 //    It has no gap on the outside of a bend, also where two ways meet.
 const joints=new Map()
 for(const [w,p,,bridge] of g.roads)if(!bridge)for(let i=0;i<p.length;i+=2)for(const j of [i-2,i+2])if(j>=0&&j<p.length){
   const l=hypot(p[j]-p[i],p[j+1]-p[i+1]),k=p[i]+','+p[i+1],list=joints.get(k),end=[(p[j]-p[i])/l,(p[j+1]-p[i+1])/l,w*.56,l]
   if(l>.1){if(list)list.push(end);else joints.set(k,[end])}
 }
 for(const [k,list] of joints)if(list.length===2){
   const [x,z]=k.split(',').map(Number),[[ax,az,h,l],[bx,bz,h2,l2]]=list,turn=Math.acos(max(-1,min(1,-ax*bx-az*bz)))
   if(turn<.12||turn>1.1||abs(h-h2)>.05||min(l,l2)<3||max(abs(x),abs(z))>440)continue
   // Along the outer side of the bend, almost to the kerb.
   const m=hypot(ax+bx,az+bz),r=min(h/cos(turn/2),h+.4)-.15,X=x-(ax+bx)/m*r,Z=z-(az+bz)/m*r
   assert(roads.some(q=>over(q,X,Z)),`${key}: the bend at ${x} ${z} has a gap`)
   bends++
 }
 // 2. Cars drive on the level, people walk behind the kerb.
 let level=0,high=0,walks=0,all=0
 for(const [w,p,,bridge,f] of g.roads)if(!bridge&&f&&f.kind!=='motorway')for(const [x,z,dx,dz] of steps(p,9)){
   if(!near(x,z,110))continue
   all++;level+=floorAt(city.floor,x,z)<.02
   for(const m of [-1,1])if('ys'.includes(f.walk?.[m<0?0:1]??'-')){
     const X=x+m*dz*(w*.56+.5),Z=z-m*dx*(w*.56+.5)
     if(roads.some(q=>over(q,X,Z)))continue
     walks++;high+=floorAt(city.floor,X,Z)>.1
   }
 }
 assert(level>=.99*all,key+': a kerb crosses the street at '+(all-level)+' of '+all)
 assert(high>=.93*walks,key+': '+(walks-high)+' of '+walks+' mapped sidewalks have no kerb')
 kerbs+=high
 // 3. Mapped crossings are painted, and paint keeps between the kerbs.
 for(const [,,p,f={}] of g.paths.filter(q=>q[0]==='crossing'))if(f.marks&&f.marks!=='none')for(const [x,z] of steps(p,2)){
   if(!near(x,z,120)||!roads.some(q=>over(q,x,z,-1.2)))continue
   assert(marks.some(q=>hypot(q[0]-x,q[2]-z)<3.4),`${key}: no paint on the crossing at ${x} ${z}`)
   painted++;break
 }
 for(const q of marks)for(const m of q[4]>q[6]?[-1,1]:[0]){
   const x=q[0]+m*q[4]*q[7],z=q[2]-m*q[4]*q[8]
   // The bays of a car park have their lines on it.
   assert(roads.some(r=>over(r,x,z,.6))||g.areas?.some(([kind,p])=>kind==='parking'&&inside(x,z,p)),`${key}: paint beside the street at ${x} ${z}`)
 }
 for(const [x,z] of g.things.tactile??[])if(near(x,z,40)&&of[7].some(q=>q[10]===269&&hypot(q[0]-x,q[2]-z)<2.8))studs++
 // 4. Bridges and flights of steps lead up as high as the map has them.
 const raised=[...g.decks,...g.paths.filter(q=>q[0]==='steps')].filter(q=>q[3]?.top>1)
 const highest=(x,z)=>max(...raised.filter(q=>{for(const [X,Z] of steps(q[2],2))if(hypot(X-x,Z-z)<(q[1]||3)/2+4)return true}).map(q=>q[3].top))
 for(const [kind,,p,f] of raised)if(kind!=='road')for(const [x,z] of steps(p,3)){
   if(!near(x,z,120))continue
   // Over a bridge that a file draws, its own steps are the floor (ways.mjs).
   if(onBridge(g,[x,z,x+.1,z],[f.top,f.top])?.drawn)continue
   const y=floorAt(city.floor,x,z,Infinity)
   assert(y<=highest(x,z)+.35,`${key}: a deck at ${y} stands higher than ${f.top}`)
   if(kind==='steps')stairs+=y>.1;else decks+=y>.5*f.top
 }
 // 5. Nothing that runs above the ground within 60 m of a camera is left out: a
 //    long viaduct or the bars of a railing do not take the solids of the next bridge.
 //    How high it lies is for other tests. Most railings close by have their bars,
 //    too. Venice has parapets of stone.
 const spots=[],eyes=[]
 for(const [kind,p,f={}] of [...[...g.decks,...raised.filter(q=>q[0]==='steps')].map(([kind,,p,f])=>[kind,p,f]),...g.rails.filter(q=>q[2]?.top>0)]){
   const [y0,y1]=f.up??[0,0],top=max(f.top??0,y0,y1),ramp=max(1,(top-max(y0,y1))/.14),sides=[]
   let l=0
   for(let i=2;i<p.length;i+=2){const e=hypot(p[i]-p[i-2],p[i+1]-p[i-1]);sides.push([(p[i]+p[i-2])/2,(p[i+1]+p[i-1])/2,l+e/2,e]);l+=e}
   for(const [x,z,d,e] of sides){const y=y0+(y1-y0)*d/l+(top-max(y0,y1))*min(1,min(d,l-d)/min(ramp,l/2));if(y>.3&&e>1)spots.push([x,z,y,kind,e,max(1,abs(y1-y0)/2)])}
 }
 for(const [x,z] of spots)if(!eyes.some(q=>hypot(q[0]-x,q[1]-z)<45))eyes.push([x,z])
 for(const [X,Z] of eyes){
   const a=buildCity({...s,target:[X,1.7,Z]}).static,slabs=[]
   for(let k=a[1];k+16<=a.length;k+=16)if(a[k+3]===7&&hypot(a[k]-X,a[k+2]-Z)<60+hypot(a[k+4],a[k+6]))slabs.push(a.subarray(k,k+16))
   const close=spots.filter(([x,z])=>hypot(x-X,z-Z)<60),gone=close.filter(([x,z,y,,,give])=>!slabs.some(q=>over(q,x,z,.05)&&abs(q[1]+q[5]-((x-q[0])*q[8]+(z-q[2])*q[7])*q[14]/q[15]-y)<give))
   assert(!gone.length,`${key}: ${gone.length} of ${close.length} pieces above the ground are not there for a camera at ${X.toFixed(0)} ${Z.toFixed(0)}, such as ${gone[0]?.[3]} at ${gone[0]?.slice(0,3).map(v=>v.toFixed(1))}`)
   for(const [x,z,y,kind,e] of close)if((kind==='path'||kind==='steps')&&key!=='venice'&&hypot(x-X,z-Z)<15){
     fenced++;barred+=slabs.some(q=>q[4]<.03&&abs(q[5]-.53)<.02&&hypot(q[0]-x,q[2]-z)<max(3.2,e/2)+1&&abs(q[1]-.55-y)<.9)
   }
   // A beam under a deck lies on a pillar.
   const post=q=>abs(q[4]-.8)<1e-6&&abs(q[6]-.8)<1e-6&&abs(q[1]-q[5])<.01
   for(const q of slabs)if(abs(q[5]-.5)<1e-6&&abs(q[6]-.8)<1e-6&&q[1]>1.3&&hypot(q[0]-X,q[2]-Z)<40){
     beams++;assert(slabs.some(o=>post(o)&&hypot(o[0]-q[0],o[2]-q[2])<q[4]),`${key}: nothing holds the beam at ${q[0].toFixed(0)} ${q[2].toFixed(0)}`)
   }
   spans+=close.length;views++
 }
 // 6. Paving stones and setts are of the stone of the place, and so are walls of
 //    which the map does not say what they are made of.
 const ground=Object.values(of).flat().filter(q=>q[1]<.3&&q[3]!==1&&q[3]!==3&&q[10]>=200),laid=name=>ground.filter(q=>q[10]===200+substanceId(name)).length
 if(key==='venice'){assert.equal(laid('paving-slab')+laid('granite-sett'),0,'a square of Venice is paved like one elsewhere');stones=laid('trachyte');assert(stones>200)}
 if(key==='paris')assert(laid('granite-sett')>4,'the setts of Paris')
 for(const [kind,,p,f={}] of g.edges)if((kind==='wall'||kind==='retaining_wall')&&f.material==null&&f.colour==null)for(const [x,z] of steps(p,40)){
   const wall=near(x,z,70)&&(of[7]??[]).find(q=>q[5]>.2&&q[4]<.2&&over(q,x,z,.02))
   if(wall){assert.equal(wall[10],200+usual[own[key]].wall,key+' has walls of another town');low++}
 }
}
// A long viaduct stands on the same pillars and has its whole deck, wherever the camera is.
attach('viaduct',{version:2,lat:47,lon:8,roads:[],buildings:[],water:[],green:[],paths:[],areas:[],edges:[],rails:[],things:{},shops:[],decks:[['road',8,[-200,0,-70,0,30,0,110,0,200,0],{up:[4,9],top:9}]]})
const seen=[-190,0,190].map(x=>{
 const a=buildCity({...street('viaduct','viaduct'),target:[x,1.7,6]}).static,list=[]
 for(let k=a[1];k+16<=a.length;k+=16)if(a[k+3]===7&&a[k+5]>1.2)list.push([a[k],a[k+1],a[k+2],a[k+5]].map(v=>v.toFixed(2)).join(' '))
 return list.sort()
})
assert(seen[0].length>16,'pillars: '+seen[0].length)
for(const list of seen)assert.deepEqual(list,seen[0],'a viaduct changes with the camera')
assert(low>12,'walls: '+low)
assert(barred>.75*fenced,`${fenced-barred} of ${fenced} railings close by have no bars`)
assert(bends>150&&surfaces>3000&&kerbs>400&&painted>36&&decks>40&&stairs>25&&studs>12&&spans>3000&&views>120&&beams>300,[bends,surfaces,kerbs,painted,decks,stairs,studs,spans,views,beams].join())
console.log(`pavement: ${surfaces} places with the mapped surface, ${bends} closed bends, ${kerbs} behind a kerb, ${painted} crossings painted, ${decks} on a bridge, ${stairs} on steps, all ${spans} pieces above the ground around ${views} cameras, ${barred} of ${fenced} railings with bars, ${beams} beams on their pillars, ${studs} studded, ${stones} of trachyte, ${low} low walls`)
