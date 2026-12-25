// A town on a hill. Streets climb along their length and lie level from kerb to kerb,
// every house has its door at the height of its street, no soil stands against its wall,
// and what streets.js builds touches the ground: nothing floats and nothing is buried.
import assert from 'node:assert/strict'
import {tilesOf,box,ring} from './tiles-fixture.mjs'
import {extract} from '../dist/live-map.js'
import {district} from '../dist/district.js'
import {heightAt,n,half as middle,step} from '../dist/ground.js'
import {landAt} from '../dist/earth-ground.js'
import {grade,facets,off,SIDE,PITCH} from '../dist/slopes.js'
import {attach,street,buildCity} from '../dist/streets.js'
import {loosenNear} from '../dist/loosen.js'
import {invented} from '../dist/relief.js'
import {inside,unproject} from '../dist/mapdata.js'
const {abs,max,min,hypot,floor}=Math

const home=unproject(8415.026,5384.026),blocks=[]
// Streets every 48 m both ways, a house of 32 m or two that share a wall between them, a pond.
for(let i=-4;i<4;i++)for(let j=-4;j<4;j++)if((i!==2||j!==2)&&(i!==-1||j!==-1))blocks.push(...(i+j)%2?[[{render_height:9},'area',box(i*48+24,j*48+24,16)]]:[[{render_height:8},'area',[i*48+8,j*48+8,i*48+24,j*48+8,i*48+24,j*48+40,i*48+8,j*48+40]],[{render_height:12},'area',[i*48+24,j*48+8,i*48+40,j*48+8,i*48+40,j*48+40,i*48+24,j*48+40]]])
const lines=[-192,-144,-96,-48,0,48,96,144,192]
const town={building:blocks,transportation:[...lines.flatMap(x=>[[{class:'minor'},'line',[x,-200,x,200]],[{class:'minor'},'line',[-200,x,200,x]]]),[{class:'path',subclass:'steps'},'line',[-20,-24,-6,-24]],
 // A tram whose outer rail lies beside the carriageway of the map.
 [{class:'transit',subclass:'tram'},'line',[50.8,-200,50.8,200]]],
 // Steps climb the slope in the square without a house.
 landuse:[[{class:'residential'},'area',box(0,0,220)]],water:[[{class:'pond'},'area',ring(120,120,9)]],
 // Cafés on the corners around the eye.
 poi:[[8,24],[24,8],[-24,8],[8,-24]].map(p=>[{class:'cafe',subclass:'cafe',name:'Café'},'point',p])}
// A slope of 14 % to the east and waves across it, as a height model has it.
const hill=(x,z)=>.14*x+5*Math.sin(z/70)
const relief=invented('alpine',7);relief.local=Float32Array.from({length:n*n},(_,i)=>hill((i%n-middle)*step,(floor(i/n)-middle)*step))
const g=await district({kind:'map',lat:home[0],lon:home[1],relief:true},(a,b,_,from)=>extract(a,b,tilesOf(home,town),from),async()=>relief)
const G=g.ground,land=(x,z)=>landAt(g,x,z)
assert(G.graded,'a hill is no plain')
// The hill is the hill of the model, along the middle of every street.
let worst=0,across=0,streets=0
for(const a of lines.slice(1,-1))for(let t=-180;t<=180;t+=7){
 worst=max(worst,abs(land(a,t)-hill(a,t)),abs(land(t,a)-hill(t,a)))
 // Away from the corners, where two streets have to agree.
 if(abs(((t%48)+48)%48-24)<11){streets++;across=max(across,abs(land(a-2.4,t)-land(a+2.4,t)),abs(land(t,a-2.4)-land(t,a+2.4)))}
}
assert(worst<1.1,`a street lies ${worst.toFixed(2)} m beside the measured hill`)
assert(streets>150&&across<.12,`a street leans ${across.toFixed(2)} m from kerb to kerb`)
// Houses.
let door=0,buried=0,steps=0
for(const [,p,,,,f] of g.buildings){
 const up=f.up;assert(Number.isFinite(up),'a house without a height')
 let best=Infinity
 for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)for(const t of [.25,.5,.75]){
   const x=p[j]+(p[i]-p[j])*t,z=p[j+1]+(p[i+1]-p[j+1])*t,k=hypot(p[i]-p[j],p[i+1]-p[j+1]),nx=(p[i+1]-p[j+1])/k,nz=-(p[i]-p[j])/k,s=inside(x+nx,z+nz,p)?-1:1
   const y=land(x+s*nx*.9,z+s*nz*.9)
   best=min(best,abs(y-up))
   // The street above a house may stand higher than its floor, a garden may not.
   if(abs(x+s*nx*8-48*Math.round((x+s*nx*8)/48))>4&&abs(z+s*nz*8-48*Math.round((z+s*nz*8)/48))>4)buried=max(buried,y-up)
 }
 door=max(door,best)
 if(abs(up)>.5)steps++
}
assert(steps>60,'the houses stand on one level');assert(door<.3,`a door lies ${door.toFixed(2)} m off its street`);assert(buried<.9,`soil stands ${buried.toFixed(2)} m high at a wall`)
// The triangles of the surface lie on it, and there are not too many of them.
const mesh=facets(G,7000,{x:0,z:0}),half=(SIDE-1)/2,at=k=>[(k%SIDE-half)*PITCH,(floor(k/SIDE)-half)*PITCH]
let area=0,gap=0;const seen=[]
for(const t of mesh){
 const [a,b,c]=t.map(at);area+=abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/2
 const x=(a[0]+b[0]+c[0])/3,z=(a[1]+b[1]+c[1])/3
 // The smallest ones have all their corners on the surface. The others may be as wrong as
 // nobody sees from there: a hand's breadth near by, half a degree further off.
 const d=hypot(x,z),under=g.buildings.some(b=>inside(x,z,b[1]))
 if(d<150&&!under&&abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))>4.1){
   const off=abs(t.reduce((s,k)=>s+G.y[k]-G.bed[k],0)/3-heightAt({n:SIDE,step:PITCH,y:G.y.map((v,k)=>v-G.bed[k])},x,z))
   if(d<16)gap=max(gap,off)
   seen.push([off/max(9,d-6),abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))])
 }
}
assert(mesh.length<=7000&&abs(area-640*640)<1,'the surface has a hole');assert(gap<.12,`the drawn ground is ${gap.toFixed(2)} m off`);
seen.sort((a,b)=>a[0]-b[0]);const part=f=>{let n=0;const all=seen.reduce((s,q)=>s+q[1],0);return 57.3*seen.find(q=>(n+=q[1])>=f*all)[0]}
assert(part(.95)<.5,`the drawn ground is ${part(.95).toFixed(2)} degrees off`)
// What is built: walls reach the soil below them, and the street lies on its land.
attach('slopes',g)
const s=street('slopes','x','2026-06-14',14),a=buildCity(s).static,q=[]
for(let k=a[1];k+16<=a.length;k+=16)q.push(a.subarray(k,k+16))
assert(abs(s.target[1]-1.62-land(s.target[0],s.target[2]))<.02,'the eye does not stand on the street')
let floating=0,road=0
for(const e of q){
 if(e[3]!==21||hypot(e[0],e[2])>60)continue
 const lies=lines.some(a=>abs(e[0]-a)<2.2||abs(e[2]-a)<2.2)
 if(!lies)continue
 const y=e[1]-land(e[0],e[2])
 if(y>.001){road++;floating=max(floating,y)}
}
assert(road>40,'no street near the eye');assert(floating<.09,`the street floats ${floating.toFixed(2)} m`)
// The rails of a tram lie in their street and not on a ledge above the soil beside it.
const faces=q.filter(e=>e[3]===21).map(e=>[[e[0],e[1],e[2]],[e[4],e[5],e[6]],[e[8],e[12],e[13]]])
const topAt=(x,z)=>faces.reduce((y,[a,b,c])=>{
 const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]),u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d
 return u>=0&&v>=0&&u+v<=1?max(y,u*a[1]+v*b[1]+(1-u-v)*c[1]):y},-1/0)
const rails=q.filter(e=>e[3]===7&&abs(e[4]-.033)<.001&&hypot(e[0],e[2])<62).map(e=>e[1]+e[5]-topAt(e[0],e[2]))
assert(rails.length>8&&max(...rails)<.07,`${rails.length} pieces of rail, ${max(...rails).toFixed(2)} m above what they lie in`)
// Steps: level treads, none higher than people climb, from the foot to the top.
const treads=q.filter(e=>e[3]===7&&!e[14]&&abs(e[2]+24)<.3&&e[0]>-20.2&&e[0]<-5.8&&e[4]>.9&&e[6]<.6&&abs(e[8])>.99).map(e=>[e[0],e[1]+e[5]]).sort((a,b)=>a[0]-b[0])
assert(treads.length>=7,`${treads.length} treads for a climb of ${(land(-6,-24)-land(-20,-24)).toFixed(1)} m`)
treads.forEach(([,y],i)=>{if(i)assert(y-treads[i-1][1]>-.01&&y-treads[i-1][1]<.24,'a step of '+(y-treads[i-1][1]).toFixed(2)+' m')})
// What stands in a café on a hill is where the list of loose things says it is.
const shown=buildCity(s),listed=shown.loose.filter(q=>q.room&&/chair|stool/.test(q.row)),lifted=listed.filter(q=>abs(land(q.x,q.z))>1),taken=loosenNear(shown,s,[0,0,0],200)
assert(lifted.length>8,`${lifted.length} pieces of furniture on the hill`)
for(const q of lifted)assert(taken.some(p=>hypot(p.at[0]-q.x,p.at[1]-q.y,p.at[2]-q.z)<1),`nobody can take the ${q.row} at ${q.y.toFixed(1)} m`)
// A plain stays a plain, and the same place always has the same ground.
assert.equal(grade(structuredClone(g),(x,z)=>.002*x),null)
const again=grade(structuredClone({...g,ground:undefined}),hill),twice=grade(structuredClone({...g,ground:undefined}),hill)
assert.deepEqual(again.y,twice.y)
// Between two streets of a steep hill: a cathedral in parts that do not say whose they are
// (under the hill's upper street, above its lower one, and a tower), a small house within
// the outline of a larger one, and houses beside a lake that the height model has too low.
{
 const f=name=>({name}),rows=[
   [12,box(-14,0,12),0,,,f('Dom')],[14,box(10,0,12),0,,,f('Dom')],[40,box(-12,0,4),20,,,f()],
   [9,box(0,90,22),0,,,f()],[7,box(8,92,5),0,,,f()],
   [6,box(-150,-20,6),0,,,f()],[6,box(-150,20,6),0,,,f()]].map(([h,p,...q])=>[h,p,...q])
 const steep=(x,z)=>x<-90?-31.5-3*(x<-140):.35*x
 const g={roads:[-32,32,-128].map(x=>[6,[x,-300,x,300]]),buildings:rows,water:[['lake',[-300,-200,-160,-200,-160,200,-300,200],-32]],areas:[],paths:[],things:{}}
 const {y}=grade(g,steep),at=(x,z)=>heightAt({n:SIDE,step:PITCH,y},x,z),[nave,choir,tower,block,inner,...shore]=rows.map(b=>b[5].up)
 assert(nave===choir&&choir===tower,`a cathedral is torn apart: ${nave} ${choir} ${tower} m`)
 const doorOf=([,p,,,,f],h=at)=>{let best=1/0;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)for(const t of [.2,.5,.8]){
   const x=p[j]+(p[i]-p[j])*t,z=p[j+1]+(p[i+1]-p[j+1])*t,k=hypot(p[i]-p[j],p[i+1]-p[j+1]),u=(p[i+1]-p[j+1])/k,v=-(p[i]-p[j])/k,s=inside(x+u,z+v,p)?-1:1
   best=min(best,abs(h(x+s*u*.9,z+s*v*.9)-f.up))}
   return best}
 assert(doorOf(rows[4])<.5,`the house in the court has its door ${doorOf(rows[4]).toFixed(1)} m above the ground`)
 rows.slice(5).forEach((b,i)=>assert(shore[i]>-32&&doorOf(b)<.3,`a house stands ${(shore[i]+32).toFixed(1)} m over its lake, ${doorOf(b).toFixed(1)} m off its bank`))
 // A whole block in one outline from the street below to a tower at its upper end: the
 // tower does not stand at the rim of a pit as deep as the hill is high.
 const town=(q,land)=>{const y=grade({water:[],areas:[],paths:[],things:{},...q},land).y;return (x,z)=>heightAt({n:SIDE,step:PITCH,y},x,z)}
 const q={roads:[[6,[-60,-300,-60,300]],[5,[72,-300,72,300]]],buildings:[[18,[-54,-30,54,-30,54,30,-54,30],0,,,f('Block')],[60,box(50,0,4),0,,,f('Tower')]]}
 const beside=town(q,x=>.32*x)(55,0)
 assert(beside>14&&abs(beside-q.buildings[1][5].up)<.6,`the block digs a pit at its tower: the ground is at ${beside.toFixed(1)} m, the tower at ${q.buildings[1][5].up} m`)
 // A house with its door on the upper street shows the lower one a wall, not a heap of soil.
 const lower=town({roads:[[8,[0,-300,0,300]],[6,[30,-300,30,300]]],buildings:[[12,[10,-12,23,-12,23,12,10,12],0,,,f()]],things:{entrance:[[23,0,{is:'main'}]]}},x=>.3*x)
 const heap=max(...[6.5,7.5,8.5,9.6].flatMap(x=>[-9,0,9].map(z=>lower(x,z)-lower(0,z))))
 assert(heap<.6,`a heap of ${heap.toFixed(1)} m lies between the footway and a front`)
 // Rows of houses climb a steep hill, 1.3 m apart. The lower ones cut into the ground before
 // the doors of the upper ones, and those come down with it.
 const rows4=[0,1,2,3,4].flatMap(i=>[0,1,2,3].map(j=>{const x=-25+10.56*i+j%2*2.85,z=-15+8.02*j;return [6,[x,z,x+9.28,z,x+9.28,z+6.74,x,z+6.74],0,,,f()]}))
 const there=town({roads:[[6,[-34,-300,-34,300]],[2,[-34,-15.64,60,-15.64]]],buildings:rows4},(x,z)=>.491*x+.053*z)
 const steps=rows4.map(b=>doorOf(b,there))
 assert(max(...steps)<.3,`a house on the hill has its lowest step ${max(...steps).toFixed(2)} m above the ground`)
}
console.log(`slopes: ${worst.toFixed(2)} m to the hill, ${across.toFixed(2)} m across, doors ${door.toFixed(2)} m, soil ${buried.toFixed(2)} m, ${mesh.length} faces within ${part(.95).toFixed(2)} degrees, ${q.length} solids`)
