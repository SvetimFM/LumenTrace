// Who goes with whom, and what they take along. Groups against people who were filmed,
// dogs against dogs that were measured, and both as they are drawn: hands on the bar of
// what they push, a lead from hand to collar, paws that stay where they are.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity,trafficAt} from '../dist/streets.js'
import {groupOf,paceIn,abreast,outings,childish,secondOf} from '../dist/company.js'
import {breeds,asBreed,dogOf,dogBones,strideOf,downOf,lagOfFeet,startDog,goOn,dogAt,newTrot,newDog,dogPose} from '../dist/dogs.js'
import {vehicles,vehicleId,templateOf} from '../dist/vehicles.js'
import {actorPose} from '../dist/actors.js'
import {personOf,setPerson,fistOf,bones,frames} from '../dist/people.js'
import {extents} from '../dist/solids.js'
import {landOf} from '../dist/fleets.js'
import {substanceId} from '../dist/substance.js'
import {onRoad,dryAt} from '../dist/traffic.js'
import {houseAt,survey} from '../dist/fabric.js'
import {onLap} from '../dist/footways.js'
import {bustle} from '../dist/rhythm.js'
const {abs,atan2,cos,floor,hypot,max,min,PI,sin}=Math
const share=(list,f)=>list.filter(f).length/list.length,mean=l=>l.reduce((a,b)=>a+b,0)/l.length
const at=(l,p)=>[...l].sort((a,b)=>a-b)[min(l.length-1,floor(p*l.length))]
const solids=new Float32Array(16*400)
const near=(a,b,by,said)=>assert(abs(a-b)<=by,`${said}: ${(+a).toFixed(3)}, not ${b}`)

// 1. Moussaid et al. 2010 counted 55 % of all people in groups on a working day and
//    70 % on a Saturday. The more they are the slower: 1.26 m/s less .04 for each.
for(const [day,said] of [[3,.55],[6,.70],[0,.70]]){
 const sizes=Array.from({length:20000},(_,i)=>groupOf(day,(i+.5)/20000)),all=sizes.reduce((a,b)=>a+b)
 near(sizes.filter(n=>n>1).reduce((a,b)=>a+b)/all,said,.02,'share of people in groups on day '+day)
}
for(const n of [1,2,3,4])near(paceIn(n)/paceIn(1),(1.26-.04*n)/1.22,.01,'pace of '+n)
// They are .78 m apart where there is room, and in a passage one goes behind the other.
near(abreast(2,2)[1],.78,.03,'a pair');assert.equal(abreast(.5,.5)[1],0)
assert.equal(share(Array.from({length:99},(_,i)=>i/99),v=>childish(3,v)),0,'children out at night')

// 2. The six cities, on a working morning and on a Sunday afternoon.
let level=0
const out=new Set(),together=[[0,0],[0,0]],pace={},apart=[],beside=[],lag=[],only=process.env.CITY?.split(',')
let seen=0,walked=0,wanted=0,drawn={bar:0,lead:0,seat:0,rolls:0,ahead:0}
const keys=['tokyo','seattle','nyc','paris','london','venice'].filter(k=>!only||only.includes(k))
for(const key of keys){
 const g=attach(key,JSON.parse(read(new URL('../dist/locations/'+key+'.json',import.meta.url))))
 for(const [day,[date,hour]] of [['2026-06-17',8.5],['2026-06-14',15]].entries()){
   const s=street(key,key,date,hour);s.rain=0
   const city=buildCity(s),free={...city,survey:survey(g)}
   for(let t=12;t<=42;t+=5){
     s.time=t
     const list=trafficAt(s,city).filter(a=>!a.car&&!a.spot&&a.route?.lap?.room),by=new Map(list.map(a=>[a.id,a]))
     for(const a of list){
       const r=a.route,{pet}=r,said=`${key} at ${t} s, ${pet?.name??r.with?.name??r.role??'somebody'} at ${a.x.toFixed(1)}, ${a.z.toFixed(1)}`
       if(r.with&&!pet)out.add(r.with.name)
       if(r.role==='child')out.add('child')
       // Nobody is in a house or in the water, nor on the road where their way is not,
       // with nothing of what they have.
       for(const p of [a,secondOf(a)])if(p){
         assert(!houseAt(free.survey,p.x,p.z),said+' is in a house')
         if(!r.high&&!r.over)assert(dryAt(free,p.x,p.z),said+' is in the water')
         if(!r.high&&onRoad(free,p.x,p.z))assert([-3,-2,-1,0,1,2,3].some(d=>{const [x,z,h]=onLap(r.lap,r.q+d);return [-1,0,1].some(u=>onRoad(free,x+u*cos(h),z-u*sin(h)))}),said+' is on the road')
         seen++
       }
       if(!pet){
         const role=(r.with?.name??r.role??'nobody').split(' ')[0],size=r.size-+!!outings.find(o=>o===r.with)?.pet
         if(a.speed>.4)(pace[role]??=[]).push(a.speed)
         if(!r.member||by.has(a.id-r.member))together[day][+(size>1||r.member>0)]++
       }
       if(!r.member)continue
       const b=by.get(a.id-r.member)
       if(pet)assert(b,said+' has nobody')
       if(!b)continue
       const d=hypot(a.x-b.x,a.z-b.z)
       lag.push(d);assert(d<11,`${said} is ${d.toFixed(1)} m from the others`)
       if(pet||r.member!==1||b.speed<.6)continue
       const h=atan2(b.vx,b.vz),u=(a.x-b.x)*cos(h)-(a.z-b.z)*sin(h),v=(a.x-b.x)*sin(h)+(a.z-b.z)*cos(h),w=abs(atan2(u,v))*180/PI
       beside.push(+(w>60&&w<120));if(w>60&&w<120)apart.push(d)
     }
     if(t===12)draw(s,list,by,key,landOf(city).hand)
     // What has wheels goes over a kerb, but up no step and over no landing stage.
     if(t===12)for(const a of list)if(a.route.with?.level)for(let q=0,last=null;q<a.route.lap.length;q+=.25){
       const [x,z]=onLap(a.route.lap,q),y=a.ground(x,z)
       assert(last===null||abs(y-last)<.14,`${key}: a ${a.route.with.name} has to go over a step of ${abs(y-last).toFixed(2)} m at ${x.toFixed(1)} ${z.toFixed(1)}`);last=y;level++
     }
   }
   // As many are about as there would be if everybody went alone.
   for(const lap of city.plan.laps)if(lap.room)wanted+=min(15,s.people*(lap.near>40?.18:.5)*min(lap.length,240)/12*bustle(s,g)[0])
   walked+=trafficAt(s,city).filter(a=>!a.car&&a.route?.lap?.room&&!a.route.pet).length
 }
}
if(!only){
 for(const [i,said] of [.55,.70].entries())near(together[i][1]/(together[i][0]+together[i][1]),said,.07,'in groups in the cities')
 for(const {name} of outings)assert(out.has(name),'nobody goes out with '+name)
 assert(out.has('child'))
 near(walked/wanted,1,.1,'people on their rounds against how many there should be')
 near(at(apart,.5),.78,.04,'apart, side by side');assert(at(apart,.05)>.55)
 assert(mean(beside)>.45,'side by side are only '+mean(beside).toFixed(2))
 assert(at(lag,.99)<4.5,'one of a hundred is '+at(lag,.99).toFixed(1)+' m behind')
 // Who runs, who takes their time.
 near(mean(pace.jogger),2.4,.25,'joggers');near(mean(pace.nobody),1.26,.1,'everybody else')
 assert(mean(pace.rollator)<.8&&mean(pace.old)<.9*mean(pace.nobody)&&mean(pace.child)<.95*mean(pace.nobody),'nobody is slow')
}

// 3. As they are drawn. Hands are closed around the bar and point ahead along with it,
//    however low it is for somebody tall, whoever sits in a wheelchair
//    is on its seat with the feet on its rests, and a lead goes from hand to collar.
function draw(s,list,by,key,hand){
 const count={}
 for(const a of list){
   const {with:w,pet}=a.route,name=pet?'lead':w?.name,cart=!pet&&w?.cart&&vehicles[vehicleId(w.cart)]
   if(cart?.hold&&!cart.seat&&!cart.pull){
     actorPose(s,a,0)
     for(const [j,h] of ['handL','handR'].map(n=>8*bones.indexOf(n)).entries())if(cart.hold[j]){
       const off=abs(atan2(frames[h+4],frames[h+3]))*180/PI
       assert(off<16,`${key}: a hand on the bar of a ${cart.name} points ${off.toFixed(0)} degrees to the side`);drawn.ahead=max(drawn.ahead,off)
     }
   }
   if(!name||!pet&&!w.cart||(count[name]=(count[name]??0)+1)>4)continue
   const said=`${key}: ${pet?.name??name}`,who=pet?by.get(a.id-a.route.member):a
   who.hand=a.hand=hand
   const {origin:[X,,Z],basis:[[C,,S],,]}=actorPose(s,who,0),fist=j=>{const p=[0,0,0];fistOf(j,p);return [X+p[0]*C-p[2]*S,p[1],Z+p[0]*S+p[2]*C]}
   if(pet){
     const held=fist(hand>0?1:0),t=dogOf(pet.id),strap=[...Array(t.n).keys()].find(i=>t.q[16*i+10]===200+substanceId('leather-black'))
     a.pieces=7;a.owner=who
     // How far a point is off the line of a piece, and how far from its middle.
     for(const [i,p,by,what] of [[1,held,.01,'hand'],[7,actorPose(s,a,strap+1).origin,.015,'collar']]){
       const {origin,basis:[,y]}=actorPose(s,a,500+i),d=p.map((v,k)=>v-origin[k]),on=d.reduce((n,v,k)=>n+v*y[k],0),off=hypot(...d.map((v,k)=>v-on*y[k]))
       assert(off<by&&abs(on)<.3,`${said}: the lead is ${off.toFixed(3)} m beside the ${what}, ${on.toFixed(2)} m from its middle`)
     }
     drawn.lead++
     continue
   }
   const fists=[fist(0),fist(1)],t=templateOf(a.cartKind??=vehicleId(w.cart)),row=vehicles[a.cartKind]
   if(row.seat){
     // The lowest place of the thighs against the seat, that of the soles against its rests.
     const kit=personOf(a.seed,a.climate,a.route.role),still=t.axle.indexOf(-1),floor=actorPose(s,a,1001+still).origin[1]-t.q[16*still+1]
     actorPose(s,a,0);setPerson(solids,0,kit,4,{x:X,z:Z,c:C,d:-S})
     const low=re=>min(...Array.from(kit.levels[4],(p,i)=>re.test(bones[kit.bone[p]])?solids[16*i+1]-below(solids.subarray(16*i,16*i+16)):9))
     const top=(w,l)=>max(...Array.from({length:t.n},(_,i)=>t.q.subarray(16*i,16*i+7)).filter((q,i)=>t.axle[i]<0&&q[3]===7&&abs(q[4]-w)<.02&&abs(q[6]-l)<.02).map(q=>q[1]+q[5]))
     near(low(/^thigh/),floor+top(.21,.21),.03,said+' and its seat');near(low(/^foot/),floor+top(.075,.08),.03,said+' and its rests');drawn.seat++
     continue
   }
   if(row.pull){
     // It is where the solver has its second body, with the wheels on the ground.
     // Its tyre, which does not turn out of its place as a spoke does.
     const tyre=[...Array(t.n).keys()].find(i=>t.axle[i]===0&&abs(t.q[16*i+4]-row.axles[0][4])<1e-3),wheel=actorPose(s,a,1001+tyre).origin,b=secondOf(a)
     assert(hypot(wheel[0]-b.x,wheel[2]-b.z)<.42,`${said} is ${hypot(wheel[0]-b.x,wheel[2]-b.z).toFixed(2)} m from its place`)
     const under=[-.08,-.04,0,.04,.08].map(o=>a.ground?.(wheel[0]+o*sin(a.aim),wheel[2]+o*cos(a.aim))??0),y=wheel[1]-row.axles[0][4]
     assert(y>min(...under)-.012&&y<max(...under)+.012,`${said}: its wheels are ${y.toFixed(3)} m high, where the ground is ${under.map(v=>v.toFixed(3)).join(' ')}`);drawn.rolls++
   }
   for(const j of [0,1])if(row.pull?j:row.hold[j]){
     let best=9
     for(let i=0;i<t.n;i++)if(t.q[16*i+3]===24){
       const {origin:o,basis}=actorPose(s,a,1001+i),way=t.q[16*i+11]&3,axis=basis[way===1?0:way===2?2:1],h=t.q[16*i+5]
       const d=fists[j].map((v,k)=>v-o[k]),on=max(-h,min(h,d.reduce((n,v,k)=>n+v*axis[k],0)))
       best=min(best,hypot(...d.map((v,k)=>v-on*axis[k])))
     }
     assert(best<.02,`${said}: a hand is ${(100*best).toFixed(1)} cm from the bar`);drawn.bar++
   }
 }
}
// How far a solid reaches down from its middle: only half of what is not across.
function below(q){
 const [w,h,l]=extents(q),e=q[15],b=q[14]
 return q[3]===24||q[3]===9?hypot(h*e,l*b):abs(h*e)+abs(l*b)
}
// 4. Dogs go as those did who were measured. Kano et al. 2016 name weights and no
//    heights: these are assumed. Carr et al. 2015 filmed two breeds.
for(const [who,v,h,fore,hind,long] of [['22 kg, walk',1,.5,.625,.601,.74],['6.5 kg, trot',1,.28,.469,.405,.45],
 ['border collie, walk',1.32,.52,.553,.499],['labrador, walk',1.16,.56,.596,.556],['border collie, trot',2.32,.52,.418,.354],['labrador, trot',2.27,.56,.435,.367]]){
 near(downOf(v,h,1),fore,.04,who+', a fore foot is down');near(downOf(v,h,0),hind,.055,who+', a hind foot is down')
 if(long)near(strideOf(v,h)/long,1,.08,who+', stride')
 near(lagOfFeet(v,h),/walk/.test(who)?.25:v>2?.5:.4,.05,who+', fore foot after the hind foot of its side')
}
// A paw on the ground stays there, level or on a ramp, and the bones of a leg hold
// together: from the start over whole strides to where they stand. Nor does a dog go down
// on its haunches because a foot has stayed behind.
let strides=0,paws=0,joints=0,most=0
for(const row of breeds)for(const v of [.5,.9,1.3,1.8])for(const slope of [0,.12]){
 const h=row.tall,lag=lagOfFeet(1.25,h),hz=8,pose=newDog(),w=newTrot(),ground=(x,z)=>slope*z,J=row.joints??(dogPose(pose,row,dogAt(w,...still(row,lag),0,0,row,lag),ground,0,0),row.joints)
 const said=`${row.name} at ${v} m/s${slope?' uphill':''}`,on=[0,1,2,3].map(()=>null)
 let p=new Float64Array(24)
 p[4]=0;startDog(p,0,.3,0,0,.4,0,row,lag)
 for(let i=1;i<72;i++){
   const q=new Float64Array(24),a=.4+.5*min(1,i/40),pace=i<10?v*i/10:i<56?v:max(0,v*(1-(i-56)/8))
   q[1]=p[1]+pace/hz*sin(a);q[2]=p[2]+pace/hz*cos(a);q[4]=pace
   goOn(q,0,p,row,lag,a,1/hz)
   for(let f=0;f<1;f+=1/7.5){
     dogAt(w,p,q,0,f,row,lag);dogPose(pose,row,w,ground,3,.3)
     const b=pose.bones,c=cos(w.heading),d=sin(w.heading),low=J.hip[0]-b[0]/h
     assert(low<.035,`${said}: the hips are ${(100*low).toFixed(1)} % too low`)
     for(const [k,l] of ['LH','LF','RH','RF'].entries()){
       const bone=n=>b.subarray(5*dogBones[n+l],5*dogBones[n+l]+5),[y,ahead,,,aside]=bone('paw'),off=aside+(k>1?1:-1)*row.wide*.34*h,x=w.x+off*c+ahead*d,z=w.z-off*d+ahead*c,high=y-ground(x,z)
       if(w.feet[k].s<0){
         assert(abs(high)<.004+slope*.02,`${said}: a paw is ${(1000*high).toFixed(1)} mm above the ground`)
         on[k]??=[x,z];const slid=hypot(x-on[k][0],z-on[k][1])
         assert(slid<.004,`${said}: a paw on the ground slides ${(1000*slid).toFixed(1)} mm`);paws++
       }else{assert(high>-.012,`${said}: a paw is ${(-100*high).toFixed(1)} cm deep in the ground`);if(on[k])strides++;on[k]=null}
       // Where a bone ends the next one begins, down to the paw.
       const [A,E,C,T]=k&1?[J.pivot,J.elbow,J.wrist,J.toeF]:[J.hip,J.knee,J.hock,J.toeH],chain=[['upper',A,E],['lower',E,C],['cannon',C,T],['paw']]
       for(let n=0;n<3;n++){
         const [name,from,to]=chain[n],[y0,v0,m]=bone(name),[y1,v1]=bone(chain[n+1][0]),dy=(to[0]-from[0])*h,dv=(to[1]-from[1])*h
         const gap=hypot(y0+dy*cos(m)-dv*sin(m)-y1,v0+dy*sin(m)+dv*cos(m)-v1)/h
         most=max(most,gap)
         assert(gap<.004,`${said}: ${chain[n+1][0]}${l} is off the ${name} by ${gap.toFixed(3)} of the height`);joints++
       }
     }
   }
   p=q
 }
}
function still(row,lag){const p=new Float64Array(24);startDog(p,0,.3,0,0,0,0,row,lag);return [p,p]}

// 5. What people take along and with whom they go are rows of tables.
if(!only){
 outings.unshift({name:'handcart',share:.9,when:[1,1,1,1],behind:.74,radius:.27,cart:'suitcase',role:' free'},{name:'borzoi',share:1,when:[1,1,1,1],pet:true})
 breeds.push(asBreed({...breeds[0],name:'borzoi',tall:.74,long:1.02,deep:.44,wide:.25,coats:['ece7dc ece7dc b98a54'],share:1e6},breeds.length))
 const s=street('venice','venice','2026-06-17',11),city=buildCity(s);s.time=5;s.rain=0
 const list=trafficAt(s,city).filter(a=>!a.car&&a.route?.lap?.room),own=list.filter(a=>a.route.with?.name==='handcart'),dogs=list.filter(a=>a.route.pet)
 assert(own.length>30&&dogs.length>1&&dogs.every(a=>a.route.pet.name==='borzoi'),`${own.length} with a cart, ${dogs.length} dogs`)
 draw(s,list,new Map(list.map(a=>[a.id,a])),'venice',landOf(city).hand)
}
console.log(`company: ${seen} places of ${keys.length} cities are free, ${(100*walked/wanted).toFixed(0)} % of the people that there should be; ${drawn.bar} hands on bars, at most ${drawn.ahead.toFixed(0)} degrees to the side, ${drawn.lead} leads, ${drawn.seat} on wheels, ${(level/4000).toFixed(0)} km without a step for them; ${paws} times a paw stands, ${strides} steps, ${joints} joints open by ${(100*most).toFixed(1)} % of the height at most`)
