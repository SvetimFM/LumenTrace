// Flocks: a seek is a play to the last bit, feet do not slide, wings obey the turn, nobody
// flies into a roof, and a murmuration is held against starlings that were measured.
import assert from 'node:assert/strict'
import {squareFlock,airFlock,MODES,STRIDE} from '../dist/flock.js'
const {hypot,sin,cos,PI,max,min,abs,sqrt,tan}=Math,G=9.81,W=STRIDE
const round=a=>a-2*PI*Math.round(a/(2*PI)),said=(x,n=2)=>(+x).toFixed(n)
const pigeon={long:.33,span:.67,mass:.35,shy:3,beat:6.5,speeds:{walk:.3,fly:13}}
const air=m=>m>=MODES.flap&&m<=MODES.land,same=(a,b,why)=>{for(let i=0;i<a.length;i++)assert(Object.is(a[i],b[i]),`${why}: bird ${i/W|0}, number ${i%W}: ${a[i]}, not ${b[i]}`)}
const cpu=()=>{const u=process.cpuUsage();return (u.user+u.system)/1000}

// A square of 44 m with houses of 18 m around it, a slope, a fountain, and ledges.
const ground=(x,z)=>.02*x+.05*sin(z/3)
const free=(x,z)=>hypot(x-3,z+2)>2.5&&abs(x)<21&&abs(z)<21
const clear=(x,z)=>abs(x)>22||abs(z)>22?18:ground(x,z)
const perches=[...Array.from({length:12},(_,i)=>[-20+3*i,6,21.6,PI]),[3,2.4,-2,0]]
const home={x:0,z:0,r:13},make=o=>squareFlock({seed:.381,count:60,row:pigeon,home,ground,free,perches,clear,...o})
const flock=make(),up=flock.rises(3000)
const startles=[{time:up+70,at:[2,0,3],loud:.2},{time:up+72,at:[-6,0,3],loud:1},{time:up+110,at:[5,0,5],loud:2}]

// 1. A seek is a play. One flock is played, another is asked in a wild order, and one learns
//    of a startle only when it happens.
{
 const played=make(),late=make(),wild=make(),times=[],want=new Map()
 for(let t=up-4;t<up+150;t+=.25){times.push(t);want.set(t,played.at(t,startles).slice())}
 for(const t of times)same(late.at(t,startles.filter(s=>s.time<=t)),want.get(t),`a startle that comes at its time, ${said(t-up)} s`)
 for(let i=0;i<150;i++){const t=times[i*7919%times.length];if(i%9===0)wild.at(t+900*(i%5-2));same(wild.at(t,startles),want.get(t),`a seek to ${said(t-up)} s`)}
 for(let i=0;i<12;i++){const t=times[i*331%times.length];same(make().at(t,startles),want.get(t),`a new flock at ${said(t-up)} s`)}
}

// 2. The ground: where it may walk, no slide, heads along its way, keeps its distance.
// 3. The air: velocity, pulls, bank, roofs. Every number from the birds that are written out.
function through(f,from,to,cues,dt,visit){
 const e=1/128,a=new Float32Array(f.count*W),b=a.slice(),c=a.slice()
 for(let t=Math.round(from*128)/128;t<to;t+=dt){f.at(t-e,cues,a);f.at(t,cues,b);f.at(t+e,cues,c);visit(t,a,b,c,e)}
}
{
 const seen={slide:0,speed:0,pull:0,bank:0,near:9,modes:new Set(),aloft:[],fast:0,climb:0,over:9},since=new Map()
 let walked=0,paces=0,last=null
 through(flock,up-3,up+150,startles,5/64,(t,a,b,c,e)=>{
   for(let i=0;i<flock.count;i++){
     const o=i*W,[x,y,z,vx,vy,vz,h,,bank,m]=b.subarray(o,o+W);seen.modes.add(m)
     for(let k=0;k<W;k++)assert(Number.isFinite(b[o+k]),`number ${k} of bird ${i}`)
     if(!air(m)){
       if(m!==MODES.perch&&!perches.some(p=>hypot(p[0]-x,p[2]-z)<.01)){
         assert(free(x,z)&&hypot(x,z)<=home.r+1e-4,`a bird walks at ${said(x)}, ${said(z)}`)
         assert(abs(y-ground(x,z))<1e-4,'feet on the ground')
         for(let j=0;j<i;j++)if(b[j*W+9]<3||b[j*W+9]===MODES.preen)if(abs(b[j*W+1]-y)<1)seen.near=min(seen.near,hypot(b[j*W]-x,b[j*W+2]-z))
       }
       if(since.has(i)){seen.aloft.push(t-since.get(i));since.delete(i)}
     }else{
       if(!since.has(i))since.set(i,t)
       assert(y>ground(x,z)+.05,`a bird is ${said(y-ground(x,z))} m over the ground`)
       if(clear(x,z)>10)seen.over=min(seen.over,y-clear(x,z))
       seen.fast=max(seen.fast,hypot(vx,vy,vz));seen.climb=max(seen.climb,vy)
     }
     if(m===MODES.walk&&a[o+9]===m&&c[o+9]===m){
       // The way in the plane, against the phase times the stride.
       const way=hypot(c[o]-a[o],c[o+2]-a[o+2]),go=(c[o+10]-a[o+10])*flock.stride
       seen.slide=max(seen.slide,abs(way-go));walked++
       if(hypot(vx,vz)>.05)assert(abs(round(Math.atan2(vx,vz)-h))<.002,'it looks where it goes')
     }
     if(a[o+9]<3===c[o+9]<3&&air(m)===air(a[o+9])&&air(m)===air(c[o+9])){
       const v=hypot(vx,vy,vz);let d=0,g=0
       for(let k=0;k<3;k++){d+=((c[o+k]-a[o+k])/(2*e)-b[o+3+k])**2;g+=((c[o+3+k]-a[o+3+k])/(2*e))**2}
       if(v>1)seen.speed=max(seen.speed,sqrt(d)/v)
       seen.pull=max(seen.pull,sqrt(g)/G)
       if(air(m)&&m!==MODES.rise&&m!==MODES.land&&hypot(vx,vz)>.35*pigeon.speeds.fly){
         const turned=round(c[o+6]-a[o+6])/(2*e)
         seen.bank=max(seen.bank,abs(tan(bank)-hypot(vx,vz)*turned/G));paces++
       }
     }
   }
 })
 const long=seen.aloft.filter(t=>t>1)
 console.log(`square: aloft ${said(min(...long),1)} to ${said(max(...long),1)} s (${long.length} flights), at most ${said(seen.fast,1)} m/s, climbs ${said(seen.climb,1)} m/s, ${said(seen.pull)} g, velocity off by ${said(100*seen.speed)} %, tan(bank) off by ${said(seen.bank,3)}, slide ${said(1000*seen.slide,3)} mm in ${walked} looks, nearest on the ground ${said(seen.near)} m, ${seen.over<9?`over houses by ${said(seen.over)} m`:'never over a house'}`)
 assert(walked>2000&&paces>4000)
 assert(seen.slide<.001,'feet slide');assert(seen.speed<.02,'velocity is not the derivative of the place')
 assert(seen.pull<3,'a pull of 3 g');assert(seen.bank<.05,'the bank of a turn')
 assert(seen.near>.2,'two birds in one place');assert(seen.over>0,'a bird in a house')
 assert(min(...long)>=11&&max(...long)<=27,'12 to 25 s in the air')
 for(const m of ['stand','walk','peck','flap','glide','rise','land','preen','perch'])assert(seen.modes.has(MODES[m]),`nobody does ${m}`)
}
// 4. Who is frightened: everybody within reach is up within .6 s, the nearest first, others
//    follow, and nobody comes down beside the cause.
{
 const f=make({count:80}),s={time:up+80,at:[-4,0,4],loud:.3},was=f.at(s.time-.01,[]).slice(),reach=pigeon.shy*(1+s.loud)
 const off=new Map()
 for(let t=s.time;t<s.time+3;t+=1/60){const o=f.at(t,[s]);for(let i=0;i<80;i++)if(!off.has(i)&&air(o[i*W+9]))off.set(i,t-s.time)}
 const far=i=>hypot(was[i*W]-s.at[0],was[i*W+1],was[i*W+2]-s.at[2]),close=[...Array(80).keys()].filter(i=>far(i)<reach-.02)
 assert(close.length>2,'nobody near the cause: a poor test')
 for(const i of close)assert(off.get(i)>=.04&&off.get(i)<=.63,`a bird ${said(far(i))} m away leaves after ${off.get(i)} s`)
 const order=close.sort((a,b)=>far(a)-far(b)),half=order.length>>1,mean=l=>l.reduce((a,b)=>a+b,0)/l.length
 assert(mean(order.slice(0,half).map(i=>off.get(i)))<mean(order.slice(-half).map(i=>off.get(i))),'the nearest first')
 assert(off.size>close.length,'the others follow')
 const down=f.at(s.time+30,[s]);let nearest=99
 for(const i of off.keys())nearest=min(nearest,hypot(down[i*W]-s.at[0],down[i*W+2]-s.at[2]))
 console.log(`startle: ${close.length} within ${said(reach,1)} m, ${off.size} of 80 go up, all within ${said(max(...off.values()))} s, down again no nearer than ${said(nearest,1)} m`)
 assert(nearest>reach,'back beside the cause')
}

// 5. Birds of the air: every kind flies as fast as it should, leans as its turns ask for,
//    stays over the roofs, and is the same after a seek.
const sky=(kind,o)=>airFlock({kind,seed:5,home:{x:10,y:24,z:-5,r:90},clear:()=>20,...o})
const looks={
 gulls:[{count:9},{from:1000,to:1200,slow:5,fast:17,pull:1,beats:[.18,.42],over:0}],
 swifts:[{count:12,home:{x:0,y:20,z:0,r:40}},{from:500,to:560,slow:4.5,fast:22,pull:2.5,beats:[.4,.7],over:2}],
 skein:[{count:17,home:{x:0,y:80,z:0,r:90}},{from:100,to:160,slow:14,fast:19,pull:.2,beats:[1,1],over:30}],
 crows:[{count:3,perches:Array.from({length:9},(_,i)=>[60*sin(i*2.4),21+i%4,60*cos(i*2.4),i])},{from:0,to:420,slow:0,fast:16,pull:2.9,beats:[0,1],over:0}],
 murmuration:[{count:220,home:{x:0,y:50,z:0,r:80}},{from:478,to:484,slow:5,fast:16,pull:2.9,beats:[.6,1],over:4}],
}
for(const [kind,[o,want]] of Object.entries(looks)){
 const f=sky(kind,o),seen={pull:0,speed:0,bank:0,slow:99,fast:0,over:99,beats:0,n:0}
 through(f,want.from,want.to,[],kind==='murmuration'?17/64:9/64,(t,a,b,c,e)=>{for(let i=0;i<f.count;i++){
   const o=i*W,[,y,,vx,vy,vz,h,,bank,m]=b.subarray(o,o+W),v=hypot(vx,vy,vz),level=hypot(vx,vz);let d=0,p=0
   for(let k=0;k<W;k++)assert(Number.isFinite(b[o+k]),`${kind}: number ${k} of bird ${i}`)
   if(!air(m)||!air(a[o+9])||!air(c[o+9])){assert(y>=20,`${kind} under a roof`);continue}
   for(let k=0;k<3;k++){d+=((c[o+k]-a[o+k])/(2*e)-b[o+3+k])**2;p+=((c[o+3+k]-a[o+3+k])/(2*e))**2}
   if(v>1)seen.speed=max(seen.speed,sqrt(d)/v)
   seen.pull=max(seen.pull,sqrt(p)/G);seen.slow=min(seen.slow,v);seen.fast=max(seen.fast,v);seen.over=min(seen.over,y-20)
   if(level>.35*f.body.fly&&m!==MODES.rise&&m!==MODES.land)seen.bank=max(seen.bank,abs(tan(bank)-level*round(c[o+6]-a[o+6])/(2*e)/G))
   seen.beats+=m===MODES.flap;seen.n++
 }})
 const share=seen.beats/seen.n
 console.log(`${kind}: ${said(seen.slow,1)} to ${said(seen.fast,1)} m/s, beat ${said(100*share,0)} % of the time, ${said(seen.pull)} g, ${said(seen.over,1)} m over the roofs, velocity off by ${said(100*seen.speed)} %, tan(bank) by ${said(seen.bank,3)}`)
 assert(seen.n>100&&seen.speed<.02&&seen.pull<want.pull&&seen.bank<.06&&seen.over>want.over,kind)
 assert(seen.slow>=want.slow&&seen.fast<=want.fast,`${kind}: speed`);assert(share>=want.beats[0]&&share<=want.beats[1],`${kind}: beats`)
 const at=want.from+3.3,first=f.at(at).slice(),g=sky(kind,o);g.at(5);g.at(at+30);same(g.at(at),first,kind);same(sky(kind,o).at(at),first,kind)
}
// Geese keep their wing tips beside the wing ahead.
{
 const f=sky('skein',{count:15,home:{x:0,y:80,z:0,r:90}}),o=f.at(f.passes(1000)),h=o[6],to=(i,j)=>{const x=o[j*W]-o[i*W],z=o[j*W+2]-o[i*W+2];return [x*cos(h)-z*sin(h),x*sin(h)+z*cos(h)]}
 assert(hypot(o[0],o[2])<5,'the skein comes over home')
 let n=0
 for(let i=1;i<15;i++){const near=[...Array(15).keys()].filter(j=>j!==i).map(j=>to(i,j)).filter(([,z])=>z>.3).sort((a,b)=>hypot(...a)-hypot(...b))[0];const gap=abs(near[0])/f.body.span;assert(gap>.7&&gap<1.25,`wing tips ${said(gap)} spans apart`);n++}
 assert.equal(n,14)
}

// 6. The murmuration against starlings. Ballerini et al. 2008, "Empirical investigation of
//    starling flocks", Animal Behaviour 76:201, table 1: ten flocks of 448 to 2631 birds, nearest
//    neighbours .68 to 1.51 m apart, I2/I1 2.8+-.4, I3/I1 5.6+-1.0, no two nearer than about .38 m, the
//    thin axis upright (|I1.G| .93+-.04). And "Interaction ruling animal collective behavior
//    depends on topological rather than metric distance", PNAS 105:1232, figure 3a: gamma of
//    neighbour 1 to 7, read off the figure, is .85 .77 .63 .48 .40 .38 .24 in flock 32-06 and
//    .85 .71 .53 .33 .41 .40 .37 in 25-11: neighbours sit beside, not ahead, up to the 6.5+-.9th.
function axes(m){
 const a=m.map(r=>[...r]),v=[[1,0,0],[0,1,0],[0,0,1]]
 for(let s=0;s<12;s++)for(const [p,q] of [[0,1],[0,2],[1,2]]){
   const h=.5*Math.atan2(2*a[p][q],a[q][q]-a[p][p]),c=cos(h),d=sin(h)
   for(let k=0;k<3;k++){const x=a[k][p],y=a[k][q];a[k][p]=c*x-d*y;a[k][q]=d*x+c*y}
   for(let k=0;k<3;k++){const x=a[p][k],y=a[q][k];a[p][k]=c*x-d*y;a[q][k]=d*x+c*y}
   for(let k=0;k<3;k++){const x=v[k][p],y=v[k][q];v[k][p]=c*x-d*y;v[k][q]=d*x+c*y}
 }
 return [0,1,2].map(i=>({l:a[i][i],v:v.map(r=>r[i])})).sort((x,y)=>x.l-y.l)
}
{
 const N=400,f=sky('murmuration',{count:N,home:{x:0,y:50,z:0,r:80},clear:null}),gamma=Array(8).fill(0),r1=[],small=[],r21=[],r31=[],up=[],Q=24,none=()=>[[0,0,0],[0,0,0],[0,0,0]]
 let least=1,crossing=0
 for(let e=0;e<=10;e++){
   // Twice in each of five episodes, and once in the middle of a change.
   const o=f.at(f.episode*(20+(e>>1))+(e===10?f.episode-f.change/2:e%2?10:3)),sum=[0,0,0],go=[0,0,0],mid=[0,0,0]
   for(let i=0;i<N;i++){const v=[3,4,5].map(k=>o[i*W+k]),s=hypot(...v);for(let k=0;k<3;k++){sum[k]+=v[k]/s/N;go[k]+=v[k]/N;mid[k]+=o[i*W+k]/N}}
   least=min(least,hypot(...sum));const g=hypot(...go),V=go.map(x=>x/g),M=gamma.map(none),C=none(),near=[]
   for(let i=0;i<N;i++){
     const D=Array(Q).fill(1e9),J=Array(Q).fill(0),p=i*W
     for(let j=0;j<N;j++)if(j!==i){
       const a=o[j*W]-o[p],b=o[j*W+1]-o[p+1],c=o[j*W+2]-o[p+2],l=a*a+b*b+c*c
       if(l>=D[Q-1])continue
       let k=Q-1;for(;k&&D[k-1]>l;k--){D[k]=D[k-1];J[k]=J[k-1]}
       D[k]=l;J[k]=j
     }
     near.push(sqrt(D[0]))
     for(let a=0;a<3;a++)for(let b=0;b<3;b++)C[a][b]+=(o[p+a]-mid[a])*(o[p+b]-mid[b])/N
     // As in the papers, birds at the border do not count: two neighbours on each of six sides.
     const U=J.map((j,k)=>[0,1,2].map(a=>(o[j*W+a]-o[p+a])/sqrt(D[k]))),sides=[0,0,0,0,0,0]
     for(const u of U)for(let k=0;k<3;k++)if(abs(u[k])>.5)sides[2*k+(u[k]>0)]++
     if(sides.some(x=>x<2))continue
     M.forEach((m,n)=>{for(let a=0;a<3;a++)for(let b=0;b<3;b++)m[a][b]+=U[n][a]*U[n][b]})
   }
   near.sort((a,b)=>a-b)
   if(e===10)crossing=near[N*.02|0]
   const E=axes(C).map(x=>({l:sqrt(max(0,x.l)),v:x.v}))
   if(e<10){
     M.forEach((m,n)=>{gamma[n]+=axes(m)[0].v.reduce((s,x,k)=>s+x*V[k],0)**2/10})
     r1.push(near.reduce((a,b)=>a+b)/N);small.push(near[N*.02|0]);r21.push(E[1].l/E[0].l);r31.push(E[2].l/E[0].l);up.push(abs(E[0].v[1]))
   }
 }
 const mean=l=>l.reduce((a,b)=>a+b,0)/l.length
 console.log(`murmuration of ${N}: order at least ${said(least,3)}, nearest neighbour ${said(mean(r1))} m (.68 to 1.51), 98 % beyond ${said(mean(small))} m (.38; ${said(crossing)} m amid a change of episodes), 1 : ${said(mean(r21),1)} : ${said(mean(r31),1)} (1 : 2.8 : 5.6), thin axis ${said(mean(up))} upright (.93)`)
 console.log(`gamma of neighbours 1 to 8: ${gamma.map(x=>said(x)).join(' ')} (starlings .85 .74 .58 .41 .41 .39 .31, then 1/3: ours even out by the fifth, and in so thin a flock fall lower)`)
 assert(least>.9,'order')
 assert(mean(r1)>.68&&mean(r1)<1.51,'nearest neighbours');assert(mean(small)>.38,'an excluded zone')
 assert(mean(r21)>1.8&&mean(r21)<3.6&&mean(r31)>3.2&&mean(r31)<7,'the shape of the flock');assert(mean(up)>.9,'flocks lie flat')
 assert(gamma[0]>.5&&mean(gamma.slice(0,3))>.45,'the nearest are beside, not ahead')
 assert(mean(gamma.slice(5))<mean(gamma.slice(0,3))-.12&&mean(gamma.slice(5))<.42,'which fades with the sixth or seventh')
}

// 7. What it costs: 200 birds, sixty pictures a second, in time of the processor.
{
 const f=squareFlock({seed:9,count:200,row:pigeon,home:{x:0,z:0,r:14},ground,free,perches,clear}),out=new Float32Array(200*W),t0=f.rises(5000)+40,s=[{time:t0+8,at:[1,0,1],loud:1}]
 let a=cpu();for(let i=0;i<16;i++)f.at(3000+700*i,[],out);const seek=(cpu()-a)/16
 for(let i=0;i<600;i++)f.at(t0+i/60,s,out)
 a=cpu();for(let i=0;i<1200;i++)f.at(t0+i/60,s,out);const each=(cpu()-a)/1200
 console.log(`200 birds: ${said(each,3)} ms a picture, a seek into the unknown ${said(seek,1)} ms`)
 assert(each<.4,'a picture costs too much')
 const m=airFlock({kind:'murmuration',seed:4,count:200,home:{x:0,y:50,z:0,r:80}});m.at(9000,[],out)
 a=cpu();for(let i=1;i<=8;i++)m.at(9000+(i*50+.99)*m.episode,[],out);const far=(cpu()-a)/8
 a=cpu();for(let i=0;i<1200;i++)m.at(9000+400*m.episode+i/60,[],out);const one=(cpu()-a)/1200
 console.log(`200 starlings: ${said(one,3)} ms a picture, the longest seek ${said(far,1)} ms`)
 assert(one<.4&&far<250)
}
