// A bridge of a live map leads from bank to bank, wherever the land goes below it. Tiles
// know which ways are bridges, not how high they are: that comes from the land at their
// ends. SHOW=1 prints what was measured, SHOW=directory writes films as well.
import assert from 'node:assert/strict'
import {found,valleyside,view,solids,near,mean,show,blocks,streets} from './relief-fixture.mjs'
import {spans} from '../dist/decks.js'
import {substanceId} from '../dist/substance.js'
import {landAt} from '../dist/earth-ground.js'
import {heightAt,groundsAt} from '../dist/ground.js'
import {move,barriers} from '../dist/walk.js'
import {clearance} from '../dist/earth-flight.js'
import {network} from '../dist/junctions.js'
import {actors,actorPose} from '../dist/actors.js'
import {compile,drawn,rides} from '../dist/ways.js'
import {vehicles,vehicleId,templateOf,setVehicle} from '../dist/vehicles.js'
import {stand} from '../dist/traffic.js'
import {attach} from '../dist/streets.js'

const {abs,min,max,hypot,sin}=Math

// --- The string from bank to bank ---
{
 // A valley between banks of 0 and -12 m, 200 m apart. A bridge in three pieces, one of
 // them mapped the other way round, with a branch that ends over the water.
 const land=(x,z)=>x<=20?0:x>=180?-12:-60,known=new Map([['0,0',0],['200,0',-12]])
 const bank=(x,z)=>known.get(x+','+z)
 const [a,b,c,d]=spans([[0,0,50,0],[120,0,50,0],[120,0,200,0],[120,0,120,90]],bank,land)
 // It leaves the upper bank where that ends, not before, and then falls evenly.
 const at=(s,x)=>{for(let i=2;i<s.line.length;i+=2){const [p,q]=[s.line[i-2],s.line[i]];if((x-p)*(x-q)<=0&&p!==q)return s.up[i/2-1]+(s.up[i/2]-s.up[i/2-1])*(x-p)/(q-p)}}
 const whole=x=>at(x<50?a:x<120?b:c,x)
 for(let x=0;x<=200;x+=5)assert(whole(x)>=land(x,0)-.1,`the bridge lies in the ground at ${x}: ${whole(x)}`)
 assert(abs(whole(0))<1e-9&&abs(whole(15))<.05&&abs(whole(200)+12)<1e-9)
 near(whole(49.999),whole(50.001),.01,'the first joint');near(whole(119.999),whole(120.001),.01,'the second')
 // Nowhere does it sag. A fork only follows its nearest banks.
 for(let x=10;x<190;x+=5)assert(whole(x-5)+whole(x+5)<=2*whole(x)+(x===120?.1:.05),`the bridge sags at ${x}`)
 // What branches off goes on as high as it left.
 near(d.up[0],whole(120),.01,'the branch');near(d.up.at(-1),d.up[0],.01,'the end of the branch over the water')
 for(const s of [a,b,c,d])assert.equal(s.line.length,2*s.up.length)
 // Its own corners stay where they were: ways find each other by them.
 assert.deepEqual([a.line.slice(0,2),a.line.slice(-2),b.line.slice(0,2),b.line.slice(-2)],[[0,0],[50,0],[120,0],[50,0]])
 // Nobody knows the banks of this one.
 assert.deepEqual(spans([[0,0,50,0],[50,0,90,0]],()=>undefined,land),[null,null])
 // A ring of bridges that hangs on one bank, and one whose ends are the same place.
 const loop=spans([[0,0,40,0],[40,0,40,40],[40,40,40,0]],(x,z)=>x+z?undefined:3,()=>-9)
 assert(loop.every(s=>s.up.every(v=>abs(v-3)<.01)),JSON.stringify(loop))
}

// Traffic joins the pieces of a street to one route, and turns those round that are mapped
// the other way. Their heights turn with them.
{
 const piece=(z,a,up)=>({x:0,z,a,l:50,d:0,along:0,near:0,bridge:1,up}),road=(tx,best)=>({w:6,one:0,best,tx:[tx]})
 const [{tx}]=network([road(piece(0,0,[0,-5]),0),road(piece(100,Math.PI,[-9,-5]),50)])
 assert.deepEqual(tx.map(e=>e.up),[[0,-5],[-5,-9]])
}

// Whatever drives has all its wheels on the ground, over a hump as in a dip, and however many
// sections it has.
{
 const hill=z=>2*Math.exp(-(((z-60)/20)**2))-1.5*Math.exp(-(((z-120)/20)**2)),one=new Float32Array(16)
 const line=compile(drawn([[0,0],[0,190]],[{lane:'over',rank:1}]),false,(x,z)=>hill(z))
 let wheels=0,worst=0,pair=0,steep=0,bent=0
 for(const name of ['articulated-bus','streetcar','city-bus','refuse-truck','saloon','motorcycle','bicycle'])for(let s=20;s<170;s+=3){
   const row=vehicles[vehicleId(name)],t=templateOf(row.id),{x,z,angle,lift,climb,nods,...rest}=rides(line,row,s)
   steep=max(steep,abs(climb));bent=max(bent,...(nods??[0]).map(abs))
   for(let i=0;i<t.n;i++){
     const r=t.axles[t.axle[i]]?.r;if(!(r<9)||t.q[16*i+3]!==22||t.q[16*i+4]<.93*r)continue
     // A tyre has a plainer one for afar, which is not drawn here.
     if(!setVehicle(one,0,t,4,{x,y:lift,z,c:Math.cos(angle),d:Math.sin(angle)},{...rest,climb,nods},null,i))continue
     // The two rear axles of a lorry share its load. No springs are drawn.
     const off=abs(one[1]-r-hill(one[2]));wheels++
     if(name==='refuse-truck'&&t.axles[t.axle[i]].at[2]<0)pair=max(pair,off);else worst=max(worst,off)
   }
 }
 show('wheels on hills',wheels,'worst',worst,'of a pair',pair,'steepest',steep,'bent',bent)
 assert(wheels>1500&&steep>.08&&bent>.03&&worst<.005&&pair<.025,`a wheel is ${worst} m off the ground, one of a pair ${pair} m`)
 // On level ground a line knows of no heights, and nothing is turned.
 const flat=compile(drawn([[0,0],[0,190]],[{lane:'flat',rank:1}]),false,()=>.004)
 assert(flat.up===null);assert.deepEqual([rides(flat,vehicles[3],50).lift,rides(flat,vehicles[3],50).climb],[0,0])
 // A boat lies as high as its water.
 const boat={car:true,kind:vehicleId('gondola'),x:5,z:5},map={ground:{y:[0]},water:[['river',[0,0,20,0,20,20,0,20],-1.2]]}
 stand(null,[boat],map);assert.equal(boat.lift,-1.2)
}

// --- A town above a valley ---
const valley=await valleyside('valley')
const {g}=valley,ground=g.ground
{
 assert(!g.relief.quay&&!g.relief.ocean)
 near(landAt(g,-24,190),-40,.5,'the valley')
 const road=g.roads.filter(q=>q[3]),foot=g.paths.filter(q=>q[3]?.bridge),rail=g.rails.filter(q=>q[2]?.bridge)
 assert(road.length&&foot.length&&rail.length)
 for(const q of road)assert.equal(q[1].length,2*q[4].span.length)
 // Every joint of the footbridge has one height, and none is below the land.
 const joints=new Map()
 for(const [,,p,f] of foot)f.span.forEach((y,i)=>{const k=p[2*i]+','+p[2*i+1];near(joints.get(k)??y,y,.011,'the joint at '+k);joints.set(k,y);assert(y>=landAt(g,p[2*i],p[2*i+1])-.05)})
 show('the footbridge',[...joints].join(' | '))
 near([...joints].find(([k])=>+k.split(',')[1]<90)[1],landAt(g,70.18,84.03),.05,'its beginning');near(min(...joints.values()),landAt(g,60,300),.3,'its end')
 // The streets of the town keep their height, and so do its other ways.
 assert(g.roads.every(q=>q[3]||!q[4]?.span)&&g.paths.every(q=>q[3]?.bridge||!q[3]?.span))
}
{
 // One walks over it as over a street, and below it as over any land.
 const v=view(valley,{x:-24,z:70}),grid=barriers(v.tree,ground)
 const walk=(from,dx,dz,n)=>{const p=[...from],way=[];for(let i=0;i<n;i++){move(grid,p,typeof dx==='function'?dx(p):dx,dz,null,ground);way.push([...p])}return way}
 const on=(x,z)=>[x,heightAt(ground,x,z)+1.62,z]
 const road=walk(on(-24,70),0,1,220);show('on the road',road.at(-1))
 assert(road.at(-1)[2]>285&&road.at(-1)[1]<-2)
 const foot=walk(on(70,70),p=>p[2]>190?-1/11:0,1,215);show('on the footbridge',foot.at(-1))
 for(const [x,y,z] of [...road,...foot])near(y-1.62,max(heightAt(ground,x,z),heightAt(ground,x,z,Infinity)),.12,`the feet at ${z}`)
 assert(foot.at(-1)[2]>280&&foot.at(-1)[1]<-7)
 // No step is a jump.
 for(const way of [road,foot])way.slice(1).forEach((p,i)=>assert(abs(p[1]-way[i][1])<.35,`a step of ${p[1]-way[i][1]} m at ${p[2]}`))
 const low=heightAt(ground,-64,190)+1.62,below=walk([-64,low,190],1,0,100);show('below it',below.at(-1))
 assert(below.at(-1)[0]>25&&below.every(p=>p[1]<-30),'the bridge lifts who walks below it')
 // Its parapets hold.
 const top=heightAt(ground,-24,190,Infinity),side=walk([-24,top+1.62,190],1,0,30).at(-1);assert(side[0]<-20.5&&side[1]>top+1.5,`one falls off at ${side}`)
 const deck=heightAt(ground,-24,190,Infinity);near(clearance({target:[-24,deck+1.62,190],ground}),1.62,1e-6,'the height above the bridge')
 // Another tile of the map has another base. Who stood on the bridge stands on it there.
 const lower={...ground,y:ground.y.map(v=>v+5),decks:ground.decks.map((v,i)=>i%8>5?v+5:v)}
 const [old,next]=groundsAt(ground,-24,deck+1.62,190,lower,-24,190);near(old,deck,1e-6,'the bridge in one tile');near(next,deck+5,1e-4,'and in the next')
 near(groundsAt(ground,-24,-38,190,lower,-24,190)[1],-35,.6,'the land below it in the next')
}
{
 // Cars drive on the bridges, not in the air and not in the valley.
 const v=view(valley,{x:-24,z:120,traffic:1,people:1,time:20}),cars=v.city.population.filter(a=>a.car&&a.z>100&&abs(a.x+24)<8)
 show('cars on the bridge',cars.map(a=>[a.z|0,a.lift.toFixed(2)].join(' ')).join(' | '));assert(cars.length>2)
 for(const a of cars)near(a.lift,heightAt(ground,a.x,a.z,Infinity),.1,`a car at ${a.x}, ${a.z}`)
 assert(min(...cars.map(a=>a.lift))<-.8)
 // All their tyres stand on it, as deep in its surface as in that of a street.
 const rubber=200+substanceId('rubber'),tyres=solids(v.dynamic,[22],({q})=>q[10]===rubber&&q[11]&3&&q[4]>.2&&abs(q[0]+24)<8&&q[2]>106)
 const off=tyres.map(({q})=>q[1]-q[4]-heightAt(ground,q[0],q[2],Infinity)-.04);show('tyres on it',tyres.length,min(...off),max(...off))
 assert(tyres.length>15&&off.every(y=>abs(y)<.02),`tyres at ${off.map(y=>y.toFixed(2))}`)
 // Whoever is aboard sits as in a street that is level, also those who sit far from the
 // middle. Its springs are at rest here: tests/sway.mjs looks at those.
 let parts=0,far=0
 for(const car of cars.filter(a=>abs(a.climb)>.03))for(const name of [null,'city-bus','box-truck']){
   const own=(more,row=name&&vehicles[vehicleId(name)])=>Object.create(car,{dive:{value:0},heel:{value:0},...more,...(row&&{kind:{value:row.id},row:{value:row},crew:{value:null,writable:true}})})
   const a=own({}),level=own({lift:{value:0,writable:true},climb:{value:0,writable:true}}),frames=[a,level].map(b=>actorPose(v.s,b,0))
   near(abs(frames[0].basis[2][1]),abs(sin(a.climb)),.01,'how steep a car stands');assert(frames[1].basis[2][1]===0)
   actorPose(v.s,a,1001)
   for(const {k,c} of a.crew)for(let j=1000*(k+1)+1;j<1000*(k+1)+13;j++){
     far=max(far,abs(c.v))
     const [p,q]=[a,level].map((b,i)=>{const {origin,basis}=actorPose(v.s,b,j),f=frames[i],into=w=>f.basis.map(e=>e[0]*w[0]+e[1]*w[1]+e[2]*w[2]);return [...into(origin.map((w,k)=>w-f.origin[k])),...into(basis[1])]})
     for(let k=0;k<3;k++)near(p[k],q[k],.002,`part ${j} of the crew in a ${a.row.name}`)
     assert(p[3]*q[3]+p[4]*q[4]+p[5]*q[5]>.995,`part ${j} of the crew in a ${a.row.name} does not lean with it`);parts++
   }
 }
 show('parts of the crews',parts,far);assert(parts>250&&far>3)
 // All three have a body, and piers down to the land.
 for(const [name,x0,x1,least] of [['road',-30,-18,20],['rail',-104,-96,15],['foot',56,74,14]]){
   const own=solids(v.tree,[1,3,7],q=>q.low[0]>x0&&q.high[0]<x1&&q.low[2]>105&&q.high[2]<298),piers=own.filter(q=>q.high[1]-q.low[1]>12)
   show(name,own.length,'solids, piers',piers.map(q=>[(q.low[2]+q.high[2])/2|0,q.low[1].toFixed(1),q.high[1].toFixed(1)].join(' ')).join(' | '))
   assert(own.length>least&&piers.length>1,`the ${name} bridge has ${own.length} solids and ${piers.length} piers`)
   const stands=piers.map(q=>(q.low[2]+q.high[2])/2).sort((a,b)=>a-b)
   assert(stands.slice(1).every((z,i)=>z-stands[i]>23),`piers of the ${name} bridge stand at ${stands}`)
   for(const q of piers){const x=(q.low[0]+q.high[0])/2,z=(q.low[2]+q.high[2])/2;assert(q.low[1]<landAt(g,x,z)-.4&&q.high[1]>heightAt(ground,x,z,Infinity)-2.6&&q.high[1]<heightAt(ground,x,z,Infinity)+.1,`a pier of the ${name} bridge at ${z} goes from ${q.low[1]} to ${q.high[1]}`)}
 }
 // Nothing of a railway stays behind at the height of the street.
 const above=solids(v.tree,[7],q=>q.low[0]>-104&&q.high[0]<-96&&q.low[2]<290&&q.high[2]>150&&q.low[1]>heightAt(ground,-100,(q.low[2]+q.high[2])/2,Infinity)+.6)
 assert(above.length===0&&heightAt(ground,-100,200,Infinity)<-2,`${above.length} solids fly above the railway`)
 // Seen along the valley there is a deck between two banks, and the sky above it.
 const deck=view(valley,{x:20,z:200,above:heightAt(ground,-24,200,Infinity)-.3,yaw:-Math.PI/2,down:0,focal:50}).pick(48,32);show('the deck from the side',deck)
 assert(deck.type===7&&abs(deck.at[0]+20)<6&&abs(deck.at[1]-heightAt(ground,-24,200,Infinity))<1.5)
 if(process.env.SHOW)view(valley,{x:-140,z:120,above:20,yaw:.8,down:15},480,320).film(8)
}
{
 // Who walks over the footbridge has its deck under their feet.
 let steps=0
 for(let time=30;time<400&&steps<6;time+=23){
   const v=view(valley,{x:64,z:170,people:1.5,time}),deck=(x,z)=>heightAt(ground,x,z,Infinity)
   for(const a of v.city.population)if(!a.car&&!a.spot&&!a.route.pet&&a.z>112&&a.z<290&&deck(a.x,a.z)>landAt(g,a.x,a.z)+3){
     // Animals of the valley are in the same packet.
     const y=deck(a.x,a.z),own=solids(actors(v.s,3840,false,v.city).build([a]),[14,15,22,24,25],q=>hypot(q.q[0]-a.x,q.q[2]-a.z)<1&&q.low[1]>y-1&&q.high[1]<y+2.4)
     assert(own.length>9,`nobody stands on the bridge at ${a.x}, ${a.z}`);near(min(...own.map(q=>q.low[1])),y,.05,`the feet at ${a.x}, ${a.z}`);steps++
   }
 }
 show('people on the bridges',steps);assert(steps>5)
}
{
 // A bin on the footbridge stands on its deck, one beside it in the valley.
 const v=view(valley,{x:64,z:160,above:0,yaw:.5}),foot=x=>min(...solids(v.tree,[1,7,22],({q,low,high})=>hypot(q[0]-x,q[2]-170)<1&&high[1]-low[1]<1.3&&high[0]-low[0]<1).map(q=>q.low[1]))
 show('two bins stand at',foot(70),foot(45))
 near(foot(70),heightAt(ground,70,170,Infinity),.12,'the bin on the bridge');near(foot(45),landAt(g,45,170),.12,'the bin below it')
 // So does whoever sits on a bench there.
 attach('benches',{...g,things:{...g.things,bench:[[70,150],[45,150]]}})
 const {city}=view({...valley,name:'benches'},{x:64,z:140,people:1.5}),seat=x=>city.spots.filter(q=>q.kind==='bench'&&hypot(q.x-x,q.z-150)<1.5)
 show('they sit at',...[70,45].map(x=>seat(x).map(q=>q.floor.toFixed(2)).join()))
 for(const [x,y] of [[70,heightAt(ground,70,150,Infinity)],[45,landAt(g,45,150)]]){assert(seat(x).length>1,'nobody can sit at '+x);for(const q of seat(x)){near(q.floor,y,.12,'their feet at '+x);assert(q.y-q.floor>.4)}}
}
{
 // The valley is deeper than the country around it, where the planet's sphere lies. That
 // is no reason to fill it with water.
 const v=view(valley,{x:20,z:200,above:200,down:90,hour:12,focal:100},24,24)
 assert(v.params[1156]>5&&v.params[1156]<20&&v.params[1157]===0)
 assert(v.plumb(20,200,200).at[1]<-v.params[1156]-20)
 const c=mean(v.film(24),Array.from({length:576},(_,i)=>i));show('the ground of the valley',c)
 assert(c[0]>.15&&c[2]<1.4*c[0],`the valley has the colour of water: ${c}`)
 for(const [x,z] of [[120,200],[120,270],[120,275]])near(v.plumb(x,z,200).at[1],landAt(g,x,z),1,`the ground at ${x}, ${z}`)
}
