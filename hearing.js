// What somebody hears who stands where the camera stands: from the people, the vehicles, the
// weather and the walls of a scene to the numbers that sound-engine.js plays. A sound has a
// power because of its cause (sound-causes.js); distance, air, houses and the head decide
// what is left of it at each ear (acoustics.js, obstacles.js). No audio and no page here:
// a node test hears the same street.
import {bands,p0,pascals,levelA,curveA,airLosses,barrier,softGround,ears,threshold} from './acoustics.js?v=a24778a34563'
import {categoryOf,vehiclePower,engineOf,groundOf,stepEnergy,strike,rainLevel,rateOf,dropsOn,treePower,draught,gust,cityHum} from './sound-causes.js?v=a24778a34563'
import {wordFor,hoofEnergy,hoofRing} from './bygone-sound.js?v=a24778a34563'
import {electricIn} from './bygone-fleets.js?v=a24778a34563'
import {pavedIn} from './bygone-streets.js?v=a24778a34563'
import {obstacles,detour,around,canyon,image} from './obstacles.js?v=a24778a34563'
import {conditions} from './weather.js?v=a24778a34563'
import {frameBasis,lensCentre} from './spatial.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
import {usual} from './pavement.js?v=a24778a34563'
import {cultureAt} from './cultures.js?v=a24778a34563'
import {substances} from './substance.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
import {pulse} from './rhythm.js?v=a24778a34563'
import {within} from './premises.js?v=a24778a34563'
import {interiors} from './interiors.js?v=a24778a34563'
import {underCanvas} from './rain-sound.js?v=a24778a34563'
import {roomAt,roomSound,letIn,ajar,rainOn,airOf,suit} from './sound-rooms.js?v=a24778a34563'
const {hypot,min,max,abs,sqrt,pow,log10,floor,ceil,round,sin,cos,PI}=Math
const SPEED=343,OWN=10,ECHOES=3,REACH=260
// The page's wind of 1 as metres a second: a gentle breeze (assumed). Still air is never quite still.
export const windOf=s=>.5+4*(s.wind||0)
export const inTown=s=>s?.type===6&&!s.overlook&&!s.orbitProjection&&!['orbit','pavilion','drop'].includes(s.field)
const none=()=>new Float64Array(8),airs={},soft=none()
// What else can be heard, each in a module of its own: a function (hearing, scene, {city, map, wind})
// that is asked in every picture and calls press, place, shoot, due and say of the hearing.
// sound-all.js puts them here.
export const causes=[]

// How loud the page plays. The ear gets used to a place: 35 dB(A) and 85 dB(A) are both
// audible, and lie 25 dB apart instead of 50. Decibels below full scale.
export const loudness=dBA=>max(-46,min(-15,-22+.5*(dBA-70)))

export class Hearing{
 constructor(){this.causes=[...causes];this.forget()}
 // Another place or another moment: nothing that was heard a moment ago goes on.
 forget(){this.steps=new Map();this.ways=new Map();this.known=new Map();this.here=null;this.used=null;this.last=null;this.walked=0;this.foot=0;this.seen=null;this.eye=null;this.until=null;this.room=this.inside=this.wall=null;this.calls=new Map();for(const c of this.causes)c.forget?.()}
 // The next `over` seconds. now: the clock of the engine. flocks: the animals that are drawn and
 // have a voice, if somebody knows them. Returns {frame, heard, level}, where
 // heard is a list of [what, how loud in dB(A), how far to the right -1 to 1, ahead -1 to 1].
 hear(s,{city,map,now=0,over=.05,since=over,air,flocks}={}){
   const at=lensCentre(s),[f,r,u]=frameBasis(s),time=s.time||0,sky=conditions(s),pace=s.rate??1
   const field=map?.buildings?obstacles(map):null,wind=windOf(s)*gust(time,s.seed)
   const thin_=airOf(s)
   if(thin_.vacuum)return this.nothing(s,{sky,time,pace,now,over})
   const damp=sky.wet>.3?85:60,lost=this.lost=air?airLosses({celsius:15,humidity:damp,...air}):airs[damp]??=airLosses({celsius:15,humidity:damp})
   const ground=s.ground?heightAt(s.ground,at[0],at[2],at[1]):0
   Object.assign(this,{at,f,r,u,field,time,sky,pace,ground,over,since,now})
   if(!this.here||hypot(at[0]-this.here.x,at[1]-this.here.y,at[2]-this.here.z)>1.5){
     const rays=around(field,at[0],at[1]-ground,at[2])
     this.here={x:at[0],y:at[1],z:at[2],rays,open:canyon(rays),floor:map?floorUnder(map,at[0],at[2]):'stone',
       // Another year (dist/years.js) has other streets, and later ones fewer engines.
       setts:map?.year?pavedIn(cultureAt(map.lat,map.lon).name,false,map.year)==='granite-sett':!!map&&floorUnder(map,at[0],at[2])==='sett',quiet:electricIn(map?.year??0)}
     this.ways.clear()
   }
   // Snow that lies: a floor that swallows nine tenths, along which little comes far. A hand's breadth is
   // enough for all of it (assumed). `lying` is in metres, from the weather.
   const snow=this.snow=min(1,max(0,sky.lying??s.snow??0)/.08),{open}=this.here
   if(this.here.snow!==snow){
     const area=open.area+.88*snow*open.wide**2
     this.here.snow=snow;this.here.street=snow&&open.area<Infinity?{...open,area,rings:.161*open.wide**2*open.high/area}:open
   }
   const {street}=this.here
   this.from=this.until??time-1e-6;this.until=max(this.from,time+over*pace+.06)
   this.voices=[];this.shots=[];this.heard=[];this.total=none()
   // Eight directions of the map. What is too far or too much to be heard by itself comes from there.
   this.beds=Array.from({length:4},none)
   const people=city?.population??[]
   this.enter(s,city,people)
   if(this.seen!==people){this.seen=people;this.seenAt=time}
   this.late=max(0,min(.5,time-this.seenAt))
   this.wheels(people);this.feet(people);this.own(s,map)
   for(const [i,bed] of this.beds.entries())if(bed.some(v=>v>0))this.place('bed'+i,none().map((_,b)=>sqrt(bed[b])),[at[0]+50*sin(i*PI/2),at[1],at[2]+50*cos(i*PI/2)],{plain:true,send:.4*this.back(60)})
   this.weather(s,map,wind,city)
   // Untagged sources inherit Function.prototype.call. It is neither a
   // signal class nor transferable to the audio worklet.
   for(const cause of this.causes){this.call=typeof cause.call==='string'?cause.call:undefined;cause(this,s,{city,map,wind,flocks})}
   this.call=undefined
   const drops=this.drops
   thin(this.voices)
   const noise=noiseOf(this.voices)
   this.pick(noise);this.shots=hide(this.shots,this.voices,noise)
   const level=levelA([...this.total].map(v=>10*log10(max(v,1e-14)/(p0*p0))))
   // Eyes get used to the dark slowly and to the light fast, ears as well.
   const wish=level,k=this.used===null?1:1-Math.exp(-since/(wish>this.used?1.6:4))
   this.used=(this.used??wish)+(wish-(this.used??wish))*k
   // least: 80 dB under the end of the scale, where nobody hears it beside the rest.
   const gain=pow(10,loudness(this.used)/20)/pascals(this.used)
   this.last=time
   for(const q of this.heard)q[4]=q[4]!==undefined&&this.calls.get(q[4])>-14
   return {level,heard:this.heard.sort((a,b)=>b[1]-a[1]),frame:{over,pace,gain,least:1e-4/gain,drops,voices:this.voices,shots:this.shots,
     room:this.inside?{rt:[...this.inside.rt],size:max(.12,min(2.4,this.inside.wide/14)),level:1}
      :{rt:[street.rings*.9,street.rings,street.rings*.55].map(v=>max(.05,v)),size:max(.3,min(2.4,street.wide/14)),level:street.shut>.12?1:0}}}
 }
 // Where there is no air there is no sound but one's own.
 nothing(s,more){
   Object.assign(this,more,{voices:[],shots:[],heard:[],drops:[],total:none(),here:null,room:null})
   suit(this,s)
   const level=levelA([...this.total].map(v=>10*log10(max(v,1e-14)/(p0*p0))))
   this.used=level
   return {level,heard:this.heard,frame:{over:more.over,pace:more.pace,gain:pow(10,loudness(level)/20)/pascals(level),drops:[],voices:this.voices,shots:[],room:{rt:[.05,.05,.05],size:.12,level:0}}}
 }
 // The room one is in: how it rings, and what its front keeps out.
 enter(s,city,people){
   const room=roomAt(city,this.at)
   if(room!==this.room||room&&this.time-this.guests.at>2){
     let n=0
     if(room)for(const a of people)if(a.spot?.room&&this.among([a.x,a.spot.floor+1,a.z],room))n++
     this.room=room;this.guests={n,at:this.time}
   }
   this.inside=room?roomSound(room,city,this.guests.n):null
   this.wall=room?letIn(this.inside,ajar(room,this.at)).map(v=>pow(10,-v/20)):null
 }
 // Whether a place is in the room of the ear.
 among([x,y,z],r=this.room){
   if(y<r.y-.5||y>r.y+r.top+.3)return false
   const [u,v]=within(r,x,z)
   return u>=r.a-.3&&u<=r.b+.3&&v>=-.2&&v<=r.d+.3
 }
 // What comes in from outside comes from the front, weaker by what the front keeps out.
 front(y){const r=this.room,u=r.door?.u??(r.a+r.b)/2;return [r.X-r.nz*u,r.y+min(1.6,max(.4,y-r.y)),r.Z+r.nx*u]}
 // How much louder than the direct sound of a source at a distance the street rings back:
 // 4/A for the ringing, 1/(2 pi d²) for the sound itself.
 back(d){
   const area=this.inside?.area??this.here.street.area
   // In a room without the limits of a street.
   if(this.inside)return min(8,sqrt(4/area*2*PI)*d)
   return area===Infinity?0:sqrt(4/area*2*PI*min(d,70)**2*Math.exp(-max(0,d-20)/70))
 }
 // The way from a place to the ear. Kept for a while: houses do not move.
 way(id,x,y,z){
   const old=this.ways.get(id)
   // What is far away changes its direction slowly.
   if(old&&abs(this.now-old.at)<old.good)return old.more
   const more=detour(this.field,[this.at[0],this.at[1]-this.ground,this.at[2]],[x,y,z])
   if(this.ways.size>900)this.ways.clear()
   this.ways.set(id,{at:this.now-.1*((id*.618)%1||0),more,good:hypot(x-this.at[0],z-this.at[2])>60?1.2:.4})
   return more
 }
 // The pressure in each octave of a source of so much power (dB) at a distance, without the head.
 press(power,d,more=0,out=none()){
   const far=max(1,d),wall=more>0?barrier(more):null
   for(let b=0;b<8;b++)out[b]=pascals(power[b]-20*log10(far)-8-this.lost[b]*far-(wall?wall[b]:0))
   return out
 }
 // Puts a pressure at the place of its source: at each ear another one, a little later at the far one.
 place(id,p,from,{seed=1,tones,send=0,plain,delay,loop}={}){
   if(this.wall&&!this.among(from)){
     p=p.map((v,b)=>v*this.wall[b]*.8);send=.8;from=this.front(from[1])
     tones=tones?.map(([hz,a])=>[hz,a*this.wall[max(0,min(7,round(Math.log2(hz/62.5))))]])
   }
   const {at,f,r,u}=this,v=[from[0]-at[0],from[1]-at[1],from[2]-at[2]],d=max(.3,hypot(...v)),to=a=>(v[0]*a[0]+v[1]*a[1]+v[2]*a[2])/d
   const right=to(r),up=to(u),ahead=to(f),e=ears(right,up,ahead)
   const l=none(),q=none()
   for(let b=0;b<8;b++){l[b]=p[b]*e.left[b];q[b]=p[b]*e.right[b];this.total[b]+=(l[b]*l[b]+q[b]*q[b])/2+(send*p[b])**2*.5}
   const voice={id,seed,l,r:q,late:e.late,send,right,ahead,call:this.call}
   if(delay)voice.delay=delay
   if(tones)voice.tones=tones.map(([hz,a])=>{const b=max(0,min(7,round(Math.log2(hz/62.5))));this.total[b]+=a*a*(1+send*send*.5);return [hz,a*e.left[b],a*e.right[b]]})
   if(loop)voice.loop=loop
   this.voices.push(voice)
   return voice
 }
 aloud(p){return levelA([...p].map(v=>20*log10(max(v,1e-9)/p0)))}
 wheels(people){
   const {at,sky,late}=this,near=[]
   for(const a of people){
     if(!a.car||!a.row)continue
     const x=a.x+(a.vx||0)*late,z=a.z+(a.vz||0)*late,d=hypot(x-at[0],z-at[2])
     if(d>REACH)continue
     const y=(a.y||0)-this.ground+.6,name=a.row.name,v=abs(a.speed||0),k=a.seed+(a.id??0)*7,old=this.known.get(k)
     // What is far away hardly changes from one picture to the next: twice a second will do.
     if(old&&d>60&&abs(this.now-old.at)<.5){near.push({...old.q,a,x,y:max(.5,y)+this.ground,z,d});continue}
     const more=this.way(k,x,max(.5,y),z)
     const pull=this.pulls(a,v),electric=a.seed*7.31%1<this.here.quiet,power=vehiclePower(name,v,{pull,wet:sky.wet,stones:!this.snow&&this.here.setts,electric})
     const p=this.press(power,hypot(d,at[1]-this.ground-y),more)
     if(this.snow)for(const [b,lost] of softGround(d,.5,max(.5,at[1]-this.ground),soft).entries())p[b]*=pow(10,-this.snow*lost/20)
     const q={a,x,y:max(.5,y)+this.ground,z,d,p,more,loud:this.aloud(p),name,v,k,pull,electric}
     near.push(q)
     if(this.known.size>900)this.known.clear()
     this.known.set(k,{at:this.now-.4*((k*.618)%1||0),q})
   }
   near.sort((p,q)=>q.loud-p.loud)
   const strong=near[0]?.loud??0
   for(const [i,q] of near.entries()){
     const {a,x,y,z,d,p,more,k,name,v,pull,electric}=q
     if(i>=OWN||q.loud<8||q.loud<strong-26){this.far(x,z,p);continue}
     // The engine: its turns as a few tones, with the energy that they have in their octaves.
     const away=((x-at[0])*(a.vx||0)+(z-at[2])*(a.vz||0))/max(1,d),shift=SPEED/(SPEED+away),engine=electric?null:engineOf(name,v,pull),tones=[]
     const own=Float64Array.from(p)
     if(engine&&q.loud>strong-18)for(const [n,share] of [[.5,.1],[1,.34],[2,.2],[3,.12]]){
       const hz=engine.hz*n
       if(hz<38||hz>1400)continue
       const b=max(0,min(7,round(Math.log2(hz/62.5))))
       tones.push([hz*shift,p[b]*sqrt(share)]);own[b]=sqrt(max(0,own[b]**2-p[b]**2*share))
     }
     const from=[x,y,z],send=this.back(d)*(more>0?min(3,pow(10,barrier(more)[4]/40)):1)
     this.place('v'+k,own,from,{seed:k|0,tones,send:min(1.6,send)})
     if(v>1||!electric)this.say(kindOf(name,v),q.loud-this.kept(),from)
     if(a.row.hooves&&v>.2)this.hoofs(a,x,z,v,k,more)
     if(i<ECHOES&&!more&&!this.room)this.echoes('v'+k,p,from,d,k|0)
   }
   if(near.length>4)this.heard.push(['traffic',10*log10(near.slice(3).reduce((n,q)=>n+pow(10,q.loud/10),1e-9)),0,0])
 }
 // Each hoof is heard when the one that is drawn comes down.
 hoofs(a,x,z,v,k,more){
   const {late,pace,over,now}=this,ahead=over*pace+.05,l=hypot(a.vx||0,a.vz||0)||1,s=(a.vx||0)/l,c=(a.vz||0)/l,y=a.y||this.ground
   a.row.hooves(a.row,(a.way??a.travel??0)+v*late,v*ahead,(n,off,u,w)=>{
     const id='h'+k+'/'+n%8,last=this.steps.get(id)
     if(last>=n&&last-n<80)return
     if(this.steps.size>400)this.steps.clear()
     this.steps.set(id,n)
     this.shoot([x+u*c+w*s,y+.05,z-u*s+w*c],{when:now+off/v/pace+.02,bands:strike(hoofEnergy(a.row.gait==='trot',n*.618%1),hoofRing),decay:hoofRing,seed:k*31+n,more})
   })
 }
 // Speeding up or slowing down, out of two pictures.
 pulls(a,v){
   const old=this.paces??=new Map(),k=a.seed,o=old.get(k),dt=this.time-(o?.t??0)
   if(o&&dt>0&&dt<.1)return o.pull
   const pull=o&&dt>0&&dt<1?o.pull+.35*(max(-4,min(4,(v-o.v)/dt))-o.pull):0
   if(old.size>1500)old.clear()
   old.set(k,{t:this.time,v,pull});return pull
 }
 // The wall across the street and the one behind one's back give a sound back once.
 echoes(id,p,from,d,seed){
   const {at,ground}=this,done=new Set(),to=[at[0],at[1]-ground,at[2]],list=[]
   for(const [,e] of this.here.rays){
     if(!e||done.has(e))continue
     done.add(e)
     const m=image(e,[from[0],from[1]-ground,from[2]],to)
     if(m)list.push([hypot(m[0]-to[0],m[2]-to[2]),[m[0],from[1],m[2]],e])
   }
   list.sort((a,b)=>a[0]-b[0])
   for(const [i,[l,m]] of list.slice(0,1).entries()){
     const out=none()
     for(let b=0;b<8;b++)out[b]=p[b]*max(1,d)/max(1,l)*(b<3?.75:.85)
     this.place(id+'e'+i,out,m,{seed,delay:min(.4,max(0,l-d)/SPEED)})
   }
 }
 far(x,z,p){
   const a=Math.atan2(x-this.at[0],z-this.at[2])/(PI/2),i=floor(a),t=a-i
   for(let b=0;b<8;b++){const e=p[b]*p[b];this.beds[i+4&3][b]+=e*(1-t);this.beds[i+5&3][b]+=e*t}
 }
 feet(people){
   const {at,late,time,pace,now,over,sky}=this,near=[]
   for(const a of people){
     // Who is in another room is not heard to walk there.
     if(a.car||a.route?.pet||a.spot?.room&&!(this.room&&this.among([a.x,a.spot.floor+1,a.z])))continue
     const x=a.x+(a.vx||0)*late,z=a.z+(a.vz||0)*late,d=hypot(x-at[0],z-at[2],(a.y||0)+1.6-at[1])
     if(d<45)near.push([d,a,x,z])
   }
   near.sort((a,b)=>a[0]-b[0])
   const floor_=this.floor()
   let crowd=0,nearest=null
   for(const [i,[d,a,x,z]] of near.entries()){
     const w=a.walk,v=a.speed||0
     if(!w||v<.25)continue
     nearest??=[x,this.ground,z];crowd++
     const step=.43+.33*v,rate=v/step,sole=a.seed*31%1<.22?'heels':a.seed*31%1<.5?'leather':'soft'
     const {energy,ring}=stepEnergy(floor_,{sole,speed:v,wet:sky.wet,seed:a.seed%1})
     const y=(a.y??this.ground)||this.ground
     if(i>=16){
       // Too many to count: the same energy without the beat.
       const p=none();for(let b=0;b<8;b++)p[b]=sqrt(energy[b]*rate)/max(1,d)*pow(10,-this.lost[b]*d/20)
       this.far(x,z,p);continue
     }
     const phase=w.phase+rate*late,ahead=over*pace+.05,last=this.steps.get(a.seed)
     let n=ceil(phase)
     if(last!==undefined&&n<=last&&last-n<3)n=last+1
     if((n-phase)/rate<=ahead){
       this.step(a.seed*9973+n,energy,ring,[x+.1*(n&1?1:-1),y,z],now+max(0,(n-phase)/rate)/pace+.02)
       if(this.steps.size>400)this.steps.clear()
       this.steps.set(a.seed,n)
     }
   }
   if(nearest){
     const e=stepEnergy(floor_,{wet:sky.wet}).energy
     this.say(crowd>7?'crowd':'steps:'+floor_,levelA(e.map(v=>10*log10(v*1.9*min(crowd,9)/(p0*p0))))-20*log10(max(1,near[0][0]))-this.kept(),nearest)
   }
 }
 // What one stands on, and how many dB the front of the room keeps out at 1 kHz.
 floor(){return this.room?groundOf(/[a-z][a-z-]{2,}/.exec((interiors[this.room.kind]??interiors.shop).floor)?.[0]??''):this.snow>.3?'snow':this.here.floor}
 kept(){return this.wall?-20*log10(this.wall[4]):0}
 step(seed,energy,ring,from,when){
   const d=max(1,hypot(...this.to(from)))
   for(let b=0;b<8;b++)this.total[b]+=energy[b]/(d*d)*.02
   this.shoot(from,{when,bands:strike(energy,ring),decay:ring,seed})
 }
 to(from){return [from[0]-this.at[0],from[1]-this.at[1],from[2]-this.at[2]]}
 // Something that begins and dies away at a place: a step, a bell, a call, a note.
 //   when     the engine's time at which it leaves its place (due() gives it). The way through
 //            the air is added when `travels`, so thunder and far bells come late
 //   bands    the pressure of each octave at 1 m at its start, and decay: how long each rings, s
 //   tones    [[hertz at the start, at the end, pressure at 1 m, decay in s, glide in s], …]
 //   attack, hold in s. note: seconds after which it is over, for what does not die away,
 //            close: how long its end takes, a third of it if nothing is said
 //   more     how much longer the way around the houses is (way() knows it), 0 if it is free
 shoot(from,{when=this.now,bands:start,decay=.05,tones=[],attack=.002,hold=0,note,close,seed=1,more=0,travels=false,least=1}){
   const {f,r,u}=this,far=hypot(...this.to(from)),through=this.wall&&!this.among(from),v=this.to(through?this.front(from[1]):from),way=max(.3,hypot(...v)),d=max(least,through?far:way),at=a=>(v[0]*a[0]+v[1]*a[1]+v[2]*a[2])/way
   const e=ears(at(r),at(u),at(f)),l=none(),q=none(),wall=more>0?barrier(more):null,left=b=>pow(10,-(this.lost[b]*d+(wall?wall[b]:0))/20)/d*(through?this.wall[b]:1)
   if(start)for(let b=0;b<8;b++){const p=start[b]*left(b);l[b]=p*e.left[b];q[b]=p*e.right[b]}
   this.shots.push({at:when+(travels?d/SPEED:0),attack,hold,decay,l:start?l:undefined,r:start?q:undefined,late:e.late,send:through?1:this.inside?this.back(d):min(1.6,this.back(d)*(more>0?2:1)),seed:abs(round(seed))%1e9,note,close,call:this.call,
     tones:tones.map(([a,z,p,tau,glide])=>{const b=max(0,min(7,round(Math.log2(a/62.5)))),k=p*left(b);return [a,z,k*e.left[b],k*e.right[b],tau,glide]})})
 }
 // Two ears that attend to something hear it in a noise that hides it from a microphone. So what calls
 // somebody (a bell, a crossing, a voice, a tune, a bird) is lifted until it stands out, by 15 dB at
 // most, the best that two ears gain with a tone in noise (Hirsh 1948). What is further below gets
 // less, and nothing 35 dB below: it goes away with the distance. The loudest of a kind decides for all, or a tune would lose its soft notes.
 pick(noise){
   const {calls}=this,most=new Map(),near=(k,v)=>{if(v>(most.get(k)??-1e9))most.set(k,v)}
   const over=(l,r,b)=>20*log10(max(l,r,1e-12)/max(1e-9,noise[b]))
   for(const q of this.shots)if(q.call){
     if(q.l)for(let b=0;b<8;b++)near(q.call,over(q.l[b],q.r[b],b))
     for(const [a,,l,r] of q.tones)near(q.call,over(l,r,octave(a)))
   }
   for(const v of this.voices)if(v.call&&v.tones)for(const [a,l,r] of v.tones)near(v.call,over(l,r,octave(a)))
   for(const [k,v] of calls)calls.set(k,max(v-4*this.since,most.get(k)??-1e9))
   for(const [k,v] of most)if(!calls.has(k))calls.set(k,v)
   const lift=k=>{const need=-calls.get(k);return need<=0?1:pow(10,(need<=15?need:max(0,.75*(35-need)))/20)}
   for(const q of this.shots)if(q.call){const g=lift(q.call);if(g>1){q.l=q.l?.map(v=>v*g);q.r=q.r?.map(v=>v*g);for(const t of q.tones){t[2]*=g;t[3]*=g}}}
   for(const v of this.voices)if(v.call&&v.tones){const g=lift(v.call);if(g>1)v.tones=v.tones.map(([a,l,r])=>[a,l*g,r*g])}
 }
 // When the engine should play what happens at a moment t of the world: a number once, in the
 // picture before it happens, and null in all others.
 due(t){return t>this.from&&t<=this.until?this.now+max(0,t-this.time)/this.pace+.02:null}
 // One's own feet, while the camera goes at the height of somebody who walks.
 own(s){
   const {at,sky,now}=this,ground=this.room?.y??this.ground,h=at[1]-ground,old=this.eye
   this.eye=[...at]
   if(!old||h<.9||h>2.6)return
   const way=hypot(at[0]-old[0],at[2]-old[2]),v=way/max(.004,this.since)
   if(way<.002||v>9){this.walked=way>1?0:this.walked;return}
   this.walked+=way
   if(this.walked>=.74){
     this.walked%=.74;this.foot^=1
     const g=this.floor(),{energy,ring}=stepEnergy(g,{sole:'soft',speed:min(2.4,max(.8,v)),wet:sky.wet,seed:.35+.3*this.foot})
     this.step(this.foot+now*1000,energy,ring,[at[0]+this.r[0]*(this.foot?.12:-.12),ground,at[2]+this.r[2]*(this.foot?.12:-.12)],now+.02)
     this.say('own:'+g,levelA(energy.map(e=>10*log10(e*1.8/(p0*p0))))-4,null)
   }
 }
 weather(s,map,wind,city){
   const {sky,at,ground,wall}=this,h=at[1]-ground,everywhere=(id,level,said,seed,open)=>{
     if(wall&&!open)level=level.map((v,b)=>v+20*log10(wall[b]))
     const p=none();for(let b=0;b<8;b++){p[b]=pascals(level[b]);this.total[b]+=p[b]*p[b]}
     this.voices.push({id,seed,l:p,r:p,wide:true,send:0})
     if(said)this.heard.push([said,levelA(level),0,0])
   }
   this.drops=[]
   if(sky.fall>.01&&h<400){
     const rate=sky.rain>0?sky.rain:rateOf(sky.fall),leafy=this.here.floor==='grass',level=rainLevel(rate,leafy?57.5:55.5)
     everywhere('rain',level.map(v=>v-max(0,20*log10(max(1,h)/12))),rate>=10?'downpour':'rain',5)
     const fabric=!this.room&&h<10&&underCanvas(city?.shades,sky,at)
     if(fabric>.0001)everywhere('awning',rainOn('awning',rate).map(v=>v+10*log10(fabric)),'awning',72)
     // A hall has nothing above it but its roof.
     if(this.inside?.volume>1500)everywhere('roof',rainOn('tiles',rate,{roof:this.inside.volume/this.room.top,area8:this.inside.area8}),'roof',6,true)
     // Those that fall within a step of the ear are heard one by one.
     const near=min(90,dropsOn(rate,1.2)*.9)
     if(!wall)this.drops=[{rate:near*.7,hz:[1700,7200],p:pascals(levelA(level)-9),tau:.0016},{rate:near*.12,hz:[900,2600],p:pascals(levelA(level)-7),tau:.004}]
   }
   // Snow swallows what is near the ground and makes no sound of its own.
   // Where nobody can drive, as in Venice, it is people and far boats that hum.
   const drive=pulse('drive',s),town=this.town??=map?map.roads?.length?townOf(map):.15*townOf(map):0
   everywhere('hum',cityHum(town,drive).map((v,b)=>v-(sky.fall<0||this.snow?(3+b)*max(this.snow,sky.fall<0?1:0):0)-max(0,8*log10(max(1,h)/120))),town>.05?'town':null,11)
   everywhere('air',draught(wind*(1+.25*log10(max(1,h)))*(1-.45*this.here.street.shut)),wind>3?'wind':null,17)
   if(!map)return
   // Leaves: the nearest trees one by one, the wood behind them as a bed.
   const trees=this.treesNear(map)
   const bare=s.leaves===0
   for(const [i,[x,z,high,needle]] of trees.entries()){
     const d=hypot(x-at[0],z-at[2],.6*high-h),p=this.press(treePower(wind*(.8+.4*gust(this.time+i*3.1,s.seed+i*37)),{high,needle,bare}),max(high*.3,d))
     if(i<4){
       this.place('t'+round(x*8)+','+round(z*8),p,[x,ground+.6*high,z],{seed:round(x*13+z*7)})
       if(!i)this.say('leaves',this.aloud(p)+3-this.kept(),[x,ground+high,z])
     }else this.far(x,z,p)
   }
 }
 treesNear(map){
   if(this.woods?.here!==this.here){
     const {x,z}=this.here,list=[]
     for(const t of this.trees??map.things?.tree??[]){
       const d=hypot(t[0]-x,t[1]-z)
       if(d<70&&t[2]?.why!=='gone')list.push([d,t])
     }
     this.woods={here:this.here,list:list.sort((a,b)=>a[0]-b[0]).slice(0,24).map(([,t])=>typeof t[2]==='number'?[t[0],t[1],t[2],t[4]==='needle'||t[4]===1]:[t[0],t[1],t[2]?.h||9,t[2]?.leaf==='n'])}
   }
   return this.woods.list
 }
 say(what,loud,from){
   if(!from)return this.heard.push([what,loud,0,0,this.call])
   const {at,f,r}=this,x=from[0]-at[0],z=from[2]-at[2],d=max(.1,hypot(x,z))
   this.heard.push([what,loud,(x*r[0]+z*r[2])/d,(x*f[0]+z*f[2])/d,this.call])
 }
}
// What nobody hears is not computed: in each octave the weakest voices that together have less
// than a fiftieth of the energy, and whatever lies below the threshold of hearing.
export function thin(voices){
 for(let b=0;b<8;b++){
   const list=voices.map(v=>[max(v.l[b],v.r[b])**2,v]).sort((x,y)=>x[0]-y[0]),all=list.reduce((n,q)=>n+q[0],0),floor=max(all*.02,p0*p0*pow(10,(threshold[b]-6)/10))
   let sum=0
   for(const [e,v] of list){sum+=e;if(sum>floor)break;if(v.l===v.r)v.l=v.r=Float64Array.from(v.l);v.l[b]=v.r[b]=0}
 }
 return voices
}
const octave=hz=>max(0,min(7,round(Math.log2(hz/62.5))))
// How loud all that goes on is in each octave.
function noiseOf(voices){
 const by=none()
 for(const v of voices)for(let b=0;b<8;b++)by[b]+=(v.l[b]**2+v.r[b]**2)/2
 return by.map(sqrt)
}
// The same for what is short: a word, a step, a drop. In an octave where the street is 25 dB louder
// nobody hears it, and of the talk around one in Shibuya that is four tones out of five. What rings
// longer stays, because the street may be quiet before it ends.
export function hide(shots,voices,noise=noiseOf(voices)){
 const under=noise.map(v=>v*pow(10,-25/20))
 // Silent, but still there: the engine knows a tone by its place in the list.
 for(const v of voices)if(v.tones)v.tones=v.tones.map(t=>max(t[1],t[2])*max(1,v.send)<under[octave(t[0])]?[t[0],0,0]:t)
 return shots.filter(q=>{
   const ring=typeof q.decay==='number'?q.decay:max(...q.decay),last=t=>q.note??q.attack+q.hold+3*t,loud=max(1,q.send)
   if(q.l&&last(ring)<.6){
     let any=false
     for(let b=0;b<8;b++)if(max(q.l[b],q.r[b])*loud<under[b])q.l[b]=q.r[b]=0;else any=true
     if(!any)q.l=q.r=undefined
   }
   q.tones=q.tones.filter(([a,,l,r,tau=.05])=>last(tau)>=.6||max(l,r)*loud>=under[octave(a)])
   return q.l||q.tones.length
 })
}
function kindOf(name,v){
 const old=wordFor(name,v)
 if(old!==undefined)return old
 if(/bus|double-decker/.test(name))return v>1?'bus':'idle bus'
 if(name==='streetcar')return 'tram'
 if(name==='motorcycle'||name==='scooter')return name
 if(/bicycle/.test(name))return 'bicycle'
 if(/truck|fire|van$/.test(name)&&categoryOf(name)!=='car')return 'lorry'
 if(/vaporetto|water-taxi|cargo-boat/.test(name))return 'boat'
 if(/gondola|sandolo/.test(name))return 'gondola'
 return v>1?'car':'idle car'
}
// How much of a town a map is: the floor area within 300 m on the ground there.
function townOf(map){
 let m3=0
 for(const [h,p] of map.buildings??[]){
   if(!p||hypot(p[0],p[1])>400)continue
   let a=0;for(let i=0,n=p.length;i<n;i+=2)a+=p[i]*p[(i+3)%n]-p[(i+2)%n]*p[i+1]
   m3+=abs(a)/2*min(h,60)
 }
 return min(1,m3/3.2e6)
}
const boxes=new WeakMap()
const boxOf=p=>{let b=boxes.get(p);if(!b){b=[1e9,1e9,-1e9,-1e9];for(let i=0;i<p.length;i+=2){b[0]=min(b[0],p[i]);b[1]=min(b[1],p[i+1]);b[2]=max(b[2],p[i]);b[3]=max(b[3],p[i+1])}boxes.set(p,b)}return b}
const covers=(p,x,z)=>{const b=boxOf(p);return x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3]&&inside(x,z,p)}
// What one stands on there, for the feet: grass where the map has it, else what the
// pavements of the country are laid with.
export function floorUnder(map,x,z){
 for(const g of map.green??[])if(Array.isArray(g?.[1])&&g[1].length>5&&covers(g[1],x,z))return /sand|beach/.test(g[0])?'sand':'grass'
 if(!map.roads?.length&&!map.buildings?.length)return 'grass'
 const name=substances[(usual[cultureAt(map.lat,map.lon).name]??usual['*']).walk]?.name??''
 return groundOf(name)
}
// The line under the picture that names what is heard, for whoever cannot hear it or wants to
// know what it was. The loudest two or three, and each stays long enough to be read.
export const words={traffic:'Traffic',bus:'A bus','idle bus':'A bus waits',car:'A car','idle car':'An engine idles',tram:'A tram',hooves:'Hooves on the street',handcart:'A handcart',rickshaw:'A rickshaw',motorcycle:'A motorcycle',scooter:'A scooter',bicycle:'A bicycle',lorry:'A lorry',boat:'A boat',gondola:'An oar in the water',
 crowd:'Footsteps all around','steps:stone':'Footsteps','steps:carpet':'Soft steps','steps:gravel':'Steps on gravel','steps:snow':'Steps in the snow','own:carpet':'Your steps on the carpet','own:gravel':'Your steps on gravel','own:snow':'Your steps in the snow','own:wood':'Your steps on wood',roof:'Rain on the roof','steps:grass':'Steps in the grass','steps:sand':'Steps in the sand','steps:wood':'Steps on wood','own:stone':'Your steps','own:grass':'Your steps in the grass','own:sand':'Your steps in the sand',
 rain:'Rain',awning:'Rain on canvas',downpour:'Heavy rain',town:'The city, far away',wind:'Wind',leaves:'Leaves in the wind'}
const wide=new Set(['traffic','crowd','rain','downpour','town','wind'])
export const phrases={
 forget(){this.kept=[];this.then=-9},
 say(heard,level,now){
   if(now-this.then<2.2&&this.kept.length)return this.text
   this.then=now
   const said=new Set(),list=[]
   // One of the three is what calls: it says more about the place than a third engine.
   const call=heard.find(q=>q[4]&&words[q[0]]),two=call?heard.filter(q=>q!==call&&words[q[0]]!==words[call[0]]):heard
   const add=([what,loud,right,ahead],most,least)=>{
     const word=words[what]
     if(!word||said.has(word)||what==='town'&&(call||list.length)||loud<least&&list.length||list.length>=most)return
     if(what==='traffic'&&said.has('A car'))return
     said.add(word)
     list.push(word+(wide.has(what)||!right&&!ahead?'':right>.55?' on the right':right<-.55?' on the left':ahead<-.5?' behind you':''))
   }
   for(const q of two)add(q,call?2:3,level-14)
   if(call)add(call,3,-1e9)
   this.kept=list
   return this.text=list.map((w,i)=>i?w[0].toLowerCase()+w.slice(1):w).join(' · ')
 }
}
phrases.forget()
