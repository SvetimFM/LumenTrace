// Mallards use the same skeleton, forces and wing joints as other birds.
// Sweep the back, neck, skull and folded wings separately. A single line
// from tail to bill doubles back through the breast when a duck bends.
import {loft} from './loft.js?v=a24778a34563'
const {sin,cos,abs,PI,floor,min,max,sqrt}=Math
const mix=(a,b,u)=>a+(b-a)*u
const dye=(a,b,u)=>a.map((x,i)=>mix(x,b[i],u))
const tint=(c,x)=>c.map(v=>v*x)
const fade=(a,b,x)=>{
 const k=min(1,max(0,(x-a)/(b-a)))
 return k*k*(3-2*k)
}
const light=[.82,.82,.755],dark=[.012,.015,.019]
const arc=t=>-cos(t*PI)
const low=[0,0]
export function mallard(q,J,length,m,marked=false){
 const {head,long}=J
 const [bl,bh]=q.bill,K=q.inks,r=q.head*1.19
 const mottled=(x,y,z)=>{
   const bars=sin(154*y+41*z+sin(71*x))+cos(133*x-98*z)
   return dye([.083,.046,.021],[.271,.168,.083],fade(-1.6,1.8,bars))
 }
 const form=(levels,place,tint,bones,other={})=>loft({length,levels,place,tint,bones,matter:m.feather,...other})
 // Horizontal sections from belly to crown. Each row gives the
 // height, the back, the front and the half width in body lengths.
 const section=[
   [.105,-.011,-.011,0],[.14,-.171,.186,.094],[.18,-.235,.266,.132],
   [.224,-.272,.306,.151],[.255,-.30,.313,.151],[.29,-.32,.306,.14],
   [.313,-.268,.298,.124],[.33,-.173,.286,.108],[.339,-.053,.272,.098],
   [.346,.061,.265,.087],[.354,.095,.258,.075],[.37,.116,.251,.066],
   [.39,.133,.249,.057],[.413,.143,.258,.057],[.439,.156,.271,.056],
   [.461,.193,.26,.037],[.475,.231,.231,0]]
 const profile=t=>{
   const k=min(15,floor(16*t)),u=16*t-k
   const a=section[max(0,k-1)],b=section[k],c=section[k+1],d=section[min(16,k+2)]
   return b.map((v,j)=>{
     const p=.5*(c[j]-a[j]),q=.5*(d[j]-v),f=c[j]-v
     return v+u*(p+u*(3*f-2*p-q+u*(p+q-2*f)))
   })
 }
 const at=(p,n)=>[p.map(i=>i/16),n]
 const line=[1,3,5,7,9,10.7,11.35,12,14]
 const dress=[1,2.5,4,5,6,7,8,9,10.35,10.75,11.36,11.72,13,14.5]
 const rich=[1,2,3,4,5,6,7,8,9,10,10.42,10.64,10.9,11.36,11.62,12,13,14,15]
 const trunk=form([low,at(line,6),at(dress,10),at(rich,14),
   at([...rich,...[.45,1.5,2.5,3.5,4.5,5.5,6.5,7.5,8.5,9.5,11.12,12.5,13.5,14.5,15.5]].sort((a,b)=>a-b),20)],(t,a)=>{
   const [y,back,front,w]=profile(t),s=sin(a)
   const z=mix(front,back,.5+.5*s)
   return [w*cos(a)*(1-.09*s*fade(.72,.3,t)),y,z]
 },([x,y,z],n,t,a)=>{
   if(marked){
     const fleck=mottled(x,y,z)
     const throat=fade(.289,.394,y)*fade(.148,.29,z)*fade(.453,.408,y)
     return dye(fleck,[.37,.244,.127],.76*throat)
   }
   const side=dye([.51,.49,.435],[.175,.156,.141],fade(.28,.346,y))
   const chestnut=dye([.114,.046,.027],[.165,.071,.044],fade(.21,.31,y))
   let col=dye(side,chestnut,fade(.083,.154,z+.53*(y-.269)))
   col=dye(col,dark,fade(-.14,-.249,z))
   col=dye(col,light,fade(-.178,-.28,z)*fade(.243,.186,y))
   const collar=fade(10.45,10.73,16*t)*fade(11.62,11.35,16*t)*fade(.97,.57,sin(a))
   col=dye(col,dye([.006,.044,.036],[.009,.103,.062],.5-.5*sin(a*3)),fade(10.7,11.28,16*t))
   col=dye(col,light,collar)
   return tint(col,.97+.15*sin(178*y+47*z)+.084*cos(82*x-77*y))
 },t=>{
   const f=fade(.36,.635,t),g=fade(.64,.9,t)
   return g?[['neck2',g],['neck1',1-g]]:[['trunk',1-f],['neck1',f]]
 },{start:PI/2})
 const crown=form([low,[4,6],[7,8],[12,14],[18,20]],(t,a)=>{
   a+=.204*cos(a)
   const u=arc(t),w=sin(t*PI)
   return [.89*r*cos(a)*w*(1-.066*u-.09*sin(a)),head[1]+.003+r*(w*sin(a)*(.972-.07*u)+.08*u-.168*u*u),head[2]+r*(1.234*u+.015+.086*w*sin(a))]
 },([x,y,z],n,t,a)=>{
   if(marked){
     const stripe=y-head[1]-.016+.04*(z-head[2]-.024)
     let c=dye([.215,.123,.057],[.42,.295,.149],fade(-.014,.014,stripe))
     c=dye(c,[.035,.019,.01],fade(.024,.044,stripe))
     return dye(c,[.026,.012,.006],fade(.015,.004,abs(stripe)))
   }
   const side=dye([.008,.044,.047],[.021,.168,.099],fade(-.5,.75,n[1]+.22*cos(a*4)))
   return tint(side,1+.19*sin(241*y+33*x+67*z))
 },'head')
 const eye=form([low,[2,5],[3,7],[6,9],[8,14]],(t,a)=>{
   const rad=.0118*sin(t*PI)
   return [-.798*r-.008*arc(t),head[1]+.018+rad*cos(a),head[2]+.024-rad*sin(a)]
 },(p,n,t)=>t>.699?[.001,.001,.001]:t>.54?[.078,.036,.012]:[.006,.016,.01],'head',{matter:m.gloss,mirror:true})
 const beak=(x,a)=>{
   const v=sqrt(fade(0,.18,x)*fade(1,.85,x))
   const y=head[1]-.002-bl*(.212*x-.005*sin(PI*x))
   return [.96*bh*(1+.1*x)*v*cos(a),y+bh*((.177+.59*(1-x)**2)*sin(a)+.039*cos(2*a))*v,head[2]+.59*r+1.32*bl*x]
 }
 const bill=form([low,[4,6],[6,8],[9,12],[16,16]],(t,a)=>beak(.5+.5*arc(t),a),
   (p,n,t,a)=>{
     const back=sin(a),base=marked?dye([.625,.227,.039],[.053,.027,.014],fade(.29,.91,back)):K.bill
     return t>.906?dark:tint(base,.46+.66*fade(-.1,.61,back)-.22*fade(-.41,0,back)*fade(.26,0,back))
   },'head',{matter:m.horn})
 const nostril=form([low,low,[2,4],[3,6],[4,8]],(t,a)=>{
   const [x,y,z]=beak(.447+.047*arc(t),2.146-.116*sin(t*PI)*cos(a))
   return [x,y-.0001+.002*sin(t*PI)*sin(a),z]
 },()=>dark,'head',{matter:m.horn,mirror:true,from:2})
 const flight=(stations,n)=>[stations.map(x=>Math.acos(-x)/PI),n]
 const wing=form([low,flight([-.7,-.38,-.22,.32,.78],6),
   flight([-.82,-.58,-.44,-.26,-.15,.12,.52,.85],8),
   flight([-.85,-.64,-.57,-.53,-.47,-.30,-.24,-.2,-.13,.17,.51,.8,.94],10),
   flight([-.94,-.83,-.69,-.64,-.6,-.56,-.5,-.46,-.33,-.28,-.24,-.2,-.15,-.1,.09,.28,.5,.67,.81,.93,.984],16)],(t,a)=>{
   const u=arc(t),w=sin(PI*t),v=sin(a)
   // The outer edge flattens over the back. The trailing primaries
   // converge either side of the upper tail on the centreline.
   const z=long*(.471*u-.178)
   const y=.281-.004*u+.053*w*(1+.17*u)*(v+.065)
   const x=.044+.039*u+.069*w-.036*w*cos(a)-.026*w*v
   return [-x,y,z+.045*w*v]
 },([x,y,z],n,t,a)=>{
   const u=arc(t),v=sin(a)
   let col=dye([.032,.029,.026],[.217,.187,.15],fade(-.76,.37,u))
   col=dye(col,[.021,.019,.029],fade(-.56,-.81,u))
   if(marked)col=dye(col,mottled(x,y,z),.74)
   const bar=abs(u+.371-.046*v)
   const patch=dye(dye([.011,.017,.03],[.009,.031,.179],fade(.129,.091,bar)),light,fade(.127,.145,bar))
   col=dye(col,patch,fade(.201,.163,bar)*fade(.31,-.27,v))
   return tint(col,.93+.14*cos(y*282-86*z)+.21*sin(104*y+135*x))
 },'trunk',{mirror:true})
 // Thin, fluted webbing between the three forward toes. The fan
 // hinges at the foot bone, so it also meets the ground on a walk.
 const [leg,thin]=q.leg,heel=.45*thin,hip=.2*J.wide,span=.055+.25*leg
 const web=form([low,low,[4,6],[6,8],[9,12]],(t,a)=>{
   const u=.5+.5*arc(t),w=sin(PI*t),v=cos(a)
   const x=span*w*(.058+.663*u)*v
   const fork=fade(.46,.92,u)*(.5-.5*cos(PI*3.3*x/span))
   const y=heel-.002*u+.0031*w*sin(a)+.0011*w*cos(5*PI*x/span)
   return [-hip+x,y,span*((1.51*u-.42)-.197*fork)]
 },(p,n,t,a)=>t>.96?[.219,.101,.05]:tint(K.leg,.93+.23*cos(5*a)),'footL',{mirror:true,from:2,matter:m.horn})
 const thigh=form([low,low,[3,5],[4,6],[6,9]],(t,a)=>{
   const x=.5+.5*arc(t),r=sin(PI*t)*(.041-.019*x)
   return [-hip+r*cos(a),mix(J.hip[1]+.02,leg+.007,x),mix(J.hip[2],-.035,x)+1.33*r*sin(a)]
 },()=>marked?[.13,.079,.04]:[.29,.263,.218],'thighL',{mirror:true,from:2})
 // The central pair of coverts curls back over the drake's tail.
 const curl=form([low,low,[3,4],[6,5],[10,7]],(t,a)=>{
   const b=marked?1.41*t:3.53*t-.55,w=sin(PI*t),r=(marked?.021:.026)+.005*w*sin(a)
   return [.022*w*cos(a),(marked?.295:.31)-r*cos(b),-.305-((marked?.054:.063)+.006*w*sin(a))*sin(b)]
 },()=>marked?[.12,.064,.033]:dark,'trunk',{from:2})
 // Coverts along the back have wider spacing. At the neck and
 // over the crown the feathers are much smaller.
 const chart=(x,y,z)=>[y-.1*z-.32*abs(x)+.12*x+1.28*max(0,y-.34*length),
   z+.19*y-.55*abs(x)+.11*x+.83*max(0,z-.154*length)]
 const mantle=(x,y,z)=>[.77*y-.14*z-.24*abs(x),.74*z-.26*y+.31*abs(x)]
 return {body:[trunk,crown,eye,bill,nostril,curl,thigh,web],wing,chart,mantle}
}
