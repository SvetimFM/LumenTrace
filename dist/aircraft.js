// What a visitor flies, from a hover over the street to the edge of space: an aeroplane,
// a glider, a drone, a balloon, a gull, and a balloon to the stratosphere.
//
// Beneath is a point with a mass on which real forces act: weight, the lift and drag of a
// wing at its angle to the air, a propeller that pulls less the faster it flies, buoyancy
// of air or helium. On top sits a pilot who takes orders from one thumb. The pilot moves
// only what a real one moves: the angle of the wing, the bank, the throttle, a flame, a
// valve. So nothing here can climb without power, turn without a bank or float down.
//
// The frame is that of the town: metres, seconds, radians, y up. At yaw 0 the nose points
// along +z, a growing yaw turns right. Pitch is positive with the nose up, roll with the
// right wing down. y is where the wheels, the feet or the basket would touch.
const {abs,min,max,sin,cos,tan,asin,acos,atan2,sqrt,cbrt,exp,hypot,floor,ceil,sign,PI}=Math
const G=9.80665,R=287.05287,sea=1.225,knot=.514444,foot=.3048
const clamp=(v,a,b)=>v<a?a:v>b?b:v
const wrap=a=>a-2*PI*floor((a+PI)/(2*PI))
// Moves a value towards another at most so far.
const toward=(v,goal,most)=>v+clamp(goal-v,-most,most)
const flat=()=>0

// The International Standard Atmosphere: U.S. Standard Atmosphere, 1976, which is the same
// up to 32 km. Rows: height of the foot of a layer in geopotential metres, kelvin there,
// kelvin per metre, pascal there.
const layers=[[0,288.15,-.0065,101325],[11000,216.65,0,22632.1],[20000,216.65,.001,5474.89],[32000,228.65,.0028,868.019],[47000,270.65,0,110.906],[51000,270.65,-.0028,66.9389],[71000,214.65,-.002,3.95642]]
const round=6356766,top=86000
// Above 86 km it only has to thin out: one scale height of the last layer is enough.
export function air(height,out={}){
 const z=clamp(height,-2000,top),h=round*z/(round+z)
 let i=layers.length-1
 while(i&&h<layers[i][0])i--
 const row=layers[i],base=row[0],warm=row[1],lapse=row[2],press=row[3],t=warm+lapse*(h-base)
 let p=lapse?press*(warm/t)**(G/(R*lapse)):press*exp(-G*(h-base)/(R*t))
 if(height>top)p*=exp(-(height-top)/5600)
 out.temperature=t;out.pressure=p;out.density=p/(R*t);out.sound=sqrt(1.4*R*t)
 return out
}
const A={density:sea,temperature:288.15,pressure:101325,sound:340.3}

// The wings of a row are said by what was measured in flight, and `wing` turns that into
// coefficients: a best glide at a speed gives the drag, a stall speed the most lift.
// tests/aircraft.mjs flies them and compares what comes out.
const wing=r=>{
 const w=r.mass*G,q=v=>.5*sea*v*v*r.area,best=w/q(r.bestAt)
 r.most=w/q(r.stall)
 r.still??=best/(2*r.best)
 r.bent=1/(2*r.best*best)
 if(r.slow)r.more=w/q(r.slow)-r.most
 return r
}
// Every figure without a source beside it is an assumption, and `assumed` names those that
// matter. Speeds are equivalent ones, as the pilot reads them.
export const craft={
 // Cessna 172S, Information Manual 172SIMUS (July 1998), at 2550 lb: stall 53 KCAS with the
 // flaps up (48 KIAS on its gauge) and 48 KCAS down, 730 ft/min and 74 KIAS at sea level,
 // 124 kt at 8500 ft with 75 %, 126 kt at sea level, ceiling 14000 ft, rolls of 960 and
 // 575 ft, glide of figure 3-1 at 68 KIAS: 18 NM from 12000 ft, 9.1:1, windmilling. 180 hp
 // at 2700 rpm, propeller 76 in, wing loading 14.7 lb/sq ft: 174 sq ft. Type certificate
 // 3A12: 163 KIAS never to be passed.
 // Assumed: 11.6:1 for the airframe alone (what 126 kt with 180 hp and a propeller of 80 %
 // leave of drag; the 9.1 has to come out with the propeller that brakes), how the
 // propeller's thrust and torque fall with speed, friction of the wheels.
 plane:wing({name:'plane',kind:'wings',engine:'propeller',mass:2550*.45359237,area:174*foot*foot,
  stall:53*knot,slow:48*knot,best:11.6,bestAt:75*knot,lifts:4.7,
  watts:134226,turns:45,disc:76*.0254,climbs:75*knot,cruise:114*knot,glide:69*knot,lands:63*knot,never:140*knot,rotates:54*knot,
  bank:.75,rolls:.8,quick:1.1,most_g:2.4,up:6,down:6,roll:.03,grip:.26,wheel:1.65,sits:.07,flapDrag:.035,brakeDrag:0,longest:1/30,
  // Span 36 ft 1 in, length 27 ft 2 in, height 8 ft 11 in (figure 1-1). Eye: assumed.
  size:{span:11,length:8.28,height:2.72},eye:[-.28,1.72,1.45]}),
 // Schleicher ASK 21, Jane's 1988-89: 17 m, 17.95 m2, empty 360 kg, 34:1 at 90 km/h, sink
 // .64 m/s at 67 km/h, stall 65 km/h, never above 280 km/h, winch up to 150 km/h. Those
 // figures of the sink are for one on board (Waikerie Gliding Club): 470 kg here.
 // Assumed: what its brakes add (CS-22.75 asks for no better than 7:1 with them).
 glider:wing({name:'glider',kind:'wings',engine:'winch',mass:470,area:17.95,
  stall:65/3.6,best:34,bestAt:25,lifts:5.6,
  climbs:21,cruise:25,glide:25,lands:25,never:200/3.6,rotates:20,
  bank:.8,rolls:.55,quick:1.1,most_g:2.6,up:3,down:4,roll:.02,grip:.3,wheel:6,sits:.05,flapDrag:0,brakeDrag:.06,longest:1/30,
  size:{span:17,length:8.35,height:1.55},eye:[0,1.05,2.3]}),
 // Herring gull. Mass, span, area and 13.4 m/s of a flapping one: Pennycuick, Åkesson and
 // Hedenström 2013, J R Soc Interface 10:20130419, table 1. Least sink just below .5 m/s:
 // Shepard et al. 2016, Phil Trans R Soc B 371:20150394, from Pennycuick's program Flight.
 // Best glide: nobody seems to have measured one of a living gull. Lists say 10:1, a
 // jackdaw in a wind tunnel has 12.6, theory gives gulls up to 19; the sink above asks
 // for about 14. Assumed too: the slowest speed, 3 beats a second, and what its muscles
 // give, as they are 17 % of the bird and 80 to 150 W/kg are usual.
 gull:wing({name:'gull',kind:'wings',engine:'muscle',mass:.705,area:.2,
  stall:6.1,best:14.2,bestAt:8.05,lifts:4.9,
  watts:18,beats:3.05,climbs:9.5,cruise:13,glide:12.8,lands:7.8,never:22,rotates:0,
  bank:.95,rolls:2.6,quick:2.4,most_g:2.6,up:2,down:3.5,roll:.7,grip:.8,wheel:.1,sits:.1,flapDrag:0,brakeDrag:.12,longest:1/60,
  size:{span:1.35,length:.6,height:.4},eye:[0,.33,.25]}),
 // DJI Mavic 3 Classic, specifications: 895 g, up 8 and down 6 m/s, 21 m/s at sea level
 // without wind, not above 6000 m, 347.5 x 283 x 107.7 mm. The same body as Mavic 3 Pro:
 // tilts up to 35 degrees, stands 12 m/s of wind.
 // Assumed: drag area (its front with the arms, about .03 m2, times .75), and that the
 // rotors can carry 2.2 times its weight.
 drone:{name:'drone',kind:'rotors',mass:.895,drags:.0227,side:.05,pulls:2.2,tilt:35*PI/180,fast:24,up:8,down:6,turns:1.6,ceiling:6000,longest:1/30,
  size:{span:.3475,length:.283,height:.1077},eye:[0,.06,.13]},
 // Cameron Z-105: 105000 cu ft, envelope 249 lb, 2100 lb at most, 64 ft high and 61 ft wide
 // (maker's table TS15), never above 120 C (Hot Air Balloon Flight Manual, 2.8), and not
 // above 5 m/s for the next bigger ones (2.10). Here with four on board, 860 kg without
 // the air. Assumed: a burner of 3 MW, a skin of 1200 m2 that loses 6.8 W per m2 and K,
 // which burns some 100 l of propane an hour, and drag .45 of its disc.
 balloon:{name:'balloon',kind:'hot',mass:860,volume:105000*foot**3,hottest:393.15,flame:3e6,loses:1200*6.8,vent:.035,drags:.45*PI*(61*foot/2)**2,
  up:4,down:3,grip:.6,longest:1/10,
  size:{span:61*foot,length:61*foot,height:64*foot+4},eye:[.35,1.75,.3]},
 // Red Bull Stratos, 14 October 2012: 29.47 million cu ft and 1350 kg of payload (StratoCat),
 // film 1682 kg, about 305 m a minute, up to 427, levels off at 36.6 km (the team's sheet on
 // the balloon), 38969 m reached (FAI record). Here 1050 kg and 300 kg of ballast.
 // Assumed: 12 % more lift than weight at the start, as is usual, and drag .8 of its disc,
 // as half the film hangs down slack; 9 W per m2 and K through the film,
 // less in thin air, as whatever is carried by moving air, and .4 by radiation.
 stratos:{name:'stratos',kind:'gas',mass:1682+1050,ballast:300,volume:29.47e6*foot**3,free:.12,drags:.8,skin:9,shine:.4,up:7,down:4.5,valve:4,pours:6,grip:.6,longest:1/5,
  size:{span:129.3,length:129.3,height:211.8},eye:[0,1.9,.6]}
}

export function newFlight(name,{x=0,y,z=0,yaw=0,speed=0,ground=0}={}){
 const c=craft[name]
 y??=ground
 const onGround=y-ground<.05
 // Nobody hangs in the air on wings.
 if(!onGround&&c.kind==='wings'&&speed<c.stall)speed=c.cruise
 air(y,A)
 const s={name,x,y,z,yaw,pitch:0,roll:0,vx:speed*sin(yaw),vy:0,vz:speed*cos(yaw),airspeed:speed,eas:speed*sqrt(A.density/sea),
  power:0,onGround,stalled:false,warn:false,load:1,climb:0,revs:0,flap:0,jolt:0,touch:0,time:0,
  // What the pilot remembers: the height to hold, whether the throttle is left to them,
  // for how long the visitor has pulled without power, and the last order up or down.
  auto:true,hold:y,held:false,pull:0,last:0,floor:-1e9,look:0,
  alpha:.05,slip:0,swing:0,flaps:0,brakes:0,push:0,beat:0,flapping:false,hung:false,tx:0,tz:0,
  burning:false,heat:0,gas:0,ballast:0,under:NaN,atX:x,atZ:z,nod:0,lean:0}
 if(c.kind==='wings'){
  s.power=onGround||c.engine!=='propeller'?0:.7
  s.revs=c.engine==='propeller'?(onGround?700:2350):0
  s.pitch=onGround?0:.03
 }
 if(c.kind==='hot')s.heat=onGround?A.temperature+(balanced(c,A)-A.temperature)*.93:balanced(c,A)
 if(c.kind==='gas'){
  s.ballast=c.ballast;s.heat=A.temperature
  const he=heliumOf(A)
  s.gas=(c.mass+s.ballast)*(1+c.free)*he/(A.density-he)
  // Higher up some of it has left already: not more than fits.
  s.gas=min(s.gas,c.volume*he)
 }
 return s
}
// How hot the air inside must be to carry the balloon.
const balanced=(c,a)=>a.temperature/max(.2,1-c.mass/(a.density*c.volume))
const heliumOf=a=>a.density*4.0026/28.9644

export const lands=(s,c)=>s.onGround&&hypot(s.vx,s.vy,s.vz)<.05

// Gusts: a few waves that never repeat together, longer and stronger ones first. They
// follow from the time and the place, so the same flight meets the same ones.
const gust=(s,k,l)=>{
 const t=s.time,a=s.x+s.z*.7
 return 1.1*sin(t*.41*k+a*.009+l)+.8*sin(t*1.13*k-a*.021+2*l)+.45*sin(t*2.9*k+a*.05+3*l)
}
// The air around it, seen from whoever flies.
const W=[0,0,0]
function windAt(s,o,h){
 const {wind,rough=0}=o
 W[0]=wind?wind[0]:0;W[1]=wind?wind[1]:0;W[2]=wind?wind[2]:0
 if(rough){
  W[0]+=rough*gust(s,1,1);W[2]+=rough*gust(s,.93,4)
  // Near the ground air cannot go up or down.
  W[1]+=rough*.7*gust(s,1.21,7)*clamp(h/30,0,1)
 }
}

// The ground below was looked up at the end of the last step already.
const below=(s,o)=>s.under===s.under&&s.x===s.atX&&s.z===s.atZ?s.under:(o.ground||flat)(s.x,s.z)
// Nothing goes below the ground, what hits it is felt, and what rolls or slides on it is
// held by friction. `ahead` is the friction along the nose, `side` across it.
function contact(s,o,dt,ahead,side,still){
 const ground=o.ground||flat,g=ground(s.x,s.z),was=s.onGround
 const x=s.atX,z=s.atZ
 s.under=g;s.atX=s.x;s.atZ=s.z
 s.jolt*=exp(-dt*4);if(s.jolt<.01)s.jolt=0
 if(s.y>g+(was?.04:0)){s.onGround=false;return g}
 const e=.4,nx=-(ground(s.x+e,s.z)-ground(s.x-e,s.z))/(2*e),nz=-(ground(s.x,s.z+e)-ground(s.x,s.z-e))/(2*e)
 // A wall is not a slope: what stands steeper than 60 degrees stops like one of them.
 const steep=min(1,1.7/(hypot(nx,nz)||1)),n=1/hypot(nx*steep,1,nz*steep),a=nx*steep*n,b=nz*steep*n
 const into=s.vx*a+s.vy*n+s.vz*b
 if(into>.05&&s.y>=g){s.onGround=false;return g}
 if(s.y<g||into<=0)s.y=g
 let press=0
 if(into<0){
  if(into<-.35){if(!was)s.touch=-into;s.jolt=max(s.jolt,-into)}
  // Legs and tyres give back a little of a hard one.
  const back=into<-2.5?1.15:1
  s.vx-=back*into*a;s.vy-=back*into*n;s.vz-=back*into*b
  press=min(-into,3*G*dt)
 }
 s.onGround=true
 const fx=sin(s.yaw),fz=cos(s.yaw),f=s.vx*fx+s.vz*fz,l=s.vx*fz-s.vz*fx
 const f1=toward(f,0,ahead*press),l1=toward(l,0,side*press)
 s.vx+=(f1-f)*fx+(l1-l)*fz;s.vz+=(f1-f)*fz-(l1-l)*fx
 s.vy=-(s.vx*a+s.vz*b)/n+max(0,s.vx*a+s.vy*n+s.vz*b)*n
 // What friction holds has not moved in this step either, or it would creep.
 if(still&&f1===0&&l1===0){
  s.vx=s.vy=s.vz=0
  if(was&&hypot(s.x-x,s.z-z)<.05){s.x=s.atX=x;s.z=s.atZ=z;s.y=s.under=ground(x,z)}
 }
 return g
}
const settle=(s,c,dt,x,y,z,vx,vy,vz)=>{
 s.x=x+(vx+s.vx)*dt/2;s.y=y+(vy+s.vy)*dt/2;s.z=z+(vz+s.vz)*dt/2
}

// Lift of a wing at an angle to the air, counted from where it has none. It grows in a
// straight line, rounds off, and falls by a third when the air lets go.
const soft=.09
const crest=(c,f)=>(c.most+(c.more||0)*f)/c.lifts+soft/2
const liftAt=(c,most,turn,a)=>a<-turn?-.6*most:a<turn-soft?c.lifts*a:a<turn?most-c.lifts*(turn-a)**2/(2*soft):most*(1-min(.36,(a-turn)*3))

function wings(s,c,input,o,dt){
 const {turn=0,lift=0,power=0,brake=0,yaw:rudder=0}=input,ground=o.ground||flat
 const g=below(s,o),h=max(0,s.y-g)
 air(s.y,A)
 windAt(s,o,h)
 const thin=sqrt(sea/A.density),propeller=c.engine==='propeller',muscle=c.engine==='muscle'
 const ax=s.vx-W[0],ay=s.vy-W[1],az=s.vz-W[2],across=hypot(ax,az),V=hypot(across,ay),eas=V/thin
 if(across<.5)s.slip=0
 const way=across<.5?s.yaw:atan2(ax,az),path=V<.3?0:atan2(ay,across)
 if(across>=.5)s.slip=wrap(s.yaw-way)
 const q=.5*A.density*V*V*c.area,w=c.mass*G

 // 1. The pilot. What is asked for: height, a climb or a descent.
 // Who lets go just above the ground on the way down wants to land.
 const up=lift>.05,lets=abs(lift)<=.05&&s.last<0&&h<5&&!s.onGround&&!(muscle&&s.flapping),downwards=lift<-.05||lets,sinking=lets?.25:max(0,-lift)
 if(power&&!muscle)s.auto=false
 if(up||downwards){s.held=false;s.last=up?1:-1}
 else if(!s.held){s.held=true;s.hold=s.y+clamp(s.vy*1.2,-15,15)}
 // Who has just climbed away from the ground and lets go does not fly into the next hill.
 if(--s.look<0){
  s.look=15
  const d=V>1?6:0,here=ground(s.x+s.vx*d/2,s.z+s.vz*d/2),there=ground(s.x+s.vx*d,s.z+s.vz*d)
  s.floor=max(here,there)+(muscle?6:25)
 }
 const goal=s.last>0?max(s.hold,s.floor):s.hold
 // Flaps and brakes. Left alone they come by themselves where one lands or starts.
 const slowly=downwards&&h<(propeller?250:120)||s.onGround
 const flapsGoal=input.flaps??(!s.auto&&propeller?0:s.onGround?(up||s.power>.5?.33:s.flaps):slowly?1:h<20?s.flaps:0)
 s.flaps=toward(s.flaps,clamp(flapsGoal,0,1),dt*.25)
 const brakeGoal=max(brake,propeller||s.onGround?0:muscle?(downwards&&h<8?.7:0):downwards&&h<250?.6*sinking:0)
 s.brakes=toward(s.brakes,brakeGoal,dt*2)
 const load0=sqrt(w/(.5*sea*c.area*(c.most+(c.more||0)*s.flaps))),lean=max(.35,cos(s.roll)),stallAt=load0/sqrt(lean)
 // Who is about to turn flies faster first, as a wing in a bank stalls sooner.
 const safe=1.12*max(stallAt,s.onGround?0:load0/sqrt(cos(clamp(turn,-1,1)*c.bank)))

 // The throttle: the visitor's, or the pilot's own, who keeps a speed with it.
 let thrust=0,effort=0,pulling=false
 if(propeller){
  if(!s.auto)s.power=clamp(s.power+power*dt*.5,0,1)
  else if(s.onGround)s.power=toward(s.power,up?1:0,dt*.7)
  else{
   const want=up?1.2*c.climbs:downwards&&h<250?c.lands+(c.cruise-c.lands)*max(0,h-70)/180:c.cruise
   const ask=downwards&&h<9?0:up&&eas<c.climbs*1.1?1:clamp((downwards?.1:.8)+(want-eas)*.09-s.push*.3,0,1)
   s.power=toward(s.power,ask,dt*.4)
  }
  pulling=lift>.9&&s.power<.35
  thrust=propel(s,c,V,dt)
 }else if(muscle){
  // Flaps to climb and to stay up, glides when it goes down or the air carries it.
  if(up)s.flapping=true
  else if(downwards||s.onGround)s.flapping=false
  else if(s.y<goal-.6||eas<stallAt*1.15)s.flapping=true
  else if(s.y>goal+.9)s.flapping=false
  if(s.flapping&&!up&&W[1]>.8&&s.y>goal-3)s.flapping=false
  if(!s.flapping&&!up&&!downwards&&s.y>s.hold+3)s.hold=s.y-3
  effort=s.flapping?up?.65+.35*lift:.8:0
  s.power=effort
  s.beat=toward(s.beat,s.flapping?1:0,dt*5)
  s.flap=(s.flap+dt*2*PI*c.beats*(.25+.75*s.beat)*(s.beat>0?1:0))%(2*PI)
  if(!s.beat&&s.flap)s.flap=0
  // Watts are force times speed. When it hardly moves, wings can still only push so much.
  thrust=s.beat*effort*c.watts/max(V,3.5)
 }else{
  if(s.onGround&&up&&!s.hung&&c.engine==='winch'){s.hung=true;s.tx=s.x+950*sin(s.yaw);s.tz=s.z+950*cos(s.yaw)}
  pulling=lift>.9&&!s.hung
 }

 // Speeds that the pilot does not leave. Who pulls on without power gets their stall:
 // the speed falls by half a metre a second each second, as when one is flown for a
 // handbook, until the wing lets go.
 s.pull=pulling&&!s.onGround?s.pull+dt:0
 const low=h<12&&!up,manage=muscle?!s.flapping:!propeller
 let least=up||!propeller?c.climbs:c.glide
 if(slowly)least=min(least,c.lands)
 if(low)least=min(least,stallAt*(1.02+.02*h))
 least=max(least,low?0:safe)
 if(s.pull>1)least=min(least,max(0,c.climbs-(s.pull-1)*.5))
 // The slope of the way that costs just as much speed as it should.
 const most=c.never,sinks=s.push/G
 let steepest=clamp(sinks-.5*(least-eas)*thin/G,-.45,.6),flattest=clamp(sinks-.4*(most-eas)*thin/G,-.6,.35)
 let slope
 if(s.hung){steepest=.72;slope=eas>24?.72:.25}
 else if(manage&&!low){
  // Without power there is nothing but a speed to choose.
  const want=up?least:downwards?h<120?c.lands:c.glide+(most*.85-c.glide)*sinking:(W[1]>.4||abs(s.roll)>.3)&&!propeller?min(c.climbs,c.glide):c.glide
  slope=sinks-.4*(max(want,safe)-eas)*thin/G
  if(s.pull>1)slope=steepest
  if(downwards&&h<120)slope=min(slope,-.05)
 }else{
  // `rise` is metres a second above the ground.
  const rise=up?(muscle?c.up:c.up+4)*lift:downwards?-c.down*sinking*clamp(.3+h/90,0,1)*(h<250?clamp(1.6-eas/c.lands/1.6,.3,1):1):clamp((goal+(muscle?1.4:0)-s.y)*(muscle?.35:.3),-c.down,c.up)
  slope=(rise-(o.wind?o.wind[1]:0))/max(V,1)
 }
 // Above the ground every way down is rounded off, the harder the thumb the less.
 if(!up&&!s.hung){
  const sink=.35+.75*sinking+h*(muscle?.7:.28)
  if(-s.vy>sink||slope*V<-sink)slope=max(slope,(-sink-W[1])/max(V,1))
 }
 slope=clamp(slope,min(flattest,steepest),steepest)
 const bend=clamp((asin(clamp(slope,-.95,.95))-path)*c.quick,-.6,.6)

 // The bank, never more than the wing can carry at this speed.
 const carries=eas>stallAt?acos(clamp((1.08*load0/eas)**2,.5,1)):0
 const bank=s.onGround||s.stalled?0:clamp(turn,-1,1)*min(c.bank,carries,h<8?.12+h*.08:9)
 const asked=clamp((bank-s.roll)*3,-c.rolls,c.rolls)
 s.swing+=(asked-s.swing)*min(1,dt*7)

 // 2. The angle of the wing. It takes a moment to get there.
 const wide=c.most+(c.more||0)*s.flaps,turnover=crest(c,s.flaps)
 const beatSpeed=muscle?s.beat*.35*c.size.span*c.beats*3:0,qw=q+.5*A.density*beatSpeed*beatSpeed*c.area
 let needs=clamp((cos(path)+V*bend/G)/lean,-.2,c.most_g)*w
 // The rope of the winch pulls down as well as ahead.
 let rx=0,ry=0,rz=0
 if(s.hung){
  const dx=s.tx-s.x,dz=s.tz-s.z,dy=g-s.y,d=hypot(dx,dy,dz)||1
  if(!up||h>60&&-dy>2.4*hypot(dx,dz)||hypot(dx,dz)<60||dx*sin(s.yaw)+dz*cos(s.yaw)<0){s.hung=false;s.hold=s.y}
  else{
   const pull=w*clamp((30-eas)*.25,0,.85)
   rx=pull*dx/d;ry=pull*dy/d;rz=pull*dz/d
   needs=min(needs+max(0,-ry)*cos(path)+max(0,(rx*sin(way)+rz*cos(way))*sin(path)),2.6*w)
  }
 }
 const reach=s.pull>1?turnover+.07:turnover-soft*.45
 let want=s.onGround&&!(up&&eas>c.rotates)&&!(muscle&&up)?c.sits:qw>1e-3*w?clamp(needs/(qw*c.lifts),-.12,reach):.05
 if(s.stalled)want=turnover*.6
 // Near the top the straight line is no longer true: ask for the rest of it.
 else if(want<reach&&want>turnover-soft)want=min(reach,turnover-sqrt(max(0,2*soft*(turnover-soft/2-want))))
 s.alpha+=clamp((want-s.alpha)*min(1,dt*7),-.5*dt*(muscle?4:1),.35*dt*(muscle?4:1))
 const lose=s.alpha>turnover
 if(!s.onGround&&lose&&!muscle)s.stalled=true
 if(s.onGround||s.stalled&&!lose&&eas>1.12*load0)s.stalled=false
 if(s.stalled)s.pull=0
 // The horn of an aeroplane sounds 5 to 10 knots before (Information Manual, 4: Stalls).
 s.warn=!s.onGround&&!muscle&&(s.stalled||eas<stallAt*1.12)

 // 3. Forces. The air turns the way without changing the speed, so that no energy comes
 // out of the size of a step.
 // Only wind from ahead carries, and a gull that stands has its wings folded.
 const faces=max(0,cos(s.slip)),folded=muscle&&s.onGround&&!s.beat?0:1
 const lifted=folded*faces*faces*qw*liftAt(c,wide,turnover,s.alpha)*(muscle?1+.3*s.beat*cos(s.flap):1),cl=q>0?min(4,abs(lifted)/q):0
 const over=max(0,s.alpha-turnover+soft),close=h<c.size.span?1-.45*(1-h/c.size.span)**2:1
 // At speed a gull draws its wings in: less of them for the air to rub on.
 const folds=muscle?clamp(1.25-eas/48,.8,1):1
 const drags=c.still*folds+s.flaps*c.flapDrag+s.brakes*c.brakeDrag+c.bent*close*min(cl,wide)**2+6*over*over+.3*sin(s.slip)**2
 const drag=q*drags*(folded||.3),cp=cos(path),sp=sin(path),cy=cos(way),sy=sin(way),cr=cos(s.roll),sr=sin(s.roll)
 s.push=(thrust-drag)/c.mass+(rx*cp*sy+ry*sp+rz*cp*cy)/c.mass
 const x=s.x,y=s.y,z=s.z,vx=s.vx,vy=s.vy,vz=s.vz
 const l=lifted*dt/c.mass
 // Half of the weight before and half after the turn, else every step would cost a little.
 let bx=ax,by=ay-G*dt/2,bz=az
 if(V>.3){
  const speed=hypot(bx,by,bz)
  bx+=l*(cr*-sp*sy+sr*cy);by+=l*cr*cp;bz+=l*(cr*-sp*cy-sr*sy)
  const k=speed/hypot(bx,by,bz)*max(0,1-drag*dt/(c.mass*V))
  bx*=k;by*=k;bz*=k
 }
 const p=thrust*dt/c.mass,nose=V>.3&&!s.onGround?path:s.onGround?0:s.pitch,dir=s.onGround?s.yaw:way
 s.vx=bx+W[0]+p*cos(nose)*sin(dir)+rx*dt/c.mass
 s.vy=by+W[1]+p*sin(nose)+(ry/c.mass-G/2)*dt
 s.vz=bz+W[2]+p*cos(nose)*cos(dir)+rz*dt/c.mass
 // A gull starts with a leap from its legs.
 if(muscle&&s.onGround&&up&&s.beat>.6&&across<3){s.vx+=3*sin(s.yaw);s.vz+=3*cos(s.yaw);s.vy+=2.4;s.y+=.05;s.onGround=false;s.hold=s.y+3}
 settle(s,c,dt,x,y,z,vx,vy,vz)

 // 4. The wheels.
 const rolling=s.onGround,park=rolling&&!up&&(s.auto||s.power<.02||brake>0||downwards)
 const holds=park||brake>0?c.grip*(s.auto?1:max(brake,sinking,s.power<.02&&hypot(s.vx,s.vz)<1?1:0)):0
 const at=contact(s,o,dt,c.roll+holds,.8,park)
 s.airspeed=V;s.eas=eas;s.climb=s.vy
 // Parked and shut off, the throttle is left to the pilot again.
 if(!s.auto&&!power&&s.power<.02&&lands(s))s.auto=true
 s.load=s.onGround?1:abs(lifted)/w
 if(!s.onGround){
  s.roll=clamp(s.roll+s.swing*dt+(o.rough||0)*.05*gust(s,1.7,3)*dt,-1.2,1.2)
  // The tail brings the nose into the wind, after a moment.
  const v2=hypot(s.vx-W[0],s.vz-W[2])
  if(v2>.5){
   const to=atan2(s.vx-W[0],s.vz-W[2])
   s.slip=wrap(s.yaw-to)
   s.slip+=(rudder*.17-s.slip)*min(1,dt*2.5)
   s.yaw=to+s.slip
  }
  s.pitch=(V>.3?path:s.pitch)+s.alpha*cos(s.roll)-c.sits
 }else{
  s.roll*=max(0,1-dt*4)
  const v2=s.vx*sin(s.yaw)+s.vz*cos(s.yaw),steer=clamp(turn+rudder,-1,1),e=.6
  s.yaw=wrap(s.yaw+steer*dt*(abs(v2)<1?(s.power>.4?.35:0)+.3*v2:min(.3*v2,3.5/v2)))
  const slopes=(ground(s.x+e*sin(s.yaw),s.z+e*cos(s.yaw))-at)/e
  s.pitch+=(atan2(clamp(slopes,-1.7,1.7),1)+max(0,s.alpha-c.sits)-s.pitch)*min(1,dt*8)
 }
}
// A propeller of fixed pitch on a petrol engine. Thrust and torque fall with how far it
// goes in a turn; the engine gives a torque that thins out with the air (Gagg and Ferrar
// 1934). With the throttle shut the air has to turn it, and that is a brake.
function propel(s,c,V,dt){
 const d=c.disc,n=max(4,s.revs/60),j=min(1.6,V/(n*d)),rho=A.density
 const torque=c.watts/(2*PI*c.turns),thick=max(0,1.132*rho/sea-.132)
 const idle=clamp(.09*(1-(n-11.7)/1.2),-.09,.25)
 const gives=torque*(s.power*thick+(1-s.power)*idle)
 const takes=(.0605-.0275*j*j)*rho*n*n*d*d*d*d*d/(2*PI)
 s.revs=clamp(s.revs+60*(gives-takes)/(2*PI*2)*dt,240,3000)
 return (.0965-.0061*j-.0815*j*j)*rho*n*n*d*d*d*d
}

// Four rotors that only push along their own axis. To go anywhere it has to lean, and
// how far follows from how fast it wants to change its speed.
function rotors(s,c,input,o,dt){
 const {turn=0,lift=0,power=0,yaw:spin=0,side=0}=input
 const g=below(s,o),h=s.y-g
 air(s.y,A)
 windAt(s,o,h)
 const fx=sin(s.yaw),fz=cos(s.yaw),ax=s.vx-W[0],ay=s.vy-W[1],az=s.vz-W[2],V=hypot(ax,ay,az)
 const ahead=s.vx*fx+s.vz*fz,right=s.vx*fz-s.vz*fx,asks=abs(power)>.03||abs(side)>.03
 const on=!s.onGround||lift>.05||asks,k=.5*A.density*V/c.mass
 const dx=-k*c.drags*ax,dy=-k*c.side*ay,dz=-k*c.drags*az
 // It holds its place by satellite and its height by the pressure of the air.
 if(asks||!on||hypot(s.vx,s.vz)>1.2&&!s.hung)s.hung=false
 else if(!s.hung){s.hung=true;s.tx=s.x;s.tz=s.z}
 let toAhead=power*c.fast,toRight=side*c.fast*.8
 if(s.hung){const ex=s.tx-s.x,ez=s.tz-s.z;toAhead=clamp((ex*fx+ez*fz)*.9,-3,3);toRight=clamp((ex*fz-ez*fx)*.9,-3,3)}
 let af=clamp((toAhead-ahead)*1.9,-9,9)-(dx*fx+dz*fz),ar=clamp((toRight-right)*1.9,-9,9)-(dx*fz-dz*fx)
 const flying=on&&!s.onGround
 // A turn at speed needs the lean that carries it round.
 const wish=flying?clamp(turn+spin,-1,1)*c.turns/(1+abs(ahead)*.06):0
 s.swing+=(wish-s.swing)*min(1,dt*6)
 ar+=ahead*s.swing
 const most=G*tan(c.tilt),much=hypot(af,ar)
 if(much>most){af*=most/much;ar*=most/much}
 let rise
 if(abs(lift)>.05){rise=lift>0?lift*c.up:max(lift*c.down,-max(.45,h*1.2));s.held=false;s.last=sign(lift)}
 else{
  if(!s.held){s.held=true;s.hold=max(s.y+s.vy*.35,g+(s.last<0&&h<1.5?0:1.5))}
  if(asks)s.hold=max(s.hold,g+1.5)
  rise=clamp((s.hold-s.y)*2,-c.down,c.up)
 }
 if(s.y>c.ceiling)rise=min(rise,-.5)
 const nod=flying?-atan2(af,G):0,lean=flying?atan2(ar,hypot(af,G)):0
 s.nod+=(clamp((nod-s.pitch)*11,-3.5,3.5)-s.nod)*min(1,dt*22);s.pitch+=s.nod*dt
 s.lean+=(clamp((lean-s.roll)*11,-3.5,3.5)-s.lean)*min(1,dt*22);s.roll+=s.lean*dt
 const cp=cos(s.pitch),sp=sin(s.pitch),cr=cos(s.roll),sr=sin(s.roll)
 const goal=on?clamp((G+(rise-s.vy)*4-dy)/max(.5,cp*cr),.15*G,c.pulls*G*A.density/sea):0
 // Motors need a tenth of a second to come up to speed. `push` is what they give now.
 s.push+=(goal-s.push)*min(1,dt*14)
 if(!on&&s.push<.05)s.push=0
 const x=s.x,y=s.y,z=s.z,vx=s.vx,vy=s.vy,vz=s.vz,p=s.push
 s.vx+=(p*(-sp*fx+sr*cp*fz)+dx)*dt
 s.vy+=(p*cp*cr+dy-G)*dt
 s.vz+=(p*(-sp*fz-sr*cp*fx)+dz)*dt
 settle(s,c,dt,x,y,z,vx,vy,vz)
 s.yaw=wrap(s.yaw+s.swing*dt)
 contact(s,o,dt,.7,.7,!on)
 if(s.onGround&&!on){s.hung=false;s.hold=s.y}
 s.power=clamp(s.push/(c.pulls*G),0,1);s.revs=9000*sqrt(s.power)
 s.airspeed=V;s.eas=V*sqrt(A.density/sea);s.climb=s.vy;s.load=s.onGround?1:p/G
}

// Both balloons go where the air goes. They only feel a wind while they catch up with it.
// They drag along half of the air that they push aside, which makes them sluggish.
function drift(s,c,o,dt,up,mass,area,turn,held){
 const x=s.x,y=s.y,z=s.z,vx=s.vx,vy=s.vy,vz=s.vz
 const ax=vx-W[0],ay=vy-W[1],az=vz-W[2],V=hypot(ax,ay,az),k=.5*A.density*V*area/mass
 // Solved for the end of the step: with the thinnest gas and the largest skin the drag
 // would otherwise throw it back.
 s.vx=W[0]+ax/(1+k*dt);s.vz=W[2]+az/(1+k*dt)
 s.vy=W[1]+(ay+up*dt/mass)/(1+k*dt)
 s.load=1+clamp((s.vy-vy)/dt/G,-1,3)
 if(held&&up<=0&&s.onGround){s.vx=s.vz=0}
 settle(s,c,dt,x,y,z,vx,vy,vz)
 s.swing+=(clamp(turn,-1,1)*.25-s.swing)*min(1,dt*.7)
 if(!s.onGround||abs(s.swing)>1e-4)s.yaw=wrap(s.yaw+s.swing*dt*(s.onGround?0:1))
 const was=s.onGround
 contact(s,o,dt,c.grip,c.grip,up<=0)
 s.airspeed=V;s.eas=V*sqrt(A.density/sea);s.climb=s.vy
 if(s.onGround&&was)s.load=1
 // The basket hangs below and lags behind when the air pulls.
 const fx=sin(s.yaw),fz=cos(s.yaw),px=(s.vx-vx)/dt,pz=(s.vz-vz)/dt,e=min(1,dt*1.5)
 s.pitch+=((s.onGround?0:clamp((px*fx+pz*fz)*.1,-.12,.12))-s.pitch)*e
 s.roll+=((s.onGround?0:clamp(-(px*fz-pz*fx)*.1,-.12,.12))-s.roll)*e
}
function hot(s,c,input,o,dt){
 const {turn=0,lift=0,power=0,brake=0,yaw:spin=0}=input,h=s.y-below(s,o)
 air(s.y,A)
 windAt(s,o,h)
 const t=s.heat,inside=A.pressure/(R*t),asked=clamp(lift+power,-1,1)
 // 1. The pilot knows the temperature at which it will climb as asked, and burns until it
 // is reached. The flame is on or off, as a real one is.
 let rise
 if(abs(asked)>.05){rise=asked>0?asked*c.up:max(asked*c.down,-.5-h*.05);s.held=false;s.last=sign(asked)}
 else{
  // It takes half a minute until a flame shows, so look that far ahead.
  if(!s.held){s.held=true;s.hold=max(s.y+s.vy*7,s.y-h)}
  rise=clamp((s.hold-s.y)*.06,-1.2,1.2)
 }
 const idle=asked<=.05&&(s.onGround||s.last<0&&h<2&&asked>=-.05)
 const holds=.5*A.density*c.drags*rise*abs(rise)+(rise-s.vy)*c.mass*.35
 const need=clamp(A.temperature/max(.2,1-(c.mass+holds/G)/(A.density*c.volume)),A.temperature,c.hottest-1)
 if(idle)s.burning=false
 else if(t<need-.15)s.burning=true
 else if(t>need+.15)s.burning=false
 if(t>c.hottest)s.burning=false
 s.power=toward(s.power,s.burning?1:0,dt*6)
 // The vent at the top: for going down, and to stay down.
 const opens=brake>0?brake:idle?.4:asked<-.05?clamp((t-need-.5)*.4,0,1):clamp((t-need-3)*.2,0,.5)
 s.brakes=toward(s.brakes,opens,dt*2)
 // 2. Heat: from the flame, through the skin, out of the vent, and into the room that the
 // air inside takes when it rises. On the ground the crew keeps it standing.
 s.heat+=dt*((s.power*c.flame-c.loses*(t-A.temperature))/(inside*c.volume*1005)-s.brakes*c.vent*(t-A.temperature)-G/1005*s.vy)
 s.heat=max(s.heat,A.temperature+(idle?(balanced(c,A)-A.temperature)*.9:0))
 const up=((A.density-A.pressure/(R*s.heat))*c.volume-c.mass)*G
 const mass=c.mass+inside*c.volume+.5*A.density*c.volume
 drift(s,c,o,dt,up,mass,c.drags,turn+spin,idle)
}
function gas(s,c,input,o,dt){
 const {turn=0,lift=0,power=0,yaw:spin=0}=input,h=s.y-below(s,o)
 air(s.y,A)
 windAt(s,o,h)
 // Gas that rises grows and cools, 13.6 K for each km, while the air around does not. That
 // takes lift away and is what keeps such a balloon from running off.
 const he=heliumOf(A)*A.temperature/s.heat,asked=clamp(lift+power,-1,1)
 // It is open at the bottom: when it is full, the rest of the helium runs out, and there
 // it floats.
 s.gas=min(s.gas,c.volume*he)
 const volume=s.gas/he,mass0=c.mass+s.ballast+s.gas,wide=PI*cbrt(volume*3/(4*PI))**2*c.drags
 const passes=(c.skin*cbrt(A.density/sea)**2+c.shine)*4*PI*cbrt(volume*3/(4*PI))**2/(max(1,s.gas)*5193)
 s.heat=(s.heat-G*A.density/he/5193*s.vy*dt+A.temperature*passes*dt)/(1+passes*dt)
 // The way up is the helium's. Down goes who opens the valve, up again who drops ballast,
 // and there is only so much of either. The last of it softens the landing.
 let valve=0,pour=0
 if(s.onGround&&asked<=.05)valve=s.last<0?1:0
 else if(asked<-.05){const goal=asked*min(c.down,1.2+h*.005,2.5+h*.0004);valve=clamp((s.vy-goal)*.8,0,1);s.last=-1;pour=clamp((goal-.3-s.vy)*2,0,1)}
 else if(asked>.05){pour=clamp(asked*c.up-s.vy,0,1);s.last=1}
 else if(s.last<0){if(s.vy<-1.2-h*.01&&h<700)pour=.5}
 // At the top the pilot stops the way back down with a little of it.
 else if(s.ballast>.6*c.ballast)pour=clamp((-.15-s.vy)*.2,0,.1)
 s.brakes=toward(s.brakes,valve,dt*2)
 // The valve lets the more out the thinner the gas is, so count it by volume.
 s.gas=max(0,s.gas-s.brakes*c.valve*he*dt*clamp(cbrt(volume)/2,1,60))
 if(pour)s.ballast=max(0,s.ballast-pour*c.pours*dt)
 s.power=s.ballast/c.ballast
 const up=(volume*A.density-mass0)*G
 drift(s,c,o,dt,up,mass0+.5*A.density*volume,wide,turn+spin,asked<=.05)
}

const kinds={wings,rotors,hot,gas}
const still={wind:null,ground:flat,rough:0}
export function fly(state,c,input,around,dt){
 state.time+=dt
 kinds[c.kind](state,c,input,around||still,dt)
 return state
}
// A frame in steps of at most 1/120 s, and never more than 24 of them. In haste time runs
// faster: the steps then grow, as far as this craft stays the same in them, and beyond
// that a frame simply gets less far.
export function advanceFlight(state,c,input,around,seconds){
 const span=clamp(seconds,0,.2)*max(1,input.haste||1)
 if(!(span>0))return state
 const n=min(24,max(1,ceil(span*120-1e-9))),dt=min(span/n,max(1/120,c.longest))
 for(let i=0;i<n;i++)fly(state,c,input,around,dt)
 return state
}

// Where warm air rises: M. J. Allen, Updraft Model for Development of Autonomous Soaring
// Uninhabited Air Vehicles, AIAA 2006-1510 (NASA Dryden), equations 11 to 23 and table 3,
// with a good day of its table 1: air mixed up to 2819 m, 4.08 m/s of convective speed.
// One updraught for as much ground as equation 20 gives each, its place and strength by a
// hash. `ground` is the height of the ground there, `sun` 0..1 how much it warms: the
// speed goes with its third root, the depth with its square root, which meets the mean of
// that table, 1401 m and 2.56 m/s, at a quarter.
const deep=2819,convects=4.08,cell=945
const shapes=[1.5352,2.5826,-.0113,.0008, 1.5265,3.6054,-.0176,.0005, 1.4866,4.8354,-.032,.0001, 1.2042,7.7904,.0848,.0001, .8816,13.972,.3404,.0001, .7067,23.994,.5689,.0002, .6189,42.797,.7157,.0001]
const hash=(i,k,n)=>{
 let v=Math.imul(i,374761393)+Math.imul(k,668265263)+Math.imul(n,1274126177)|0
 v=Math.imul(v^v>>>13,1274126177);v=Math.imul(v^v>>>16,1911520717)
 return((v^v>>>15)>>>0)/4294967296
}
export function thermal(x,y,z,ground=0,sun=1){
 if(!(sun>0))return 0
 sun=min(1,sun)
 const mixed=deep*sqrt(sun),u=(y-ground)/mixed
 if(u<=0||u>=1)return 0
 // Of the four squares around, the nearest updraught counts.
 const i=floor(x/cell),k=floor(z/cell),i1=x/cell-i<.5?i-1:i+1,k1=z/cell-k<.5?k-1:k+1
 let near=1e9,force=1
 for(let n=0;n<4;n++){
  const a=n&1?i1:i,b=n&2?k1:k,d=hypot(x-(a+.25+.5*hash(a,b,1))*cell,z-(b+.25+.5*hash(a,b,2))*cell)
  if(d<near){near=d;force=.7+.6*hash(a,b,3)}
 }
 const mean=cbrt(u)*(1-1.1*u)*convects*cbrt(sun),w=mean*force
 const outer=max(10,.102*cbrt(u)*(1-.25*u)*mixed),part=min(.8,.0011*outer+.14),inner=part*outer,r=near/outer
 const peak=3*w*(outer**3-outer**2*inner)/(outer**3-inner**3)
 const row=4*clamp(floor((part-.14)/.11+.5),0,6)
 const bell=max(0,1/(1+(shapes[row]*abs(r+shapes[row+2]))**shapes[row+1])+shapes[row+3]*r)
 // Higher up some of it comes down again around the edge, and everywhere else the air
 // sinks a little, as much as goes up.
 const down=u>.5&&u<=.9?2.5*(u-.5):0,edge=near>inner&&r<2?min(0,PI/6*sin(PI*r)):0
 const lifts=bell*peak+down*edge*w,taken=PI*outer*outer/(cell*cell)
 const sink=min(0,-taken*mean*(1-down)/(1-taken))
 return near>inner?peak>.01?lifts*(1-sink/peak)+sink:lifts+sink:lifts
}
