// How a vehicle moves that a visitor drives. One track instead of two: each axle is a
// single tyre with a slip angle, and the load that goes from wheel to wheel is told to it
// as a number. Every push of a tyre, a brake or the air is solved for the speed after the
// step, not before it. So a tyre that rolls slowly is a wheel that cannot go sideways, the
// turning circle follows from the wheelbase, and nothing trembles where it stands.
//
// Frame of the town: metres, seconds, radians, angle 0 looks along +z and a growing angle
// turns right. ahead=(sin angle, cos angle), right=(cos angle, -sin angle). What points to
// the right is positive: steer, aside, spin, ay, lean and a roll with the right side down.
// climb and pitch are positive with the nose up, bank with the right side down.
const {abs,min,max,sin,cos,tan,atan,asin,sqrt,sign,ceil,log,PI}=Math
const G=9.81,AIR=1.2,KMH=1/3.6,DEG=PI/180
const clamp=(v,a,b)=>v<a?a:v>b?b:v

// Tyres on a road, after Pacejka: force=peak*sin(C*atan(T*slip)), with the slip in shares
// of the one that gives the most. C follows from what is left of the grip when the tyre
// slides (slide), and the slip of the peak from the stiffness (load per radian).
//   peak   of a tyre with grip 1. Dry .8 to .9 and wet .5 to .7 in the table of
//          hpwizard.com/tire-friction-coefficient.html, wet between .65 and .8 of dry.
//          Packed snow has .3 (engee.com, magic formula) or .2 (the first table).
//          Gravel .6. Cobbles are assumed
//   slide  .75 of .85 dry, .55 of .6 on gravel, .15 of .2 on snow (the same table)
//   stiff  B*C of the magic formula: 19 dry, 10 on snow (x-engineer.org, engee.com)
//   roll   rolling resistance, in shares of the one on asphalt: .015 of .013 on setts, .02
//          of .013 on rolled gravel, a fifth more when wet (the same table). Snow is assumed
function surface(peak,slide,stiff,roll){
 const C=2-2/PI*asin(slide),T=tan(PI/2/C)
 return {peak,slide,stiff,roll,C,T,at:C*T/stiff}
}
export const surfaces={
 dry:surface(1,.86,19,1),
 wet:surface(.65,.82,18,1.2),
 snow:surface(.285,.78,10,2),
 gravel:surface(.6,.9,9,1.55),
 cobbles:surface(.8,.86,15,1.15),
}
// Rain takes most of its grip with the first film of water. Snow lies on top of both.
export function surfaceOf({rain=0,snow=0}={}){
 return tyreSurface({water:sqrt(clamp(rain,0,1)),snow:clamp(snow,0,1)})
}
// Shares of water and snow cover, already resolved by the road model.
export function tyreSurface({water:r,snow:s,grip}){
 const {dry,wet}=surfaces
 if(!r&&!s)return dry
 const mix=k=>{const a=dry[k]+(wet[k]-dry[k])*r;return a+(surfaces.snow[k]-a)*s}
 return surface(grip??mix('peak'),mix('slide'),mix('stiff'),mix('roll'))
}

// Vehicles. What is measured or published stands beside its source, all the rest is
// assumed and typical of its kind.
//   mass     kg with whoever drives (75 kg)
//   base     from axle to axle, front: how far ahead of the middle the front one is
//   track    from wheel to wheel, 0 for what leans
//   circle   the smallest one from kerb to kerb: the angle of the wheels follows from it
//   tall     height of the centre of mass
//   fore     share of the weight on the front axle, drive: share of the power there
//   power    watts at the crank, eff: what of them arrives at the wheels
//   gears    km/h at the most revs in each gear. Without them it is electric, a belt or a hybrid
//   knee     revs from which on it has all its power, below them its torque stays the same
//   gap      seconds without a pull while it changes gear
//   force    newtons that its wheels can push where it has no gears
//   limit    m/s that it does not go beyond, back: the same in reverse
//   cda      drag area in square metres, roll: rolling resistance on asphalt
//   grip     its tyres on a dry road, stiff: how stiff they are beside those of a car
//   brakes   m/s2 that its brakes can do, coast: what the engine holds back without a pedal
//   lean     radians that its rider leans at most
//   sway, dive  radians that the body rolls and pitches for each m/s2
const car={fore:.61,drive:1,eff:.9,knee:.5,gap:.25,back:7,roll:.011,grip:1.2,stiff:1,brakes:13,coast:.35,sway:.0065,dive:.0032,lean:0,idle:.13,reserve:0}
const heavy={...car,fore:.38,drive:0,eff:.85,knee:.55,gap:.5,back:4,roll:.007,grip:.77,stiff:.5,brakes:9,coast:.5,sway:.006,dive:.002}
const cycle={...car,track:0,fore:.48,drive:0,knee:.75,gap:.12,back:1,roll:.015,grip:1.13,brakes:11,coast:.6,sway:0,dive:.004,lean:42*DEG}
function spec(o){
 const s={gears:null,limit:Infinity,force:0,cvt:0,...o},{base:L,track,circle,fore,tall}=s
 // The outer front tyre draws the circle, .1 m beyond its middle. The one wheel of this
 // model runs between the two.
 const inner=sqrt(max(.01,(circle/2-.1)**2-L*L))-track/2
 s.lock=o.lock??atan(L/max(.2,inner))
 s.a=L*(1-fore);s.b=L*fore
 s.lead=(o.front??L/2)-s.a
 s.gyration=o.gyration??(s.lean?.45*s.a*s.b:.95*s.a*s.b+.02*L*L)
 // Nobody turns the wheel so far that it falls over, or brakes so hard that it does.
 s.tip=s.lean?G*tan(s.lean):.6*G*track/2/tall
 s.stop=min(s.brakes,.97*G*s.a/tall)
 s.tops=s.gears?.map(v=>v*KMH)??null
 return s
}
const saloon={...car,mass:1435,base:2.7,front:1.385,track:1.537,circle:10.4,tall:.54,power:90e3,eff:.86,force:4400,limit:180*KMH,cvt:1,cda:.31*2.2}
export const specs={
 // Fiat 500 1.2 8V, 51 kW: 0-100 in 12.9 s, 160 km/h (cars-data.com), 940 kg, a circle of
 // 9.3 m (maker's figure at adac.de). Cd .325 and its gears are assumed.
 'city-car':spec({...car,mass:1010,base:2.3,front:1.05,track:1.41,circle:9.3,tall:.55,fore:.63,power:51e3,knee:.72,gap:.4,gears:[46,84,122,165,205],cda:.325*2.07}),
 // Renault Clio V TCe 100, 74 kW: 0-100 in 11.8 s, 187 km/h, 1178 kg (auto-data.net), a
 // circle of 10.8 m and 34.0 m from 100 km/h (auto-motor-und-sport.de). Cd and gears assumed.
 'small-car':spec({...car,mass:1253,base:2.585,front:1.195,track:1.51,circle:10.8,tall:.54,power:74e3,knee:.78,gap:.5,gears:[45,83,128,180,235],cda:.32*2.2}),
 // Volkswagen Golf 8 1.5 TSI, 110 kW: 0-100 in 8.5 s, 224 km/h, 1265 kg, Cd .275
 // (auto-data.net), 32.85 to 34.73 m from 100 km/h, by tyre. Circle 10.9 m, gears assumed.
 hatchback:spec({...car,mass:1340,base:2.636,front:1.27,track:1.535,circle:10.9,tall:.53,power:110e3,knee:.72,gap:.4,gears:[50,90,138,186,232,280],cda:.275*2.21}),
 // Toyota Corolla saloon 1.8 hybrid, 90 kW: 0-100 in 11.0 s, 180 km/h, from 1310 kg
 // (auto-data.net), Cd .31, tracks of 1530 and 1544 mm and 5.2 m from the middle of its
 // circle to the tyre (Toyota UK, technical specification 2022, hatchback), 35.2 m from
 // 100 km/h (adac.de, estate).
 saloon:spec(saloon),
 'police-car':spec(saloon),
 // Toyota Camry 2.5 hybrid, 160 kW: 0-100 in 8.3 s, 180 km/h, 1595 kg (auto-data.net), a
 // circle of 11.4 m. Cd .28 is assumed.
 cab:spec({...car,mass:1670,base:2.824,front:1.48,track:1.59,circle:11.4,tall:.54,fore:.6,power:160e3,eff:.8,force:6200,limit:180*KMH,cvt:1,cda:.28*2.3}),
 // Toyota RAV4 2.5 hybrid AWD-i, 163 kW: 0-100 in 8.1 s, 180 km/h, 1650 kg, Cd .32, tracks
 // of 1610 and 1640 mm, 5.5 m to the tyre (Toyota UK, technical specification 2024).
 crossover:spec({...car,mass:1765,base:2.69,front:1.38,track:1.625,circle:11,tall:.65,fore:.58,drive:.65,power:163e3,eff:.8,force:6800,limit:180*KMH,cvt:1,cda:.32*2.65,sway:.008}),
 // LEVC TX, electric, 110 kW: 0-100 in 13.2 s (topgear.com), 80 mph, 2230 kg, a circle of
 // 8.45 m with wheels that turn by up to 63 degrees (Wikipedia, levc.com).
 'london-cab':spec({...car,mass:2305,base:2.986,front:1.57,track:1.63,circle:8.45,tall:.66,fore:.5,drive:0,power:110e3,force:6300,limit:80*1.609*KMH,cda:.36*3,coast:.8,sway:.008}),
 // Ford Transit 2.0 EcoBlue 130, 96 kW, 1997 kg, a circle of 11.9 m (cars-data.com), here
 // with 500 kg inside. The brakes as those of a loaded Sprinter: 28 m from 80 km/h (adac.de).
 van:spec({...car,mass:2570,base:3.3,front:1.745,track:1.74,circle:11.9,tall:.9,fore:.55,power:96e3,knee:.5,gap:.45,gears:[32,60,95,135,175,215],limit:155*KMH,cda:.36*4.5,grip:1.02,stiff:.85,sway:.009}),
 // Mercedes-Benz Citaro, 12 m, 220 kW (mercedes-benz-bus.com), a circle of 21.2 m
 // (eurotransport.de). 12 t with some passengers are assumed.
 'city-bus':spec({...heavy,mass:13500,base:5.9,front:3.35,track:2.1,circle:21.2,tall:1.15,power:220e3,gears:[22,38,58,88],limit:80*KMH,cda:.6*7.4}),
 // A refuse truck of 26 t with half a load. It brakes like a loaded DAF XF, 36.2 m from
 // 80 km/h (adac.de). 235 kW and a circle of 18.6 m are assumed.
 'refuse-truck':spec({...heavy,mass:20000,base:5.9,front:2.88,track:2.05,circle:18.6,tall:1.45,power:235e3,gears:[12,19,29,42,62,90],limit:89*KMH,cda:.75*8}),
 // Honda PCX 125, 9.2 kW, 130 kg, 98 km/h (honda.co.uk), measured 111 km/h and 17.2 s to
 // 100 km/h (a model of 2012).
 scooter:spec({...cycle,mass:205,base:1.315,front:.7,circle:3.9,tall:.62,fore:.42,power:9.2e3,eff:.82,force:640,limit:112*KMH,cvt:1,cda:.34,grip:1.05,lean:36*DEG}),
 // Honda CB500F, 35 kW, 189 kg: 0-100 in 4.85 s measured (motostatz.com) or 6.0 s, 176 to
 // 180 km/h. 25.3 m from 80 km/h is what a BMW R1200GS needs (adac.de). Its gears assumed.
 motorcycle:spec({...cycle,mass:264,base:1.43,front:.785,circle:5.4,tall:.6,fore:.46,power:35e3,gears:[66,96,124,150,174,196],cda:.4}),
 // An upright roadster. Drag area .56 m2 and rolling resistance .006 (Gross, Kyle and
 // Malewicki 1983, the table in Wilson's Bicycling Science), 18 kg and a rider of 73 kg.
 // The bars turn by 50 degrees before they meet the knees (assumed): the circles of a parking
 // bicycle, 1.65 m outside and .85 m inside (Auckland Transport, design code), follow from it.
 // power is what a rider keeps up, reserve the joules above that, spent at up to twice the
 // power. Wilson: 100 W are easy, 250 W hard. It falls over its front wheel at .56 g.
 bicycle:spec({...cycle,mass:91,base:1.073,front:.55,circle:2.8,lock:50*DEG,tall:1.05,fore:.41,power:250,eff:.95,force:130,reserve:2500,back:.9,cda:.56,roll:.006,grip:.95,brakes:8,coast:0,lean:24*DEG,dive:0,idle:0}),
}

// Any other row that has wheels on the road, from its size alone. The shares are those of
// the vehicles above: 118 kg for each cubic metre of a car, 75 of a van, 140 of a bus. The power is assumed.
const guessed=new WeakMap
export function specOf(row){
 if(specs[row.name])return specs[row.name]
 if(guessed.has(row))return guessed.get(row)
 const {plan,long,wide,high,base:L,front}=row,size=long*wide*high
 let s=null
 if(L&&plan==='cycle'){
   const motor=row.name==='e-scooter'
   s={...specs.bicycle,mass:motor?95:115,base:L,front,circle:2*L/sin(48*DEG),tall:motor?1.05:.95,fore:.5,lock:48*DEG}
   // A kick scooter with a motor of 350 W that stops helping at 25 km/h.
   if(motor)Object.assign(s,{power:350,force:140,reserve:0,limit:25*KMH,roll:.012,brakes:5,coast:.3,lean:18*DEG})
 }else if(L&&plan==='car'){
   const van=high>1.95||size>25
   s={...car,mass:size*(van?size>50?85:75:118)+75,track:.86*wide,circle:(van?3.65:3.9)*L,tall:van?.36*high:.38*high,cda:(van?.38:.31)*wide*high*.85}
   s.power=s.mass*(van?size>50?26:36:s.mass<1200?44:60);s.knee=.6;s.gears=van?[32,60,95,135,175,215]:[48,88,135,185,235]
   if(van)Object.assign(s,{grip:1,stiff:.8,fore:.5,sway:.009,drive:0,limit:150*KMH})
 }else if(L&&(plan==='truck'||plan==='bus')){
   const bus=plan==='bus',light=size<60
   s={...heavy,mass:size*(bus?140:light?75:170)+75,track:.83*wide,circle:3.6*L,tall:(bus?.36:.42)*high,cda:.65*wide*high,gears:bus?[22,38,58,88]:[14,24,38,58,90],limit:(bus?80:89)*KMH}
   s.power=s.mass*(light?30:14)
   if(light)Object.assign(s,{grip:1,stiff:.8,gears:[30,55,88,125,160],limit:120*KMH})
 }
 if(s){delete s.gyration;s=spec({...s,base:L,front})}
 guessed.set(row,s)
 return s
}

// x and z are the middle of the drawing, as everywhere in the town. aside is the speed
// sideways of the centre of mass. gyration and lead are of the spec, for bump.
export const newBody=(spec,{x=0,z=0,angle=0,speed=0}={})=>({
 x,z,angle,ahead:speed,aside:0,spin:0,steer:0,roll:0,pitch:0,ax:0,ay:0,gear:first(spec,speed),revs:spec.idle,slip:0,travel:0,
 lean:0,tilting:0,rolling:0,nodding:0,aim:0,press:0,wait:0,breath:1,gyration:spec.gyration,lead:spec.lead,
})
function first({tops},speed){
 if(!tops)return 1
 let g=1
 while(g<tops.length&&speed>.6*tops[g-1])g++
 return g
}

// One axle. muN: the most that it holds, vl and vs: the speed of the ground along and
// across the wheel, want: how hard it is pulled or braked. Slip along and across share one
// curve, so whoever brakes has less left for the bend. ABS and traction control end the pull
// where the curve is highest. out: force per m/s across, force along, slip in shares of the peak.
const out=new Float64Array(3)
function tyre(C,T,at,muN,vl,vs,want){
 const across=at*max(abs(vl),.05),s=abs(vs)/across
 let q=sqrt(1+s*s)
 const cap=.97*muN*sin(C*atan(T*q))/q,along=min(want,cap),share=along/max(muN,1e-6)
 let x=0,k=C*T
 for(let i=share>0?0:3;i<4;i++){
   q=sqrt(x*x+s*s)
   k=q>1e-6?sin(C*atan(T*q))/q:C*T
   x=min(1,share/k)
 }
 out[0]=muN*k/across;out[1]=along;out[2]=q+(want>cap&&cap>0?min(.4,.2*(want/cap-1)):0)
}

// What the wheels are pushed with at full pedal, and the gear for it.
function pull(b,s,p,u,dt){
 const {tops,power,eff,limit}=s
 let most=power*eff
 if(s.reserve){
   // Above what a rider keeps up, the rest comes out of a small store that fills again.
   const more=p>.9&&b.breath>0?1:0
   b.breath=clamp(b.breath+(more?-power:.25*power*(1-p))*dt/s.reserve,0,1)
   most*=1+more*min(1,b.breath*5)
 }
 const end=clamp((limit-u)*2,0,1)
 if(!tops)return min(s.force*(s.reserve&&p>.9?1.5:1),most/max(u,.1))*end
 // The harder the pedal is pressed the later it changes up.
 const late=.42+.54*p,g=b.gear
 if(b.wait>0){b.wait-=dt;return 0}
 if(g<tops.length&&u>late*tops[g-1]){b.gear=g+1;b.wait=s.gap;return 0}
 if(g>1&&u<.72*late*tops[g-2]){b.gear=g-1;b.wait=s.gap*.7;return 0}
 const top=tops[g-1],rev=max(u/top,.2)
 // In low gears a part of the pull turns the engine itself faster (Gillespie).
 const ratio=130*KMH/top
 return most*min(1/s.knee,1/rev)*clamp((1.02-rev)*25,0,1)/top/(1.04+.02*ratio*ratio)*end
}

const none={climb:0,bank:0}
// Both the driver looking down the road and the axle solver need the same
// steering authority, including the loss of lateral force on a braking bike.
export function steeringLock(s,road,speed,press=0){
 const hold=min(.52*(road.peak*s.grip)*G,s.tip)*(s.lean?1-.5*press:1)
 return min(s.lock,atan(s.base*hold/max(speed*speed,.01))+(s.lean?0:.1*(road.at/s.stiff)))
}
export function step(b,s,input,road,dt,ground=none){
 const {a,b:c,base:L,mass:m}=s,{C,T}=road,climb=ground.climb||0,bank=ground.bank||0
 const p=clamp(input.pedal||0,-1,1),hand=input.handbrake?1:0,turn=clamp(input.steer||0,-1,1)
 let u=b.ahead,v=b.aside,r=b.spin
 const pace=abs(u),down=G*cos(climb)*cos(bank),mu=road.peak*s.grip,at=road.at/s.stiff

 // The pedal against the way it rolls is a brake.
 const against=p*u<0&&pace>.3,braked=max(clamp(input.brake||0,0,1),against?abs(p)*.8:0)
 b.press=braked>b.press?min(braked,b.press+dt/.15):max(braked,b.press-dt/.08)

 // The steering. A key or a thumb pressed all the way asks for half of what the tyres hold
 // at this speed, and to the side of a skid for as much as the skid itself.
 const room=steeringLock(s,road,u,b.press)
 const skid=pace>2?clamp(atan((v-c*r)/pace),-.5,.5)*(u>0?1:0):0
 const goal=clamp(turn*room+(turn*skid>0?turn*abs(skid):0),-s.lock,s.lock)
 const rate=min(.85,.1+room/.38)*(abs(goal)<abs(b.aim)||goal*b.aim<0?1.6:1)*dt
 b.aim+=clamp(goal-b.aim,-rate,rate)
 let steer=b.aim
 if(s.lean){
   // A rider leans first and the wheel follows. To begin with it even has to turn the other
   // way, so that the wheels run out from under the weight.
   const w=5.5,want=clamp(atan(u*u*tan(b.aim)/(L*G)),-s.lean,s.lean)
   const push=w*w*(want-b.lean)-2*w*b.tilting
   b.tilting+=push*dt;b.lean+=b.tilting*dt
   const k=clamp((pace-1.5)/2,0,1)
   if(k>0){
     const curve=(G*tan(b.lean)-clamp(s.tall*push,-.9,.9))/(u*u)
     steer+=(clamp(atan(L*curve),-s.lock,s.lock)-steer)*k
   }
 }
 b.steer=steer

 // Loads. What the driver feels has already pressed the springs of one end or one side.
 const shift=clamp(b.ax*s.tall/L,-s.fore*down,(1-s.fore)*down)
 const front=max(0,m*(s.fore*down-shift)),rear=max(0,m*((1-s.fore)*down+shift))
 const t=s.track?min(1,abs(b.ay)*s.tall/(down*s.track/2)):0,t2=t*t
 // Twice the load has less than twice the grip, and the outer wheel has most of it.
 const muF=mu*(1-.1*(front/(m*G*s.fore)*(1+1.2*t2)-1))*front,muR=mu*(1-.1*(rear/(m*G*(1-s.fore))*(1+.8*t2)-1))*rear

 // What is wanted along the wheels. Without a pedal whatever stands stays: the brake of
 // a car holds it, and a foot on the ground a rider.
 const go=!against&&abs(p)>.01,rest=!go&&pace<.06
 let drive=0
 if(go){
   if(p>0){
     b.gear=max(b.gear,1)
     drive=p*pull(b,s,p,max(u,0),dt)
   }else{
     b.gear=-1;b.wait=0
     const force=s.tops?s.power*s.eff/s.knee/s.tops[0]/1.4:s.force
     drive=p*min(force,s.power*s.eff/max(pace,.1))*clamp((s.back+u)*2,0,1)
   }
 }else if(s.tops&&u>=0){
   if(b.gear<1)b.gear=1
   if(b.wait>0)b.wait-=dt
   else if(b.gear>1&&u<.3*s.tops[b.gear-2])b.gear--
 }
 // On two wheels a bend needs the wheel behind on the ground, so there the brake
 // gives in, and who brakes leans less.
 const total=front+rear,bend=s.lean?clamp(1-max(abs(b.ay),G*abs(b.lean))/(.7*mu*G),.15,1):1,slow=rest?.9*mu*total:b.press*bend*s.stop*m,idle=go||rest?0:s.coast*m*min(1,pace/3)
 const locked=hand&&!s.lean,wantF=slow*front/total+idle*s.drive,wantR=slow*rear/total+idle*(1-s.drive)+(hand&&s.lean?.25*m*G:0)
 const pushF=drive*s.drive,pushR=drive*(1-s.drive)

 const sn=sin(steer),cs=cos(steer),vf=v+a*r,vr=v-c*r
 const lf=u*cs+vf*sn,sf=vf*cs-u*sn
 // Net of brake and drive on each axle: a brake is solved with the speed, a drive is not.
 let slip=0,alongF=0,alongR=0,kf=0,kr=0,bf=0,br=0
 tyre(C,T,at*1.08,muF,lf,sf,max(wantF,abs(pushF)));kf=out[0];slip=out[2]
 if(wantF>abs(pushF))bf=out[1];else alongF=sign(pushF)*out[1]
 if(locked){
   // Wheels that do not turn hold the same in every direction, and less.
   const over=sqrt(u*u+vr*vr),f=muR*road.slide
   kr=f/max(over-f/m*dt,1e-3);slip=max(slip,over>.3?2:0)
 }else{
   tyre(C,T,at*.85,muR,u,vr,max(wantR,abs(pushR)));kr=out[0];slip=max(slip,out[2])
   if(wantR>abs(pushR))br=out[1];else alongR=sign(pushR)*out[1]
 }

 // Three equations for the speeds after the step. Each push is a line k*(g.speed)*g of
 // them, so whatever resists can only take energy and never turns a speed round. left is
 // the speed after a step with all of the brakes: if there is none, it stands.
 const I=m*s.gyration
 const rolls=pace>0||rest?s.roll*road.roll*total:0,left=abs(u+((alongF+alongR)/m-G*sin(climb))*dt)-(rolls+bf+br)/m*dt,free=max(left,1e-4)
 let A=m/dt,B=A,D=I/dt,uv=0,ur=0,vw=0
 A+=.5*AIR*s.cda*pace+rolls/free
 A+=kf*sn*sn;uv-=kf*sn*cs;ur-=kf*sn*cs*a;B+=kf*cs*cs;vw+=kf*cs*cs*a;D+=kf*cs*cs*a*a
 B+=kr;vw-=kr*c;D+=kr*c*c
 if(locked)A+=kr
 if(bf>0){
   const k=bf/max(abs(lf)-pace+left,1e-4)
   A+=k*cs*cs;uv+=k*sn*cs;ur+=k*sn*cs*a;B+=k*sn*sn;vw+=k*sn*sn*a;D+=k*sn*sn*a*a
 }
 if(br>0)A+=br/free
 // Stability control: it brakes a spin that the tyres could not hold anyway.
 if(!hand&&pace>4){
   const most=1.05*mu*G/pace
   if(abs(r)>most||abs(vr)>.16*pace)D+=I*(s.lean?12:5)
 }
 const x=m/dt*u+alongF*cs+alongR-m*G*sin(climb),y=m/dt*v+alongF*sn+m*G*sin(bank)*cos(climb),w=I/dt*r+a*alongF*sn
 const e=uv/A,f=ur/A,B2=B-e*uv,q=vw-e*ur,y2=y-e*x,h=q/B2
 let r1=(w-f*x-h*y2)/(D-f*ur-h*q),v1=(y2-q*r1)/B2,u1=(x-uv*v1-ur*r1)/A
 if((rest||b.press>0&&!go)&&abs(u1)<.003&&abs(v1)<.003&&abs(r1)<.003)u1=v1=r1=0

 // What the road and the air do to the body, without its weight: this is felt.
 const ax=(u1-u)/dt+G*sin(climb),ay=(v1-v)/dt-G*sin(bank)*cos(climb),soon=dt/(.07+dt)
 b.ax+=(ax-b.ax)*soon;b.ay+=(ay-b.ay)*soon
 if(u1===0&&v1===0&&r1===0&&u===0&&abs(b.ax)+abs(b.ay)<1e-5&&!climb&&!bank)b.ax=b.ay=0
 // The body on its springs, 1.4 swings a second and well damped.
 const W=8.8
 b.rolling+=(W*W*(-s.sway*b.ay-b.roll)-.8*W*b.rolling)*dt;b.roll+=b.rolling*dt
 b.nodding+=(W*W*(s.dive*b.ax-b.pitch)-.8*W*b.nodding)*dt;b.pitch+=b.nodding*dt

 // The centre of mass goes along, the body turns round it, and its speed stays what it was.
 const by=r1*dt,mid=b.angle+by/2,S=sin(mid),K=cos(mid),half=2*s.lead*sin(by/2)
 b.x+=(u1*S+v1*K)*dt-half*K;b.z+=(u1*K-v1*S)*dt+half*S
 b.angle+=by
 const co=cos(by),si=sin(by)
 b.ahead=u1*co+v1*si;b.aside=v1*co-u1*si;b.spin=r1
 b.travel+=u1*dt
 b.slip=pace+abs(v)<.3?0:clamp((slip-1)*.8,0,1)
 const hum=s.tops?max(s.idle,pace/s.tops[max(b.gear,1)-1]):s.cvt?max(s.idle,pace<.1&&!go?0:.25+.5*abs(p)*(go?1:0)+.25*min(1,pace/s.limit)):s.limit<1e3?pace/s.limit:pace/9
 b.revs+=(min(1,hum)-b.revs)*min(1,dt*7)
 return b
}

// A frame of the picture, in steps of at most 1/120 s. After 24 of them time is let go.
// ground: the slope {climb,bank}, or a function that has it for a body.
export function advance(b,s,input,road,seconds,ground=none){
 if(!(seconds>0))return b
 const T=min(seconds,24/120),n=max(1,ceil(T*120-1e-6)),dt=T/n
 for(let i=0;i<n;i++)step(b,s,input,road,dt,(typeof ground==='function'?ground(b):ground)??none)
 return b
}

// Metres to a stand from full braking. A little on the safe side: tests/vehicle-dynamics.mjs
// drives it and holds it between the real way and 15 % more.
export function stoppingDistance(s,speed,road){
 const v=abs(speed),mu=.97*road.peak*s.grip
 // What goes to the front axle holds less there than it did behind.
 const over=min(1,mu)*s.tall/s.base,share=mu*(1-.1*over*over/(s.fore*(1-s.fore)))
 const most=min(s.stop,.96*share*G),a=most+s.roll*road.roll*G,k=.5*AIR*s.cda/s.mass
 // The brakes need a moment, and whoever is slow stands before they have all their force.
 const T=.15*most/s.stop,lost=.5*a*T
 if(v<lost)return 2/3*v*sqrt(2*v*T/a)
 return .5*v*T-a*T*T/24+log(1+k*v*v/a)/(2*k)
}

// A wall was met: nx and nz point out of it, depth is how far the body is inside, and px, pz
// where it was hit. Without them the push goes through the centre of mass.
export function bump(b,nx,nz,depth=0,px,pz){
 const S=sin(b.angle),K=cos(b.angle)
 b.x+=nx*depth;b.z+=nz*depth
 let X=b.ahead*S+b.aside*K,Z=b.ahead*K-b.aside*S,r=b.spin,dx=0,dz=0
 if(px!==undefined&&pz!==undefined){dx=px+nx*depth-b.x-b.lead*S;dz=pz+nz*depth-b.z-b.lead*K}
 const arm=dz*nx-dx*nz,into=(X+r*dz)*nx+(Z-r*dx)*nz
 if(into<0){
   const j=-1.1*into/(1+arm*arm/b.gyration)
   X+=j*nx;Z+=j*nz;r+=j*arm/b.gyration
   // Paint on stone, .4 of what pushes them together, and never more than stops it.
   const tx=-nz,tz=nx,lever=dz*tx-dx*tz,along=(X+r*dz)*tx+(Z-r*dx)*tz
   const f=clamp(-along/(1+lever*lever/b.gyration),-.4*j,.4*j)
   X+=f*tx;Z+=f*tz;r+=f*lever/b.gyration
   b.ahead=X*S+Z*K;b.aside=X*K-Z*S
   // Something light that is hit at its end would whirl, and a rider puts a foot down.
   b.spin=clamp(r,-4,4)
 }
 return b
}
