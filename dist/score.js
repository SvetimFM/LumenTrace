// Music for a film of this place, composed for its cuts. Pure arithmetic, so node hears
// what a visitor hears.
//   pulse({seconds,seed,mood})          the beats, before anything is filmed: cut on them
//   compose({seconds,cuts,seed,mood})   the music
//   mix({parts,seconds})                music and the sound of the world together
// mood: {hour,rain,snow,people,traffic,water,altitude,lat,lon,season}. The place gives the
// key, light and weather the tempo, the mode and the instruments, the seed the melody.
// Chords begin on the cuts, and the last cut brings the one that all others lead to.
const {PI,sin,cos,exp,sqrt,abs,min,max,floor,round,pow,log10}=Math
const RATE=48000,TAU=2*PI,TOP=.76
const clamp=(x,a=0,b=1)=>min(b,max(a,x))
const hash=(a,b)=>{let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+77,0xc2b2ae35);h^=h>>>15;h=Math.imul(h,0x27d4eb2d);return (h^h>>>13)>>>0}
const dice=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
const rubs=(a,b)=>[1,11].includes(abs(a-b)%12)
const mod=(a,n)=>(a%n+n)%n
const pick=(r,list)=>list[floor(r()*list.length)]
const hertz=m=>440*pow(2,(m-69)/12)

// Steps of the scale, and roads through its chords. 5/7: the fifth chord over the
// seventh step. The last two chords before the end come from `ways`.
const modes={
 major:{steps:[0,2,4,5,7,9,11],loops:['1 5/7 6 4','1 3 4 1/3','1 6 4 2','1 1/3 4 6'],ways:['4 5','2 5','4/6 5','6 4']},
 lydian:{steps:[0,2,4,6,7,9,11],loops:['1 2/1 6 5','1 5/7 6 2','1 3 6 2'],ways:['6 5','3 5/7','2 5']},
 dorian:{steps:[0,2,3,5,7,9,10],loops:['1 4/1 3 4','1 7 4 5','1 3 7 4'],ways:['4 7','3 7','5 4']},
 minor:{steps:[0,2,3,5,7,8,10],loops:['1 6 3 7','1 4 6 5','1 3 6 4','1 5/2 6 3'],ways:['4 5','6 7','4 7/2']}
}

function character(mood={},seed=0){
 const {hour=12,rain=0,snow=0,people=.3,traffic=.3,water=0,altitude=0,lat=0,lon=0,season=''}=mood
 const r=dice(hash(seed,11))
 // 1 at noon, 0 at night. Good enough for a mood.
 const day=clamp(.5-.75*cos((hour-1)/12*PI)),wet=clamp(max(rain,.4*snow)),cold=clamp(snow+(season==='winter'?.25:0))
 const bright=clamp(day*(1-.65*wet)-(season==='autumn'?.1:0)+(season==='spring'?.08:0)),busy=clamp(.6*people+.4*traffic)
 const bpm=58+26*bright+14*busy*(.4+.6*day)-6*wet+4*(r()-.5)
 const mode=bright>.62?(water>.5||cold>.5||r()<.25?'lydian':'major'):bright>.3?(r()<.5?'dorian':'major'):r()<.25?'dorian':'minor'
 return {bright,busy,wet,cold,water:clamp(water),height:clamp(altitude/120),mode,bpm,meter:water>.5||cold>.5?3:4,
  key:hash(round(lat*20),round(lon*20))%12}
}
export function pulse({seconds=20,seed=0,mood}={}){
 const {bpm,meter}=character(mood,seed),wish=seconds*bpm/60
 // The film is a whole number of bars long, and the tempo gives way a little.
 const n=max(2,wish<2*meter?round(wish):meter*round(wish/meter)),beat=seconds/n
 const beats=Array.from({length:n},(_,i)=>i*beat)
 return {bpm:60/beat,beats,bars:beats.filter((_,i)=>i%meter===0),meter}
}

// Where the music goes: events with a time, a pitch, a force and a length.
function write({seconds,cuts=[],seed=0,mood}){
 const c=character(mood,seed),r=dice(hash(seed,23)),grid=pulse({seconds,seed,mood}),{meter}=grid,total=grid.beats.length,beat=seconds/total
 // Cuts pull the nearest beat onto themselves, and the beats between them give way evenly.
 const pins=[[0,0]]
 for(const t of [...cuts].sort((a,b)=>a-b)){
  const b=max(round(t/beat),pins.at(-1)[0]+1)
  if(t>.25&&t<seconds-.25&&b<total)pins.push([b,t])
 }
 pins.push([total,seconds])
 const time=b=>{
  let i=0
  while(i<pins.length-2&&b>=pins[i+1][0])i++
  const [a,s]=pins[i],[e,u]=pins[i+1]
  return s+(b-a)/(e-a)*(u-s)
 }
 const beats=grid.beats.map((_,i)=>time(i)),edges=pins.slice(1,-1).map(p=>p[0])
 if(!edges.length)for(let b=2*meter;b<total-meter;b+=2*meter)edges.push(b)
 if(!edges.length)edges.push(max(1,round(total*.6)))
 // Chords: each shot is divided into parts of about a bar.
 const last=edges.at(-1),parts=[]
 ;[0,...edges].forEach((a,i,all)=>{
  const b=all[i+1]??total,bars=max(1,round((b-a)/meter)),n=i===all.length-1&&bars===2?1:bars
  for(let k=0;k<n;k++){const u=a+round((b-a)*k/n),v=a+round((b-a)*(k+1)/n);if(v>u)parts.push({at:u,length:v-u,cut:!k})}
 })
 const end=parts.findIndex(p=>p.at>=last),scale=modes[c.mode],{steps}=scale,opens=steps[2]===3&&(c.height>.2||r()<.4)
 const loop=pick(r,scale.loops).split(' '),roads=scale.ways.filter(w=>w[0]!==loop[(end+1)%4][0])
 const way=opens?['4','7']:pick(r,roads).split(' ')
 parts.forEach((p,i)=>{
  const home=opens?'3':'1',left=parts.length-end
  p.name=i>=end?left>2&&i===end+1?(opens?'6':'4')+'/'+home:home:i>=end-2&&end>1?way[i-end+2]:end===1?'1':loop[i%4]
  const [root,bass]=p.name.split('/').map(n=>n-1)
  p.root=root;p.bass=bass??root
 })
 const base=48+c.key-(c.key>6?12:0),pitch=d=>base+12*floor(d/7)+steps[mod(d,7)],cls=d=>mod(pitch(d),12)
 // Voices move as little as they can and not side by side in fifths or octaves.
 const lift=round(3*c.bright+3*c.height)
 let voices=null,low=null
 parts.forEach((p,i)=>{
  const colour=i>=end||r()<.45?p.root+8:r()<.6?p.root+6:p.root,tones=[p.root,p.root+2,p.root+4,colour].map(cls),wide=i>=end
  const from=49+lift-(wide?2:0),to=69+lift+(wide?7:0),field=[]
  for(let m=from;m<=to;m++)if(tones.includes(m%12))field.push(m)
  let best=Infinity,choice
  for(const a of field)for(const b of field)if(b>a)for(const d of field)if(d>b)for(const e of field)if(e>d){
   const v=[a,b,d,e],has=t=>v.some(m=>m%12===t)
   let cost=30*!has(tones[1])+7*!has(tones[0])+3*!has(tones[2])+abs((v[0]+v[3])/2-(59+lift+(wide?2:0)))*.7
   for(let j=0;j<3;j++){const g=v[j+1]-v[j];cost+=g===1?25:g===2?3:g>9?4:0;if(v[j]<54&&g<4)cost+=5}
   for(let j=0;j<4;j++)for(let k=j+1;k<4;k++){const g=v[k]-v[j];if(g===13)cost+=18
    if(voices){const h=voices[k]-voices[j];if(g%12===h%12&&(g%12===7||g%12===0)&&v[j]!==voices[j])cost+=5}}
   if(voices)for(let j=0;j<4;j++)cost+=abs(v[j]-voices[j])*(wide?.4:1)
   if(wide)cost-=(v[3]-v[0])*.5
   if(cost<best){best=cost;choice=v}
  }
  voices=p.voices=choice
  const b=cls(p.bass)
  let m=36+b-(b>8?12:0)
  if(low!==null&&!wide&&abs(m+12-low)<abs(m-low)&&m<40)m+=12
  low=p.low=m
 })
 const notes=[],add=(voice,b,m,v,length,pan=0,late=0)=>notes.push({voice,time:max(0,time(b)+late),midi:m,force:v,length,pan})
 const span=(a,b)=>time(b)-time(a),grow=i=>i>=end?.86:.4+.6*(i+1)/max(1,end)
 // Strings hold what stays the same in the next chord.
 for(let k=0;k<4;k++)for(let i=0;i<parts.length;){
  let j=i+1
  while(j<parts.length&&parts[j].voices[k]===parts[i].voices[k]&&j!==end)j++
  const a=parts[i].at,b=parts[j-1].at+parts[j-1].length
  add('strings',a,parts[i].voices[k],.25+.75*grow(j-1),span(a,b),(k-1.5)*.36,i?-.12:0)
  Object.assign(notes.at(-1),{from:i&&i<end?1:i?.9:.35,fades:i>=end})
  i=j
 }
 const lead=c.cold>.5?'glass':c.bright>.55?'pluck':'piano',still=c.busy<.45&&c.water<.4
 parts.forEach((p,i)=>{
  const hold=span(p.at,p.at+p.length),g=grow(i)
  add('strings',p.at,p.low+12*(p.low<36),.6*g+.1,hold,0,i?-.08:0)
  notes.at(-1).fades=i>=end
  add('piano',p.at,p.low,.42+.2*g,hold+.4,-.15)
  if(i>=end||p.length>=3&&g>.7)add('piano',p.at,p.low+12,.3*g+.1,hold+.3,-.1,.018)
 })
 // A figure that goes through the chord: waves for water, a few single notes for quiet.
 const step=c.water>.4||c.bright>.55&&c.busy>.3?.5:1,figure=pick(r,[[0,2,3,4,3,2],[0,2,1,3,2,4],[0,1,2,3,4,3,2,1]])
 parts.forEach((p,i)=>{
  const wide=[p.low+12,...p.voices,p.voices[1]+12],n=round(p.length/step)
  for(let k=still?1:0;k<n;k++){
   const b=p.at+k*step
   if(i===parts.length-1&&(k>2||time(b)>seconds-2.4))break
   if(still&&r()<.35+.3*c.wet)continue
   const wave=.75+.25*sin(TAU*(k/n-.25)),m=wide[1+figure[k%figure.length]]
   if(!i&&k*step<1)continue
   add(c.bright>.45&&!still?'pluck':'piano',b,m+(c.water>.4&&k%figure.length===3&&m<70?12:0),(still?.24:.3)*wave*(.6+.5*grow(i))*(.88+.24*r()),min(3,span(p.at,p.at+p.length)*(1-k/n)+.5),.45*sin(k*1.7+i),(r()-.4)*.012)
  }
 })
 // The motif: a rhythm and a line of its own. It comes back higher, upside down and,
 // in the end, slowly.
 const beatsOf=pick(r,meter===3?[[0,1,1.5],[0,1,2],[0,.5,1,2],[0,2,2.5]]:[[0,1.5,2],[0,1,1.5,2],[0,.5,1,2.5],[0,1,3],[0,1.5,2,3]])
 const line=pick(r,[[0,1,4,3],[0,2,1,4],[4,2,3,1],[0,4,3,2],[2,1,4,2],[0,-1,2,4]]),centre=72+lift+(lead==='glass'?7:0)
 const steady=(d,p)=>{
  // The nearest step that belongs to the chord and rubs against none of its voices.
  for(const o of [0,-1,1,-2,2,-3,3])if([0,2,4].includes(mod(d+o-p.root,7))&&!p.voices.some(v=>rubs(pitch(d+o),v)))return d+o
  return d
 }
 let home=0,said=null
 while(pitch(home)<centre-3)home++
 parts.forEach((p,i)=>{
  const answer=i%2===1&&i<end,rising=i===end-1,finale=i===end
  if(i>end||answer&&!rising&&still&&r()<.3)return
  const shape=line.map((d,k)=>finale?k:answer?-d:d),stretch=finale?1.5:1,lag=+(!i&&still)
  // It begins on a note of the chord that is near its place and near the note before.
  let anchor=home,best=Infinity
  for(let d=home-4;d<home+7;d++){
   const cost=abs(d-home-(rising?2:i>1?1:0))+(said?max(0,abs(pitch(d+shape[0])-said)-4)*.8:0)+(steady(d+shape[0],p)===d+shape[0]?0:9)
   if(cost<best){best=cost;anchor=d}
  }
  const list=beatsOf.map(b=>b*stretch+lag).filter((b,k)=>b<p.length-.25&&(!answer||k<3)&&(!finale||time(p.at+b)<seconds-2.2))
  if(finale&&!list.length)list.push(0)
  let before=null
  list.forEach((b,k)=>{
   const until=list[k+1]??p.length+.5,strong=b%1===0||until-b>=1
   let d=anchor+shape[k]
   if(strong)d=steady(d,p)
   // From the fifth up to the root: nothing sounds more like the end.
   if(finale&&!k&&list.length>1&&!mod(d-p.root,7))d-=3
   if(finale&&k===list.length-1){
    // Home: the root or the fifth of the last chord, whichever is nearer.
    let root=p.root;while(pitch(root)<pitch(d)-3)root+=7
    d=abs(pitch(root)-pitch(d))<abs(pitch(root-3)-pitch(d))?root:root-3
   }
   if(d===before&&!strong)return
   before=d;said=pitch(d)
   const v=(.44+.24*grow(i))*(k?.86+.12*r():1),long=min(4,span(p.at+b,min(total,p.at+until))+(lead==='piano'?.5:.8))
   add(lead,p.at+b,pitch(d),v,long,.12,k||!p.cut?(r()-.3)*.012:0)
   if(lead!=='piano'&&strong)add('piano',p.at+b,pitch(d)-12,.3*v,long,.1,.008)
  })
 })
 // A heart for a crowd: soft, low, and gone when the harmony opens.
 if(c.busy>.4)parts.forEach((p,i)=>{
  if(!i&&end>2||i>end)return
  for(let k=0;k<(i===end?1:p.length);k++){
   add('drum',p.at+k,33,(k%2?.42:.7)*c.busy*grow(i),.5)
   if(c.busy>.65&&k%2&&i>1)add('drum',p.at+k+.5,38,.3*c.busy*grow(i),.4)
  }
 })
 // The pedal: what rubs against the next chord does not ring into it.
 for(const n of notes)if(n.voice!=='strings'&&n.voice!=='drum')for(const p of parts){
  const t=time(p.at)
  if(t>n.time+.05&&t<n.time+n.length&&[p.low,...p.voices].some(m=>rubs(m,n.midi)))n.length=t-n.time+.1
 }
 notes.sort((a,b)=>a.time-b.time||a.midi-b.midi)
 return {c,beats,bpm:60/beat,notes,chords:parts.map(p=>({time:time(p.at),name:p.name,notes:[p.low,...p.voices]})),end:time(last)}
}

// Instruments. Each fills `out` with one note and returns how many samples it is long.
const out=new Float64Array(RATE*14)
const blank=t=>{const n=min(out.length,round(t*RATE));out.fill(0,0,n);return n}
// A tone that dies away, by two multiplications a sample.
function ring(f,a,loss,n){
 const w=TAU*f/RATE,q=exp(-loss/RATE),c=2*q*cos(w),d=q*q
 n=min(n,round(9.2/loss*RATE))
 let y1=0,y0=a*sin(w)
 for(let i=0;i<n;i++){out[i]+=y1;const y=c*y0-d*y1;y1=y0;y0=y}
}
const swell=u=>.5-.5*cos(PI*clamp(u))
const soften=t=>{const n=round(t*RATE);for(let i=0;i<n;i++)out[i]*=swell(i/n)}
// A string with a felt hammer. Every partial is a pair that is slightly out of tune: one dies
// fast and gives the stroke, the other slowly and sings. Stiffness spreads the partials.
function piano({midi,force,length},r){
 const f=hertz(midi),n=blank(length+.5),stiff=max(1e-4,4e-4*pow(2,(midi-60)/9)),soft=420+1500*force
 let power=0
 for(let k=1;k<=16;k++){
  const fk=k*f*sqrt(1+stiff*k*k)
  if(fk>7000)break
  const a=abs(sin(k*PI/7.3))/k*exp(-fk/soft)*(1+.3*r())
  power+=a*a
  if(a<4e-5)continue
  for(const [part,loss,cents] of [[.72,1.6+f/500+fk*fk*9e-7,0],[.3,.32+f/1500+fk*fk*3.5e-7,.5+.6*r()]]){
   ring(fk*pow(2,cents/1200),a*part,loss,n)
  }
 }
 // The felt itself.
 let u=0,v=0
 const g=.35/sqrt(power)*pow(force,1.3)
 for(let i=0,m=2400;i<m;i++){u+=.05*((r()-.5)*exp(-i/430)-u);v+=.05*(u-v);out[i]+=v*.5*sqrt(power)*sin(PI*i/m)}
 for(let i=0;i<n;i++)out[i]*=g
 soften(.007-.004*force)
 return damp(n,.35)
}
// Bars of glass or ice: few partials, far apart.
function glass({midi,force,length}){
 const f=hertz(midi),n=blank(length+1.2)
 for(const [ratio,a,loss] of [[1,1,1.5],[1.0012,.35,1.1],[2.76,.16,4],[5.4,.05,9]])if(f*ratio<9000)ring(f*ratio,.32*a*pow(force,1.2),loss,n)
 soften(.005)
 return damp(n,.9)
}
// A plucked string as a loop (Karplus and Strong), tuned between two samples by an all-pass.
function pluck({midi,force,length},r){
 const f=hertz(midi),n=blank(length+.3),b=clamp(.44-(midi-48)*.006,.16,.46)
 const loop=RATE/f-b,N=floor(loop-.3),part=loop-N,al=(1-part)/(1+part),gain=pow(10,-3/(f*clamp(4.6-(midi-48)*.055,1.6,5)))
 const line=new Float64Array(N),dark=clamp(.08+.42*force,.1,.6)
 let low=0,mean=0
 for(let i=0;i<N;i++){low+=dark*((2*r()-1)-low);line[i]=low}
 // Plucked at a fifth of its length: every fifth partial is missing.
 const at=max(1,round(N*.21)),from=line.slice()
 for(let i=0;i<N;i++){line[i]=from[i]-.9*from[(i+N-at)%N];mean+=line[i]/N}
 let e=0
 for(let i=0;i<N;i++){line[i]-=mean;e+=line[i]*line[i]}
 const k=.3*pow(force,1.2)/sqrt(e/N)
 let x1=0,held=0,p=0
 for(let i=0;i<n;i++){
  const x=line[p],y=gain*((1-b)*x+b*x1),z=al*y+held
  held=y-al*z;out[i]=x*k;line[p]=z;x1=x;if(++p===N)p=0
 }
 soften(.0025)
 return damp(n,.25)
}
function drum({midi,force},r){
 const n=blank(.7),f=hertz(midi)
 let phase=0,u=0,v=0
 for(let i=0;i<n;i++){
  const t=i/RATE
  phase+=TAU*f*(1+.9*exp(-t/.03))/RATE
  u+=.06*(r()-.5-u);v+=.06*(u-v)
  out[i]=force*(.5*sin(phase)*exp(-t/.16)+1.2*v*exp(-t/.03))
 }
 soften(.006)
 return damp(n,.2)
}
function damp(n,tail){
 const m=min(n,round(tail*RATE))
 for(let i=1;i<=m;i++)out[n-i]*=swell((i-1)/m)
 return n
}
const strike={piano,glass,pluck,drum}

// Bowed strings: one period of the sound as a table with the resonances of a body, read by
// three players who are never quite together.
function strings(note,bus,r,bright){
 const f=hertz(note.midi),size=2048,table=new Float32Array(size+1),top=min(40,floor(9000/f)),edge=700+1100*bright*note.force+300*note.force
 let e=0
 for(let k=1;k<=top;k++){
  const h=k*f,a=pow(k,-.9)/(1+pow(h/edge,3))*(1+.8*exp(-(((h-290)/90)**2))+.5*exp(-(((h-560)/140)**2))),p=r()*TAU
  e+=a*a/2
  const C=cos(TAU*k/size),S=sin(TAU*k/size)
  let c=cos(p),s=sin(p)
  for(let i=0;i<size;i++){table[i]+=a*s;const t=c*C-s*S;s=s*C+c*S;c=t}
 }
 table[size]=table[0]
 const from=round(note.time*RATE),attack=min(note.length*.6,.55+.5*(1-note.force)),release=.9,total=note.length+release,n=min(bus.L.length-from,round(total*RATE))
 const g=.062*pow(note.force,1.4)/sqrt(e),from1=note.from??1,env=t=>swell(t/attack)*swell((total-t)/release)*(from1+(1-from1)*min(1,t/note.length))*(note.fades?exp(-t/note.length*1.6):1)
 for(const [cents,side,part] of [[-4,-.8,.5],[.4,0,1],[4.6,.8,.5]]){
  const pan=clamp(note.pan+side,-1,1),gl=part*g*cos((pan+1)*PI/4),gr=part*g*sin((pan+1)*PI/4),turn=r()*TAU,speed=4.6+r(),drift=r()*TAU
  let p=r()*size,a=0
  const step=size*f*pow(2,cents/1200)/RATE
  for(let i=0;i<n;i+=64){
   const t=i/RATE,m=min(64,n-i),b=env((i+m)/RATE),d=(b-a)/m
   const w=step*(1+.0016*min(1,t/1.2)*sin(TAU*speed*t+turn)+.0009*sin(.9*t+drift))
   for(let j=0;j<m;j++){
    const q=floor(p),x=(table[q]+(table[q+1]-table[q])*(p-q))*a,o=from+i+j
    bus.L[o]+=x*gl;bus.R[o]+=x*gr;bus.l[o]+=x*gl*.55;bus.r[o]+=x*gr*.55
    a+=d;p+=w;if(p>=size)p-=size
   }
  }
 }
}

// A hall: eight ways that lead into one another, darker at every turn.
function hall(L,R,l,r,{ring,size,level}){
 const lengths=[1447,1693,1987,2311,2659,3049,3491,3989].map(n=>round(n*size)|1),lines=lengths.map(n=>new Float32Array(n)),at=new Int32Array(8),low=new Float64Array(8),z=new Float64Array(8)
 const gain=lengths.map(n=>pow(10,-3*n/(RATE*ring))),dark=.42,wait=1152
 // Two short all-passes in front of it blur what is struck.
 const blur=[[241,.62],[631,.58],[277,.62],[557,.58]].map(([n,g])=>({b:new Float32Array(n),g,p:0}))
 const pass=(q,x)=>{const y=q.b[q.p],v=x+q.g*y;q.b[q.p]=v;if(++q.p===q.b.length)q.p=0;return y-q.g*v}
 let hl=0,hr=0
 for(let i=0;i<L.length;i++){
  let x=i<wait?0:l[i-wait],y=i<wait?0:r[i-wait]
  hl+=.018*(x-hl);hr+=.018*(y-hr)
  x=pass(blur[1],pass(blur[0],x-hl));y=pass(blur[3],pass(blur[2],y-hr))
  let sum=0
  for(let k=0;k<8;k++){const v=lines[k][at[k]];low[k]+=(1-dark)*(v*gain[k]-low[k]);z[k]=low[k];sum+=z[k]}
  sum*=.25
  for(let k=0;k<8;k++){lines[k][at[k]]=z[k]-sum+(k&1?y:x)*(k&2?-.5:.5);if(++at[k]===lengths[k])at[k]=0}
  L[i]+=level*(z[0]-z[2]+z[4]-z[6]);R[i]+=level*(z[1]-z[3]+z[5]-z[7])
 }
}

// Integrated loudness in LUFS (ITU-R BS.1770-4), for 48 kHz.
export function loudness(channels){
 const hop=RATE/10,n=channels[0].length,count=max(1,floor(n/hop)),power=new Float64Array(count)
 for(const c of channels){
  let a=0,b=0,p=0,q=0
  for(let k=0;k<count;k++){
   let e=0
   for(let i=k*hop,to=min(n,i+hop);i<to;i++){
    const u=c[i]+1.69065929318241*a-.73248077421585*b,v=1.53512485958697*u-2.69169618940638*a+1.19839281085285*b
    b=a;a=u
    const w=v+1.99004745483398*p-.99007225036621*q,y=w-2*p+q
    q=p;p=w;e+=y*y
   }
   power[k]+=e/hop
  }
 }
 const blocks=[],lufs=e=>-.691+10*log10(max(e,1e-12))
 for(let k=0;k+4<=count;k++)blocks.push((power[k]+power[k+1]+power[k+2]+power[k+3])/4)
 if(!blocks.length)blocks.push(power.reduce((a,b)=>a+b)/count)
 const mean=list=>list.length?list.reduce((a,b)=>a+b)/list.length:0,loud=blocks.filter(e=>lufs(e)>-70),gate=lufs(mean(loud))-10
 return lufs(mean(loud.filter(e=>lufs(e)>gate)))
}
// Holds back what is louder than `top`, from 5 ms before it comes, so nothing is ever cut off.
function limit(channels,top){
 const n=channels[0].length,hop=48,count=floor(n/hop)+2,g=new Float64Array(count).fill(1)
 let needed=false
 for(const c of channels)for(let i=0;i<n;i++){
  const v=abs(c[i])
  // Between two samples the wave can be higher than both.
  if(v>.7*top){const peak=max(v,abs(.5625*(c[i]+(c[i+1]??0))-.0625*((c[i-1]??0)+(c[i+2]??0))));if(peak>top){needed=true;const k=floor(i/hop);g[k]=min(g[k],top/peak)}}
 }
 if(!needed)return
 const held=g.map((_,k)=>{let m=1;for(let j=max(0,k-6);j<=min(count-1,k+6);j++)m=min(m,g[j]);return m})
 // Smooth over ±5 ms, inside the time that is held anyway.
 const smooth=held.map((_,k)=>{let s=0,w=0;for(let j=-5;j<=5;j++){const h=held[k+j];if(h!==undefined){const q=6-abs(j);s+=h*q;w+=q}}return s/w})
 for(const c of channels)for(let i=0;i<n;i++){const k=floor(i/hop),u=i/hop-k;c[i]*=smooth[k]+(smooth[k+1]-smooth[k])*u}
}

export function compose({seconds=20,cuts=[],seed=0,mood,sampleRate=RATE}={}){
 if(sampleRate!==RATE||!(seconds>=1&&seconds<=600))throw RangeError('A score is 1 to 600 seconds long, at 48 kHz')
 const {c,beats,bpm,notes,chords,end}=write({seconds,cuts,seed,mood}),n=round(seconds*RATE),r=dice(hash(seed,41))
 const bus=Object.fromEntries(['L','R','l','r'].map(k=>[k,new Float32Array(n)])),{L,R}=bus
 const send={piano:.42,glass:.6,pluck:.38,drum:.12},gain={piano:1,glass:.8,pluck:.85,drum:.75}
 for(const note of notes){
  if(note.voice==='strings'){strings(note,bus,r,c.bright);continue}
  const from=round(note.time*RATE),m=min(strike[note.voice](note,r),n-from),a=(clamp(note.pan,-1,1)+1)*PI/4,g=1.4142*gain[note.voice],gl=g*cos(a),gr=g*sin(a),s=send[note.voice]
  for(let i=0;i<m;i++){const x=out[i],u=x*gl,v=x*gr,o=from+i;L[o]+=u;R[o]+=v;bus.l[o]+=u*s;bus.r[o]+=v*s}
 }
 hall(L,R,bus.l,bus.r,{ring:2.4+1.6*c.wet+1.2*c.height+.6*(1-c.busy),size:1+.25*c.height,level:.5})
 // The hall rings out, and the film ends in silence.
 const fade=min(n,round(min(1.6,seconds*.2)*RATE)),quiet=min(fade,round(.04*RATE))
 for(const x of [L,R])for(let i=1;i<=fade;i++)x[n-i]*=i<=quiet?0:(.5-.5*cos(PI*(i-quiet)/(fade-quiet)))**1.5
 const k=pow(10,(-20-loudness([L,R]))/20)
 for(const x of [L,R])for(let i=0;i<n;i++)x[i]*=k
 limit([L,R],TOP)
 return {sampleRate:RATE,channels:[L,R],beats,bpm,notes,chords,end}
}

// parts: [{channels,gain,at,under}]. Whatever is `under` (the music) gives way by up to
// `duck` decibels while the others are louder. loudness: of the sum, if wanted.
export function mix({parts,seconds,sampleRate=RATE,duck=6,loudness:wish}){
 if(sampleRate!==RATE)throw RangeError('Mix at 48 kHz')
 const n=round(seconds*RATE),hop=480,count=floor(n/hop)+2,L=new Float32Array(n),R=new Float32Array(n)
 const power=under=>{
  const e=new Float64Array(count)
  for(const p of parts)if(!!p.under===under){
   const [a,b=a]=p.channels,at=round((p.at??0)*RATE),g=p.gain??1
   // Rumble does not cover music.
   let u=0
   for(let i=max(0,-at);i<a.length&&i+at<n;i++){const x=g*(a[i]+b[i])*.5;u+=.03*(x-u);e[floor((i+at)/hop)]+=(x-u)*(x-u)/hop}
  }
  // The ear takes a quarter of a second to make up its mind.
  return e.map((_,k)=>{let s=0,m=0;for(let j=max(0,k-12);j<=min(count-1,k+12);j++){s+=e[j];m++}return s/m})
 }
 let ride=null
 if(parts.some(p=>p.under)&&parts.some(p=>!p.under)){
  const music=power(true),world=power(false),level=music.reduce((a,b)=>a+b)/count
  let g=0
  const wanted=world.map(e=>-duck*clamp((10*log10((e+1e-9)/(level+1e-9))+6)/12))
  ride=wanted.map((_,k)=>{const w=wanted[min(count-1,k+12)];g+=(w-g)*(w<g?.07:.015);return pow(10,g/20)})
 }
 for(const p of parts){
  const [a,b=a]=p.channels,at=round((p.at??0)*RATE),g=p.gain??1,first=max(0,-at),end=min(a.length,n-at),soft=240
  for(let i=first;i<end;i++){
   const o=i+at,k=floor(o/hop),u=o/hop-k,edge=min(1,(i-first)/soft,(end-1-i)/soft),v=g*edge*(p.under&&ride?ride[k]+(ride[k+1]-ride[k])*u:1)
   L[o]+=v*a[i];R[o]+=v*b[i]
  }
 }
 if(wish!==undefined){const k=pow(10,(wish-loudness([L,R]))/20);for(const x of [L,R])for(let i=0;i<n;i++)x[i]*=k}
 limit([L,R],TOP)
 return {sampleRate:RATE,channels:[L,R]}
}
