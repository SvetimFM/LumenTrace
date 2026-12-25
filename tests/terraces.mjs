// The roofs that one walks on: up the mapped steps from the street, over the
// whole floor and down again, by the walker's own code. Nobody falls off, no
// rail bars the way, and what stands there stands on the roof.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street,buildCity} from '../dist/streets.js'
import {barriers,move} from '../dist/walk.js'
import {survey,lotKey} from '../dist/fabric.js'
import {floorAt} from '../dist/pavement.js'
import {climbs as net,down} from './ways-fixture.mjs'
import {settle} from '../dist/things.js'
import {terraces} from '../dist/terraces.js'
import {whatStands} from '../dist/gazetteer.js'
import {inside} from '../dist/mapdata.js'
const {abs,min,max,round,hypot}=Math,EYE=1.6,STEP=.4
const count={},only=process.env.CITY,said=process.env.ALL
let roofs=0,area=0,climbs=0,least=1,seats=0,shaded=0
for(const key of ['tokyo','paris','nyc','london','venice','seattle'].filter(k=>!only||k===only)){
 const g=attach(key,JSON.parse(readFileSync('dist/locations/'+key+'.json'))),s=street(key,key),map=survey(g),{lines}=net(g,map)
 count[key]=0
 for(const t of terraces(g,map)){
   const {lot,y}=t,name=[key,lot.f.name??lot.f.use??'',round(lot.X),round(lot.Z)].join(' ')
   roofs++;count[key]++
   assert.equal(lot.h,y);assert.equal(lot.f.roof,'flat')
   // The card says how anybody knows.
   const card=whatStands(g,{point:[lot.X,y,lot.Z],normal:[0,1,0],type:21,instance:lotKey(s.seed,lot)},s.seed),told=card.lines.filter(q=>/terrace|Height|seats/.test(q.what+q.value)).map(q=>q.known)
   assert.deepEqual(told,['from its mapped steps','from its mapped steps','assumed'],JSON.stringify(card))
   // It goes on below a canopy that stands on it.
   for(const q of map.lots)if(q.f.open&&q.f.wing&&q.house===lot){
     let own=0,all=0
     for(let x=q.X-q.reach;x<q.X+q.reach;x+=.7)for(let z=q.Z-q.reach;z<q.Z+q.reach;z+=.7)if(inside(x,z,q.p)&&inside(x,z,lot.p)){all++;own+=t.on(x,z)}
     shaded++;assert(own>.6*all,`${name}: only ${own} of ${all} places below its canopy belong to it`)
   }
   // Outside the reach of whoever walks nothing can be tried.
   const free=(x,z)=>max(abs(x),abs(z))<306
   // Every way down from what ends here, over landings and other bridges.
   const upon=(x,z)=>[0,1,2,3].some(r=>[0,1,2,3,4,5,6,7].some(k=>t.on(x+r*Math.cos(k*Math.PI/4),z+r*Math.sin(k*Math.PI/4))))
   const flights=lines.flatMap((line,n)=>line.length?[line[0],line.at(-1)].flatMap(end=>{
     if(abs(end.y-y)>=.4||!upon(end.x,end.z)||!free(end.x,end.z))return []
     const way=down(end)
     if(!way||way.length<2||way.some(p=>!free(p.x,p.z))||way.slice(1).some(p=>upon(p.x,p.z)&&abs(p.y-y)<.4))return []
     return [{n,line:way.reverse().map(p=>[p.x,p.z]).filter(([x,z],i,all)=>!i||hypot(x-all[i-1][0],z-all[i-1][1])>.15)}]
   }):[])
   if(!flights.length)continue
   for(const {line} of flights){
     const cities=new Map(),at=(x,z)=>{
       const k=round(x/40)+':'+round(z/40)
       if(!cities.has(k)){const city=buildCity({...s,target:[round(x/40)*40,y+EYE,round(z/40)*40]});cities.set(k,{city,grid:barriers(city.static,s.ground,city.floor)})}
       return cities.get(k)
     }
     const go=(pos,X,Z,far=.35)=>{
       for(let n=0;n<900;n++){
         const dx=X-pos[0],dz=Z-pos[2],l=hypot(dx,dz)
         if(l<far)return true
         const {city,grid}=at(pos[0],pos[2]),before=[...pos]
         move(grid,pos,dx/l*min(l,.12),dz/l*min(l,.12),city,s.ground)
         if(hypot(pos[0]-before[0],pos[2]-before[2])<.004)return false
       }
       return false
     }
     // Up.
     const pos=[line[0][0],EYE+.13,line[0][1]]
     // The last tread may lie before the wall of a house, with the way aside.
     for(const [x,z] of line.slice(1))assert(go(pos,x,z)||pos[1]-EYE>y-.3&&hypot(pos[0]-x,pos[2]-z)<1,`${name}: stuck on the way up at ${pos.map(v=>v.toFixed(1))}`)
     assert(abs(pos[1]-EYE-y)<.45,`${name}: the steps end at ${(pos[1]-EYE).toFixed(2)} m, the roof is at ${y.toFixed(2)} m`)
     climbs++
     // One treads on what is there to see, and no step is higher than stairs are.
     let before=null,seenSteps=0,steps=0,hole=0
     for(let i=1;i<line.length;i++){
       const [x0,z0]=line[i-1],[x1,z1]=line[i],l=hypot(x1-x0,z1-z0)
       for(let v=.1;v<l;v+=.1){
         const x=x0+(x1-x0)*v/l,z=z0+(z1-z0)*v/l,{city}=at(x,z),a=city.static,own=floorAt(city.floor,x,z,(before??.2)+.4)
         // Between two pieces there may be a gap that a foot does not notice.
         if(before!==null&&own<before-.5){hole+=.1;assert(hole<.45,`${name}: a hole at ${x.toFixed(1)}, ${z.toFixed(1)}`);continue}
         hole=0
         // Where a winding stair turns, the treads of both legs lie across each other.
         if(before!==null)assert(own-before<(v<.7&&i>1||l-v<.7&&i<line.length-1?.34:.21),`${name}: a step of ${(own-before).toFixed(2)} m`)
         before=own
         if(round(v*10)%8)continue
         steps++
         for(let k=a[1];k<a.length;k+=16)if(a[k+3]===7&&abs(a[k+1]+a[k+5]-own)<.03){
           const dx=x-a[k],dz=z-a[k+2]
           if(abs(dx*a[k+7]-dz*a[k+8])<=a[k+4]&&abs(dx*a[k+8]+dz*a[k+7])<=a[k+6]+.02){seenSteps++;break}
         }
       }
     }
     assert(seenSteps>.95*steps,`${name}: ${steps-seenSteps} of ${steps} places on the steps are not drawn`)
     // Over the floor, in steps, as far as the terrace goes.
     const seen=new Map(),queue=[],add=(i,j,h)=>{const k=i*8192+j;if(!seen.has(k)){seen.set(k,h);queue.push([i,j,h])}}
     add(round(pos[0]/STEP),round(pos[2]/STEP),pos[1])
     let fell=null
     while(queue.length){
       const [i,j,h]=queue.pop()
       for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
         const X=(i+u)*STEP,Z=(j+v)*STEP
         if(!free(X,Z)||hypot(X-line.at(-1)[0],Z-line.at(-1)[1])>3&&!t.on(X,Z)&&!t.on(X+.8,Z)&&!t.on(X-.8,Z)&&!t.on(X,Z+.8)&&!t.on(X,Z-.8))continue
         const {city,grid}=at(i*STEP,j*STEP),p=[i*STEP,h,j*STEP]
         move(grid,p,u*STEP,v*STEP,city,s.ground)
         if(hypot(p[0]-X,p[2]-Z)>.1)continue
         if(h-EYE>y-.3&&p[1]-EYE<y-1)fell??=[X,Z]
         if(p[1]-EYE>y-.5)add(i+u,j+v,p[1])
       }
     }
     assert(!fell,`${name}: one falls off at ${fell}`)
     // Every part of the floor where a person has room.
     const things=settle.kept(g,s.seed).filter(q=>q.row&&q.f.over&&t.on(q.x,q.z)),rails=t.rails
     let all=0,got=0
     for(let x=t.b[0]+.2;x<t.b[2];x+=.8)for(let z=t.b[1]+.2;z<t.b[3];z+=.8){
       if(!free(x,z)||!t.on(x,z)||things.some(q=>hypot(q.x-x,q.z-z)<2.2)||rails.some(([x0,z0,x1,z1])=>{const l=hypot(x1-x0,z1-z0),v=max(0,min(l,((x-x0)*(x1-x0)+(z-z0)*(z1-z0))/l));return hypot(x0+(x1-x0)*v/l-x,z0+(z1-z0)*v/l-z)<.75}))continue
       all++
       const i=round(x/STEP),j=round(z/STEP)
       if([[0,0],[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>seen.has((i+a)*8192+j+b)))got++
     }
     if(all>8){
       if(said)console.log(name,'y',y.toFixed(2),'reached',(100*got/all).toFixed(1)+'%','of',all)
       least=min(least,got/all)
       assert(got>.9*all,`${name}: only ${(100*got/all).toFixed(0)} % of the roof can be reached`)
     }
     // A rail stands wherever there is only air behind the floor, and none
     // across a way that lies in it.
     for(const [x0,z0,x1,z1] of rails){
       const x=(x0+x1)/2,z=(z0+z1)/2,a=at(x,z).city.static
       if(!free(x,z))continue
       let there=false
       for(let k=a[1];k<a.length&&!there;k+=16)there=a[k+3]===7&&abs(a[k+1]-y-1.1)<.04&&hypot(a[k]-x,a[k+2]-z)<.1
       assert(there,`${name}: no rail at ${x.toFixed(1)}, ${z.toFixed(1)}`)
     }
     for(const e of lot.edges)for(let u=.6;u<e.l-.5;u+=.7){
       const x=e.x+e.dx*u,z=e.z+e.dz*u
       if(!t.on(x-e.nx*.4,z-e.nz*.4)||map.lots.some(q=>q!==lot&&q.h>y-.4&&hypot(q.X-x,q.Z-z)<q.reach+1&&inside(x+e.nx*.45,z+e.nz*.45,q.p))||t.cuts.some(q=>hypot(q.x+q.dx*q.l/2-x,q.z+q.dz*q.l/2-z)<q.l/2+q.half+1))continue
       assert(rails.some(([x0,z0,x1,z1])=>{const l=hypot(x1-x0,z1-z0),v=((x-x0)*(x1-x0)+(z-z0)*(z1-z0))/l;return v>-.3&&v<l+.3&&abs((x-x0)*(z1-z0)-(z-z0)*(x1-x0))/l<.3}),`${name}: the edge is open at ${x.toFixed(1)}, ${z.toFixed(1)}`)
     }
     for(const q of t.cuts)if(q.flat)for(const m of [-1,1]){
       const x=q.x+q.dx*q.l/2,z=q.z+q.dz*q.l/2,X=x+q.dz*m*(q.half+1.4),Z=z-q.dx*m*(q.half+1.4)
       if(free(X,Z)&&free(x,z)&&t.on(X,Z)&&!things.some(p=>hypot(p.x-X,p.z-Z)<2))assert(go([x,y+EYE,z],X,Z),`${name}: the rail of the bridge bars the way to ${X.toFixed(1)}, ${Z.toFixed(1)}`)
     }
     // And down again.
     for(const [x,z] of [...line].reverse())assert(go(pos,x,z)||hypot(pos[0]-x,pos[2]-z)<1,`${name}: stuck on the way down at ${pos.map(v=>v.toFixed(1))}`)
     assert(pos[1]<EYE+.6,name+' does not lead down again')
     // What stands there stands on it.
     let drawn=0,close=0
     for(const q of things){
       const {city}=at(q.x,q.z)
       if(hypot(q.x-pos[0],q.z-pos[2])>60)continue
       close++
       const own=floorAt(city.floor,q.x,q.z,y+.3),a=city.static
       let foot=Infinity
       city.instances.forEach((k,n)=>{if(k===q.seed){const i=a[1]+16*n;foot=min(foot,a[i+1]-a[i+5])}})
       assert(own>y-.01&&own<y+.2&&(foot===Infinity||foot>y-.05),`${name}: ${q.kind} stands at ${min(own,foot).toFixed(2)} m`)
       if(foot<Infinity)drawn++
     }
     assert(close<4||drawn>close*.2,`${name}: ${drawn} of ${close} things are drawn`)
     seats+=things.length
   }
   area+=t.floor.reduce((n,[a,b,c])=>n+abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/2,0)
 }
}
if(!only)assert(roofs>=4&&climbs>=4&&shaded>1,`only ${roofs} roofs, ${climbs} ways up and ${shaded} canopies on them`)
console.log(`terraces: ${roofs} roofs with ${round(area)} m2 and ${seats} seats, tables and planters, ${climbs} flights up and down again, at least ${(100*least).toFixed(0)} % of a floor reached; ${Object.entries(count).filter(q=>q[1]).map(q=>q.join(' ')).join(', ')}`)
