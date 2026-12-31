// Axial stations in body lengths. The profile, pigment and hinge
// weights are sampled in the resting skin, once for each mesh size.
// This way the flank markings follow the wave all the way to the tail.
import {mouth} from './swim-pose.js?v=a24778a34563'
import {loft} from './loft.js?v=a24778a34563'
import {blend,hex} from './beasts.js?v=a24778a34563'
const {sin,cos,hypot,abs,min,max,floor,PI,sqrt}=Math
const riverBack=hex('50553a'),bronze=hex('aa8b49'),cream=hex('dfd7b8'),reed=hex('534c34'),straw=hex('b58c4c')
const ink=hex('181e19'),rust=hex('b83716'),pearl=hex('f0deb8'),pupil=hex('07090a')
const ease=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
function spine(v){
 const h=max(0,min(8,(v+.5)*8)),k=min(7,floor(h))
 return [['s'+k,1-(h-k)],['s'+(k+1),h-k]]
}
function cubic(a,b,c,d,t){
 return b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a)))
}
// Parameter, axial station, centre, half-height and half-width.
const profile=[
 [0,-.421,0,0,0],[.06,-.38,0,.039,.012],[.14,-.315,.002,.046,.019],
 [.28,-.195,.006,.073,.035],[.47,-.012,.009,.103,.054],[.62,.133,.004,.116,.067],
 [.74,.248,0,.108,.064],[.81,.31,-.002,.091,.057],[.91,.408,-.006,.06,.046],
 [.97,.469,-.009,.03,.026],[1,.492,-.012,0,0]]
// Equal steps along the axis undersample the rounded ends, especially
// where the lower jaw turns back into the mouth. Use more rings there.
function stations(n,k){
 return Array.from({length:n},(_,i)=>{
   const t=(i+1)/(n+1)
   return t+k*(.5-.5*cos(PI*t)-t)
 })
}
function lip(v){return mouth.height-.011*(1-ease((v-mouth.pivot)/(mouth.lip-mouth.pivot)))}
function upper(v,y){
 // Round off the corner of the cut, then blend into the throat.
 const d=y-lip(v),a=max(0,.009-abs(d))
 return y+ease((v-.346)/.061)*(max(0,-d)+a*a/.036)
}
function section(t){
 let i=0
 while(i<profile.length-2&&t>profile[i+1][0])i++
 const b=profile[i],c=profile[i+1],a=profile[i-1]??b,d=profile[i+2]??c
 const u=(t-b[0])/(c[0]-b[0]),read=j=>cubic(a[j],b[j],c[j],d[j],u)
 // A blunt terminal cap on the upper lip. Area goes to zero
 // linearly with distance to the pole, keeping its normal axial.
 if(i===profile.length-2){
   const r=1-u
   return [c[1]-(c[1]-b[1])*r*r,c[2]+(b[2]-c[2])*r*r,b[3]*r,b[4]*r]
 }
 return [read(1),read(2),read(3),read(4)]
}
// The same staggered cells are evaluated per sample in the live
// material. Corner colours remain available to every other renderer.
function random(j,k,salt){
 let a=(Math.imul(j,6937)+Math.imul(k,83939)+salt)|0
 a^=a>>>16;a=Math.imul(a,0x7feb352d);a^=a>>>15;a=Math.imul(a,0x846ca68b)
 return (a^a>>>16)>>>8
}
function coat(q,small,[x,y,z],n,t,a){
 const {belly,side,back}=q.inks,h=sin(a)
 let c=blend(blend(side,back,ease((h-.06)*1.54)),belly,ease((-h-.16)*1.6))
 if(small){
   c=blend(blend(bronze,riverBack,ease((h-.07)*1.45)),cream,ease((-h-.18)*1.77))
   const band=Math.cos(78*z+.51*sin(42*z)+.7*h)
   const mark=ease((band-.06)*1.46)*ease(2-abs(h)*3)
   const side=ease((z+.41)*18)*ease((.335-z)*33)
   c=blend(c,ink,side*(.19+.59*mark))
   return blend(c,pearl,side*.73*ease(1-abs(h-.43)*6))
 }
 if(z>.31){
   const edge=abs(z-.312-.035*h*h-.016*h)
   return blend(c,ink,.56*max(ease((.009-edge)/.008),ease((.013-abs(y+.023+.13*(z-.43)))/.009)*ease((z-.36)*18)))
 }
 // Corner colours for the photographic renderer. As in riverInk,
 // gather the two closest columns of each of the two nearest rows.
 const angle=Math.atan2(cos(a),h)
 const y0=-angle*2.55+.37+.19*sin(37*z+.57*angle)+.13*sin(86*z-2.1*angle)
 const x0=z*24+.1+.19*sin(4.1*angle-18*z),row=floor(y0-.5)
 let rim=0,dark=0,red=0
 for(let k=row;k<=row+1;k++){
   const shift=.48*(k&1),column=floor(x0+shift-.5)
   for(let j=column;j<=column+1;j++){
     const u=random(j,k,2)/16777216,v=random(j,k,5)/16777216,size=random(j,k,3)/16777216
     const X=j+.222+.556*u-shift,Y=k+.221+.558*v
     const du=x0-X,dv=y0-Y
     const r=hypot(du+.32*(v-.5)*dv,dv*(.91+.24*u))/((.61+.78*size)*(.84+.42*size))
     const warm=X<7.108&&abs(Y-.37)>=2.52&&random(j,k,1)>=.74*16777216
     rim+=(warm?.34:.17)*ease((.278-r)/.073)
     const cover=ease((.175-r)/.058)
     if(warm)red+=cover
     else dark+=cover
   }
 }
 const on=ease((h+.46)/.28),total=dark+red
 c=blend(c,pearl,on*min(1,rim))
 return total?blend(c,blend(ink,rust,red/total),on*min(1,total)):c
}
export function riverFish(q,bones,length,matter,glass){
 const small=q.name==='minnow',tubes=[],fin=q.inks.fin
 const add=(of,part)=>tubes.push({...loft({length,matter,from:0,...part}),sees:[of]})
 add('body',{levels:[[[.09,.34,.64,.88],4],[[.07,.20,.38,.55,.70,.83,.94],6],[stations(14,.39),10],[stations(23,.61),16],[stations(44,.82),26]],
   start:PI/2,
   // Unfold the flanks at the belly. Opposite islands of the
   // chart distinguish the two coats even for scaled individuals.
   chart:([,,v],t,a)=>[length*((small?-1:1)+v),length*.08*Math.atan2(cos(a),sin(a))],
   place(t,a){
     const [v,y,d,b]=section(t)
     return [b*(small?.91:1)*cos(a),small?y+.77*d*sin(a):upper(v,y+d*sin(a)),v]
   },bones:t=>spine(min(.375,section(t)[0])),tint:(...args)=>coat(q,small,...args)})
 // The jaw, gill and eye follow the skull. Close the lower jaw
 // against the underside of the upper lip, with a dark inner lining.
 if(!small){
   bones.push(['jaw','s7',[0,mouth.height,mouth.pivot].map(v=>v*length)])
   add('mandible',{from:1,levels:[[0,0],[1,5],[stations(3,.3),8],[stations(7,.8),14],[stations(13,1),24]],bones:'jaw',start:PI/2,
     place(t,a){
       const r=sin(PI*t)**.52,h=sin(a),v=.311+(mouth.lip-.311)*t
       const width=.5*mouth.span*(1.31-.55*t)*r
       const y=lip(v)+r*(.006-.0135*(1-h)**1.48)
       return [width*cos(a),y,v]
     },chart:([,,z],t,a)=>[length*z,length*.08*sin(a)],
     tint:(p,n,t,a)=>blend(blend(q.inks.side,pearl,.6),ink,ease((sin(a)+.08)*5))})
 }
 // Fins occupy the centre of the chart. Joint to tip is u, and
 // the two sides of a ray carry equal v. The skin occupies |u|>.5.
 const rays=([x,y,z],t,a)=>[length*(.041+.2*t),length*.08*sin(a)]
 // The paired fins have a warm leading edge. Fade the root into
 // the side. A minnow has a dark fork and a bronze pectoral fan.
 const membrane=(base,support)=>([x,y,z],n,t,a)=>{
   const root=1-ease(t*3.6)
   const edge=.29*ease(1-(1+sin(a))*3)
   const hue=blend(base,support,.11+.083*sin(310*(x+y+z))+.51*root)
   return blend(hue,cream,edge+.13*t)
 }
 const rayColour=membrane(small?reed:fin,small?riverBack:q.inks.back)
 const pairColour=membrane(small?straw:fin,small?bronze:q.inks.side)
 add('caudal',{levels:[[[.075],6],[[.065,.67],8],[[.059,.27,.66],8],[[.05,.135,.31,.58,.76],12],[[.046,.115,.24,.38,.55,.71,.84],18]],start:PI/2,
   place(t,a){
     const span=min(1,sqrt(20*t))*(1-.71*t)*sqrt(1-t)
     return [.009*sin(PI*t)*cos(a),.139*span*sin(a),
       -.5+.154*t+(small?.066:.03)*(1-t)**2*(1-sin(a)**2*span)]
   },chart:(p,t,a)=>rays(p,1-t,a),bones:t=>spine(-.49+.14*t),
     tint:(p,n,t,a)=>rayColour(p,n,1-t,a)})
 const cuts=[[0,0],[1,4],[2,6],[3,8],[5,10]]
 function keel(name,z,h,extent,sweep,width,from){
   const sign=Math.sign(h)
   add(name,{from,levels:cuts,chart:rays,bones:spine(z)[0][0],
     place(t,a){
       const r=sin(PI*t)**.51
       return [.008*r*cos(a),h+extent*t,z-sweep*t-sign*width*(1.28-.8*t)*r*sin(a)]
     },tint:rayColour})
 }
 keel('dorsal',.043,small?.065:.08,small?.073:.097,.091,.093,1)
 keel('anal',-.149,small?-.037:-.05,-.056,.063,.052,2)
 if(!small)keel('adipose',-.244,.05,.046,.046,.038,2)
 function pair(name,x,y,z,from){
   add(name,{from,mirror:true,levels:cuts,chart:rays,bones:t=>spine(z-.058*t),
     place(t,a){
       const r=sin(PI*t)**.62
       return [-x-.075*t,y-.035*t+.008*r*cos(a),z-.117*t-.044*r*sin(a)]
     },tint:pairColour})
 }
 // A pectoral fin folds back along the body. Its base is just
 // inside the flank, where it shares the nearest spine joint.
 const hinge=[small?-.041:-.047,small?-.037:-.05,.272]
 const arm=hinge.map(x=>x*length)
 for(const side of ['L','R'])bones.push(['fin'+side,'s6',[side==='L'?arm[0]:-arm[0],arm[1],arm[2]]])
 add('pectoral',{from:1,mirror:true,levels:cuts,chart:rays,bones:'finL',
   place(t,a){
     const r=sin(PI*t)**.66
     return [hinge[0]-.051*t+.009*r*sin(a),hinge[1]-.032*t+.005*r*cos(a),
       hinge[2]-.126*t-.043*r*sin(a)]
   },tint:pairColour})
 pair('pelvic',.01,small?-.05:-.073,.036,3)
 // Seat an oblate globe in the cheek. Project the disc in its own
 // tangent frame. Reserve the negative inner chart for the iris.
 const X=small?.035:.042,Y=small?.014:.019,radius=small?.022:.0175
 const ca=cos(.28),sa=sin(.28),cb=cos(.32),sb=sin(.32)
 add('eye',{from:2,matter:glass,mirror:true,bones:'s7',levels:[[0,0],[0,0],[2,6],[4,12],[7,24]],
   place(t,a){
     const r=radius*sin(PI*t),u=r*cos(a),v=-r*sin(a),out=-.53*radius*cos(PI*t)
     const h=out*cb-u*sb
     return [-X-h*ca+v*sa,Y+out*sb+u*cb,.404+h*sa+v*ca]
   },chart:(p,t,a)=>[-length*(.15+.092*sin(PI*t)*cos(a)),-length*.092*sin(PI*t)*sin(a)],
   tint:(p,n,t)=>t>.79?pupil:blend(q.inks.eye,ink,.79*ease((.69-t)*8))})
 return {bones,flesh:[],tubes,chartStep:length/1280,marked:true,arm}
}
