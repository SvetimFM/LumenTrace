// Things that fall and flashes far away, played by the page's engine and measured: the modes of a
// bar against the formula of Euler and Bernoulli with constants of its own, how loud a cup is,
// how bright hard and soft are, when thunder arrives and what the air leaves of it.
import assert from 'node:assert/strict'
import {Engine} from '../dist/sound-engine.js'
import {Hearing} from '../dist/hearing.js'
import {impact,impacts,modes,pieces,thunderTrain,words,contactTime,solid} from '../dist/sound-impacts.js'
import {fft,tableA,spectrum,record} from './listen-fixture.mjs'
const rate=48000,near=(got,want,by,what)=>assert(Math.abs(got-want)<=by,`${what}: ${got.toFixed(2)} instead of ${want} ± ${by}`)
const said=[],note=(what,v)=>said.push(what+' '+v)
const map={lat:48.8,lon:2.3,buildings:[],roads:[[7,[0,0,1,1]]],green:[],things:{}}
const base={type:6,key:'test',seed:7,target:[0,1.5,0],yaw:0,pitch:0,distance:0,time:0,rain:0,weather:0,wind:0,hour:3,date:'2026-06-16',rate:1}
// What an ear hears of it: only the shots, without the wind and the town around. The engine holds
// back what is too loud for a loudspeaker, so it plays a thousandth of it.
const SOFT=.001
function listen(act,seconds,{each,start=0,late}={}){
 const e=new Engine(rate),h=new Hearing(),s={...base,time:start},all=[]
 e.gain=e.wish=SOFT
 const [l,r]=record(e,seconds,(i,e)=>{
   if(i%19)return
   s.time=start+i*128/rate
   const {frame}=h.hear(s,{city:{population:[]},map,now:e.time,over:.0507})
   if(i===19)act(h,s)
   each?.(h)
   all.push(...frame.shots.map(q=>q.at))
   e.frame({over:.0507,pace:1,shots:frame.shots,voices:[],on:true,gain:SOFT,room:{rt:[.3,.3,.3],size:1,level:0}})
 })
 return {l:l.map(v=>v/SOFT),r:r.map(v=>v/SOFT),shots:all}
}
// The strongest line of a spectrum between two frequencies, finer than its bins.
function peak(x,lo,hi,n=16384){
 const {p,hz}=spectrum(x,rate,n);let k=Math.ceil(lo/hz)
 for(let i=k;i<hi/hz;i++)if(p[i]>p[k])k=i
 const [a,b,c]=[p[k-1],p[k],p[k+1]].map(Math.log);return (k+.5*(a-c)/(a-2*b+c))*hz
}
const centroid=x=>{const {p,hz}=spectrum(x,rate,8192);let a=0,b=0;for(let k=2;k<p.length;k++){a+=p[k]*k*hz;b+=p[k]}return a/b}
// A sound level meter set to fast, for a sound that is over at once: the loudest eighth of a second, curve A.
function loudest(x,n=6000){
 let most=0
 for(let i=0;i+n<=x.length;i+=n/4){
   const re=new Float64Array(8192),im=new Float64Array(8192);re.set(x.subarray(i,i+n));fft(re,im)
   let e=0;for(let k=1;k<4096;k++)e+=2*(re[k]**2+im[k]**2)*10**(tableA(k*rate/8192)/10)
   most=Math.max(most,e/8192/n)
 }
 return 10*Math.log10(most/4e-10)
}

// 1. A steel bar of 20 cm and 5 mm rings at 1.028 t/L² sqrt(E/rho), and then 2.757 and 5.404 times as high.
const f1=1.0279*.005/.04*Math.sqrt(205e9/7850)
{
 const {l}=listen(h=>impacts().hit(h,{at:[0,1.5,1],substance:'steel',on:'steel',size:.2,thick:.005,energy:.2,seed:3}),.9)
 const found=[1,2.757,5.404].map(k=>peak(l,f1*k*.9,f1*k*1.1))
 found.forEach((f,i)=>near(f/(f1*[1,2.757,5.404][i]),1,.03,'mode '+(i+1)+' of a steel bar'))
 note('steel bar',found.map(f=>f.toFixed(0)).join('/')+' Hz')
 // A pane of glass, 10 cm and 4 mm.
 const g=1.0279*.004/.01*Math.sqrt(70e9/2500)
 near(peak(listen(h=>impacts().hit(h,{at:[0,1.5,1],substance:'glass',on:'glass',size:.1,thick:.004,energy:.1,seed:5}),.7).l,g*.9,g*1.1)/g,1,.03,'a pane of glass')
 // Shorter is higher by the square of its length.
 near(modes('steel',.1,{thick:.005})[0][0]/modes('steel',.2,{thick:.005})[0][0],4,.35,'half the length')
}
// 2. A cup that falls off a table. .3 kg from .75 m: 2.2 J.
const cup={at:[0,.5,1],substance:'porcelain',on:'granite-grey',size:.09,energy:2.2,seed:11}
{
 const {l,r}=listen(h=>impacts().hit(h,cup),.8),level=Math.max(loudest(l),loudest(r))
 note('cup',level.toFixed(1)+' dB(A)');assert(level>72&&level<89,'a cup: '+level.toFixed(1)+' dB(A)')
 const broken=listen(h=>impacts().hit(h,{...cup,breaks:true}),1.2)
 assert(broken.shots.length>12&&broken.shots.length<=24,'pieces: '+broken.shots.length)
 const span=Math.max(...broken.shots)-Math.min(...broken.shots);assert(span>.3&&span<.75,'they land within '+span)
 // Twice the energy is 3 dB.
 near(10*Math.log10(impact({...cup,energy:4.4}).exposure/impact(cup).exposure),3.01,.01,'twice the energy')
}
// The level itself, in SI units. Steel on steel: 1.6e-4 of the blow becomes sound (Richards, Westcott and
// Jeyapalan 1979 give at most 1.5e-4 for the blow, the ringing comes on top). Half a sphere of 1 m hears it:
// joule times share times density times speed of the air over 2 pi, in Pa\u00b2 s. No source for a measured
// fall at 1 m was found.
{
 const joule=1,sel=10*Math.log10(joule*1.6e-4*1.204*343/(2*Math.PI)/4e-10),e={substance:'steel',on:'steel',size:.1,energy:joule,seed:3}
 near(10*Math.log10(impact(e).exposure/4e-10),sel,.1,'steel on steel at 1 m, by its exposure')
 // What the ears get of it, both together, at 1 m in front of them: the head takes 1.4 dB of it (as it is here, no source).
 const {l,r}=listen(h=>impacts().hit(h,{...e,at:[0,1.5,1]}),1.5),sum=x=>x.reduce((n,v)=>n+v*v,0)/rate
 const heard=10*Math.log10((sum(l)+sum(r))/2/4e-10)
 note('steel on steel, 1 J',heard.toFixed(1)+' dB for '+sel.toFixed(1));near(heard,sel-1.4,1,'steel on steel at 1 m, played')
}
// 3. Hard is bright and soft is dull, and Hertz: steel on steel touches for a tenth of a millisecond.
{
 const at=(substance,on)=>centroid(listen(h=>impacts().hit(h,{at:[0,.5,1],substance,on,size:.1,energy:1,seed:4}),.4).l)
 const [glass,wood,rubber]=[at('glass-clear','granite-grey'),at('oak','oak'),at('rubber','asphalt-worn')]
 assert(glass>1.5*wood&&wood>1.3*rubber,`brightness: glass ${glass.toFixed(0)}, wood ${wood.toFixed(0)}, rubber ${rubber.toFixed(0)}`)
 note('centroids of glass, wood, rubber',[glass,wood,rubber].map(v=>v.toFixed(0)).join('/')+' Hz')
 // A ball of 1 cm radius at 1 m/s: 2.87 (m²/(R E*² v))^.2 with E* = 205/(2 .9159) GPa.
 const m=7850*4/3*Math.PI*1e-6,t=2.87*(m*m/(.01*(205e9/2/.9159)**2))**.2
 near(contactTime(solid('steel'),solid('steel'),m,.01,1)*1e6,t*1e6,.5,'contact of two steel bodies in µs');assert(t>4e-5&&t<1.2e-4)
}
// 4. The pieces of a broken thing: how many are larger than a length falls with the power 1.6.
{
 const l=pieces(.1,3,400).map(q=>q.size).sort((a,b)=>b-a).filter(v=>v>.0061),n=l.length
 let a=0,b=0,c=0,d=0;for(let i=2;i<n;i++){const x=Math.log(l[i]),y=Math.log(i+1);a+=x;b+=y;c+=x*x;d+=x*y}
 const k=n-2;near((k*d-a*b)/(k*c-a*a),-1.6,.25,'the exponent of the pieces')
}
// 5. Thunder. The first wave needs the distance over 343 m/s, and the farther the lower and the longer.
{
 const far=[],flash=d=>({at:[0,0,d],length:6000,seed:21,time:0})
 for(const d of [100,500,8000]){
   const train=thunderTrain(flash(d),[0,1.5,0]),first=train[0].t,last=train[train.length-1].t
   assert(train.length<=24&&train.length>8,'waves: '+train.length)
   assert(train.every((q,i)=>!i||q.t>=train[i-1].t),'waves out of order')
   // The channel leans, so its nearest point may be a little nearer than its foot.
   assert(first<=d/343+.02&&first>d/343*.86,`${d} m: after ${first} s`)
   const start=Math.max(0,first-.3),one=impacts()
   const secs=Math.min(6,last-first+1.2),{l,shots}=listen(h=>one.thunder(h,flash(d)),secs,{start,each:h=>one.cause(h)})
   let on=0,top=0;for(const v of l)top=Math.max(top,Math.abs(v))
   on=l.findIndex(v=>Math.abs(v)>top*.02)/rate+start
   near(on,first,.09,'heard after')
   const due=train.filter(q=>q.t<start+secs-.1).length;assert(Math.abs(shots.length-due)<=2,`${d} m: ${shots.length} of ${due} waves were sent`)
   let rms=0;for(let i=0;i+6000<=l.length;i+=1000){let e=0;for(let k=0;k<6000;k++)e+=l[i+k]**2;rms=Math.max(rms,10*Math.log10(e/6000/4e-10))}
   far.push([d,centroid(l),last-first,rms])
 }
 note('thunder',far.map(([d,c,t,L])=>`${d} m ${L.toFixed(0)} dB ${c.toFixed(0)} Hz ${t.toFixed(1)} s`).join(', '))
 near(far[0][3],120,5,'thunder at 100 m')
 assert(far[0][1]>1.1*far[1][1]&&far[1][1]>1.4*far[2][1],'the highs do not fall with the distance: '+far.map(q=>q[1].toFixed(0)))
 assert(far[2][3]<far[0][3]-30,'far is not softer')
}
// 6. The same event is the same sound, another seed another one. Slow motion is longer.
{
 const a=JSON.stringify(impact(cup)),b=JSON.stringify(impact(cup)),c=JSON.stringify(impact({...cup,seed:12}))
 assert.equal(a,b);assert.notEqual(a,c)
 assert.equal(JSON.stringify(thunderTrain({at:[9,0,900],seed:4},[0,2,0])),JSON.stringify(thunderTrain({at:[9,0,900],seed:4},[0,2,0])))
 const h=new Hearing();h.hear({...base},{city:{population:[]},map,now:0,over:.05});h.shots.length=0;impacts().hit(h,cup);const d=h.shots[0].tones[0][4]
 h.shots.length=0;h.pace=.25;impacts().hit(h,cup);near(h.shots[0].tones[0][4]/d,4,.01,'in slow motion')
}
// 7. Whatever comes in: no holes in the numbers, every name of a substance, words for all.
{
 const {substances}=await import('../dist/substance.js')
 for(const {name} of substances)for(const size of [.004,.1,1.5])for(const breaks of [false,true]){
   const {shots}=impact({substance:name,on:name,size,energy:size*10,breaks,seed:2})
   assert(shots.length&&shots.length<=24&&shots.every(q=>q.bands.every(v=>v>=0&&v<400)&&q.tones.every(t=>t.every(Number.isFinite)&&t[0]<11000&&t[2]>=0)),name+' '+size)
 }
 assert.equal(impact({energy:0}).shots.length,0);assert(Object.values(words).every(w=>w.length<30))
}
console.log('impacts: '+said.join(', '))
