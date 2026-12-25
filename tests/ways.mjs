// On foot to every square, court, arcade, covered passage, pier and market
// around the place where a visit begins, by the walker's own code: the streets
// are flooded in steps of half a metre. In the suite as far as a view reaches,
// WAYS=310 floods whole cities, CITY=venice one of them.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street,buildCity} from '../dist/streets.js'
import {barriers,move} from '../dist/walk.js'
import {survey,indoorsAt} from '../dist/fabric.js'
import {floorAt,onCarriageway} from '../dist/pavement.js'
import {settle,mapped} from '../dist/things.js'
import {inside} from '../dist/mapdata.js'
import {boundsOf} from '../dist/cells.js'
const {abs,min,max,round,floor,hypot}=Math,EYE=1.6,TILE=48,STEP=.5,REACH=309
const asked=+(process.env.WAYS??72),only=process.env.CITY,said=process.env.ALL
// Over the Thames and over the Grand Canal a visit begins in the air. There one
// starts on the bank, and in Venice on both of them.
const banks={london:[[-150,30]],venice:[[-26,77],[112,-2]]}
const total={targets:0,missed:[],free:0,seen:0,stalls:0}
for(const key of ['tokyo','paris','nyc','london','venice','seattle'].filter(k=>!only||k===only)){
 // A lane of Venice may leave this part of the city and come back, and so does
 // the way around the palace of Westminster.
 const reach=asked+(banks[key]?50:4)
 const g=attach(key,JSON.parse(readFileSync('dist/locations/'+key+'.json'))),s=street(key,key),map=survey(g)
 const wet=g.water.map(([,p])=>[boundsOf(p),p]),dry=(g.areas??[]).filter(([k])=>k==='pier'||k==='bridge'||k==='platform').map(([,p])=>[boundsOf(p),p])
 const isIn=(list,x,z)=>list.some(([b,p])=>x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]&&inside(x,z,p))
 buildCity(s)
 const {roads}=mapped.kept(g,s.seed)
 const inWater=(x,z,y)=>y<EYE+.15&&isIn(wet,x,z)&&!isIn(dry,x,z)&&!onCarriageway(roads,x,z,2)
 const places=banks[key]??[[s.target[0],s.target[2]]],cx=places.reduce((n,p)=>n+p[0],0)/places.length,cz=places.reduce((n,p)=>n+p[1],0)/places.length
 const seen=new Map(),queues=new Map(),keyOf=(i,j,y)=>(i+2000)*4096+j+2000+(y>EYE+1.6?2**25:0),tileOf=(x,z)=>round(x/TILE)+':'+round(z/TILE)
 const add=(i,j,y)=>{
   const x=i*STEP,z=j*STEP,k=keyOf(i,j,y)
   if(seen.has(k)||max(abs(x-cx),abs(z-cz))>reach||max(abs(x),abs(z))>REACH||inWater(x,z,y))return
   seen.set(k,y)
   const t=tileOf(x,z)
   if(!queues.has(t))queues.set(t,[])
   queues.get(t).push(i,j,y)
 }
 // A tile is built where the camera would be, and flooded until nothing new
 // comes. Its neighbours take over at its edge.
 const kept=new Map()
 const tile=t=>{
   let own=kept.get(t)
   if(!own){
     const [a,b]=t.split(':').map(Number),city=buildCity({...s,target:[a*TILE,EYE,b*TILE]})
     own={city,grid:barriers(city.static,s.ground,city.floor)}
     if(kept.size>5)kept.delete(kept.keys().next().value)
     kept.set(t,own)
   }
   return own
 }
 // The nearest place where one can stand.
 for(const [X,Z] of places){
   let start=null
   for(let r=0;r<24&&!start;r++)for(let n=0;n<max(1,4*r)&&!start;n++){
     const a=n/max(1,4*r)*2*Math.PI,i=round((X+r*Math.cos(a))/STEP),j=round((Z+r*Math.sin(a))/STEP),x=i*STEP,z=j*STEP
     if(inWater(x,z,0)||indoorsAt(map,x,z))continue
     const {city,grid}=tile(tileOf(x,z)),pos=[x,EYE+floorAt(city.floor,x,z,.6),z]
     move(grid,pos,0,0,city,s.ground)
     if(hypot(pos[0]-x,pos[2]-z)<.05)start=[i,j,pos[1]]
   }
   assert(start,key+' has no place to begin');add(...start)
 }
 for(;;){
   let t=null,most=0
   for(const [k,q] of queues)if(q.length>most){t=k;most=q.length}
   if(!t)break
   const {city,grid}=tile(t),q=queues.get(t);queues.set(t,[])
   for(let n=0;n<q.length;n+=3){
     const i=q[n],j=q[n+1],y=q[n+2]
     for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
       const pos=[i*STEP,y,j*STEP];move(grid,pos,u*STEP,v*STEP,city,s.ground)
       if(hypot(pos[0]-(i+u)*STEP,pos[2]-(j+v)*STEP)>=.12)continue
       // Whoever stopped a little beside this place may have no floor in it. Without
       // one they would go on in the air, over the walls of the whole city.
       const feet=pos[1]-EYE,own=floorAt(city.floor,(i+u)*STEP,(j+v)*STEP,feet+.35)
       if(abs(feet-own)<.45)add(i+u,j+v,EYE+own)
     }
     const own=queues.get(t)
     if(own.length){for(let k=0;k<own.length;k++)q.push(own[k]);own.length=0}
   }
 }
 // Has somebody been within r of a place?
 const been=(x,z,r=1.5)=>{for(let i=floor((x-r)/STEP);i<=(x+r)/STEP;i++)for(let j=floor((z-r)/STEP);j<=(z+r)/STEP;j++)if(hypot(i*STEP-x,j*STEP-z)<=r&&(seen.has(keyOf(i,j,0))||seen.has(keyOf(i,j,9))))return true;return false}
 const near=(x,z)=>max(abs(x-cx),abs(z-cz))<asked&&max(abs(x),abs(z))<REACH-3,targets=[]
 // The middle of a square, or the place in it that is farthest from its edge.
 for(const [kind,p,f] of g.areas??[])if(/^(?:pedestrian|square|courtyard|pier|footway)$/.test(kind)){
   const b=boundsOf(p)
   let best=null
   for(let a=1;a<8;a++)for(let c=1;c<8;c++){
     const x=b[0]+(b[2]-b[0])*a/8,z=b[1]+(b[3]-b[1])*c/8
     if(!inside(x,z,p)||indoorsAt(map,x,z))continue
     let d=99
     for(let i=0;i<p.length;i+=2)d=min(d,hypot(p[i]-x,p[i+1]-z))
     if(!best||d>best.d)best={x,z,d}
   }
   if(best&&best.d>1.2&&near(best.x,best.z)&&!inWater(best.x,best.z,0))targets.push([kind+' '+(f?.name??''),best.x,best.z,3])
 }
 // Every mapped way for people, in its middle: lanes, arcades, passages, bridges.
 for(const [kind,,p,f] of [...g.paths??[],...(g.decks??[]).filter(q=>q[0]==='path')]){
   if(f?.level<0||f?.tunnel||kind==='steps'&&!f?.top||!/^(?:footway|pedestrian|path|steps|crossing|sidewalk)$/.test(kind))continue
   const n=p.length/2>>1,x=p.length>4?p[2*n]:(p[0]+p[2])/2,z=p.length>4?p[2*n+1]:(p[1]+p[3])/2
   if(near(x,z)&&(f?.covered||!indoorsAt(map,x,z)))targets.push([kind+' '+(f?.name??'')+(f?.covered?' covered':''),x,z,1.6])
 }
 const stalls=settle.kept(g,s.seed).filter(q=>q.row?.group==='Market'&&near(q.x,q.z))
 for(const q of stalls)targets.push([q.kind,q.x+(q.row.foot[1]+1)*Math.sin(q.yaw),q.z+(q.row.foot[1]+1)*Math.cos(q.yaw),1])
 const missed=targets.filter(([,x,z,r])=>!been(x,z,r))
 let free=0,out=0
 for(let x=cx-reach+4;x<cx+reach-4;x+=2)for(let z=cz-reach+4;z<cz+reach-4;z+=2)if(near(x,z)&&!indoorsAt(map,x,z)&&!inWater(x,z,0)){free++;if(been(x,z,1.2))out++}
 // The crest of the Rialto lies 6.85 m above the quays, and one comes there from both
 // banks, on the stairs that its own file draws.
 if(key==='venice')assert(abs((seen.get(keyOf(72,24,9))??0)-EYE-6.85)<.3,'nobody stands on the crest of the Rialto')
 total.targets+=targets.length;total.free+=free;total.seen+=out;total.stalls+=stalls.length
 for(const [name,x,z] of missed)total.missed.push([key,name,x.toFixed(0),z.toFixed(0)].join(' '))
 if(said)console.log(key,'targets',targets.length,'missed',missed.length,'open ground',(100*out/free).toFixed(1)+'%','places',seen.size,'\n   '+missed.map(([n,x,z])=>n.trim()+' '+x.toFixed(0)+','+z.toFixed(0)).join(' | '))
}
assert(total.missed.length<=.03*total.targets,`${total.missed.length} of ${total.targets} places cannot be reached: ${total.missed.slice(0,12).join('; ')}`)
assert(total.seen>.93*total.free,`only ${(100*total.seen/total.free).toFixed(1)} % of the open ground`)
console.log(`ways: ${total.targets-total.missed.length} of ${total.targets} squares, courts, lanes, passages and stalls on foot, ${(100*total.seen/total.free).toFixed(1)} % of the open ground within ${asked} m`)
