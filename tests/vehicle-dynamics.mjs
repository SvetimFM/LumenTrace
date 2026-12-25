// What a visitor drives does what the road tests of it say: how long it takes to 100 km/h,
// how far it rolls until it stands, how small a circle it draws. None of these numbers is
// in dist/vehicle-dynamics.js as a result, they come out of power, mass, grip and drag.
import assert from 'node:assert/strict'
import {specs,specOf,surfaces,surfaceOf,newBody,step,advance,stoppingDistance,bump} from '../dist/vehicle-dynamics.js'
import {vehicles} from '../dist/vehicles.js'
const {abs,max,min,hypot,sin,cos,atan,atan2,PI}=Math,dt=1/120,KMH=1/3.6,DEG=PI/180
const {dry,wet,snow}=surfaces
const press=o=>({pedal:0,brake:0,steer:0,handbrake:0,...o})
const said=[],all=Object.entries(specs)
let worst=0
// A result beside the published one, or beside the range of several.
function near(what,got,from,to=from,share=.1){
 const off=got<from?1-got/from:got>to?got/to-1:0
 assert(off<=share,`${what}: ${got.toFixed(2)}, published ${from}${to>from?' to '+to:''}, ${(off*100).toFixed(0)} % off`)
 worst=max(worst,off);said.push(`${what} ${got.toFixed(1)} (${from}${to>from?'-'+to:''})`)
}
const still=b=>b.ahead===0&&b.aside===0&&b.spin===0
function sprint(name,kmh,road=dry){
 const s=specs[name],b=newBody(s),go=press({pedal:1})
 let t=0
 for(;b.ahead<kmh*KMH;t+=dt){step(b,s,go,road,dt);assert(t<120,`${name} never gets to ${kmh} km/h`)}
 return t
}
function fastest(name,pedal=1){
 const s=specs[name],b=newBody(s),go=press({pedal})
 for(let i=0;i<400*120;i++)step(b,s,go,dry,dt)
 return b.ahead/KMH
}
function brake(s,speed,road){
 const b=newBody(s,{speed}),stop=press({brake:1})
 for(let i=0;!still(b);i++){step(b,s,stop,road,dt);assert(i<120*200,'it never stands')}
 return b.travel
}
// The circles that a point of the vehicle draws at walking pace.
function circle(s,across,ahead){
 const b=newBody(s,{speed:1}),x=[Infinity,-Infinity]
 for(let i=0;i<120*60;i++){
   step(b,s,press({steer:1,pedal:b.ahead<1?.2:0}),dry,dt)
   const X=b.x+ahead*sin(b.angle)+across*cos(b.angle)
   if(i>120*15){x[0]=min(x[0],X);x[1]=max(x[1],X)}
 }
 return x[1]-x[0]
}

// 1. Road tests. Sources stand beside the rows of dist/vehicle-dynamics.js.
near('city-car 0-100',sprint('city-car',100),12.9)
near('small-car 0-100',sprint('small-car',100),11.8)
near('hatchback 0-100',sprint('hatchback',100),8.5)
near('saloon 0-100',sprint('saloon',100),11)
near('cab 0-100',sprint('cab',100),8.3)
near('crossover 0-100',sprint('crossover',100),8.1)
near('london-cab 0-100',sprint('london-cab',100),13.2)
near('scooter 0-100',sprint('scooter',100),17.2)
near('motorcycle 0-100',sprint('motorcycle',100),4.85,6)
near('city-car top',fastest('city-car'),160,163)
near('small-car top',fastest('small-car'),187)
near('hatchback top',fastest('hatchback'),224)
for(const name of ['saloon','cab','crossover'])near(name+' top',fastest(name),180)
near('london-cab top',fastest('london-cab'),128.7)
near('scooter top',fastest('scooter'),98,111)
near('motorcycle top',fastest('motorcycle'),176,180)
near('small-car 100-0',brake(specs['small-car'],100*KMH,dry),34)
near('hatchback 100-0',brake(specs.hatchback,100*KMH,dry),32.85,34.73)
near('saloon 100-0',brake(specs.saloon,100*KMH,dry),35.2)
near('van 80-0',brake(specs.van,80*KMH,dry),28)
near('refuse-truck 80-0',brake(specs['refuse-truck'],80*KMH,dry),36.2)
near('motorcycle 80-0',brake(specs.motorcycle,80*KMH,dry),25.3)
// The tyre outside at the front, .1 m of it beyond its middle.
for(const [name,wide] of [['city-car',9.3],['small-car',10.8],['saloon',10.4],['crossover',11],['london-cab',8.45],['van',11.9],['city-bus',21.2]]){
 const s=specs[name]
 near(name+' circle',circle(s,-s.track/2,s.lead+s.a)+.2,wide)
}
// A check from another side: the wheel inside the bend turns by 63 degrees in a London cab.
{
 const s=specs['london-cab'],inside=atan(s.base/(s.base/Math.tan(s.lock)-s.track/2))/DEG
 near('london-cab wheel, degrees',inside,63)
}

// 2. The bicycle. 100 W are 5.5 m/s on a roadster (Wilson, at Wikipedia, Bicycle
// performance), 4.55 m from 25 km/h (DEKRA, the longest of the bicycles that it tried), and
// between its bars and its inner pedal it needs 1.65 m and .85 m (Auckland Transport).
near('bicycle at 100 W, m/s',fastest('bicycle',.4)*KMH,5.5)
near('bicycle 25-0',brake(specs.bicycle,25*KMH,dry),4.55)
near('bicycle circle outside',circle(specs.bicycle,-.28,.55)/2,1.65)
near('bicycle circle inside',circle(specs.bicycle,.09,.55-1.073)/2,.85)

// 3. Rain and snow. 34.4 m from 80 km/h on wet asphalt (adac.de, the best of the summer
// tyres), 27 to 31.7 m from 50 km/h on snow (autobild.de, all season and winter tyres).
near('hatchback wet 80-0',brake(specs.hatchback,80*KMH,wet),34.4)
near('hatchback snow 50-0',brake(specs.hatchback,50*KMH,snow),27,31.7)
{
 const metres=[0,.25,.5,1].map(rain=>brake(specs.saloon,14,surfaceOf({rain})))
 assert(metres.every((m,i)=>!i||m>metres[i-1]),'more rain, longer way')
 assert(brake(specs.saloon,14,surfaceOf({rain:1,snow:.5}))>metres[3],'snow is worse than rain')
 assert.equal(surfaceOf(),dry)
}

// 4. The closed form for an emergency is never shorter than the way, nor much longer.
let least=9,most=0
for(const [name,s] of all)for(const [k,road] of Object.entries(surfaces))for(const v of [2,3,5,8,12,16,22,30,40]){
 if(v>s.limit*1.02||name==='bicycle'&&v>16)continue
 const real=brake(s,v,road),told=stoppingDistance(s,v,road),q=told/real
 assert(q>=1&&q<=1.15,`${name} from ${v} m/s on ${k}: ${real.toFixed(2)} m, told ${told.toFixed(2)}`)
 least=min(least,q);most=max(most,q)
}

// 5. On a dry road at town speed nobody spins, whatever the thumb does: full to one side,
// from side to side, and with the brake or the pedal down as well. It is the axle behind that
// tells: in a narrow bend the middle goes sideways without any slip.
const slipping=(b,s)=>abs(atan2(b.aside-s.b*b.spin,max(.1,abs(b.ahead))))/DEG
let widest=0,pull=0
for(const [name,s] of all)for(const turn of [()=>1,t=>t%2<1?1:-1,t=>t%.7<.35?1:-1])for(const [pedal,brake] of [[.3,0],[1,0],[0,1]]){
 const b=newBody(s,{speed:min(50*KMH,name==='bicycle'?7:99)})
 for(let t=0;t<8;t+=dt){
   step(b,s,press({steer:turn(t),pedal,brake}),dry,dt)
   if(b.ahead>3){widest=max(widest,slipping(b,s));pull=max(pull,abs(b.ay))}
   if(!(slipping(b,s)<12||b.ahead<3))assert.fail(`${name} slips by ${slipping(b,s).toFixed(1)} degrees at ${t.toFixed(1)} s`)
   assert(abs(b.lean)<s.lean+.02,name+' leans '+b.lean)
 }
}
// Whoever brakes in a bend shares one grip between both: never more than the tyre has, and
// less to the side than without the brake.
{
 const s=specs.saloon,side=brake=>{
   const b=newBody(s,{speed:20});let far=0
   for(let i=0;i<120*4;i++){
     step(b,s,press({steer:1,brake:i>90?brake:0}),snow,dt)
     const felt=hypot(b.ax,b.ay),has=1.02*snow.peak*s.grip*9.81+.35
     assert(felt<has,`a tyre that holds with the air and what it rolls against ${has.toFixed(2)} gives ${felt.toFixed(2)}`)
     if(i===180)far=b.ay
   }
   return far
 }
 const free=side(0),braked=side(1)
 assert(braked<.85*free&&braked>.2*free,`to the side ${braked.toFixed(2)} with the brake, ${free.toFixed(2)} without`)
}
// With the handbrake on snow it does slide, and comes to rest.
function skid(road,hand){
 const s=specs.saloon,b=newBody(s,{speed:50*KMH})
 let far=0,marks=0
 for(let t=0;t<30;t+=dt){
   step(b,s,press({steer:t<2.5?1:0,handbrake:hand&&t<2.5?1:0,brake:t>4?1:0}),road,dt)
   if(hypot(b.ahead,b.aside)>3){far=max(far,abs(atan2(b.aside,b.ahead))/DEG);marks=max(marks,b.slip)}
 }
 assert(still(b),'it stands in the end')
 return {far,marks}
}
const slide=skid(snow,true),calm=skid(snow,false)
assert(slide.far>25&&slide.marks>.5,`with the handbrake on snow it slides by ${slide.far.toFixed(0)} degrees`)
assert(calm.far<12,`without it by ${calm.far.toFixed(0)}`)

// 6. The frame: a positive steer turns right, the body leans out, a rider leans in, first
// the bars go the other way, and reverse is behind the driver.
{
 const s=specs.saloon,b=newBody(s,{speed:10})
 for(let i=0;i<120;i++)step(b,s,press({steer:1}),dry,dt)
 assert(b.angle>.2&&b.x>.5&&b.ay>1&&b.roll<0&&b.spin>0&&b.steer>0,'to the right')
 const nose=newBody(s,{speed:20});let dip=0
 for(let i=0;i<60;i++){step(nose,s,press({brake:1}),dry,dt);dip=min(dip,nose.pitch)}
 assert(dip<-.01&&dip>-.08,'the nose goes down: '+dip)
 const r=specs.bicycle,c=newBody(r,{speed:6});let counter=0
 for(let i=0;i<240;i++){step(c,r,press({steer:1,pedal:.4}),dry,dt);if(i<60)counter=min(counter,c.steer)}
 assert(counter<0&&counter>-4*DEG,'countersteer '+counter/DEG)
 assert(c.lean>.1&&c.angle>.5&&abs(Math.tan(c.lean)*9.81-c.ay)<.35,`lean ${c.lean} for ${c.ay}`)
 const back=newBody(s,{speed:5})
 for(let i=0;i<120*8;i++)step(back,s,press({pedal:-1}),dry,dt)
 assert(back.ahead<-5&&back.ahead>-8&&back.gear===-1,'reverse '+back.ahead)
 for(let i=0;i<120*8;i++)step(back,s,press({pedal:1}),dry,dt)
 assert(back.ahead>10&&back.gear>0,'and ahead again')
}

// 7. Whatever stands goes on standing, on a hill as well, with the wheels turned or not. On
// a hill of snow that is too steep it does not.
for(const [name,s] of all)for(const ground of [undefined,{climb:.12,bank:0},{climb:-.12,bank:.05}])for(const steer of [0,1]){
 const b=newBody(s,{x:3,z:4,angle:1})
 for(let i=0;i<120*60;i++)step(b,s,press({steer}),dry,dt,ground)
 assert(still(b)&&b.x===3&&b.z===4&&b.angle===1&&b.travel===0,`${name} creeps`)
}
{
 const s=specs.saloon,b=newBody(s)
 for(let i=0;i<1200;i++)step(b,s,press({brake:1}),snow,dt,{climb:.4,bank:0})
 assert(b.ahead<-1,'on ice it slides down')
 const up=newBody(s)
 for(let i=0;i<1200;i++)step(up,s,press({pedal:.5}),dry,dt,{climb:.1,bank:0})
 assert(up.ahead>3,'it climbs')
}

// 8. Ten minutes of anything at all for each of them. Nothing is lost, and energy only comes
// from the engine: a step never adds more than its power does.
const chance=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const energy=(b,s)=>.5*s.mass*(b.ahead**2+b.aside**2+s.gyration*b.spin**2)
function wild(name,s,seed,watch){
 const some=chance(seed),b=newBody(s),i=press(),roads=Object.values(surfaces)
 let road=dry,left=0
 for(let k=0;k<600*20;k++){
   if(left--<=0){
     left=some()*60|0
     i.pedal=some()<.3?0:some()*2-(some()<.2?1:0);i.pedal=max(-1,min(1,i.pedal))
     i.brake=some()<.25?some():0;i.steer=some()<.4?0:some()<.5?some()*2-1:some()<.5?1:-1
     i.handbrake=some()<.08?1:0;if(some()<.2)road=roads[some()*roads.length|0]
   }
   if(watch)for(let n=0;n<6;n++){
     const before=energy(b,s);step(b,s,i,road,dt)
     const burst=s.reserve?2:1,room=s.power*burst*dt+1e-6
     const more=energy(b,s)-before
     if(!(more<=room))assert.fail(`${name}: ${more.toFixed(1)} J out of nowhere, its power gives ${room.toFixed(1)}`)
   }else advance(b,s,i,road,.05)
   for(const n in b)if(!Number.isFinite(b[n]))assert.fail(name+' '+n+' is '+b[n])
   assert(abs(b.ahead)<max(1.05*min(s.limit,65),1),name+' is too fast: '+b.ahead)
   if(!(abs(b.spin)<6&&abs(b.roll)<.2&&abs(b.pitch)<.15&&b.slip>=0&&b.slip<=1&&b.revs>=0&&b.revs<=1))assert.fail(name+' '+JSON.stringify(b))
   if(some()<.004)bump(b,...(a=>[sin(a),cos(a)])(some()*7),.05,b.x+some()-.5,b.z+some()-.5)
 }
 return b
}
for(const [name,s] of all)if(name!=='police-car')wild(name,s,7,true)
// In frames of 1/20 s, and the same twice to the last bit: gears, a belt, two wheels, a rider.
for(const name of ['hatchback','saloon','motorcycle','bicycle'])assert.deepEqual(wild(name,specs[name],11),wild(name,specs[name],11),name+': the same twice')
// Coasting on the level only ever loses speed, a skid too.
for(const road of Object.values(surfaces))for(const [name,s] of all){
 const b=Object.assign(newBody(s,{speed:12}),{aside:s.lean?0:5,spin:s.lean?0:2})
 let e=energy(b,s)
 for(let k=0;k<120*20;k++){step(b,s,press({steer:sin(k/50)}),road,dt);const now=energy(b,s);if(!(now<=e*(1+1e-12)+1e-9))assert.fail(name+' gains while it coasts');e=now}
}

// 9. Frames of any length. Two short ones are one long one, and a very long one lets time go.
{
 const s=specs.saloon,go=press({pedal:1,steer:.3}),a=newBody(s),b=newBody(s),c=newBody(s,{speed:10})
 advance(a,s,go,dry,.1);advance(b,s,go,dry,.05);advance(b,s,go,dry,.05)
 for(const k in a)assert(abs(a[k]-b[k])<1e-9,k)
 advance(c,s,press(),dry,9);assert(c.travel<2.1&&c.travel>1.8,'24 steps at most')
 let calls=0;advance(newBody(s),s,go,dry,.05,()=>{calls++;return {climb:0,bank:0}});assert.equal(calls,6)
}

// 10. A wall. Straight on the speed is gone but for a tenth, along it most is left, hit at
// a corner the body turns, and no wall gives energy.
{
 const s=specs.saloon,b=newBody(s,{speed:10})
 bump(b,0,-1,.2);assert(abs(b.ahead+1)<1e-9&&abs(b.z+.2)<1e-9,'back by a tenth')
 const g=newBody(s,{angle:80*DEG,speed:10});bump(g,0,-1,0)
 const x=g.ahead*sin(g.angle)+g.aside*cos(g.angle),z=g.ahead*cos(g.angle)-g.aside*sin(g.angle)
 assert(x>8.5&&x<sin(80*DEG)*10&&z<0,'along the wall '+x)
 // The right corner at the front is stopped, so that the left one goes on: to the right.
 const c=newBody(s,{speed:10});bump(c,0,-1,0,.8,2.3);assert(c.spin>.3&&c.ahead>0,'it turns '+c.spin)
 const some=chance(3)
 for(let k=0;k<20000;k++){
   const b=Object.assign(newBody(s,{angle:some()*7,speed:some()*40-20}),{aside:some()*10-5,spin:some()*6-3}),e=energy(b,s),a=some()*7
   bump(b,sin(a),cos(a),.1,some()*4-2,some()*4-2)
   assert(energy(b,s)<=e+1e-6,'a wall gives nothing')
 }
}

// 11. Every row that has wheels on the road gets something plausible.
let rows=0
for(const row of vehicles)if(row){
 const s=specOf(row),road=['car','truck','bus','cycle'].includes(row.plan)
 assert.equal(!!s,road,row.name);if(!s)continue
 rows++;assert.equal(specOf(row),s)
 for(const k of ['mass','lock','lead','gyration','stop','tip','power','cda'])assert(s[k]>0||k==='lead'&&Number.isFinite(s[k]),row.name+' '+k+' '+s[k])
 const b=newBody(s);for(let i=0;i<120*30;i++)step(b,s,press({pedal:1}),dry,dt)
 assert(b.ahead>3&&b.ahead<70,`${row.name} does ${b.ahead} m/s`)
 const m=brake(s,8,dry);assert(m<8&&m>2.5,`${row.name} brakes in ${m} m`)
 assert(abs(s.base-row.base)<.7,row.name)
}

// 12. What a step costs, the best of some rounds since other work shares the machine.
let cost=Infinity
{
 const s=specs.hatchback,b=newBody(s),i=press({pedal:.6,steer:.4})
 for(let round=0;round<12;round++){
   const from=performance.now();for(let k=0;k<2e4;k++)step(b,s,i,dry,dt)
   cost=min(cost,(performance.now()-from)/20)
 }
 assert(cost<5,`a step takes ${cost.toFixed(2)} microseconds`)
}
if(process.env.SAY)console.log(said.join('\n'))
console.log(`vehicle-dynamics: ${said.length} published figures met within ${(worst*100).toFixed(1)} %, saloon ${sprint('saloon',100).toFixed(1)} s to 100 km/h and ${brake(specs.saloon,100*KMH,dry).toFixed(1)} m back, told ways ${least.toFixed(2)} to ${most.toFixed(2)} of the real ones, ${widest.toFixed(1)} degrees of slip at most, ${rows} rows, ${cost.toFixed(2)} microseconds a step`)
