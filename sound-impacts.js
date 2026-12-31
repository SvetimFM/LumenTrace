// What a thing sounds like that falls, and what is left of a flash after some kilometres of air.
// A small body rings in its own modes, which its stiffness, weight and size decide. How hard it
// is and what it falls on decide how short the blow is, and a short blow is a bright one. Of
// the energy of the fall about a ten thousandth becomes sound. No state of a scene in here:
// events come in, shots go out (hearing.js), and the same event sounds the same each time.
import {bands,p0,levelA} from './acoustics.js?v=a24778a34563'
const {PI,sqrt,pow,exp,cos,sin,abs,max,min,floor,round,log10,log2,hypot,atan2}=Math
const SPEED=343,RHO_C=413

// The same numbers for the same seed, without a state that anybody else sees.
export const dice=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
export const chance=(a,b=0,c=0)=>{let h=Math.imul((a|0)^0x9e3779b9,0x85ebca6b)^Math.imul((b|0)+77,0xc2b2ae35)^Math.imul((c|0)+991,0x27d4eb2d);h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;h=Math.imul(h,0x297a2d39);return ((h^h>>>15)>>>0)/4294967296}

// --- what things consist of -------------------------------------------------
// Young's modulus in GPa, density in kg/m³, Poisson's number: handbook values. loss: the part of
// the energy that a swing loses, in the middle of the ranges of Cremer, Heckl and Petersson,
// Structure-Borne Sound (table of loss factors); a thing that lies or bounces loses more than a
// specimen on threads, so the hard ones are at the upper end (assumed). thick: the wall of an
// ordinary thing of it against its size, a cup, a can, a plank, a brick (assumed).
// share: the part of the energy that leaves as sound. For the blow alone Richards, Westcott and
// Jeyapalan (1979, J Sound Vib 62:547) give at most 1.5e-4 for steel; Richards found 1e-5 to 1e-2
// for whole machines. Between the substances it is assumed.
const kinds={
 glass:[70,2500,.22,.004,.035,9e-5],ceramic:[60,2400,.22,.006,.045,7e-5],stone:[45,2600,.25,.012,.35,3e-5],concrete:[28,2300,.2,.015,.4,3e-5],brick:[14,1800,.2,.02,.4,3e-5],
 steel:[205,7850,.29,.004,.02,1.6e-4],aluminium:[70,2700,.33,.005,.025,1.8e-4],copper:[118,8900,.34,.004,.025,1.4e-4],lead:[16,11300,.44,.03,.05,2e-5],
 wood:[11,650,.35,.02,.12,8e-5],plastic:[2.4,1100,.38,.05,.04,6e-5],rubber:[.02,1150,.49,.2,.5,1.2e-5],leather:[.1,900,.45,.2,.08,8e-6],cloth:[.002,300,.3,.4,.3,1.5e-6],
 soil:[.05,1700,.35,.3,.6,3e-6],asphalt:[4,2300,.35,.2,.5,1.5e-5],paper:[2,750,.3,.12,.04,1.5e-5],ice:[9,917,.33,.02,.2,4e-5],water:[.0022,1000,.5,.4,.6,6e-6],bread:[.001,300,.3,.5,.5,1.5e-6]
}
// Names of dist/substance.js. The first that fits.
const sorts=[[/rubber|tartan|foam|membrane/,'rubber'],[/cotton|linen|felt|denim|silk|carpet|velvet|snow|hair|straw-braid/,'cloth'],[/bread|skin/,'bread'],[/leather/,'leather'],[/ceramic|porcelain|terracotta|tile$|kawara/,'ceramic'],
 [/glass|enamel|mirror/,'glass'],[/asphalt|bitumen/,'asphalt'],[/roof-gravel|gravel|compacted|sand$|soil|lawn|sedum|thatch|leaf/,'soil'],[/copper|bronze|brass/,'copper'],[/alumin|composite|carbon/,'aluminium'],[/steel|iron|corten|zinc|chrome|seam|car-paint/,'steel'],[/^lead|gold/,'lead'],
 [/brick|pantile/,'brick'],[/concrete|render|plaster|paint$/,'concrete'],[/wood|oak|walnut|pine|beech|teak|deck|timber|clapboard|shingle|rattan|bark|cork/,'wood'],[/plastic|vinyl|linoleum|wax/,'plastic'],[/paper|cardboard/,'paper'],
 [/^ice/,'ice'],[/water/,'water'],[/stone|granite|marble|travertine|slate|sett|cobble|trachyte|paving|terrazzo|chalk/,'stone']]
export const kindOf=name=>kinds[name]?name:sorts.find(([t])=>t.test(name??''))?.[1]??'stone'
export function solid(name){
 const kind=kindOf(name),[E,density,nu,loss,thick,share]=kinds[kind]
 return {kind,E:E*1e9,density,nu,loss,thick,share}
}

// Bending waves of a bar whose ends are free (Euler and Bernoulli): the roots of cos x cosh x = 1.
// A bar, a strip out of a wall and, by its lowest modes, a cup without its bottom.
const roots=[4.73004,7.8532,10.9956,14.1372,17.2788,20.4204]
export const barModes=(E,density,length,thick)=>roots.map(x=>x*x/(2*PI*length*length)*sqrt(E/density)*thick/sqrt(12))
// The modes that somebody can hear of a thing of this size: [hertz, seconds until it has fallen
// by e]. The amplitude falls with pi f times the loss. Whatever lies about rings half a second at most (assumed).
export function modes(name,size,{thick,seed=1,top=9500}={}){
 const m=typeof name==='string'?solid(name):name,wall=max(.0008,(thick??m.thick*size)),r=dice(seed|0),out=[]
 if(m.thick>=.3&&!thick){
   // A lump does not bend. Its first mode is half a wave of pressure through it.
   const f=.5*sqrt(m.E/m.density)/size
   return f<top?[[f,1/(PI*f*m.loss)]]:[]
 }
 for(const f of barModes(m.E,m.density,size,wall)){
   // No thing is a perfect bar: each mode lies a little beside its place.
   const hz=f*(1+.05*(r()-.5))
   if(hz>top)break
   if(hz>70)out.push([hz,min(.5,1/(PI*hz*m.loss))])
 }
 return out
}

// How long two bodies touch: Hertz 1882, a ball on a plane. m in kg, radius of the corner that
// meets the floor in m, v in m/s.
export function contactTime(a,b,mass,radius,v){
 const stiff=1/((1-a.nu*a.nu)/a.E+(1-b.nu*b.nu)/b.E)
 return 2.87*pow(mass*mass/(radius*stiff*stiff*max(v,.05)),.2)
}
// What a blow of half a sine has at a frequency, against what it has at the lowest ones.
export const blow=(f,time)=>{const u=2*f*time;return abs(u-1)<.01?PI/4:abs(cos(PI*f*time)/(1-u*u))}
// The same without its zeros, for a whole octave: 12 dB less for each octave above the corner.
export const softBlow=(f,time)=>1/(1+pow(1.6*f*time,2))

// Everything about one hit. Returns shots: {after (s), from (m beside the place), bands, decay, tones, attack}.
export function impact({energy=.1,substance='stone',on='asphalt-worn',size=.08,seed=1,breaks=false,mass,thick}={}){
 const a=solid(substance),b=solid(on),r=dice(seed*7919|0),shots=[]
 if(!(energy>1e-7)||!(size>0))return {shots,contact:0,modes:[],exposure:0}
 // A hollow thing weighs what its walls weigh.
 const wall=thick??a.thick*size,m=mass??a.density*size*size*(a.thick<.3?min(.52*size,3*wall):.52*size)
 const v=sqrt(2*energy/m),time=min(.03,max(3e-5,contactTime(a,b,m,.12*size,v)))
 const list=modes(a,size*(breaks?.6:1),{thick,seed})
 // The energy that is heard, as the sound exposure at 1 m over a floor: E rho c/(2 pi r²), in Pa² s.
 // A soft floor takes most of it away: the softer partner says how much is left.
 const part=sqrt(a.share*min(a.share,b.share*4)),all=energy*part*RHO_C/(2*PI)
 const weights=list.map(([hz],i)=>blow(hz,time)**2*(.55+.9*r())/(1+.35*i)),sum=weights.reduce((n,w)=>n+w,0)
 const ringing=list.length?min(.72,sum*1.2):0
 // The blow itself: noise as short as the contact, as bright as it is short.
 // A body smaller than a wave pushes the air round itself and is heard less there (Richards 1979).
 const click=bands.map(f=>softBlow(f,time)**2*pow(min(1,2*PI*f*size/SPEED),2)+1e-6),clicks=click.reduce((n,v)=>n+v,0)
 // What it falls on answers: boards for long and low, stone hardly at all.
 const floor=b.kind==='wood'?[[.5,1,.8,.35,.1,.02,0,0],[.06,.05,.035,.02,.01,.006,.004,.003],.45]:b.kind==='steel'||b.kind==='aluminium'?[[.2,.5,1,1,.7,.3,.1,0],[.1,.12,.12,.09,.06,.03,.02,.01],.5]:[[.3,.8,1,.5,.2,.05,.01,0],[.012,.01,.008,.006,.004,.003,.003,.003],b.kind==='soil'||b.kind==='cloth'?.5:.16]
 const answer=floor[0].map((w,i)=>w*softBlow(bands[i],time)**2),answers=answer.reduce((n,v)=>n+v,1e-9)
 const direct=all*(1-ringing)*(1-floor[2]),below=all*(1-ringing)*floor[2],decay=bands.map((_,i)=>max(.0035,.012-.0012*i,time*.8)),attack=max(.0006,min(.012,time*.5))
 const tones=list.map(([hz,tau],i)=>[hz,hz,sqrt(all*ringing*weights[i]/sum*2/tau),tau,.01])
 shots.push({after:0,from:[0,0,0],attack,decay,bands:click.map((w,i)=>sqrt(direct*w/clicks/(decay[i]/2+.375*attack))),tones})
 shots.push({after:0,from:[0,0,0],attack:max(.002,attack),decay:floor[1],bands:answer.map((w,i)=>sqrt(below*w/answers/(floor[1][i]/2+.375*max(.002,attack)))),tones:[]})
 if(breaks)shots.push(...shards(a,{all,size,seed,energy}))
 return {shots,contact:time,modes:list,exposure:all,speed:v}
}
// What breaks: a crack of all sizes at once, then the pieces come down. How many pieces are
// larger than a length falls with a power of it (Oddershede, Dimon and Bohr 1993, Phys Rev Lett 71:3107: a
// power law whose exponent follows from the shape; 1.6 for a wall is assumed). The largest dozen
// is heard one by one, the rest is a rustle.
export function pieces(size,seed,count=13){
 const r=dice(seed*31+5|0),out=[]
 for(let i=0;i<count;i++){
   const l=size*.62*pow(i+1,-1/1.6)*(.85+.3*r())
   // They fly up a little and land for half a second, the small ones later and wider.
   out.push({size:max(.006,l),after:.035+.5*pow(r(),1.25)*(.55+.45*i/count),turn:2*PI*r(),far:.1+.7*r()})
 }
 return out
}
function shards(a,{all,size,seed}){
 const hard=a.kind==='glass'||a.kind==='ceramic'||a.kind==='ice',list=pieces(size,seed,hard?13:6),out=[]
 const burst=(hard?[.02,.05,.12,.3,.7,1,.85,.4]:[.1,.3,.8,1,.7,.3,.1,.03]),n=burst.reduce((n,v)=>n+v,0),decay=[.02,.02,.025,.03,.04,.045,.04,.03]
 out.push({after:.0015,from:[0,.05,0],attack:.002,decay,bands:burst.map((w,i)=>sqrt(all*1.6*w/n/(decay[i]/2+.00075))),tones:[]})
 const dust=burst.map((w,i)=>w*(i>4?1:.2)),slow=[.05,.06,.08,.1,.13,.15,.14,.1],k=dust.reduce((n,v)=>n+v,0)
 out.push({after:.06,from:[0,0,0],attack:.05,decay:slow,bands:dust.map((w,i)=>sqrt(all*.12*w/k/(slow[i]/2+.02))),tones:[]})
 const total=list.reduce((n,q)=>n+q.size*q.size,0)
 for(const [i,q] of list.entries()){
   const wall=max(.0012,a.thick*size),own=modes(a,max(q.size,.012),{thick:min(wall,q.size*.3),seed:seed+i*17,top:9800}).slice(0,3),part=all*.55*q.size*q.size/total
   // A splinter too small for a mode that one hears is a tick.
   const tones=(own.length?own:[[6200+2600*chance(seed,i),.012]]).map(([hz,tau],j,l)=>{tau=min(tau,.09);return [hz,hz,sqrt(part/l.length/(1+j)*2/tau)*min(1,5200/hz),tau,.01]})
   out.push({after:q.after,from:[q.far*cos(q.turn),0,q.far*sin(q.turn)],attack:.0015,decay:.006,bands:[0,0,0,.05,.15,.3,.3,.12].map(w=>sqrt(part*.25*w/.004)),tones})
 }
 return out
}
// How loud it is for a sound level meter at 1 m, set to fast (125 ms), in dB(A). For orientation.
export function loudAt1m(event){
 const e=Array(8).fill(1e-14)
 for(const s of impact(event).shots){
   if(s.after>.1)continue
   s.bands?.forEach((p,b)=>e[b]+=p*p*((typeof s.decay==='object'?s.decay[b]:s.decay)/2+.375*s.attack))
   for(const [hz,,p,tau] of s.tones)e[max(0,min(7,round(log2(hz/62.5))))]+=p*p*tau/2
 }
 return levelA(e.map(v=>10*log10(v/.125/(p0*p0))))
}

// --- thunder ----------------------------------------------------------------
// The channel of a flash is a crooked line: from one piece to the next it turns by 16 degrees on
// average (Hill 1968, J Geophys Res 73:1897). It goes up into the cloud and then along in it. Every
// piece sends out a wave like an N, mostly across itself, and they all start at the same moment. What makes thunder
// long is only that some pieces are farther away than others (Few 1969, J Geophys Res 74:6926;
// Ribner and Roy 1982, J Acoust Soc Am 72:1911).
export function channel({at=[0,0,0],length=6000,seed=1}={}){
 const r=dice(seed*104729|0),n=120,step=length/n,up=min(length,4200+1500*r()),way=2*PI*r(),out=[]
 let [x,y,z]=at,lean=.25*(r()-.5),side=.25*(r()-.5)
 for(let i=0;i<n;i++){
   const high=i*step<up
   // A turn of 16 degrees on average, half of it forgotten at the next one.
   lean=.5*lean+.42*(r()+r()-1);side=.5*side+.42*(r()+r()-1)
   const d=high?[lean+.12*cos(way),1,side+.12*sin(way)]:[cos(way)+lean,.12*(r()-.5),sin(way)+side],l=hypot(...d)
   const to=[x+d[0]/l*step,y+d[1]/l*step,z+d[2]/l*step]
   out.push({x:(x+to[0])/2,y:(y+to[1])/2,z:(z+to[2])/2,from:[x,y,z],to,way:d.map(v=>v/l),length:step});[x,y,z]=to
 }
 return out
}
// The exposure that a metre of the channel gives at a metre, Pa² s: so much that 100 m from the foot
// a meter shows 120 dB. That makes 150 J of sound in a metre. With the 1e5 J of heat of an ordinary
// flash it is .15 percent (own reckoning; Holmes and others 1971 found .18).
const PER_METRE=4900
// Few 1969: the N wave of a hot channel has most of its energy at .63 c/R, where R = sqrt(E/(pi P)) is the
// radius to which it has pushed the air away. On its way it gets longer, about to a half (assumed).
export const peakOf=(joule=1e5)=>.63*SPEED/sqrt(joule/(PI*101325))/2
// An N wave: with each octave 9 dB more energy below its peak and 3 dB less above it.
export const shapeOf=(peak=peakOf())=>{const e=bands.map(f=>f<peak?pow(f/peak,3):peak/f),n=e.reduce((a,b)=>a+b,0);return e.map(v=>v/n)}
// What arrives at an ear, as at most `most` pieces in the order of their arrival. t: seconds after the flash.
export function thunderTrain({at=[0,0,0],length=6000,seed=1,joule}={},ear=[0,1.6,0],most=24){
 const list=channel({at,length,seed}).map(q=>{
   const v=[ear[0]-q.x,ear[1]-q.y,ear[2]-q.z],d=max(8,hypot(...v)),across=1-((v[0]*q.way[0]+v[1]*q.way[1]+v[2]*q.way[2])/d)**2
   // It begins with the point of the piece that is nearest.
   const u=max(-.5,min(.5,(v[0]*q.way[0]+v[1]*q.way[1]+v[2]*q.way[2])/q.length)),soon=hypot(v[0]-u*q.length*q.way[0],v[1]-u*q.length*q.way[1],v[2]-u*q.length*q.way[2])/SPEED
   return {d,soon,energy:PER_METRE*q.length*(.12+1.32*across),at:[q.x,q.y,q.z]}
 }).sort((a,b)=>a.soon-b.soon)
 // Cut where the time is, not where the pieces are: what comes within the same blink is one sound.
 const first=list[0].soon,last=list[list.length-1].soon,span=max(.05,last-first),shape=shapeOf(peakOf(joule)),bins=[]
 for(const q of list){
   const i=min(most-1,floor(most*pow((q.soon-first)/span,.8)))
   const b=bins[i]??=({t:q.soon,end:q.soon,energy:0,best:0});b.end=q.soon
   const e=q.energy/(q.d*q.d);b.energy+=e
   if(e>b.best){b.best=e;b.at=q.at;b.d=q.d}
 }
 const full=bins.filter(Boolean)
 return full.map((b,i)=>{
   // It lasts until the next one comes, so far ones flow into one another. Near ones crack.
   const next=full[i+1]?.t??b.end+.3*span/most,gap=max(.03,next-b.t),far=min(1,b.d/2500),attack=i?max(.004,.35*gap*far+.004):.002+.03*far,ring=max(.05,.75*gap)
   const energy=b.energy*b.d*b.d,decay=bands.map(f=>min(1.4,ring*(f<200?1.3:1)))
   return {t:b.t,at:b.at,d:b.d,attack,decay,energy,bands:shape.map((w,k)=>sqrt(energy*w/(decay[k]/2+.375*attack)))}
 })
}

// --- what the page asks for ---------------------------------------------------
export const words={thunder:'Thunder','thunder far':'Thunder, far away',glass:'Glass breaks',cup:'Something breaks',hit:'Something falls'}
// One of these for each page. hit() and thunder() play at once what falls into this picture. thunder()
// keeps the rest: 24 waves that are still on their way would take the places of all other
// sounds. So let cause() be asked in every picture, it sends them out when they arrive.
export function impacts(){
 let flashes=[],said=[]
 const slow=h=>1/max(.2,min(1.5,h.pace||1))
 function hit(h,e){
   if(!e?.at||!h?.at)return null
   const seed=round(abs((e.seed??1)*1009+e.at[0]*13+e.at[2]*7))%1e8,d=hypot(e.at[0]-h.at[0],e.at[1]-h.at[1],e.at[2]-h.at[2])
   if(d>400)return null
   const it=impact({...e,seed}),k=slow(h),more=d>4&&h.way?h.way(9e6+seed%99991,e.at[0],max(.3,e.at[1]-(h.ground||0)),e.at[2]):0
   // Only what can be heard: a shard at a hundred metres cannot.
   const loud=10*log10(max(it.exposure,1e-12)/.125/(p0*p0))-20*log10(max(1,d))
   if(loud<8)return it
   for(const s of loud<30?it.shots.slice(0,2):it.shots)
     h.shoot([e.at[0]+s.from[0],e.at[1]+s.from[1],e.at[2]+s.from[2]],{when:h.now+.02+s.after*k,bands:s.bands,decay:typeof s.decay==='object'?s.decay.map(v=>v*k):s.decay*k,tones:s.tones.map(([a,z,p,tau,g])=>[a,z,p,tau*k,g*k]),attack:s.attack*k,seed:seed+round(s.after*1e5),more,travels:true})
   said.push({word:e.breaks?kindOf(e.substance)==='glass'?'glass':'cup':'hit',level:loud-6,from:e.at,until:(h.time||0)+1.6})
   return it
 }
 function thunder(h,e){
   if(!e?.at)return null
   const time=e.time??h.time??0,seed=e.seed??round(abs(e.at[0]*3+e.at[2]*7+time*11))%1e8,flash={e:{at:e.at,length:e.length??6000,seed,joule:e.joule},time,sent:new Set()}
   flash.train=thunderTrain(flash.e,h.at)
   flashes=flashes.filter(f=>abs((h.time||0)-f.time)<90).slice(-5);flashes.push(flash)
   send(h,flash)
   return flash.train
 }
 function send(h,flash){
   const k=slow(h)
   for(const [i,q] of flash.train.entries()){
     if(flash.sent.has(i))continue
     const when=h.due(flash.time+q.t)
     if(when===null)continue
     flash.sent.add(i)
     h.shoot(q.at,{when,bands:q.bands,decay:q.decay.map(v=>v*k),attack:q.attack*k,seed:flash.e.seed+i*131,least:8})
   }
 }
 function cause(h){
   const now=h.time||0
   // Back in time, or far ahead: those waves are over or have not been sent yet.
   for(const f of flashes){
     if(now<f.last-.2)f.sent.clear()
     f.last=now
     if(now<f.time)continue
     send(h,f)
     // The ear gets used to it as to everything: this is what is ringing now.
     let level=0,loud=null
     for(const q of f.train){
       const u=now-f.time-q.t
       if(u<-.05||u>3)continue
       for(let b=0;b<8;b++){const p=q.bands[b]/q.d*pow(10,-(h.lost?.[b]??0)*q.d/20)*exp(-max(0,u)/q.decay[b]);if(h.total)h.total[b]+=p*p;level+=p*p}
       if(!loud||q.energy/q.d/q.d>loud.energy/loud.d/loud.d)loud=q
     }
     if(loud&&level>4e-8)h.say?.(f.train[0].d>2500?'thunder far':'thunder',10*log10(level/(p0*p0))-14,loud.at)
   }
   flashes=flashes.filter(f=>now-f.time<120||now<f.time)
   said=said.filter(q=>now<q.until&&now>q.until-3)
   for(const q of said)h.say?.(q.word,q.level,q.from)
 }
 return {hit,thunder,cause,forget(){flashes=[];said=[]}}
}
