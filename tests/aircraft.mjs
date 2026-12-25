// What a visitor flies does what its handbook says, as measured in flight and never read
// from its row: stall, cruise, glide, climb and rolls of the aeroplane, the polar of the
// glider, the lift of the balloons. One thumb flies each of them for ten minutes over
// hills, and nothing gets below the ground, trembles, or gains energy from nowhere.
import assert from 'node:assert/strict'
import {air,craft,newFlight,fly,advanceFlight,lands,thermal} from '../dist/aircraft.js'
const {abs,min,max,sin,cos,tan,hypot,sign,PI}=Math,step=1/120,knot=.514444,foot=.3048,G=9.80665
const says=[]
function near(what,got,published,part=.1){
 assert(abs(got/published-1)<=part,`${what}: ${got.toFixed(3)}, published ${published}`)
 return got
}
// Flies on for so many seconds or until `ends` says so, and tells how long it was.
function goes(s,input,seconds,ends,around={},c=craft[s.name],dt=step){
 const n=Math.round(seconds/dt)
 for(let i=0;i<n;i++){fly(s,c,input,around,dt);if(ends&&ends(s))return(i+1)*dt}
 return seconds
}
const chance=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const hills=(x,z)=>60*sin(x/310)*cos(z/270)+12*sin(x/41+1)*sin(z/53)+60
const grounded=s=>s.onGround

// 1. The air. U.S. Standard Atmosphere, 1976: pressure and kelvin at the feet of its
// layers, which lie at geopotential heights, and densities at heights as one measures them.
for(const [h,p,t] of [[0,101325,288.15],[11,22632.1,216.65],[20,5474.89,216.65],[32,868.019,228.65],[47,110.906,270.65],[71,3.95642,214.65]]){
 const a=air(h*1e3*6356766/(6356766-h*1e3))
 near('pascal at '+h+' km',a.pressure,p,.01);near('kelvin at '+h+' km',a.temperature,t,.01)
}
for(const [h,d] of [[0,1.225],[5,.7364],[10,.4135],[20,.08891],[30,.01841],[40,.003996],[50,.001027],[70,.00008283]])near('density at '+h+' km',air(h*1e3).density,d,.01)
near('sound',air(0).sound,340.29,.01)
assert(air(120e3).density<air(86e3).density/100&&air(120e3).density>0,'above 86 km it thins out')

// 2. The aeroplane against the Cessna 172S Information Manual, 2550 lb.
{
 const c=craft.plane,s=newFlight('plane'),up={lift:1}
 let t=goes(s,up,60,s=>!s.onGround)
 const run=near('take-off roll',s.z,960*foot,.2)
 t=goes(s,up,120,s=>s.y>150)
 const y=s.y;goes(s,up,20)
 const climb=near('climb at sea level, ft/min',(s.y-y)/20*60/foot,730,.2)
 goes(s,{},25)
 let low=1e9,high=-1e9
 goes(s,{},300,s=>{low=min(low,s.y);high=max(high,s.y);return abs(s.roll)>.01})
 assert(high-low<30&&abs(s.roll)<.01,`hands off for five minutes: ${low} to ${high} m, roll ${s.roll}`)
 goes(s,{lift:-1},600,grounded)
 const touch=s.touch,x=s.x,z=s.z;t=goes(s,{},60,s=>lands(s,c))
 assert(t<60&&touch<2,`it ends at rest: ${t} s after a touch of ${touch} m/s`)
 const roll=near('landing roll',hypot(s.x-x,s.z-z),575*foot,.2)

 const level=(y,seconds=240)=>{const s=newFlight('plane',{y});s.auto=false;s.power=1;goes(s,{},seconds);return s}
 const fast=near('most at sea level, kt',level(60).airspeed/knot,126),cruise=near('cruise at 8500 ft, kt',level(8500*foot).airspeed/knot,124)
 const g=newFlight('plane',{y:3000});g.auto=false;g.power=0
 goes(g,{},60);const a=g.y,b=g.z;goes(g,{},60)
 // Figure 3-1: 18 nautical miles from 12000 ft at 68 KIAS.
 const glide=near('glide',(g.z-b)/(a-g.y),18*1852/(12000*foot));near('its speed, kt',g.eas/knot,68)
 // Pulled slower and slower with the throttle shut, until the wing lets go.
 let warned=0;goes(g,{lift:1},120,s=>{if(s.warn&&!warned)warned=s.eas/knot;return s.stalled})
 assert(g.stalled&&g.vy<0,'a wing that is pulled too far lets go')
 const stall=near('stall, KCAS',g.eas/knot,53)
 assert(warned>stall+3&&warned<stall+12,`the horn sounds at ${warned} kt`)
 const from=g.y;goes(g,{},20,s=>!s.stalled&&s.vy>-4.5)
 assert(!g.stalled&&from-g.y<120,`it recovers by itself within ${from-g.y} m`)
 // Figure 5-6 at 8000 ft and the -1 C of a standard day.
 const h=newFlight('plane',{y:2300});goes(h,up,200,s=>s.y>2438);const y1=h.y;goes(h,up,20)
 near('climb at 8000 ft, ft/min',(h.y-y1)/20*60/foot,407,.2)
 // A turn: right is right, and its pace follows from the bank.
 const q=newFlight('plane',{y:500});goes(q,{turn:.7},12);const yaw=q.yaw;goes(q,{turn:.7},2)
 near('rate of turn',(q.yaw-yaw)/2,G*tan(q.roll)/q.airspeed,.02);near('load',q.load,1/cos(q.roll),.02)
 assert(q.roll>.3&&q.x>0&&abs(q.y-500)<5,'to the right, without losing height')
 says.push(`aeroplane: rolls ${run.toFixed(0)} m, climbs ${climb.toFixed(0)} ft/min, ${cruise.toFixed(0)} to ${fast.toFixed(0)} kt, glides ${glide.toFixed(1)}:1, stalls at ${stall.toFixed(1)} kt, lands on ${roll.toFixed(0)} m`)
}

// 3. The glider: ASK 21, 34:1 at 90 km/h, .64 m/s at 67 km/h, from a winch.
const polar=(name,v,y=200,change={})=>{
 const s=newFlight(name,{y,speed:v}),c={...craft[name],glide:v,climbs:v,lands:v,...change}
 goes(s,{},25,null,{},c);const a=s.y,z=s.z;goes(s,{},25,null,{},c)
 return{sink:(a-s.y)/25,ratio:(s.z-z)/(a-s.y)}
}
{
 let sink=9,ratio=0
 for(let v=18;v<32;v+=1){const p=polar('glider',v);sink=min(sink,p.sink);ratio=max(ratio,p.ratio)}
 near('best glide of the glider',ratio,34);near('its lowest sink',sink,.64);near('its glide at 90 km/h',polar('glider',25).ratio,34)
 const s=newFlight('glider'),c=craft.glider
 goes(s,{lift:1},120,s=>s.time>5&&!s.hung);const top=s.y
 assert(top>250&&top<550,`the winch lets go at ${top} m`)
 goes(s,{lift:-1},900,grounded);goes(s,{},40)
 assert(lands(s,c)&&s.touch<2,'the glider stands')
 says.push(`glider ${ratio.toFixed(1)}:1 and ${sink.toFixed(2)} m/s`)
}

// 4. The gull: 13.4 m/s on its way (Pennycuick 2013), least sink just below .5 m/s
// (Shepard 2016). It flaps to climb and glides to come down.
{
 const c=craft.gull,s=newFlight('gull',{y:50})
 let sink=9,ratio=0
 for(let v=6.8;v<12;v+=.4){const p=polar('gull',v,200,{engine:'none'});sink=min(sink,p.sink);ratio=max(ratio,p.ratio)}
 near('lowest sink of the gull',sink,.5)
 assert(ratio>10&&ratio<19,`between what lists say and theory: ${ratio}`)
 goes(s,{},20);const z=s.z;let low=99,high=0;goes(s,{},300,s=>{low=min(low,s.y);high=max(high,s.y)})
 const cruise=near('gull on its way',(s.z-z)/300,13.4)
 assert(high-low<5,`it keeps its height: ${low} to ${high}`)
 let still=0;goes(s,{lift:1},10);assert(s.beat===1&&s.climb>1,'it flaps and climbs')
 goes(s,{lift:-1},1);goes(s,{lift:-1},5,s=>{still=max(still,s.beat)});assert(still===0&&s.climb<-.4,'it glides down')
 goes(s,{lift:-1},400,grounded);goes(s,{},5);assert(lands(s,c),'the gull stands')
 goes(s,{lift:1},10);assert(s.y>8,'and leaves again from where it stands')
 says.push(`gull ${ratio.toFixed(1)}:1, ${cruise.toFixed(1)} m/s`)
}

// 5. The drone: 21 m/s, 8 up and 6 down, 35 degrees (DJI). It stays where it is let go.
{
 const c=craft.drone,s=newFlight('drone'),wind=[8,0,3]
 goes(s,{lift:1},8);const up=near('drone up',s.vy,8)
 goes(s,{},6);const {x,y,z}=s
 let far=0;goes(s,{},300,s=>{far=max(far,hypot(s.x-x,s.y-y,s.z-z))},{wind,rough:.5})
 assert(far<1.5,`it hovers in wind and strays ${far} m`)
 assert(s.roll<0,'and leans against the wind')
 goes(s,{power:1},.4);assert(s.pitch<-.1,'nose down to get going')
 goes(s,{power:1},15);const fast=near('drone, m/s',s.airspeed,21);near('its lean',-s.pitch,35*PI/180)
 goes(s,{power:-1},.8);assert(s.pitch>0,'nose up to stop')
 goes(s,{},4);goes(s,{lift:-1},3);near('drone down',-s.vy,6)
 goes(s,{lift:-1},90,grounded);goes(s,{},2);assert(lands(s,c)&&s.touch<1,'the drone stands')
 says.push(`drone ${fast.toFixed(1)} m/s, up ${up.toFixed(1)}`)
}

// 6. The balloon. Air of 99 C weighs .9486 kg a cubic metre (table in Wikipedia, Hot air
// balloon) and that of a standard day 1.225: 2800 m3 of it carry 774 kg. So one that weighs
// as much has to hang in the air at 99 C.
{
 const c=craft.balloon,s=newFlight('balloon',{y:300}),around={wind:[3,0,-1]}
 const some={...c,volume:2800,mass:774},b=newFlight('balloon',{y:20});let warm=0
 goes(b,{},300,null,{},some);goes(b,{},300,s=>{warm+=s.heat*step/300},{},some)
 const heat=near('kelvin above the air that carry 774 kg',warm-288.15,84)
 goes(s,{},120,null,around)
 let low=1e9,high=-1e9;goes(s,{},300,s=>{low=min(low,s.y);high=max(high,s.y)},around)
 assert(high-low<30,`it keeps its height: ${low} to ${high}`)
 near('it goes with the wind',s.vx,3);near('it goes with the wind',s.vz,-1)
 const y=s.y;goes(s,{lift:1},2);assert(s.y-y<1,'a flame takes its time')
 goes(s,{lift:1},60);const climb=s.vy
 assert(climb>2&&climb<=5.08&&s.heat<=c.hottest,`it climbs ${climb} m/s and stays below 1000 ft/min and 120 C`)
 goes(s,{lift:-1},900,grounded,around);goes(s,{},60,null,around)
 assert(lands(s,c)&&s.touch<2.5,'the basket stands')
 says.push(`balloon ${heat.toFixed(0)} K, ${climb.toFixed(1)} m/s`)
}

// 7. To the edge of space: 38969 m, 305 m a minute on the way (Red Bull Stratos).
{
 const c=craft.stratos,s=newFlight('stratos')
 let t=goes(s,{},4*3600,s=>s.y>30000,{},c,.1)
 const mean=near('metres a minute up to 30 km',30000/t*60,305)
 let top=0;goes(s,{},3600,s=>{top=max(top,s.y)},{},c,.1)
 near('where it floats',top,38969);near('and stays',s.y,top,.05)
 goes(s,{lift:-1},4*3600,grounded,{},c,.1);goes(s,{},60)
 assert(lands(s,c)&&s.touch<5,`it comes back: ${s.touch} m/s`)
 says.push(`stratos ${mean.toFixed(0)} m a minute to ${(top/1e3).toFixed(1)} km`)
}

// 8. Updraughts after Allen 2006: the mean of one is strongest, .45 of 4.08 m/s, at a
// quarter of 2819 m, and none is left at nine tenths. Who circles in one gets up.
{
 const middle=(sun,y)=>{let w=0,x=0,z=0;for(let a=0;a<945;a+=9)for(let b=0;b<945;b+=9){const v=thermal(a,y,b,0,sun);if(v>w){w=v;x=a;z=b}}return[w,x,z]}
 const [peak,x,z]=middle(1,705),of=y=>{let sum=0,n=0;for(let a=-165;a<=165;a+=10)for(let b=-165;b<=165;b+=10)if(hypot(a,b)<165){sum+=thermal(x+a,y,z+b);n++}return sum/n}
 // Its strength is by chance .7 to 1.3 of the usual one.
 assert(of(705)>.7*.45*4.08&&of(705)<1.3*1.25*.45*4.08&&peak>1.5*of(705),`its mean is ${of(705)}, its middle ${peak}`)
 assert(of(705)>of(300)&&of(705)>of(1500)&&thermal(x,2600,z)<.1&&thermal(x,2900,z)===0&&thermal(x,705,z,0,0)===0&&thermal(x,705,z)===peak)
 near('a quarter of the sun, 2.56 m/s',middle(.25,352)[0]/peak,2.56/4.08,.2)
 for(const [name,r] of [['glider',80],['gull',14]]){
  const wind=[0,0,0],around={wind},s=newFlight(name,{x:x-r,y:500,z}),input={turn:.8}
  let beats=0
  for(let i=0;i<300/step;i++){
   wind[1]=thermal(s.x,s.y,s.z)
   // The pilot of this test looks where the middle is and how fast it comes closer.
   const a=s.x-x,b=s.z-z,d=hypot(a,b)||1
   input.turn=min(1,max(0,.75+(d-r)/r+2*(a*s.vx+b*s.vz)/(d*s.airspeed)))
   fly(s,craft[name],input,around,step);beats+=s.beat
  }
  says.push(`${name} in an updraught +${(s.y-500).toFixed(0)} m`)
  assert(s.y>700&&beats===0,`${name} from 500 m to ${s.y} m, flaps ${beats}`)
 }
}

// 9. Ten minutes of one thumb over hills, and of every other lever, in wind and gusts.
// Twice the same: the same to the last bit, also in frames of a twentieth of a second.
let touches=0
function wild(name,seed,every,y,frames){
 const c=craft[name],r=chance(seed),s=newFlight(name,{x:200*seed,y:y&&y+hills(200*seed,0),z:0,ground:hills(200*seed,0)})
 const wind=[0,0,0],around={wind,ground:hills,rough:r()},v=()=>r()<.3?0:r()<.5?sign(r()-.5):2*r()-1
 const input={turn:0,lift:0,power:0,yaw:0,brake:0,flaps:undefined},n=600*20
 for(let i=0;i<n;i++){
  if(i%30===0){
   input.turn=v();input.lift=v();wind[0]=8*r()-4;wind[1]=r()<.3?3*r()-1:0;wind[2]=8*r()-4
   if(every){input.power=v();input.yaw=v();input.brake=r()<.3?r():0;input.flaps=r()<.5?r():undefined}
  }
  if(frames)advanceFlight(s,c,input,around,1/20)
  else for(let k=0;k<6;k++)fly(s,c,input,around,step)
  const speed=hypot(s.vx,s.vy,s.vz)
  if(!(s.y>=hills(s.x,s.z)-1e-9&&speed<90))assert.fail(`${name} ${seed}: ${s.y-hills(s.x,s.z)} m above the ground at ${speed} m/s`)
  touches+=s.jolt>.5
 }
 for(const key in s)if(typeof s[key]==='number')assert(Number.isFinite(s[key]),`${name} ${seed}: ${key} is ${s[key]}`)
 return JSON.stringify(s)
}
for(const name in craft)for(const [seed,every,y] of [[1,false,0],[2,false,300],[3,true,60],[4,true,500]]){
 const a=wild(name,seed,every,y,false);if(seed===3)assert.equal(wild(name,seed,every,y,true),a,name+' differs')
}

// 10. Standing still stays standing still, also in wind and haste, and no wing gets
// energy from nowhere, with the longest steps neither.
for(const name in craft){
 const c=craft[name],s=newFlight(name,{x:5,z:7,yaw:1}),wind=[4,0,2]
 if(name!=='stratos'){goes(s,{},60,null,{wind,rough:.5});assert(s.x===5&&s.y===0&&s.z===7&&s.yaw===1&&lands(s,c),name+' creeps: '+[s.x,s.y,s.z,s.yaw])}
 // In haste a flight ends where it would without.
 const ways=[1,16].map(haste=>{const s=newFlight(name,{y:900}),n=60*96/haste;for(let i=0;i<n;i++)advanceFlight(s,c,{turn:.3,lift:i<n/4?.5:0,haste},{},1/60);return s})
 near(name+' in haste',ways[1].y,ways[0].y,.02);near(name+' in haste',ways[1].time,96,.01)
}
// Without its engine, for one that has landed may open its throttle and take off again.
for(const name of ['glider','plane','gull'])for(const dt of [step,craft[name].longest]){
 const c={...craft[name],engine:'none'},r=chance(5),s=newFlight(name,{y:900}),input={turn:0,lift:0}
 s.auto=false;s.power=0
 // Within half a millimetre of height, which is what the steps of a landing are worth.
 let last=1e9
 for(let i=0;i*dt<300;i++){
  if(i%200===0){input.turn=2*r()-1;input.lift=2*r()-1}
  fly(s,c,input,{ground:hills},dt)
  const energy=G*s.y+(s.vx**2+s.vy**2+s.vz**2)/2
  assert(energy<last+.005,`${name}: ${energy-last} J/kg out of nothing after ${i*dt} s`);last=energy
 }
}

// 11. What a step costs. The machine may be busy, so the time of this process alone
// counts, and the quickest of some runs. Some systems count it in ticks of 16 ms, so they
// are long ones.
let cost=0
for(const name in craft){
 let best=1e9;const s=newFlight(name,{y:400}),input={turn:.3},around={ground:()=>0}
 for(let k=0;k<4;k++){const t=process.cpuUsage().user;for(let i=0;i<30000;i++)fly(s,craft[name],input,around,step);best=min(best,(process.cpuUsage().user-t)/30000)}
 cost=max(cost,best)
}
assert(cost<5,`a step takes ${cost} microseconds`)
{let n=0;const s=newFlight('drone',{y:9});advanceFlight(s,craft.drone,{haste:1e6},{ground:()=>{n++;return 0}},1);assert(n<=2*24+1,n+' looks at the ground in a frame')}
console.log(`aircraft: ${says.join('; ')}; ${touches} frames of bumps, never below the ground, ${cost.toFixed(1)} microseconds a step`)
