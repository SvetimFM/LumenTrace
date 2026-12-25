// What rolled in the streets before today: horses in front of cabs and omnibuses,
// the first motor cars, streetcars, and the cars and buses of every decade since. The
// rows are those of vehicles.js, with `from` and `to`, the years in which one met it,
// and they join that table when somebody asks for a year (bygone()). Until then
// nobody pays for them and the table of today is what it was. Class studies: the sizes
// are published ones, no row is the design of a maker, and none carries a mark.
//   from to   when one met it in streets, not when it was made. Assumed where `source`
//             does not say
//   draw      its drawing, in place of one of the `plans` of vehicles.js
//   bare      its wheels stand beside the body, not in arches
//   open      whoever is aboard is seen from outside
//   horses    in front of it: how far to the right, where the hips are, how tall at the
//             withers. gait: trot or walk. turns: where the axle is that turns with them
//   tag       its plates by country, where those were others than today's
//   loud      how loud it is beside a car of today at the same speed: 2 is twice as loud.
//             Assumed. voice: what makes the noise (engine, hooves, rail, motor, none)
// Numbers 101 to 160. They belong to saved scenes and are append-only.
import {vehicles,asVehicle,rims} from './vehicles.js?v=e4181a4310c5'
import {finishTone} from './facts.js?v=e4181a4310c5'
import {substanceId} from './substance.js?v=e4181a4310c5'
const {abs,atan2,acos,cos,floor,hypot,max,min,PI,sin,sqrt}=Math
const each=(list,line)=>list.map(line).join('\n'),span=(n,from,to)=>Array.from({length:n},(_,i)=>+(from+(to-from)*(n>1?i/(n-1):.5)).toFixed(3))
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
const black='plastic-gloss #0c0c0e',iron='steel-painted #17181a',leather='leather-black #1c1613',wood='walnut #6b4a2c'

// --- wheels: shares of the radius, as in vehicles.js ---------------------------
const wheels={
 // An iron tyre on wooden spokes, painted like the running gear.
 wagon:`bar 0 0 0 1 .8 1 steel-painted #3a3a3c o.95
   bar 0 0 0 .955 1 .955 paint2 o.87
   box 0 0 0 .5 .9 .032 paint2 x3 @1
   box 0 0 0 .5 .9 .032 paint2 t30 x3 @2
   bar 0 0 0 .13 1.9 .13 paint2
   bar 0 0 0 .07 2.2 .07 steel-painted #1a1a1c @2`,
 // Rubber on the wooden spokes of the first cars.
 artillery:`bar 0 0 0 1 1 1 rubber #2a2a2c o.82
   bar 0 0 0 .83 .7 .83 paint2 o.84
   box 0 0 0 .36 .74 .045 paint2 x3 @1
   box 0 0 0 .36 .74 .045 paint2 t30 x3 @2
   bar .2 0 0 .2 1 .2 paint2
   bar .8 0 0 .1 .6 .1 brass @2`,
 // A pressed disc with a cap of chrome.
 disc:`bar 0 0 0 1 1 1 rubber #242426 o{r}
   bar .3 0 0 {r} .62 {r} paint
   bar .86 0 0 .4 .16 .4 chrome >.4 @1`,
 whitewall:`bar 0 0 0 1 1 1 rubber #242426 o{r}
   bar .06 0 0 .93 1 .93 rubber #e9e6dc o.74 @1
   bar .3 0 0 {r} .62 {r} paint
   bar .86 0 0 .48 .18 .48 chrome >.4 @1`,
 // A steel wheel of the eighties with a plain grey cover.
 grey:`bar 0 0 0 1 1 1 rubber #242426 o{r}
   bar .4 0 0 {r} .5 {r} steel-painted #8b9094 @1
   bar .9 0 0 .56 .1 .56 aluminium #b4b8bb >.3 @2
   bar .93 .43 0 .05 .04 .05 plastic-matte #141516 x6 @3`,
}

// --- horses ---------------------------------------------------------------------
// A horse stands with its hips at v 0. All in heights at the withers, y up, v ahead.
// Two links from the pivot to the fetlock and a third one to the hoof. Proportions of a
// harness horse as drawing books give them: as long as high, legs of six tenths.
// The shoulder blade and the hip go along with the hoof by `slide`, or no leg would reach the
// ground through a whole step.
const fore={pivot:[.75,.70],a:.438,b:.212,foot:.72,knee:1,slide:.8},hind={pivot:[.70,.03],a:.36,b:.255,foot:-.05,knee:-1,slide:.54}
export const PAST=[.115,-.045]
const legs=[['LH',hind,-1],['LF',fore,-1],['RH',hind,1],['RF',fore,1]]
// Bone 0 is what turns with the horses: shafts or a pole. Then so many for each horse.
const BONES=14
// The gaits: how far one stride goes in heights, for which share of it a hoof stands,
// how high it is lifted, and when each leg begins (LH LF RH RF).
const gaits={
 trot:{far:1.36,stand:.42,lift:.16,at:[0,.5,.5,0],bob:.014},
 walk:{far:1.02,stand:.62,lift:.075,at:[0,.25,.5,.75],bob:.008},
}
// Coats: how many are bays, blacks, chestnuts and greys is assumed.
export const coats='4a2a18 5a3420 3c2417 6b3d22 241a15 1d1815 7a4526 8f8a83 b9b3a8'.split(' ')
function horse({u=0,v=0,tall},k,cab){
 const T=tall,first=1+k*BONES
 const s=x=>+(x*T).toFixed(4),out=[]
 const at=(y,z)=>[u,s(y),v+s(z)]
 const arm=(p,q,r,look,more='')=>`arm ${p.map(s).join(' ')} ${q.map(s).join(' ')} ${s(r)} ${look} ${more}`
 const body=(name,x,y,z,w,h,l,look,more='')=>`${name} ${s(x)} ${s(y)} ${s(z)} ${s(w)} ${s(h)} ${s(l)} ${look} ${more}`
 const shift=text=>({bone:first,at:[u,0,v],text})
 out.push(shift([
  body('limb-v',0,.715,.36,.168,.47,.2,'paint3','b.12'),
  body('ball',0,.775,.0,.165,.2,.235,'paint3'),
  body('ball',0,.725,.7,.15,.215,.185,'paint3'),
  body('ball',0,.865,.6,.07,.13,.2,'paint3','@1'),
  body('limb',0,.56,-.03,.135,.2,.12,'paint3','| t-14 @2').replace('0 ',s(.055)+' '),
  body('limb',0,.62,-.255,.042,.29,.045,'hair #15110f','b.35 t-7'),
  arm([0,.93,-.15],[0,.86,-.245],.03,'paint3','@1'),
  // Harness: a collar, a pad with its girth, the breeching and the traces.
  `log 0 ${s(.83)} ${s(.8)} ${s(.158)} ${s(.028)} ${s(.2)} ${leather} o.78 t-24 @1`,
  body('ball',0,.72,.5,.176,.212,.035,leather,'@2'),
  body('box',0,.925,.5,.06,.02,.05,leather,'@2'),
  body('ball',0,.76,-.02,.171,.03,.245,leather,'@2'),
  arm([.17,.72,.78],[.19,.66,-.4],.012,leather,'| @2'),
 ].join('\n')))
 // Neck and head nod together.
 out.push({bone:first+13,at:at(.8,.74),text:[
  body('limb',0,.215,.11,.07,.33,.15,'paint3','>.42 t26'),
  body('box',0,.29,-.0,.016,.27,.035,'hair #15110f','t21 @1'),
  body('hull',0,.375,.375,.064,.098,.205,'paint3','=horse-head t50'),
  body('ball',0,.46,.285,.062,.075,.075,'paint3','@1'),
  arm([.034,.52,.27],[.045,.625,.275],.02,'paint3','>.85 | @1'),
  body('ball',.058,.42,.35,.01,.016,.016,'glass-tinted #0a0808','| @3'),
  body('box',.072,.425,.34,.005,.04,.045,leather,'| @2'),
  body('box',0,.29,.44,.069,.012,.075,leather,'t50 @2'),
  body('box',0,.46,.36,.067,.012,.09,leather,'t50 @3'),
 ].join('\n')})
 legs.forEach(([,leg,m],i)=>{
  const front=leg===fore,x=m*(front?.085:.09),b=first+1+3*i,dark='felt #1d1713'
  // From afar a leg is one piece.
  const J=pose(leg,leg.foot,0,0)
  out.push({bone:b,at:[u,J[0][0]*T,v+J[0][1]*T],text:[
   body('limb',x,-leg.pivot[0]/2,front?0:-.03,.03,leg.pivot[0]/2,.035,'paint3','>-.6 @-1'),
   body('limb',x,-leg.a*.47,0,front?.031:.033,leg.a*.6,front?.036:.042,'paint3',`>${front?-.8:-1.3} @1`),
  ].join('\n')})
  out.push({bone:b+1,at:[u,J[1][0]*T,v+J[1][1]*T],text:[
   body('ball',x,0,0,.034,.045,front?.036:.042,'paint3','@1'),
   body('limb',x,-leg.b*.5,0,.021,leg.b*.56,.028,dark,'@1'),
   body('ball',x,-leg.b,0,.026,.032,.03,dark,'@2'),
  ].join('\n')})
  const L=hypot(...PAST)
  out.push({bone:b+2,at:[u,J[2][0]*T,v+J[2][1]*T],text:[
   body('limb',x,-L*.45,0,.022,L*.5,.024,dark,'@1'),
   body('hull',x,-L*.78,.012,.036,.026,.046,'horn #2b231c'.replace('horn','plastic-matte'),'=hoof t-21 @1'),
  ].join('\n')})
 })
 return out
}
// The joints of one leg whose hoof is at `z`, so high over the ground and rolled over
// its tip by `roll`: pivot, knee or hock, fetlock, hoof.
const J=[[0,0],[0,0],[0,0],[0,0]]
function pose(leg,z,lift,roll,drop=0){
 const [py,pz]=[leg.pivot[0]-drop,leg.pivot[1]+(z-leg.foot)*leg.slide],c=cos(roll),d=sin(roll),fy=lift+PAST[0]*c-PAST[1]*d
 let fz=z+PAST[1]*c+PAST[0]*d,Fy=fy
 const {a,b}=leg,most=(a+b)*.998
 let dy=Fy-py,dz=fz-pz,l=hypot(dy,dz)
 // What a leg cannot reach it does not touch: the heel comes up first.
 if(l>most){dy*=most/l;dz*=most/l;l=most;Fy=py+dy;fz=pz+dz}
 const q=max(-1,min(1,(a*a+l*l-b*b)/(2*a*l))),w=atan2(dz,-dy)+leg.knee*acos(q)
 J[0][0]=py;J[0][1]=pz;J[1][0]=py-a*cos(w);J[1][1]=pz+a*sin(w)
 J[2][0]=Fy;J[2][1]=fz;J[3][0]=Fy-PAST[0]*c+PAST[1]*d;J[3][1]=fz-PAST[1]*c-PAST[0]*d
 return J
}
// Where every bone is after so many metres. A hoof that stands does not move over the
// ground, however fast it goes: only how high the others are lifted follows the speed.
export function team(row,way,speed,steer,out){
 const g=gaits[row.gait],lively=smooth(speed/1.1),P=row.turns??0,b=row.turns===undefined?0:max(-.6,min(.6,steer)),cb=cos(b),sb=sin(b)
 const set=(i,y,v,a)=>{const e=5*i;out[e]=y;out[e+1]=P+(v-P)*cb;out[e+2]=a;out[e+3]=b;out[e+4]=(v-P)*sb}
 set(0,0,P,0)
 row.horses?.forEach(([,z,T],k)=>{
  const first=1+k*BONES,t=way/(g.far*T)+k*.37,bob=g.bob*lively*sin(4*PI*t)
  set(first,bob*T,z,0)
  set(first+13,(.8+bob)*T,z+.74*T,.05*sin(4*PI*t+.6)*lively+(row.gait==='walk'?.07:0))
  legs.forEach(([,leg],i)=>{
   const f=((t+g.at[i])%1+1)%1,reach=g.far*g.stand
   let v,lift=0,roll=0
   if(f<g.stand){const s=f/g.stand;v=reach*(.5-s);roll=.5*smooth((s-.72)/.28)}
   else{const s=(f-g.stand)/(1-g.stand);v=reach*(smooth(s)-.5);lift=g.lift*lively*sin(PI*s)*(leg===hind?.75:1);roll=.5*(1-smooth(s/.2))+1.1*lively*sin(PI*min(1,s*1.15))}
   const J=pose(leg,leg.foot+v,lift,roll,-bob),e=first+1+3*i
   for(let j=0;j<3;j++)set(e+j,J[j][0]*T,z+J[j][1]*T,atan2(J[j][1]-J[j+1][1],J[j][0]-J[j+1][0]))
  })
 })
 return out
}
// Every hoof that comes down within the next metres: its number, how far off that is, and
// where it is beside and before the middle of the vehicle.
export function hooves(row,way,ahead,found){
 const g=gaits[row.gait]
 row.horses?.forEach(([u,z,T],k)=>legs.forEach(([,leg,m],i)=>{
  const stride=g.far*T,p=way/stride+k*.37+g.at[i],n=Math.ceil(p),off=(n-p)*stride
  if(off<=ahead)found(n*8+4*k+i,off,u+.09*m*T,z+(leg.foot+g.far*g.stand/2)*T)
 }))
}
export const bonesOf=row=>new Float32Array(5*(1+(row.horses?.length??0)*BONES))
// What the drawing of a vehicle needs besides (actors.js): bones and the coat of a horse.
const pairs=new Map(),tones=[]
export function harness(doing,row,a){
 let bones=pairs.get(row.id)
 if(!bones)pairs.set(row.id,bones=bonesOf(row))
 doing.bones=team(row,doing.way,a.speed??0,doing.steer,bones)
 doing.paint3=coatOf(a.seed??0)
}
export const coatOf=seed=>{const i=floor(seed*8171.3%1*coats.length);return tones[i]??=finishTone(parseInt(coats[i],16),substanceId('felt'))}
const drawnHorses=r=>r.horses.flatMap(([u,v,tall],k)=>horse({u,v,tall},k))
// Lines from the hands to the bits, over the pads.
const reins=(r,[u,y,v])=>each(r.horses,([x,z,T])=>`arm ${x+.1*T} ${.95*T} ${z+.5*T} ${x+.07*T} ${1.02*T} ${z+1.2*T} .006 ${leather} | @2
  arm ${u} ${y} ${v} ${x+.02} ${.955*T} ${z+.5*T} .006 ${leather} @2
  arm ${-u} ${y} ${v} ${x-.02} ${.955*T} ${z+.5*T} .006 ${leather} @2`)
const pole=(r,y,from)=>({bone:0,at:[0,0,r.turns],text:`arm 0 ${y} ${from-r.turns} 0 ${.62*r.horses[0][2]} ${r.horses[0][1]+.95*r.horses[0][2]-r.turns} .032 ${wood}
  beam -.62 ${y+.02} ${r.horses[0][1]-.42-r.turns} .62 ${y+.02} ${r.horses[0][1]-.42-r.turns} .03 ${wood} @1`})
const shafts=(r,y,from,turning=true)=>{
 const [,z,T]=r.horses[0],P=turning?r.turns:0
 return {bone:0,at:[0,0,P],text:`arm .34 ${y} ${from-P} .3 ${.63*T} ${z+.1-P} .028 paint2 |
  arm .3 ${.63*T} ${z+.1-P} .27 ${.7*T} ${z+.82*T-P} .024 paint2 |
  beam -.36 ${y} ${from+.05-P} .36 ${y} ${from+.05-P} .03 paint2 @1`}
}
const lampOf=(u,y,z)=>`box ${u} ${y} ${z} .055 .085 .055 ${black} | @1
  led ${u} ${y+.01} ${z+.01} .042 .055 .055 head |
  ball ${u} ${y+.11} ${z} .035 .04 .035 brass | @2`

// --- storeys: panels under a row of windows, for omnibuses, streetcars and buses --------
// From z0 to z1, half as wide as w: panels from y0 to y1, glass up to y2, n windows.
const storey=(z0,z1,w,y0,y1,y2,n,{body='paint',post='paint',edge=.045}={})=>{
 const m=(z0+z1)/2,l=(z1-z0)/2
 return `hull 0 ${(y0+y1)/2} ${m} ${w} ${(y1-y0)/2} ${l} ${body} =deck
  hull 0 ${(y1+y2)/2} ${m} ${w-.012} ${(y2-y1)/2} ${l-.012} pane =deck
  ${each(span(n+1,z0+.09,z1-.09),z=>`box ${w-.012} ${(y1+y2)/2} ${z} .014 ${(y2-y1)/2} ${edge} ${post} | @1`)}
  ${each([-1,1],s=>`box ${w*.84} ${(y1+y2)/2} ${m+s*(l-.004)} .06 ${(y2-y1)/2} .014 ${post} | @1`)}`
}
const roof=(z0,z1,w,y,h,look='paint2')=>`hull 0 ${y+h/2} ${(z0+z1)/2} ${w} ${h/2} ${(z1-z0)/2} ${look} =deck-roof`
// Seen through the windows a row of seats is one back from side to side.
const benches=(list,y,w=.4,u=.8,look='velvet #5a2a2a')=>each(list,z=>`box 0 ${y+.1} ${z-.2} ${u+w*.8} .36 .035 ${look} @2`)
// Lamps, plate and stop light behind, for what is as old as electric light on a car.
const behind=(u,y,z,plate,{w=.05,h=.05}={})=>`led ${u} ${y} ${z} ${w} ${h} .02 tail |
  led ${u} ${y+h*1.7} ${z} ${w*.9} ${h*.5} .018 stop | @1
  led 0 ${plate} ${z-.012} .1 .1 .006 plate @1`
// A round lamp in a ring, looking ahead.
const eye=(u,y,z,r,ring='chrome')=>`log ${u} ${y} ${z-.05} ${r} .06 ${r} ${ring} |
  ball ${u} ${y} ${z+.008} ${(r*.84).toFixed(3)} ${(r*.84).toFixed(3)} .03 head |`

// --- cars with the wheels beside the body ------------------------------------------
// bonnet: how low and high, from where to where, how wide behind. wings: how high their
// crown is. lamps: to the side, how high, radius. ring: brass or nickel.
const winged=r=>{
 const {shape:s,wide,wheel:{r:R},axis:[f,b],bonnet:[y0,y1,z0,z1,w],wings=R*2+.14,lamp,metal='chrome',board=.36,seats,dash,plates,body,doors=[],handles=[],cowl,brow,rear,wingPaint=black}=r,deep=wide/2-.115,rim=r.fender??R+.1
 return [{text:`${s?`
  hull 0 0 0 - - - paint =${s}
  hull 0 0 0 - - - pane =${s}-cabin
  hull 0 0 0 - - - paint =${s}-roof
  hull 0 0 0 - - - paint =${s}-quarter @1
  arm 0 ${cowl[0]} ${cowl[1]-.03} 0 ${brow[0]-.01} ${brow[1]-.03} .022 paint +s | @1
  ${each(r.pillars??[],([z,k])=>`box .002 ${(cowl[0]+brow[0])/2} ${z} ${k} ${(brow[0]-cowl[0])/2} .012 paint +s | @1`)}
  ${rear?`hull 0 ${rear[0]} .004 ${rear[1]} ${rear[2]} .008 glass-tinted =pillow +b @1`:''}`:''}${body?.(r)??''}
  hull 0 ${(y0+y1)/2} ${(z0+z1)/2} ${w} ${(y1-y0)/2} ${(z1-z0)/2} paint =bonnet
  box 0 ${y1+.004} ${(z0+z1)/2} .008 .008 ${(z1-z0)/2} ${metal} @2
  ${each(span(6,z0+(z1-z0)*.3,z1-(z1-z0)*.2),z=>`box ${w*.93} ${(y0+y1)/2-.04} ${z} .02 ${(y1-y0)*.22} .008 ${black} | t8 @3`)}
  hull 0 ${(y0+y1)/2+.005} ${z1+.02} ${w*.79} ${(y1-y0)/2+.02} .045 ${metal} =bonnet
  hull 0 ${(y0+y1)/2} ${z1+.05} ${w*.68} ${(y1-y0)/2-.045} .025 steel-painted #1d1f21 =bonnet @1
  rod 0 ${y1+.045} ${z1+.02} .03 .035 .03 ${metal} @2
  ${[[f,1],[b,-1]].map(([z,m])=>`hull ${deep} ${wings-.2} ${z-(r.fender?0:.03)} .115 .2 ${rim+.1} ${wingPaint} =mudguard${m<0?' r180':''} |`).join('\n')}
  arm ${deep} ${wings-.3} ${f-rim-.05} ${deep} ${board} ${f-rim-.42} .06 ${wingPaint} | @1
  box ${deep} ${board} ${(f+b)/2-.06} .13 .02 ${(f-b)/2-rim-.12} rubber #1a1a1b |
  box 0 .4 ${(f+b)/2} .3 .05 ${(f-b)/2+.35} ${black} @1
  arm -${wide/2-.12} ${R} ${f} ${wide/2-.12} ${R} ${f} .03 ${black} @2
  arm -${wide/2-.12} ${R} ${b} ${wide/2-.12} ${R} ${b} .035 ${black} @2
  ${eye(lamp[0],lamp[1],lamp[2],lamp[3],metal)}
  ${behind(r.tail[0],r.tail[1],r.tail[2],plates[1])}
  led 0 ${plates[0]} ${z1+.16} .1 .1 .006 plate @2
  ${r.bumper?`limb-u 0 ${r.bumper[0]} ${r.bumper[1]} .035 ${wide/2-.08} .02 ${metal}
  limb-u 0 ${r.bumper[0]+.02} ${r.bumper[2]} .035 ${wide/2-.1} .02 ${metal}
  arm .3 .42 ${r.bumper[1]-.3} .34 ${r.bumper[0]} ${r.bumper[1]-.02} .02 ${black} | @2`:''}
  ${each(doors,z=>`box -.0015 ${(r.sill+r.shoulder)/2} ${z} .004 ${(r.shoulder-r.sill)/2} .004 plastic-matte #060607 +s | @3`)}
  ${each(handles,z=>`limb-v .02 ${r.shoulder-.04} ${z} .012 .055 .012 ${metal} +s | @3`)}
  log ${seats[0][0]} ${dash[0]+.02} ${dash[1]-.3} .2 .013 .2 helm o.9 t${r.rake??34} driver @2
  arm ${seats[0][0]} ${dash[0]+.02} ${dash[1]-.3} ${seats[0][0]} ${dash[0]-.32} ${dash[1]+.12} .018 ${black} driver @3
  box 0 ${dash[0]} ${dash[1]} ${w+.06} .07 .03 ${wood} @3
  ${each(seats,([u,y,z,k])=>`box ${u} ${y-.3} ${z+.22} ${k} .07 .24 ${leather} @2
  hull ${u} ${y} ${z-.02} ${k} .3 .08 ${leather} =backrest r180 t9 @2`)}
  ${r.more??''}`}]
}
// Cars of one smooth body, with chrome on it. square: lamps of the eighties.
const chromed=({shape:s,wide,belt,cowl,brow,pillars=[],doors,handles,sill,shoulder,lamp,tail,rear,grille,bumper,seats,dash,plates,crown,line,square,roof:top='paint',metal='chrome',more='',ornament,mirror})=>[{text:`
  hull 0 0 0 - - - paint =${s}
  hull 0 0 0 - - - pane =${s}-cabin
  hull 0 0 0 - - - ${top} =${s}-roof
  hull 0 0 0 - - - ${top} =${s}-quarter @1
  ${crown?`limb-v ${crown[0]} ${crown[1]} ${crown[2]} ${crown[3]} ${crown[4]} ${crown[5]} paint |
  limb-v ${crown[6]} ${crown[7]} ${crown[8]} ${crown[9]} ${crown[10]} ${crown[11]} paint |`:''}
  arm 0 ${cowl[0]} ${cowl[1]-.03} 0 ${brow[0]-.008} ${brow[1]-.03} .02 ${metal} +s | @1
  ${each(pillars,([z,w])=>`box .002 ${(belt+brow[0])/2} ${z} ${w} ${(brow[0]-belt)/2} .008 ${top} +s | @1`)}
  ${square?`box ${lamp[0]} ${lamp[1]} .002 ${lamp[2]+.02} ${lamp[3]+.02} .014 ${metal} +f | @1
  led ${lamp[0]} ${lamp[1]} .006 ${lamp[2]} ${lamp[3]} .014 head +f |
  led ${lamp[0]+lamp[2]+.045} ${lamp[1]} .003 .035 ${lamp[3]} .02 turn +f | @1`:`${eye(...lamp)}
  led ${lamp[0]} ${lamp[1]-lamp[3]*1.75} ${lamp[2]} .045 .03 .02 turn | @1`}
  led ${tail[0]} ${tail[1]} .002 ${tail[2]} ${tail[3]} .014 tail +b |
  led ${tail[0]} ${tail[1]-tail[3]*1.3} .003 ${tail[2]*.9} ${tail[3]*.3} .014 stop +b | @1
  led ${tail[0]} ${tail[1]+tail[3]*1.25} .003 ${tail[2]*.8} ${tail[3]*.25} .014 turn +b | @1
  hull 0 ${rear[0]} .003 ${rear[1]} ${rear[2]} .006 glass-tinted =${square?'trapeze':'pillow'} +b @1
  hull 0 ${grille[0]} .002 ${grille[1]} ${grille[2]} .012 steel-painted #1b1c1e =${square?'block':'pillow'} +f @1
  ${each(span(grille[3],grille[0]-grille[2]*.8,grille[0]+grille[2]*.8),y=>`box 0 ${y} .012 ${grille[1]*.97} ${grille[2]*.11} .012 ${metal} +f @1`)}
  ${square?each([[bumper[0],bumper[1]],[bumper[2],bumper[3]]],([y,z])=>`hull 0 ${y} ${z} ${bumper[4]} .075 .06 ${bumper[5]??metal} =block
  box 0 ${y} ${z+(z>0?.062:-.062)} ${bumper[4]*.97} .02 .006 rubber #111213 @2`):`limb-u 0 ${bumper[0]} ${bumper[1]} .062 ${bumper[4]} .045 ${metal}
  limb-u 0 ${bumper[2]} ${bumper[3]} .062 ${bumper[4]} .045 ${metal}
  limb .36 ${bumper[0]+.05} ${bumper[1]+.03} .04 .11 .03 ${metal} | @1
  limb .4 ${bumper[2]+.05} ${bumper[3]-.03} .04 .11 .03 ${metal} | @1`}
  led 0 ${plates[0]} ${bumper[1]+.075} .1 .1 .006 plate @2
  led 0 ${plates[1]} .02 .1 .1 .006 plate +b @1
  ${line?each(line,([y,z,l,h])=>`box .006 ${y} ${z} ${l} ${h} .01 ${metal} +s | @1`):''}
  ${ornament?`arm 0 ${ornament[0]} ${ornament[1]} 0 ${ornament[0]+.045} ${ornament[1]-.24} .014 ${metal} @2`:''}
  ${mirror?`arm ${mirror[0]} ${mirror[1]} ${mirror[2]} ${mirror[0]+.06} ${mirror[1]+.09} ${mirror[2]} .008 ${metal} driver @2
  log ${mirror[0]+.06} ${mirror[1]+.12} ${mirror[2]} .055 .02 .055 ${metal} driver @2`:''}
  ${each(doors,z=>`box -.0015 ${(sill+shoulder)/2} ${z} .004 ${(shoulder-sill)/2} .004 plastic-matte #060607 +s | @3`)}
  ${each(handles,z=>`limb-v .02 ${belt-.13} ${z} .011 .06 .011 ${metal} +s | @3`)}
  arm -.05 .012 ${cowl[1]-.02} -.42 .012 ${cowl[1]-.2} .006 ${metal} +t @3
  arm .42 .012 ${cowl[1]-.02} .05 .012 ${cowl[1]-.2} .006 ${metal} +t @3
  box 0 ${belt} ${(cowl[1]+brow[1])/2-.5} ${wide*.38} .008 ${(cowl[1]-brow[1])/2+.6} plastic-matte #17181b @3
  box 0 ${dash[0]} ${dash[1]} ${wide*.37} .06 .12 paint @3
  log ${seats[0][0]} ${dash[0]+.03} ${dash[1]-.24} .205 .011 .205 helm o.91 t30 driver @3
  ${each(seats,([u,y,z,w])=>`hull ${u} ${y} ${z} ${w} .31 .09 ${square?'velvet #4a4238':'leather-brown #6a4a3a'} =backrest r180 t12 @3`)}
  ${more}`}]

// --- carriages --------------------------------------------------------------------
// A box on four wheels with doors, glass and a seat for the coachman ahead of it.
const coach=r=>{
 const {body:[z0,z1,w,y0,y1,y2],box:[bz,by],turns,windows=3}=r,m=(z0+z1)/2,l=(z1-z0)/2
 return [{text:`
  hull 0 ${(y0+y1)/2} ${m} ${w} ${(y1-y0)/2} ${l} paint =coach
  hull 0 ${(y1+y2)/2} ${m} ${w-.012} ${(y2-y1)/2} ${l-.014} pane =block
  ${each(span(windows,z0+.04,z1-.04),z=>`box ${w-.012} ${(y1+y2)/2} ${z} .014 ${(y2-y1)/2} .035 paint | @1`)}
  box 0 ${(y1+y2)/2} ${z0+.012} ${w*.98} ${(y2-y1)/2} .014 paint
  hull 0 ${y2+.05} ${m} ${w+.03} .06 ${l+.04} ${black} =deck-roof
  box 0 ${y1+.01} ${m} ${w+.008} .016 ${l+.006} paint2 @2
  box .002 ${(y0+y1)/2+.06} ${m-.3} .004 ${(y1-y0)/2-.1} .005 plastic-matte #060607 +s | @3
  box .002 ${(y0+y1)/2+.06} ${m+.3} .004 ${(y1-y0)/2-.1} .005 plastic-matte #060607 +s | @3
  limb-v .02 ${y1-.1} ${m-.22} .01 .05 .01 brass +s | @3
  box 0 ${by-.3} ${bz} .42 .24 .2 ${black}
  box 0 ${by} ${bz-.02} .44 .06 .22 ${leather}
  beam 0 ${by+.12} ${bz-.24} 0 ${by+.32} ${bz-.28} .4 ${leather} d.02 @1
  beam 0 ${by-.5} ${bz+.18} 0 ${by-.48} ${bz+.44} .4 ${black} d.018 @1
  beam 0 ${by-.48} ${bz+.44} 0 ${by-.2} ${bz+.58} .4 ${leather} d.014 @1
  arm .3 .56 ${r.front-r.base+.5} .3 .5 ${r.front-r.base-.5} .03 paint2 | b.2 @1
  arm .3 .52 ${turns+.42} .3 .5 ${turns-.42} .03 paint2 | @1
  arm -${w} ${r.axles[0][4]} ${turns} ${w} ${r.axles[0][4]} ${turns} .03 paint2 @1
  arm -${w} ${r.axles[1][4]} ${r.front-r.base} ${w} ${r.axles[1][4]} ${r.front-r.base} .03 paint2 @1
  arm 0 .5 ${turns} 0 .52 ${r.front-r.base} .04 paint2 @1
  ${lampOf(w+.04,y1+.12,z1+.06)}
  ${r.more??''}
  ${reins(r,r.levers)}`},shafts(r,r.axles[0][4]+.12,turns+.3),...drawnHorses(r)]
}
const hansom=r=>{
 const [[a,,,,R]]=r.axles
 return [{text:`
  hull 0 1.32 ${a+.04} .53 .78 .66 paint =hansom
  box 0 1.62 .004 .47 .4 .01 plastic-matte #0b0b0d +f
  box 0 .98 .006 .47 .24 .012 paint +f @1
  box .002 1.62 ${a+.0} .24 .26 .008 glass-tinted +s | @1
  hull 0 2.09 ${a-.02} .56 .035 .52 ${black} =deck-roof
  box .54 1.28 ${a+.04} .012 .012 .5 paint2 | @2
  beam 0 .72 ${a+.55} 0 .7 ${a+.95} .5 ${black} d.02
  beam 0 .7 ${a+.95} 0 1.08 ${a+1.16} .5 ${leather} d.014
  beam .6 1.36 ${a-.52} .6 1.52 ${a} .11 ${black} d.012 | @1
  beam .6 1.52 ${a} .6 1.28 ${a+.6} .11 ${black} d.012 | @1
  box 0 2.0 ${a-.72} .26 .05 .17 ${leather}
  beam 0 2.08 ${a-.88} 0 2.38 ${a-.93} .26 ${leather} d.02 @1
  arm .22 1.98 ${a-.66} .3 1.5 ${a-.42} .018 iron-none | @1
  beam 0 1.5 ${a-.72} 0 1.46 ${a-.5} .26 ${black} d.015 @1
  arm -.75 ${R} ${a} .75 ${R} ${a} .035 paint2
  arm .42 ${R+.12} ${a+.55} .42 ${R+.1} ${a-.55} .026 paint2 | @1
  ${lampOf(.6,1.62,a+.42)}
  ${reins(r,r.levers)}`.replaceAll('iron-none',iron)},shafts(r,R+.14,a+.5,false),...drawnHorses(r)]
}
// An omnibus for 26: benches inside, garden seats on the roof, stairs over the platform.
const omnibus=r=>{
 const [z0,z1]=r.body,w=.86
 return [{text:`
  hull 0 1.05 ${(z0+z1)/2} ${w} .42 ${(z1-z0)/2} paint =omnibus
  hull 0 1.96 ${(z0+z1)/2} ${w-.01} .5 ${(z1-z0)/2-.01} pane =block
  ${each(span(6,z0+.05,z1-.05),z=>`box ${w-.01} 1.96 ${z} .014 .5 .04 paint2 | @1`)}
  box 0 1.96 ${z1-.004} .84 .5 .014 paint2 @1
  box 0 1.48 ${(z0+z1)/2} ${w+.01} .03 ${(z1-z0)/2+.01} paint2 @1
  box 0 2.5 ${(z0+z1)/2-.2} 1.0 .05 ${(z1-z0)/2+.25} paint2
  box .99 2.8 ${(z0+z1)/2-.1} .012 .2 ${(z1-z0)/2+.05} paint |
  box .99 3.02 ${(z0+z1)/2-.1} .02 .015 ${(z1-z0)/2+.05} brass | @2
  word 1.006 2.8 ${(z0+z1)/2-.1} 1.0 .11 .006 plastic-gloss #f0e6c8 r90 =${r.word??"OMNIBUS"} @4
  word -1.006 2.8 ${(z0+z1)/2-.1} 1.0 .11 .006 plastic-gloss #f0e6c8 r-90 =${r.word??"OMNIBUS"} @4
  ${each(span(5,z0+.25,z1-.35),z=>`box .52 2.92 ${z} .38 .025 .17 ${wood} | @2
  box .52 3.24 ${z-.2} .38 .2 .02 ${wood} | @1`)}
  box 0 .62 ${z0-.32} .8 .03 .34 ${wood}
  arm .86 .68 ${z0-.62} .8 3.4 ${z0-.5} .016 brass | @1
  ${each([0,1,2,3,4,5,6],i=>`box ${-.66+i*.19} ${.88+i*.25} ${z0-.3-.1*sin(i*.6)} .13 .012 .26 ${iron} driver @2`)}
  beam -.72 .95 ${z0-.62} .5 2.8 ${z0-.62} .13 paint d.012 driver @1
  box 0 1.78 ${z1+.12} .5 .4 .14 paint
  box 0 2.42 ${z1+.05} .5 .05 .2 ${leather}
  beam 0 1.6 ${z1+.2} 0 1.56 ${z1+.62} .46 ${wood} d.02
  beam 0 1.56 ${z1+.62} 0 1.78 ${z1+.78} .46 paint2 d.016
  arm .36 .6 ${r.front-r.base+.62} .36 .52 ${r.front-r.base-.62} .035 paint2 | @1
  arm -.85 .69 ${r.front-r.base} .85 .69 ${r.front-r.base} .035 paint2 @1
  arm -.8 .48 ${r.front} .8 .48 ${r.front} .035 paint2 @1
  ${lampOf(.6,1.9,z1+.3)}
  ${reins(r,r.levers)}`},pole(r,.62,r.turns+.1),...drawnHorses(r)]
}
const bed=(z0,z1,w,y,h)=>`box 0 ${y} ${(z0+z1)/2} ${w} .04 ${(z1-z0)/2} ${wood}
  box ${w} ${y+h/2} ${(z0+z1)/2} .02 ${h/2} ${(z1-z0)/2} paint |
  box 0 ${y+h/2} ${z1} ${w} ${h/2} .02 paint
  box 0 ${y+h/2} ${z0} ${w} ${h/2} .02 paint
  ${each(span(4,z0+.1,z1-.1),z=>`box ${w+.02} ${y+h/2-.04} ${z} .018 ${h/2+.05} .03 paint2 | @2`)}`
const goods=(z0,z1,y)=>`hull -.3 ${y+.3} ${z0+.4} .3 .3 .34 linen #b9a883 =pillow
  hull .34 ${y+.24} ${z0+.36} .27 .24 .3 linen #a8966e =pillow
  rod -.34 ${y+.36} ${(z0+z1)/2+.05} .26 .36 .26 oak #7a5a38 b.1
  rod .3 ${y+.36} ${(z0+z1)/2+.02} .26 .36 .26 oak #6d4e30
  bar .3 ${y+.36} ${(z0+z1)/2+.02} .001 .001 .001 oak @4
  box .25 ${y+.24} ${z1-.45} .34 .24 .28 pine #a58457
  box -.36 ${y+.2} ${z1-.42} .24 .2 .26 pine #94744a @1`
const dray=r=>{
 const [z0,z1]=r.body,b=r.front-r.base
 return [{text:`${bed(z0,z1,.86,1.02,.3)}
  ${goods(z0,z1-.5,1.06)}
  box 0 1.42 ${z1-.2} .62 .04 .17 ${wood}
  arm .55 1.05 ${z1-.12} .55 1.4 ${z1-.2} .02 ${iron} | @1
  beam 0 1.0 ${z1} 0 .86 ${z1+.34} .6 ${wood} d.02
  arm .4 .86 ${b+.6} .4 .8 ${b-.6} .04 paint2 | @1
  arm 0 .72 ${r.front} 0 .74 ${b} .05 paint2 @1
  arm -.75 .6 ${b} .75 .6 ${b} .04 paint2 @1
  arm -.75 .45 ${r.front} .75 .45 ${r.front} .04 paint2 @1
  box 0 .78 ${r.front} .5 .08 .1 paint2 @1
  ${reins(r,r.levers)}`},shafts(r,.72,r.front+.3),...drawnHorses(r)]
}
const tipcart=r=>{
 const [z0,z1]=r.body,[[a,,,,R]]=r.axles
 return [{text:`${bed(z0,z1,.66,.98,.44)}
  ${goods(z0-.05,z1-.35,1.0)}
  box 0 1.46 ${z1-.1} .66 .03 .15 ${wood}
  arm -.8 ${R} ${a} .8 ${R} ${a} .04 paint2
  arm .5 .9 ${z0} .5 .9 ${z1} .035 paint2 | @1
  ${reins(r,r.levers)}`},shafts(r,.92,z1-.1,false),...drawnHorses(r)]
}
// A closed van behind one horse: bakers, laundries, the post.
const bakers=r=>{
 const [z0,z1]=r.body,b=r.front-r.base,m=(z0+z1)/2
 return [{text:`
  hull 0 1.62 ${m-.12} .72 .74 ${(z1-z0)/2-.12} paint =van-body
  box .002 1.7 ${m-.12} .7 .3 .006 paint2 +s | @1
  box 0 2.38 ${m} .76 .025 ${(z1-z0)/2} ${black}
  arm .7 1.0 ${z1-.02} .7 2.36 ${z1} .02 paint2 | @1
  box 0 1.36 ${z1-.38} .6 .04 .16 ${leather}
  box 0 .94 ${z1-.12} .7 .03 .3 ${wood}
  beam 0 .94 ${z1+.16} 0 1.3 ${z1+.26} .66 paint d.016
  arm .38 .72 ${b+.5} .38 .66 ${b-.5} .03 paint2 | @1
  arm -.7 .55 ${b} .7 .55 ${b} .035 paint2 @1
  arm -.66 .44 ${r.front} .66 .44 ${r.front} .035 paint2 @1
  ${lampOf(.76,1.75,z1-.3)}
  ${reins(r,r.levers)}`},shafts(r,.6,r.front+.3),...drawnHorses(r)]
}
// What one person pushes or pulls between two shafts.
const barrow=()=>[{text:`
  box 0 .78 .32 .5 .025 .92 ${wood}
  box .5 .87 .32 .015 .08 .92 paint |
  box 0 .87 1.24 .5 .08 .015 paint
  arm .3 .74 1.1 .27 .92 -.72 .022 paint2 |
  arm .3 .72 -.42 .32 .05 -.46 .02 paint2 | @1
  arm -.55 .46 .35 .55 .46 .35 .022 ${iron}
  arm .42 .48 .35 .42 .76 .35 .02 ${iron} | @1
  box -.24 .97 .9 .2 .16 .26 pine #a58457
  box .24 .95 .86 .22 .14 .28 pine #94744a
  ball .22 1.1 .86 .2 .08 .25 linen #8a9a4a @1
  ball -.24 1.12 .9 .17 .07 .22 linen #b0502e @1
  hull .02 .98 .24 .4 .2 .32 linen #a8966e =pillow
  hull -.1 .93 -.32 .3 .12 .22 linen #6f6a52 =pillow @1`}]
const rickshaw=r=>{
 const [[a,,,,R]]=r.axles
 return [{text:`
  hull 0 .74 ${a+.02} .36 .2 .34 paint =coach
  box 0 .95 ${a-.02} .33 .05 .24 velvet #7a1f22
  beam 0 .98 ${a-.27} 0 1.45 ${a-.36} .34 velvet #7a1f22 d.04
  beam 0 1.4 ${a-.42} 0 1.74 ${a-.36} .38 ${black} d.02
  beam 0 1.74 ${a-.36} 0 1.92 ${a-.05} .38 ${black} d.02
  beam 0 1.92 ${a-.05} 0 1.86 ${a+.34} .38 ${black} d.02
  arm .38 1.02 ${a+.1} .38 1.86 ${a+.32} .01 ${iron} | @1
  arm .38 1.02 ${a+.05} .38 1.88 ${a-.1} .01 ${iron} | @1
  box 0 .5 ${a+.52} .28 .02 .18 ${wood}
  arm .37 1.0 ${a-.25} .37 1.0 ${a+.2} .02 paint | @1
  beam .46 1.0 ${a-.4} .46 1.2 ${a} .07 ${black} d.01 | @1
  beam .46 1.2 ${a} .46 1.0 ${a+.42} .07 ${black} d.01 | @1
  arm -.45 ${R} ${a} .45 ${R} ${a} .02 ${iron}
  arm .3 .62 ${a-.2} .28 .56 ${a+.5} .018 paint |
  arm .28 .56 ${a+.5} .28 .86 ${a+2.0} .018 paint |
  arm -.28 .86 ${a+2.0} .28 .86 ${a+2.0} .016 paint
  rod .3 .72 ${a+.55} .05 .08 .05 rice-none | @2`.replaceAll('rice-none','linen #f0e6cc')}]
}
// --- streetcars -----------------------------------------------------------------------
const trolley=(y,z,l)=>`rod 0 ${y+.08} ${z} .09 .08 .09 ${iron} @1
  arm 0 ${y+.12} ${z} 0 5.3 ${z-l} .022 ${iron}`
// One motor truck, a saloon with a raised roof, an open platform at either end.
const tram1900=r=>{
 const L=r.long/2,e=L-1.25,w=r.wide/2
 return [{text:`${storey(-e,e,w-.04,.78,1.5,2.3,6,{post:'paint2'})}
  ${roof(-L+.05,L-.05,w,2.36,.2,'paint2')}
  hull 0 2.68 0 ${w*.5} .13 ${e*.92} pane =block
  ${roof(-e*.95,e*.95,w*.58,2.79,.14,'paint2')}
  box 0 .74 0 ${w-.06} .05 ${e} ${black}
  ${each([1,-1],s=>`box 0 .74 ${s*(e+.58)} ${w*.86} .04 .6 ${wood}
  hull 0 1.18 ${s*(L-.12)} ${w*.86} .42 .06 paint =deck
  log 0 1.24 ${s*(L-.04)} .11 .04 .11 brass
  led 0 1.24 ${s*(L+.002)} .08 .08 .01 ${s>0?'head':'tail'}
  arm ${w*.84} 1.55 ${s*(L-.12)} ${w*.86} 2.36 ${s*(L-.12)} .022 brass | @1
  arm ${w*.88} .8 ${s*(e+.12)} ${w*.88} 2.34 ${s*(e+.12)} .018 brass | @1
  box ${w*.8} .42 ${s*(e+.55)} .2 .02 .3 ${wood} | @1
  rod -.3 1.3 ${s*(L-.35)} .09 .3 .09 brass @1`)}
  box 0 2.62 ${L-.1} .55 .12 .03 ${black} @1
  word 0 2.62 ${L-.06} .46 .075 .006 plastic-gloss #f0e6c8 =${r.word} @2
  log .22 1.62 ${L-.36} .19 .012 .19 helm o.86 t84 @1
  rod .22 1.2 ${L-.36} .018 .42 .018 brass @1
  box 0 .5 0 .85 .16 1.35 ${iron}
  box .8 .3 0 .03 .05 2.2 ${wood} | @1
  beam -.8 .22 ${e+.9} .8 .22 ${e+.9} .06 ${iron} @1
  beam -.8 .22 ${-e-.9} .8 .22 ${-e-.9} .06 ${iron} @1
  led .5 2.3 0 .05 .012 ${e*.8} inside | @1
  box .55 1.12 0 .28 .04 ${e*.9} ${wood} | @2
  ${trolley(2.93,.2,3.2)}`}]
}
// Two bogies, closed ends, doors with folding leaves.
const tram1925=r=>{
 const L=r.long/2,w=r.wide/2
 return [{text:`${storey(-L,L,w,.72,1.6,2.45,11,{post:'paint2'})}
  box 0 1.62 0 ${w+.006} .035 ${L-.3} paint2 @1
  ${roof(-L+.02,L-.02,w-.01,2.45,.42,'paint2')}
  box 0 .66 0 ${w-.04} .08 ${L-.4} ${black}
  ${each([L-1.05,-.55,.55],z=>`${each([0,-.36,.36],d=>`box ${w+.004} 1.5 ${z+d} .012 .86 .03 ${black} driver-none @1`)}
  box ${w+.002} 1.02 ${z} .008 .34 .34 glass-tinted driver-none @1`)}
  log 0 1.24 ${L+.02} .15 .05 .15 chrome
  ball 0 1.24 ${L+.05} .12 .12 .03 head
  led .85 1.05 ${-L-.004} .06 .06 .01 tail | 
  led .85 1.22 ${-L-.004} .05 .04 .01 stop | @1
  box 0 2.68 ${L-.02} .62 .13 .05 ${black} @1
  word 0 2.68 ${L+.034} .52 .085 .006 plastic-gloss #f0e6c8 =${r.word} @2
  ${each([1,-1],s=>`box 0 .42 ${s*r.front} .8 .14 1.1 ${iron}
  beam -.95 .3 ${s*(L-.08)} .95 .3 ${s*(L-.08)} .08 ${iron} @1`)}
  led .5 2.42 0 .05 .012 ${L*.85} inside | @1
  ${benches(span(9,-L+1.7,L-2.2),1.2,.4,.72,`${wood}`)}
  box 0 1.1 ${L-.4} .8 .1 .2 ${black} @3
  rod .3 1.3 ${L-.5} .02 .12 .02 brass | @3
  ${trolley(2.87,.4,3.4)}`.replaceAll('driver-none','driver')}]
}
// --- buses ----------------------------------------------------------------------------
const snout=(z0,z1,y0,y1,w,u=0,metal='chrome')=>`hull ${u} ${(y0+y1)/2} ${(z0+z1)/2} ${w} ${(y1-y0)/2} ${(z1-z0)/2} paint =bonnet
  hull ${u} ${(y0+y1)/2} ${z1+.02} ${w*.8} ${(y1-y0)/2+.03} .05 ${metal} =bonnet
  hull ${u} ${(y0+y1)/2-.02} ${z1+.055} ${w*.68} ${(y1-y0)/2-.06} .025 steel-painted #1d1f21 =bonnet @1`
const wingsOf=(z,R,u,w=.17,look=black)=>`hull ${u} ${R*2-.1} ${z-.04} ${w} .24 ${R+.24} ${look} =wing |`
// A single deck behind a bonnet. open: a platform without a door behind.
const bonnetBus=r=>{
 const L=r.long/2,w=r.wide/2,nose=L-1.35,back=r.open?-L+1.15:-L,H=r.high,R=r.axles[0][4],f=r.front
 return [{text:`${storey(back,nose,w-.02,.62,1.42,2.2,r.windows,{post:r.post??'paint2',body:'paint'})}
  ${roof(-L+.02,nose+.12,w-.01,2.2,H-2.2,'paint2')}
  box 0 1.44 ${(back+nose)/2} ${w-.01} .03 ${(nose-back)/2} paint2 @1
  box 0 .56 ${(back+nose)/2} ${w-.1} .07 ${(nose-back)/2} ${black}
  ${snout(nose-.05,L-.12,.62,1.42,.46,0,r.metal)}
  ${eye(.62,1.12,L-.3,.12,r.metal??'chrome')}
  ${wingsOf(f,R,w-.18)}
  arm ${w-.18} .5 ${f-R-.2} ${w-.18} .42 ${f-R-.6} .08 ${black} | @1
  box 0 2.42 ${nose+.12} .6 .13 .04 ${black} @1
  word 0 2.42 ${nose+.166} .52 .09 .006 plastic-gloss #f4efe0 =${r.word} @2
  limb-u 0 .5 ${L-.04} .05 ${w-.25} .035 ${r.metal??'chrome'}
  led 0 .68 ${L-.02} .1 .1 .006 plate @2
  ${r.open?`box 0 .44 ${back-.52} ${w-.12} .04 .58 ${wood}
  hull 0 .95 ${-L+.06} ${w-.1} .45 .05 paint =deck
  box ${w-.1} .95 ${back-.85} .02 .45 .22 paint |
  arm -${w-.12} 1.42 ${-L+.06} ${w-.12} 1.42 ${-L+.06} .02 brass @1
  arm ${w-.1} .5 ${-L+.08} ${w-.1} 2.2 ${-L+.1} .022 ${iron} | @1
  arm ${w-.1} .5 ${back-.3} ${w-.1} 2.2 ${back-.3} .018 brass | @1
  arm ${w-.1} .98 ${back-.05} ${w-.1} .92 ${back-.6} .008 ${iron} driver @2
  led .7 .72 ${-L-.004} .06 .06 .014 tail | 
  led .7 .86 ${-L-.004} .05 .03 .014 stop | @1
  led 0 .8 ${-L-.012} .1 .1 .006 plate @1
  ball -.2 2.36 ${-L+.3} .06 .03 .06 inside @1`:`hull 0 1.85 .004 .5 .22 .008 glass-tinted =pillow +b @1
  led .8 .9 .004 .06 .07 .014 tail +b |
  led .8 1.05 .004 .05 .04 .014 stop +b | @1
  led 0 .9 .012 .1 .1 .006 plate +b @1`}
  ${each(r.open?[]:[[nose-.55,.36]],([z,d])=>`${each([0,-d,d],k=>`box ${w} 1.45 ${z+k} .014 .82 .03 ${black} driver @1`)}
  box ${w-.012} 1.0 ${z} .012 .38 ${d} glass-tinted driver @1`)}
  led .5 2.18 ${(back+nose)/2} .05 .012 ${(nose-back)*.4} inside | @1
  ${benches(span(r.windows,back+.6,nose-1.5),1.05)}
  arm -.14 1.5 ${nose+.012} -.5 1.52 ${nose+.012} .008 ${black} @3
  box 0 1.36 ${nose-.2} ${w-.12} .1 .14 ${black} @3
  log -.62 1.42 ${nose-.42} .24 .014 .24 helm o.9 t44 driver @2`}]
}
// An upper storey over it, half a cab beside the engine and an open platform behind.
const twoDecks=r=>{
 const L=r.long/2,w=r.wide/2,nose=L-1.72,back=-L+1.12,R=r.axles[0][4]
 return [{text:`${storey(back,nose,w-.01,.45,1.3,1.98,5,{post:'paint'})}
  ${storey(-L,L-.32,w-.01,2.12,2.86,3.52,8,{post:'paint'})}
  box 0 2.06 ${-.1} ${w-.004} .075 ${L-.2} paint2
  box 0 2.84 ${-.16} ${w-.004} .025 ${L-.2} paint2 @1
  ${roof(-L+.01,L-.33,w-.02,3.52,r.high-3.52,'paint')}
  box 0 .36 -.2 ${w-.12} .08 ${L-.6} ${black}
  ${snout(nose-.02,L-.1,.52,1.42,.4,.42,'chrome').replaceAll('hull .42','hull .42').split('\n').map(l=>l+' driver').join('\n')}
  hull -.56 .98 ${(nose+L-.4)/2} .57 .5 ${(L-.4-nose)/2} paint =block driver
  hull -.56 1.72 ${(nose+L-.42)/2} .55 .3 ${(L-.42-nose)/2} pane =block driver
  box -.02 1.72 ${L-.44} .03 .3 .03 paint driver @1
  box -1.1 1.72 ${L-.44} .03 .3 .03 paint driver @1
  ${eye(.86,.98,L-.3,.12)}
  ${wingsOf(r.front,R,w-.17,.16,black)}
  box .1 2.36 ${L-.32} .72 .16 .03 ${black} @1
  word .1 2.36 ${L-.286} .6 .1 .006 plastic-gloss #f4efe0 =CENTRE @2
  limb-u 0 .5 ${L-.04} .045 ${w-.2} .03 ${black} @1
  led 0 .62 ${L-.01} .1 .1 .006 plate @2
  box 0 .4 ${back-.55} ${w-.04} .035 .56 ${wood}
  box -.72 1.25 ${back-.55} .42 .85 .55 paint driver
  box -.15 1.25 ${-L+.04} .2 .85 .04 paint driver @1
  rod 1.02 1.25 ${-L+.1} .022 .85 .022 plastic-gloss #efe9da driver
  rod .1 1.25 ${back-.12} .016 .85 .016 chrome driver @1
  ${each([0,1,2,3],i=>`box -.35 ${.6+i*.22} ${back-.9+i*.16} .18 .015 .12 ${iron} driver @2`)}
  hull 0 3.2 ${-L-.002} .62 .24 .01 glass-tinted =block @1
  led .84 .72 ${-L-.004} .055 .07 .014 tail | 
  led .84 .9 ${-L-.004} .05 .04 .014 stop | @1
  led -.62 .8 ${-L-.012} .1 .1 .006 plate driver @1
  led .5 1.96 -.2 .05 .012 ${L*.6} inside | @1
  led .5 3.5 -.1 .05 .012 ${L*.75} inside | @1
  ${benches(span(5,back+.6,nose-.4),.95)}
  ${benches(span(8,-L+1.1,L-1.2),2.56)}
  log -.56 1.35 ${L-.86} .23 .014 .23 helm o.9 t48 driver @2`}]
}
// The first motor bus for a crowd: an open upper deck, the driver out in the wind.
const openTop=r=>{
 const L=r.long/2,w=r.wide/2,nose=L-2.35,back=-L+.85,R=r.axles[0][4]
 return [{text:`${storey(back,nose,w-.09,.78,1.6,2.52,5,{post:'paint2'})}
  box 0 2.6 ${(back+nose)/2-.1} ${w-.03} .06 ${(nose-back)/2+.45} paint2
  box ${w-.03} 3.08 ${(back+nose)/2-.1} .014 .36 ${(nose-back)/2+.4} paint |
  box 0 3.08 ${nose+.3} ${w-.04} .36 .014 paint
  word ${w-.012} 3.08 ${(back+nose)/2-.1} 1.35 .15 .006 plastic-gloss #f0e6c8 r90 =${r.word} @4
  word ${-w+.012} 3.08 ${(back+nose)/2-.1} 1.35 .15 .006 plastic-gloss #f0e6c8 r-90 =${r.word} @4
  arm ${w-.03} 3.77 ${nose+.3} ${w-.03} 3.77 ${back-.3} .014 brass | @1
  ${each(span(6,back+.1,nose-.35),z=>`box .52 3.12 ${z} .4 .025 .18 ${wood} | @1
  box .52 3.44 ${z-.22} .4 .2 .02 ${wood} | @1`)}
  box 0 .58 -.2 .42 .1 ${L-.5} ${black}
  box 0 .62 ${back-.42} ${w-.12} .035 .42 ${wood}
  ${each([0,1,2,3,4,5,6,7],i=>`box ${-.74+i*.18} ${.88+i*.23} ${back-.42-.08*sin(i*.52)} .12 .012 .28 ${iron} driver @2`)}
  beam -.8 .95 ${back-.74} .55 2.85 ${back-.74} .14 paint d.012 driver @1
  arm .82 .66 ${back-.72} .8 3.7 ${back-.6} .018 brass driver @1
  hull 0 1.05 ${nose+.35} ${w-.12} .32 .36 paint =block
  box 0 1.45 ${nose+.32} ${w-.16} .07 .24 ${leather}
  box 0 1.78 ${nose+.1} ${w-.18} .28 .05 ${leather} @1
  box 0 1.16 ${nose+.88} .52 .3 .03 paint
  box 0 .72 ${nose+.7} .7 .03 .4 ${wood} @1
  ${snout(nose+.9,L-.08,.7,1.32,.4,0,'brass')}
  ${eye(.6,1.2,L-.42,.11,'brass')}
  hull ${w-.24} .98 ${r.front} .13 .09 .56 ${black} =wing | @1
  led .72 1.1 ${back-.86} .05 .05 .014 tail | 
  led 0 .78 ${back-.87} .1 .1 .006 plate @1
  arm -.75 ${R} ${r.front} .75 ${R} ${r.front} .035 ${iron} @1
  arm -.75 .5 ${r.front-r.base} .75 .5 ${r.front-r.base} .045 ${iron} @1
  log -.42 1.52 ${nose+.72} .23 .014 .23 helm o.88 t40 driver @1
  arm -.42 1.52 ${nose+.72} -.42 1.0 ${nose+.92} .02 brass driver @1`}]
}
// A box with flat glass and round corners: buses from the fifties to the nineties.
const boxBus=r=>{
 const L=r.long/2,w=r.wide/2,H=r.high,g=r.glass??[1.32,2.3],m=r.metal??'chrome',mask=r.mask
 return [{text:`${storey(-L,L,w-.004,.4,g[0],g[1],r.windows,{post:r.post??m,edge:r.edge??.03})}
  ${roof(-L+.01,L-.01,w-.012,g[1],H-g[1],r.lid??'paint2')}
  ${each(r.bands??[g[0]-.02],y=>`box 0 ${y} 0 ${w+.004} .022 ${L-.35} ${m} @1`)}
  box 0 .36 0 ${w-.08} .07 ${L-.2} ${black}
  box 0 ${(g[0]+g[1])/2} ${L-.006} .025 ${(g[1]-g[0])/2} .012 ${m} @1
  ${mask?`hull 0 ${mask[0]} ${L+.004} ${w*.92} ${mask[1]} .012 ${black} =block @1`:`${each(span(4,.72,1.0),y=>`limb-u 0 ${y} ${L+.012} .014 ${w*.62} .012 ${m} @1`)}`}
  ${r.square?`led ${w-.32} .82 ${L+.012} .15 .085 .014 head |
  led ${w-.1} .82 ${L-.004} .05 .06 .02 turn | @1`:`${eye(w-.36,.84,L+.02,.11,m)}
  led ${w-.16} 1.06 ${L+.002} .035 .035 .014 turn | @1`}
  box 0 ${g[1]+.14} ${L-.02} .8 .13 .03 ${black} @1
  word 0 ${g[1]+.14} ${L+.014} .66 .09 .006 plastic-gloss #ffe9b0 =${r.word} @2
  limb-u 0 .5 ${L+.02} .07 ${w-.1} .05 ${m}
  limb-u 0 .5 ${-L-.02} .07 ${w-.1} .05 ${m}
  led 0 .62 ${L+.075} .1 .1 .006 plate @2
  hull 0 ${(g[0]+g[1])/2+.05} ${-L-.002} .75 .32 .01 glass-tinted =pillow @1
  led ${w-.24} 1.0 ${-L-.004} .07 .1 .014 tail | 
  led ${w-.24} 1.2 ${-L-.004} .06 .05 .014 stop | @1
  led ${w-.24} .82 ${-L-.004} .06 .05 .014 turn | @1
  led 0 .85 ${-L-.012} .1 .1 .006 plate @1
  ${each(span(4,.7,.98),y=>`box 0 ${y} ${-L-.002} .55 .02 .01 ${black} @2`)}
  ${each(r.doors,([z,d])=>`box ${w-.002} 1.42 ${z} .01 .96 ${d} glass-tinted driver @1
  ${each([0,-d,d],k=>`box ${w+.004} 1.42 ${z+k} .014 .98 .028 ${black} driver @1`)}`)}
  led .5 ${g[1]-.02} 0 .05 .012 ${L*.85} inside | @1
  ${benches(span(r.windows,-L+.9,L-2.4),1.05)}
  arm .15 ${H-.55} ${L-.05} .15 2.2 ${L+.05} .01 ${black} @4
  arm -.1 ${g[0]+.04} ${L+.012} -.6 ${g[0]+.08} ${L+.012} .009 ${black} | @3
  box 0 ${g[0]-.12} ${L-.4} ${w-.12} .1 .2 ${black} @3
  log -.62 ${g[0]-.02} ${L-.62} .24 .014 .24 helm o.9 t58 driver @2
  hull -.62 1.2 ${L-1.36} .23 .36 .07 ${leather} =backrest r180 driver @3`}]
}
// The body of an open car: a tub with doors, two benches and a top on hoops.
const tub=({front,tubs:[z0,z1,w,y0,y1],hood,rail='brass'})=>`
  hull 0 ${(y0+y1)/2} ${(z0+z1)/2} ${w} ${(y1-y0)/2} ${(z1-z0)/2} paint =tub
  box 0 ${y1-.004} ${(z0+z1)/2-.05} ${w*.86} .012 ${(z1-z0)/2*.82} plastic-matte #0b0b0c @1
  ${hood?`beam 0 ${hood} ${z1-.05} 0 ${hood+.06} ${z1-.75} ${w} ${leather} d.014
  beam 0 ${hood+.06} ${z1-.75} 0 ${hood+.03} ${z0+.15} ${w} ${leather} d.014
  beam 0 ${hood+.03} ${z0+.15} 0 ${y1+.02} ${z0+.02} ${w} ${leather} d.014
  arm ${w-.02} ${y1} ${z1-.02} ${w-.02} ${hood} ${z1-.06} .012 ${iron} | 
  arm ${w-.02} ${y1} ${z0+.75} ${w-.02} ${hood+.04} ${z1-.8} .012 ${iron} | @1
  arm ${w-.02} ${y1} ${z0+.55} ${w-.02} ${hood+.03} ${z0+.2} .012 ${iron} | @1
  hull 0 ${(y1+hood)/2} ${z1-.03} ${w-.04} ${(hood-y1)/2} .008 pane =block`:''}`
const crew4=(u,y,v,b)=>[['drive',-u,y,v],['sit*',u,y,v],['sit*',u,y+.03,b],['sit*',-u,y+.03,b]]

// A lorry with a wooden bed.
const lorry=r=>{
 const L=r.long/2,w=r.wide/2,f=r.front,R=r.axles[0][4],b=f-r.base
 return [{text:`
  ${snout(1.2,L-.25,.66,1.32,.43,0,'steel-painted #22262a')}
  ${wingsOf(f,R,w-.2)}
  arm ${w-.2} .55 ${f-R-.2} ${w-.2} .48 ${f-R-.55} .1 ${black} | @1
  box ${w-.2} .48 .72 .13 .02 .5 ${black} | @1
  hull 0 1.02 .72 .8 .38 .5 paint =deck
  hull 0 1.68 .72 .78 .3 .48 pane =block
  ${each([1.2,.24],z=>`box .77 1.68 ${z} .025 .3 .025 paint | @1`)}
  hull 0 2.05 .72 .82 .075 .56 paint =deck-roof
  ${bed(-L,.1,w-.02,1.02,.5).replaceAll('paint |','paint2 |').replaceAll('.02 paint\n','.02 paint2\n')}
  ${goods(-L,-.35,1.06)}
  box 0 .7 -.2 .34 .09 ${L-.35} ${black}
  arm -.8 ${R} ${b} .8 ${R} ${b} .06 ${black} @1
  arm -.75 ${R} ${f} .75 ${R} ${f} .04 ${black} @1
  ${eye(.56,1.02,L-.36,.115,'steel-painted #22262a')}
  limb-u 0 .52 ${L-.05} .05 ${w-.15} .035 ${black}
  ${behind(.62,.82,-L-.005,.8)}
  led 0 .64 ${L-.01} .1 .1 .006 plate @2
  box .002 1.02 .5 .004 .3 .004 plastic-matte #060607 +s | @3
  log -.36 1.42 .92 .22 .013 .22 helm o.9 t40 driver @2
  hull 0 1.24 .34 .7 .34 .07 ${leather} =backrest r180 t6 @2`}]
}
// A van of one piece behind a bonnet.
const panel=({tubs:[z0,z1,w]})=>`
  hull 0 1.27 ${(z0+z1)/2} ${w} .8 ${(z1-z0)/2} paint =van-body
  hull 0 .86 ${z1+.4} ${w-.04} .4 .42 paint =deck
  hull 0 1.54 ${z1+.36} ${w-.07} .3 .4 pane =block
  hull 0 1.93 ${z1+.34} ${w-.04} .12 .46 paint =deck-roof
  box ${w-.08} 1.54 ${z1+.74} .03 .3 .03 paint | @1
  box 0 1.54 ${z1+.75} .014 .3 .02 paint @1
  box .3 1.5 ${z0-.002} .2 .16 .006 glass-tinted | @1
  box 0 1.2 ${z0-.003} .005 .6 .004 plastic-matte #060607 @2`
// One wheel in front, a cab for one and a small bed.
const trike=r=>{
 const L=r.long/2,w=r.wide/2,f=r.front
 return [{text:`
  hull 0 .66 .62 .5 .3 .6 paint =deck
  hull 0 .74 1.14 .36 .26 .3 paint =bonnet
  hull 0 .43 ${f-.02} .13 .13 .34 paint =wing
  hull 0 1.14 .58 .48 .22 .5 pane =block
  ${each([1.06,.1],z=>`box .47 1.14 ${z} .022 .22 .022 paint | @1`)}
  hull 0 1.39 .55 .52 .06 .56 paint2 =deck-roof
  ${bed(-L,-.02,w-.02,.6,.32)}
  ${goods(-L,-.42,.64).split('\n').slice(0,3).join('\n').replaceAll('.3 .3 .34','.26 .22 .3')}
  box 0 .42 -.35 .3 .08 ${L-.5} ${black}
  arm -.56 .24 ${f-r.base} .56 .24 ${f-r.base} .03 ${black} @1
  ${eye(.4,.84,1.2,.075)}
  ${behind(.5,.5,-L-.004,.46,{w:.04,h:.035})}
  led 0 .6 ${L-.02} .1 .1 .006 plate @2
  led .34 .66 1.26 .03 .03 .02 turn | @1
  led .5 .4 ${-L-.004} .035 .025 .014 turn | @1
  log 0 1.06 .82 .17 .012 .17 helm o.88 t42 @2
  box 0 .58 .34 .4 .05 .2 ${leather} @2
  hull 0 .84 .1 .4 .24 .05 ${leather} =backrest r180 t6 @2`}]
}

// --- the rows --------------------------------------------------------------------------
const rows=[
 // Horses. long goes from the nose to the tail board, that of the carriage and of a
 // horse 1.55 to 1.7 m at the withers (as long as high, and its neck) counted up.
 {id:101,name:'hansom',label:'Hansom cab',from:1836,to:1920,plan:'hitch',draw:hansom,open:true,cloth:'enamel',loud:1.5,voice:'hooves',top:3.4,gait:'trot',wears:['coachman'],
  long:4.42,wide:1.82,high:2.45,base:2.0,front:.72,axles:[[-1.28,0,0,0,.69]],tyre:1.38,tread:.05,rim:'wagon',horses:[[0,.16,1.56]],
  source:'Hansom cab of the late 19th century: 2450 mm high, 1820 mm wide, 4100 mm from the seat to the ends of its shafts (Science Museum Group, co25602). The wheel is assumed',
  colours:'141416+b98a2a 141416+7a1f1c 1c2436+c9a227 241a14+a8321f',levers:[.07,2.42,-1.6],crew:[['drive',0,2.05,-2.0],['sit*',.2,1.08,-1.22],['sit*',-.2,1.08,-1.22]]},
 {id:102,name:'growler',label:'Four-wheeled cab',from:1836,to:1925,plan:'hitch',draw:coach,open:true,cloth:'enamel',loud:1.6,voice:'hooves',top:3,gait:'trot',wears:['coachman'],
  long:5.4,wide:1.7,high:2.2,base:1.72,front:-.36,axles:[[-.36,1,0,0,.44],[-2.08,0,0,0,.56]],turns:-.36,tyre:1.12,tread:.045,rim:'wagon',horses:[[0,.66,1.56]],
  source:'A closed carriage for four with a box for the coachman. All of its size is assumed, from photographs of cabs beside people',
  body:[-2.62,-.72,.6,.56,1.3,1.98],box:[-.42,1.44],levers:[.08,1.72,.1],crew:[['drive',.0,1.5,-.46],['sit*',.26,.98,-2.2],['sit*',-.26,.98,-2.2]],
  colours:'141416+8a6a2a 1c2436+b98a2a 26301f+c9a227 3a1614+b98a2a',more:'box 0 2.18 -1.7 .5 .02 .55 steel-painted #17181a @1'},
 {id:103,name:'brougham',waits:true,label:'Brougham',from:1839,to:1918,plan:'hitch',draw:coach,open:true,cloth:'enamel',loud:1.4,voice:'hooves',top:3.6,gait:'trot',wears:['coachman'],
  long:4.98,wide:1.62,high:1.98,base:1.55,front:-.4,axles:[[-.4,1,0,0,.43],[-1.95,0,0,0,.53]],turns:-.4,tyre:1.06,tread:.04,rim:'wagon',horses:[[0,.42,1.62]],
  source:'A private closed carriage for two. Smaller than the cab for four that was made after it. Assumed',
  body:[-2.38,-1.12,.56,.56,1.24,1.84],windows:2,box:[-.6,1.3],levers:[.08,1.6,-.1],crew:[['drive',0,1.36,-.64],['sit*',.24,.94,-1.98]],
  colours:'101114+8f1f1c 14203a+c9a227 1f2d22+b98a2a 3a1218+141416 101114+101114'},
 {id:104,name:'horse-bus',label:'Omnibus',from:1855,to:1914,plan:'hitch',draw:omnibus,open:true,cloth:'enamel',halts:true,loud:2,voice:'hooves',top:3,gait:'trot',wears:['coachman','driver'],
  long:7.3,wide:2.2,high:3.45,base:2.45,front:.1,axles:[[.1,1,0,0,.48],[-2.35,0,0,0,.69]],turns:.1,tyre:1.38,tread:.07,rim:'wagon',horses:[[-.44,1.42,1.6],[.44,1.42,1.58]],body:[-3.0,-.2],
  source:'"Garden seat" omnibus of 1881: 14 ft 10.5 in long, 11 ft 6 in high, for 28 people (London Transport Museum, 1981/526). With its pole and horses 7.2 m (1:8 model 1992/209). Before 1881 the seats on the roof ran along it. Width and wheelbase assumed',
  levers:[.1,2.8,.36],crew:[['drive',0,2.49,-.12],['sit*',.36,2.96,-.55],['sit*',.7,2.96,-.55],['sit*',-.52,2.96,-1.1],['sit*',.52,2.96,-1.65],['sit*',-.34,2.96,-2.2],['sit*',-.7,2.96,-2.2],['sit*',.4,2.96,-2.75],['ride',.45,.68,-3.3]],
  colours:'8f1f1c+e9dfc4 2f4a2c+e9dfc4 c9a227+6b1a16 23406b+e9dfc4 e4dcc6+7a1f1c'},
 {id:105,name:'dray',waits:true,label:'Dray',from:1800,to:1950,plan:'hitch',draw:dray,open:true,cloth:'steel-painted',loud:2.2,voice:'hooves',top:1.7,gait:'walk',wears:['worker'],
  long:5.86,wide:1.9,high:1.5,base:1.8,front:-.3,axles:[[-.3,1,0,0,.45],[-2.1,0,0,0,.56]],turns:-.3,tyre:1.12,tread:.075,rim:'wagon',horses:[[0,.72,1.7]],body:[-2.92,.02],
  source:'A flat goods wagon for one heavy horse. Assumed',levers:[.1,1.68,.16],crew:[['drive',.2,1.46,-.3]],colours:'6b2f1f+b03a22 2f3f2c+c9a227 23406b+c23a24 7a5a34+8a2a1c'},
 {id:106,name:'cart',waits:true,label:'Two-wheeled cart',from:1800,to:1950,plan:'hitch',draw:tipcart,open:true,cloth:'steel-painted',loud:2,voice:'hooves',top:1.7,gait:'walk',wears:['worker'],
  long:4.5,wide:1.72,high:1.5,base:1.95,front:.82,axles:[[-1.13,0,0,0,.66]],tyre:1.32,tread:.08,rim:'wagon',horses:[[0,.24,1.62]],body:[-2.2,-.36],
  source:'A tip cart for one horse. Assumed',levers:[.1,1.72,-.1],crew:[['drive',.15,1.49,-.56]],colours:'3a5a7a+b03a22 7a4a24+b03a22 5a6a3a+8a2a1c'},
 {id:107,name:'horse-van',waits:true,label:'Delivery van and horse',from:1860,to:1938,plan:'hitch',draw:bakers,open:true,cloth:'enamel',loud:1.8,voice:'hooves',top:2.9,gait:'trot',wears:['worker'],
  long:5.42,wide:1.66,high:2.41,base:1.7,front:-.4,axles:[[-.4,1,0,0,.42],[-2.1,0,0,0,.53]],turns:-.4,tyre:1.06,tread:.05,rim:'wagon',horses:[[0,.66,1.58]],body:[-2.71,-.24],
  source:'A closed van of a bakery or a laundry for one horse. Assumed',levers:[.1,1.62,-.1],crew:[['drive',0,1.4,-.62]],colours:'7a1f1c+e9dfc4 23406b+e9dfc4 2f4a2c+c9a227 e4dcc6+8a2a1c 8a5a20+e9dfc4'},
 {id:108,name:'handcart',label:'Handcart',from:1800,to:1960,plan:'hitch',draw:barrow,open:true,cloth:'steel-painted',loud:.6,voice:'none',top:1.15,wears:['worker'],
  long:2.75,wide:1.16,high:1.2,base:.9,front:.35,axles:[[.35,0,0,0,.42]],tyre:.84,tread:.045,rim:'wagon',push:[.27,.92,-.7],
  source:'A costermonger\'s barrow, 2 m, and whoever pushes it. Assumed',crew:[['haul',0,0,-1.12]],colours:'3f5a3a+b03a22 23406b+c9a227 7a4a24+8a2a1c'},
 {id:109,name:'rickshaw',label:'Rickshaw',from:1870,to:1938,plan:'hitch',draw:rickshaw,open:true,cloth:'enamel',loud:.4,voice:'none',top:2.4,wears:['worker'],
  long:2.72,wide:1.0,high:1.93,base:1.75,front:1.0,axles:[[-.82,0,0,0,.54]],tyre:1.08,tread:.04,rim:'wagon',push:[.28,.86,1.12],
  source:'A jinrikisha for one: wheels of about 1.1 m, the length follows from its shafts and whoever runs between them. Assumed',crew:[['haul',0,0,.92],['sit*',0,1.0,-.86]],colours:'101114+101114 101114+8a1f1c 5a1418+101114'},
 {id:110,name:'roadster',label:'Bicycle',from:1888,to:1985,like:'bicycle',long:1.85,wide:.58,high:1.06,base:1.13,front:.57,tyre:.71,rim:'spokes',top:4.4,loud:.2,voice:'none',wears:['cyclist'],colours:'101114 101114 101114 2a2320 1f2d22',
  source:'A safety bicycle with 28 inch wheels, the shape of 1888 that has stayed. Its size follows from the wheels'},
 // Streetcars run only where a map has rails for them.
 {id:111,name:'tram-1900',label:'Electric tram',from:1890,to:1932,plan:'tram',draw:tram1900,cloth:'enamel',halts:true,loud:3,voice:'rail',top:6,wears:['driver','driver'],word:'CITY',
  long:8.53,wide:2.1,high:3.3,base:1.98,front:.99,axles:[[.99,0,0,0],[-.99,0,0,0]],tyre:.84,rim:'steel',
  source:'A car on one truck, 28 ft long as the Birney car was (Wikipedia). Wheels, wheelbase and width are assumed',
  crew:[['steer',.22,.78,3.5],['ride',.35,.78,-3.5],['ride*',-.4,.78,3.45],['sit*',.55,1.18,1.6],['sit*',-.55,1.18,.4],['sit*',.55,1.18,-1.2]],colours:'7a1f1c+e9dfc4 2f4a2c+e9dfc4 c9a227+f0e6cc 23406b+e9dfc4'},
 {id:112,name:'tram-1925',label:'Streetcar',from:1914,to:1965,plan:'tram',draw:tram1925,cloth:'enamel',halts:true,loud:2.6,voice:'rail',top:9,wears:['driver','driver'],word:'CENTRAL',
  long:14.4,wide:2.5,high:3.3,base:7.2,front:3.9,axles:[[4.7,0,0,0],[3.1,0,0,0],[-3.1,0,0,0],[-4.7,0,0,0]],tyre:.66,rim:'steel',
  source:'A bogie car of the twenties of about 47 ft. Assumed',levers:[.3,1.42,6.7],
  crew:[['drive',0,1.24,6.2],['sit*',.7,1.24,4.3],['sit*',-.7,1.24,3.2],['sit*',.7,1.24,1.0],['sit*',-.7,1.24,-.1],['sit*',.7,1.24,-2.3],['sit*',-.7,1.24,-3.4],['ride*',.1,.74,2.2],['ride*',-.1,.74,-1.3]],colours:'2f4a2c+e9dfc4 c9a227+e9dfc4 7a1f1c+e9dfc4 e4dcc6+7a1f1c'},
 // Motor cars.
 {id:113,name:'motor-1905',waits:true,label:'Motor car',from:1899,to:1916,plan:'car',draw:winged,bare:true,open:true,loud:3.2,voice:'engine',top:7,wears:['chauffeur'],cloth:'enamel',
  long:3.35,wide:1.55,high:1.55,base:2.13,front:1.1,tyre:.76,tread:.085,rim:'artillery',axis:[1.1,-1.03],
  source:'A light car for four of about 1905, 11 ft long with a wheelbase of 7 ft. Assumed',
  bonnet:[.62,1.08,.62,1.42,.33],lamp:[.42,1.02,1.5,.1],metal:'brass',tail:[-.5,.78,-1.6],plates:[.52,.62],board:.4,wings:.9,wingPaint:'paint',tubs:[-1.6,.5,.62,.6,1.14],body:tub,
  seats:[[-.3,1.2,-.42,.26],[.3,1.2,-.42,.26],[0,1.24,-1.32,.52]],dash:[1.12,.55],rake:52,crew:crew4(.3,.94,-.18,-1.08),colours:'7a1f1c+c9a227 1f3a2a+c9a227 23406b+e9dfc4 c9b48a+7a1f1c'},
 {id:114,name:'touring-car',label:'Touring car',from:1908,to:1930,plan:'car',draw:winged,bare:true,open:true,loud:2.6,voice:'engine',top:10,cloth:'steel-painted',
  long:3.404,wide:1.676,high:1.86,fender:.33,base:2.54,front:1.26,tyre:.762,tread:.085,rim:'artillery',axis:[1.26,-1.28],
  source:'Ford Model T: 134 in long, 66 in wide, wheelbase 100 in (conceptcarz.com). The height is assumed: 76 to 83 in with the hood up (The Henry Ford)',
  bonnet:[.66,1.1,.66,1.52,.34],lamp:[.42,1.0,1.6,.105],metal:'steel-painted #1c1d1f',tail:[-.52,.78,-1.6],plates:[.5,.62],board:.4,wings:.9,tubs:[-1.62,.52,.62,.58,1.2],hood:1.78,body:tub,
  seats:[[-.3,1.24,-.4,.26],[.3,1.24,-.4,.26],[0,1.26,-1.34,.52]],dash:[1.16,.56],rake:48,crew:crew4(.3,.94,-.16,-1.1),colours:'101114+101114 101114+101114 101114+2a2320 1c2436+101114 1f2d22+101114'},
 {id:115,name:'taxi-1925',label:'Taxi',from:1906,to:1948,plan:'car',draw:winged,bare:true,loud:2.4,voice:'engine',top:11,wears:['chauffeur'],cloth:'enamel',shape:'sedan-25',
  long:4.2,wide:1.68,high:1.95,base:2.75,front:1.42,tyre:.76,tread:.11,rim:'artillery',axis:[1.42,-1.33],
  source:'A closed cab of the twenties, 13 ft 9 in long with a wheelbase of 9 ft. Assumed',
  bonnet:[.62,1.14,.66,1.68,.4],lamp:[.5,1.02,1.72,.12],metal:'brass',tail:[-.55,.8,-1.86],plates:[.52,.66],cowl:[1.16,.6],brow:[1.84,.52],pillars:[[-.18,.05],[-.86,.04]],rear:[1.55,.34,.16],sill:.62,shoulder:1.1,doors:[.44,-.2,-.84],handles:[-.1,-.74],
  seats:[[-.32,1.24,-.32,.25],[0,1.24,-1.5,.52]],dash:[1.16,.52],crew:[['drive',-.32,.92,-.06],['sit*',.26,.92,-1.2],['sit*',-.26,.92,-1.2]],
  more:`box .3 1.3 .72 .05 .07 .07 ${black}\n  led .3 1.4 .72 .05 .025 .05 inside @1\n  hull 0 .84 -1.98 .3 .22 .12 ${black} =block @1`,bumper:null,colours:'7a1f1c+c9a227 23406b+101114 101114+c9a227 1f3a2a+c9a227'},
 {id:116,name:'sedan-1925',label:'Closed car',from:1919,to:1939,plan:'car',draw:winged,bare:true,loud:2.2,voice:'engine',top:12,cloth:'enamel',shape:'sedan-25',
  long:4.191,wide:1.702,high:1.95,base:2.629,front:1.36,tyre:.75,tread:.115,rim:'artillery',axis:[1.36,-1.269],
  source:'Ford Model A of 1928: wheelbase 103.5 in, 165 in long. From memory, so assumed as the rest',
  bonnet:[.62,1.15,.66,1.7,.42],lamp:[.5,.98,1.74,.12],metal:'chrome',tail:[-.55,.8,-1.86],plates:[.52,.66],cowl:[1.16,.6],brow:[1.84,.52],pillars:[[-.24,.05],[-.86,.04]],rear:[1.55,.4,.16],sill:.62,shoulder:1.1,doors:[.44,-.26,-1.0],handles:[-.14,-.88],
  seats:[[-.32,1.24,-.42,.25],[.32,1.24,-.42,.25],[0,1.24,-1.5,.52]],dash:[1.16,.52],bumper:[.46,2.06,-2.06],crew:crew4(.3,.92,-.16,-1.22),
  more:`log 0 .92 -1.93 .34 .08 .34 rubber #26262a o.6 @1`,colours:'101114+101114 1f3a2a+101114 23304a+c9b48a 5a4a38+101114 4a1a1c+101114'},
 {id:117,name:'sedan-1935',label:'Sedan',from:1932,to:1955,plan:'car',draw:winged,bare:true,loud:1.9,voice:'engine',top:13,shape:'sedan-35',cloth:'car-paint',
  long:4.45,wide:1.75,high:1.73,base:2.845,front:1.46,tyre:.7,tread:.14,rim:'disc',axis:[1.46,-1.385],
  source:'A sedan of 1934 with the wheelbase of 112 in that the Ford V8 had (Wikipedia). The other sizes are assumed: the longer one of 1935 was 185 in long, 69.5 in wide and 68 in high (The Henry Ford)',
  bonnet:[.56,1.09,.74,1.86,.46],lamp:[.55,.94,1.76,.125],tail:[-.62,.72,-1.95],plates:[.5,.6],cowl:[1.08,.68],brow:[1.56,.5],pillars:[[-.2,.05]],rear:[1.34,.36,.13],wings:.88,wingPaint:'paint',sill:.5,shoulder:1.02,doors:[.5,-.24,-.98],handles:[-.12,-.86],
  seats:[[-.32,1.04,-.36,.25],[.32,1.04,-.36,.25],[0,1.04,-1.36,.5]],dash:[1.06,.52],bumper:[.44,2.19,-2.19],crew:crew4(.31,.72,-.1,-1.1),
  colours:'101114 101114 1c2436 2a3a2c 4a1a1c 6a6256 3a4a5a'},
 {id:118,name:'lorry-1935',waits:true,label:'Lorry',from:1916,to:1958,plan:'truck',draw:lorry,bare:true,loud:2.8,voice:'engine',top:9,cloth:'steel-painted',
  long:5.7,wide:2.0,high:2.12,base:3.4,front:1.85,axles:[[1.85,1,0,0,.41],[-1.55,0,1,0,.41]],tyre:.82,tread:.16,rim:'truck',
  source:'A 2 ton lorry of the thirties with a wheelbase of 134 in. Assumed',crew:[['drive',-.36,1.02,.52]],colours:'2f4a2c+7a5a34 23406b+7a5a34 7a1f1c+5a4a38 4a4a46+7a5a34'},
 {id:119,name:'bus-1930',label:'Motor bus',from:1922,to:1956,plan:'bus',draw:bonnetBus,bare:0,halts:true,loud:2.8,voice:'engine',top:10,wears:['driver','driver'],cloth:'enamel',word:'CENTRAL',
  long:8.4,wide:2.28,high:2.8,base:4.7,front:3.0,axles:[[3.0,1,0,0,.46],[-1.7,0,1,0,.46]],tyre:.92,tread:.2,rim:'truck',windows:7,
  source:'A bus of about 1930 for 30 people. Assumed',crew:[['drive',-.62,1.06,1.72],['sit*',.72,1.08,1.0],['sit*',-.72,1.08,.2],['sit*',.72,1.08,-.7],['sit*',-.72,1.08,-1.5],['sit*',.72,1.08,-2.4]],colours:'2f4a2c+e9dfc4 7a1f1c+e9dfc4 23406b+e9dfc4 c9702a+e9dfc4'},
 {id:120,name:'bus-platform',label:'Bus with an open platform',from:1932,to:1971,plan:'bus',draw:bonnetBus,bare:0,open:true,halts:true,loud:2.6,voice:'engine',top:10,wears:['driver','driver'],cloth:'enamel',word:'GARE',
  long:9.5,wide:2.42,high:2.97,base:5.2,front:3.6,axles:[[3.6,1,0,0,.48],[-1.6,0,1,0,.48]],tyre:.96,tread:.22,rim:'truck',windows:7,metal:'steel-painted #22262a',
  source:'Renault TN6: 9.5 m long, 2.41 to 2.42 m wide, 2.97 m high, 33 seats and 17 places on the platform behind, in Paris until about 1970 (wikimonde.com, planeterenault.com). The wheelbase is assumed',
  crew:[['drive',-.62,1.06,2.26],['ride',.5,.48,-4.1],['ride*',-.4,.48,-4.3],['ride*',.1,.48,-4.45],['sit*',.72,1.08,1.2],['sit*',-.72,1.08,.2],['sit*',.72,1.08,-.8],['sit*',-.72,1.08,-1.8],['sit*',.72,1.08,-2.6]],colours:'2c4a34+e4d9b8'},
 {id:121,name:'open-top-bus',label:'Open-top bus',from:1910,to:1928,plan:'bus',draw:openTop,bare:true,open:true,halts:true,loud:3,voice:'engine',top:6,wears:['chauffeur','driver'],cloth:'enamel',word:'GENERAL_STORES',
  long:6.925,wide:2.083,high:3.85,base:3.91,front:2.55,axles:[[2.55,1,0,0,.44],[-1.36,0,1,0,.5]],tyre:1,tread:.13,rim:'artillery',
  source:'B-type bus of 1911: 6925 x 2083 x 3850 mm (London Transport Museum, 1981/514), wheelbase 12 ft 10 in (motor-car.net), 34 seats of which 18 were in the open',
  crew:[['drive',-.42,1.5,1.4],['sit*',.36,3.16,.55],['sit*',-.5,3.16,.0],['sit*',.7,3.16,-.6],['sit*',-.36,3.16,-1.15],['sit*',.5,3.16,-1.7],['ride*',.3,.66,-3.0]],colours:'8f1f1c+e9dfc4'},
 {id:122,name:'double-decker-1950',label:'Double decker',from:1939,to:2005,plan:'bus',draw:twoDecks,bare:0,open:true,halts:true,loud:2.4,voice:'engine',top:11,wears:['driver','driver'],
  long:7.92,wide:2.29,high:4.41,base:4.98,front:3.05,axles:[[3.05,1,0,0,.49],[-1.93,0,1,0,.49]],tyre:.98,tread:.24,rim:'truck',
  source:'AEC Regent III RT: 26 ft x 7 ft 6 in (Wikipedia), 14 ft 5.25 in high. The last buses with an open platform left London\'s ordinary routes in December 2005 (general knowledge). The wheelbase is assumed',
  crew:[['drive',-.56,1.02,2.7],['ride',.5,.44,-3.3],['sit*',.72,1.0,1.4],['sit*',-.72,1.0,.4],['sit*',.72,1.0,-.6],['sit*',-.72,2.6,2.8],['sit*',.72,2.6,1.9],['sit*',.72,2.6,.1],['sit*',-.72,2.6,-1.8]],colours:'a81c1a+e9dfc4'},
 {id:123,name:'sedan-1955',label:'Big sedan',from:1949,to:1974,plan:'car',draw:chromed,loud:1.5,voice:'engine',top:14,shape:'sedan-55',
  long:4.968,wide:1.88,high:1.537,base:2.921,front:1.47,tyre:.7,tread:.17,rim:'whitewall',
  source:'Chevrolet of 1955: 195.6 in long, 74 in wide, 60.5 in high, wheelbase 115 in (The Henry Ford, over-drive-magazine.com)',
  belt:1.06,cowl:[1.02,1.07],brow:[1.44,.52],pillars:[[-.18,.03]],doors:[.92,-.14,-1.08],handles:[-.02,-.92],sill:.36,shoulder:.92,
  lamp:[.71,.80,2.39,.105],tail:[.80,.80,.07,.1],rear:[1.24,.52,.15],grille:[.68,.52,.1,4],bumper:[.47,2.5,.47,-2.5,.9],crown:[.79,.93,1.45,.13,1.02,.13,.81,.9,-1.62,.12,.84,.14],roof:'paint2',ornament:[1.03,2.1],mirror:[.84,1.02,.78],
  line:[[.80,.0,2.25,.016],[.36,-.05,1.1,.014]],
  seats:[[-.38,.84,-.28,.32],[.38,.84,-.28,.32],[0,.84,-1.2,.66]],dash:[1.0,.72],plates:[.47,.68],crew:crew4(.38,.5,0,-.94),
  colours:'3f7f86+efe9da 8f1f1c+efe9da 101114+101114 d9c98a+efe9da 3a5a7a+c9d6dc 5f7f5a+efe9da 1c2436+1c2436 c98a7a+efe9da 8a8f92+efe9da'},
 {id:124,name:'cab-1955',label:'Yellow cab',from:1948,to:1982,like:'sedan-1955',long:5.05,wide:1.91,high:1.6,base:3.05,front:1.52,tyre:.72,tread:.17,rim:'disc',loud:1.6,wears:['driver'],
  source:'A sedan made as a cab: wheelbase 120 in, 199 in long, 63 in high. Assumed from what the city asked for',colours:'e0a81c+e0a81c e0a81c+e0a81c d8641c+d8641c c9b48a+8a2a1c',
  extra:`hull 0 1.66 .02 .2 .06 .09 inside =plinth\n  word 0 1.655 .112 .13 .034 .008 plastic-matte #101113 =TAXI @3\n  ${each(span(12,-1.5,1.2),(z,i)=>`box .004 ${i%2?.73:.69} ${z} .06 .02 .004 plastic-gloss #101113 +s | @2`)}`},
 {id:125,name:'panel-van-1950',waits:true,label:'Panel van',from:1936,to:1966,plan:'car',draw:winged,bare:true,loud:2,voice:'engine',top:12,wears:['worker'],cloth:'car-paint',
  bonnet:[.56,1.16,.86,2.02,.5],lamp:[.6,1.0,2.08,.11],tail:[-.6,.8,-2.36],plates:[.5,.62],wings:.94,wingPaint:'paint',tubs:[-2.35,.12,.88],body:panel,bumper:[.5,2.42,-2.44],
  doors:[.9,.14],handles:[.24],sill:.55,shoulder:1.2,seats:[[-.36,1.22,-.04,.24]],dash:[1.22,.78],
  long:5.0,wide:1.95,high:2.1,base:2.946,front:1.58,tyre:.74,tread:.16,rim:'disc',axis:[1.58,-1.366],
  source:'A half ton panel truck, wheelbase 116 in (Chevrolet 3100, Wikipedia). The rest is assumed',colours:'2f4a2c 23406b 7a1f1c e4dcc6 101114 c9a227',crew:[['drive',-.36,.86,.12]]},
 {id:126,name:'rear-engine-car',label:'Small car',from:1946,to:1975,plan:'car',draw:chromed,loud:1.8,voice:'engine',top:12,shape:'beetle-back',
  long:3.663,wide:1.43,high:1.47,base:2.1,front:1.12,tyre:.62,tread:.12,rim:'disc',
  source:'Renault 4CV: 3607 to 3663 mm long, 1430 mm wide, wheelbase 2100 mm (conceptcarz.com, Wikipedia). The height is assumed',
  belt:.97,cowl:[.93,.84],brow:[1.35,.42],pillars:[[-.24,.03]],doors:[.74,-.22,-.86],handles:[.52,-.32],sill:.34,shoulder:.84,
  lamp:[.50,.70,1.6,.085],tail:[.5,.52,.035,.05],rear:[1.24,.34,.13],grille:[.42,.32,.05,3],bumper:[.4,1.81,.4,-1.81,.62],crown:[.6,.62,1.02,.115,.62,.26,.6,.62,-1.02,.115,.66,.26],
  line:[[.36,0,.62,.012]],seats:[[-.29,.76,-.22,.2],[.29,.76,-.22,.2],[0,.76,-.86,.42]],dash:[.92,.56],plates:[.36,.56],crew:crew4(.29,.46,.04,-.62),
  colours:'b9b08a 6f7f8a 8f8a7a 2f3f4a 101114 c9b98a 7a8a7a'},
 {id:127,name:'saloon-1955',label:'Saloon',from:1948,to:1974,plan:'car',draw:chromed,loud:1.6,voice:'engine',top:13,shape:'saloon-55',
  long:4.47,wide:1.67,high:1.51,base:2.66,front:1.34,tyre:.66,tread:.14,rim:'disc',
  source:'Peugeot 403: 4470 x 1670 x 1510 mm, wheelbase 2660 mm (Wikipedia, techno-science.net)',
  belt:1.03,cowl:[1.0,.95],brow:[1.40,.42],pillars:[[-.2,.03]],doors:[.84,-.18,-1.0],handles:[-.08,-.84],sill:.34,shoulder:.88,
  lamp:[.62,.76,2.13,.095],tail:[.68,.72,.045,.085],rear:[1.22,.46,.14],grille:[.62,.4,.13,5],bumper:[.42,2.25,.42,-2.25,.76],crown:[.68,.84,1.36,.12,.85,.15,.69,.8,-1.42,.11,.76,.16],ornament:[1.0,1.9],
  line:[[.72,0,1.5,.01]],seats:[[-.34,.82,-.28,.24],[.34,.82,-.28,.24],[0,.82,-1.12,.54]],dash:[.98,.64],plates:[.42,.6],crew:crew4(.34,.48,0,-.86),
  colours:'101114 101114 8f9296 c9bf9a 6f7f86 2f3a4a 3a2a24 8a8a78'},
 {id:128,name:'scooter-1955',label:'Motor scooter',from:1946,to:1985,like:'scooter',long:1.74,wide:.7,high:1.04,base:1.2,front:.62,tyre:.42,rim:'steel',loud:2.2,voice:'engine',wears:['rider'],
  source:'A scooter of the fifties with wheels of 8 to 10 in, about 1.7 m long. Assumed',colours:'8fa58a c9c2a8 8a9296 a8423a d9d2b8'},
 {id:129,name:'moped',label:'Delivery moped',from:1958,to:2030,like:'scooter',long:1.795,wide:.64,high:1.01,base:1.18,front:.6,tyre:.56,rim:'spokes',loud:1.9,voice:'engine',wears:['rider'],
  source:'Honda Super Cub C100: 1.78 to 1.81 m long, wheelbase 1.18 m (cyclechaos.com, moto-data.net), 17 in wheels. Width and height assumed',colours:'23406b+e9dfc4 3a5a3a+e9dfc4 8f1f1c+e9dfc4 8a8f92'},
 {id:130,name:'bus-1950',label:'City bus',from:1947,to:1974,plan:'bus',draw:boxBus,halts:true,loud:2.4,voice:'engine',top:12,wears:['driver'],word:'DOWNTOWN',
  long:10.7,wide:2.44,high:3.0,base:6.0,front:3.1,axles:[[3.1,1,0,0,.5],[-2.9,0,1,0,.5]],tyre:1,tread:.25,rim:'truck',windows:9,edge:.055,doors:[[4.55,.5],[-1.2,.42]],bands:[1.28,.82],
  source:'A city bus of the fifties, 35 ft long and 96 in wide, the size that US cities bought. Height and wheelbase assumed',
  crew:[['drive',-.62,1.0,4.05],['sit*',.72,1.08,2.4],['sit*',-.72,1.08,1.4],['sit*',.72,1.08,.2],['sit*',-.72,1.08,-1.0],['sit*',.72,1.08,-2.2],['sit*',-.72,1.08,-3.4]],colours:'2c5a44+e9dfc4 23406b+e4e4de 8f1f1c+e9dfc4 c9702a+e9dfc4'},
 {id:131,name:'cab-1958',label:'London taxi',from:1948,to:2004,plan:'car',draw:chromed,loud:1.7,voice:'engine',top:12,shape:'cab-58',wears:['driver'],
  long:4.58,wide:1.746,high:1.77,base:2.81,front:1.42,tyre:.72,tread:.155,rim:'disc',
  source:'Austin FX4 of 1958: 4.58 m long, wheelbase 2.81 m (carsized.com). Width and height are assumed. One like it stood at every rank until the nineties',
  belt:1.06,cowl:[1.02,1.08],brow:[1.6,.64],pillars:[[.06,.035],[-1.2,.04]],doors:[.9,.06,-1.14],handles:[.18,-.06],sill:.36,shoulder:.92,
  lamp:[.64,.78,2.18,.1],tail:[.70,.72,.045,.08],rear:[1.42,.42,.14],grille:[.72,.34,.17,6],bumper:[.44,2.27,.44,-2.27,.78],crown:[.71,.86,1.4,.12,.86,.16,.73,.82,-1.45,.11,.78,.17],
  line:[],seats:[[-.36,.9,-.02,.23],[0,.9,-1.42,.6]],dash:[1.0,.78],plates:[.44,.62],crew:[['drive',-.36,.58,.24],['sit*',.32,.58,-1.16],['sit*',-.3,.58,-1.16]],
  more:`hull 0 1.8 .46 .17 .045 .06 inside =pillow\n  word 0 1.8 .525 .11 .026 .006 plastic-matte #101113 =TAXI @3`,colours:'101114 101114 101114 101114 101114 101114 5a1a1e 1c2436'},
 {id:132,name:'saloon-1983',label:'Saloon',from:1973,to:1999,plan:'car',draw:chromed,loud:1.25,voice:'engine',top:14,shape:'boxy',square:true,
  long:4.69,wide:1.69,high:1.425,base:2.73,front:1.43,tyre:.64,tread:.185,rim:'grey',
  source:'A saloon of the largest size that Japanese law calls small, 4.7 x 1.7 m, as the Nissan Cedric of 1983 filled it: 4690 x 1690 mm. Height and wheelbase are from memory, so assumed',
  belt:.98,cowl:[.95,.98],brow:[1.385,.38],pillars:[[-.28,.03],[-.98,.03]],doors:[.88,-.26,-1.12],handles:[-.12,-.96],sill:.34,shoulder:.86,
  lamp:[.56,.68,.14,.07],tail:[.58,.76,.2,.075],rear:[1.18,.58,.2],grille:[.68,.36,.075,4],bumper:[.46,2.32,.46,-2.32,.82],
  line:[[.60,0,2.2,.014]],seats:[[-.36,.8,-.3,.24],[.36,.8,-.3,.24],[0,.8,-1.2,.58]],dash:[.96,.66],plates:[.44,.62],crew:crew4(.36,.46,-.02,-.94),
  colours:'f1f1ee f1f1ee b9bdc0 8a8f92 5a1a1e 23304a 6a5a48 c9bf9a'},
 {id:133,name:'full-size-1983',label:'Full-size sedan',from:1975,to:2002,like:'saloon-1983',long:5.36,wide:1.969,high:1.405,base:2.903,front:1.53,tyre:.69,tread:.2,rim:'grey',
  source:'An American sedan of the eighties of the full size, 211 in long, 77.5 in wide and 55.3 in high on a wheelbase of 114.3 in. From memory of the Ford LTD Crown Victoria, so assumed',colours:'5a1a1e+2a1214 23304a+141c2c c9bf9a+8a7a5a 8a8f92+3a3c40 101114+101114 6a4a34+3a2a20 f1f1ee+5a1a1e 3a4a3a+20281f'},
 {id:134,name:'cab-1983',label:'Yellow cab',from:1975,to:2011,like:'saloon-1983',long:5.36,wide:1.969,high:1.405,base:2.903,front:1.53,tyre:.69,tread:.2,rim:'grey',wears:['driver'],
  source:'The same as a cab. The last big sedans of this class left the streets of New York in the 2010s (assumed)',colours:'e8b01c+e8b01c',
  extra:`hull 0 1.485 -.1 .24 .06 .1 inside =plinth\n  word 0 1.48 .0 .14 .034 .008 plastic-matte #101113 =TAXI @3`},
 {id:135,name:'tokyo-cab-1983',label:'Tokyo taxi',from:1968,to:2021,like:'saloon-1983',long:4.69,wide:1.69,high:1.425,base:2.73,front:1.43,tyre:.64,tread:.175,rim:'grey',wears:['chauffeur'],
  source:'The size follows the saloon, which as a taxi is the most of the class of 4.7 m that Japanese law names',colours:'e8a51f+f1f1ee 2f7a4f+f1f1ee 101114+101114 c23a24+f1f1ee f1f1ee+27508c e06a1b+e06a1b',
  extra:`hull 0 1.5 -.1 .13 .07 .1 inside =pillow\n  box .003 .74 0 2.0 .06 .005 paint2 +s | @1\n  arm .66 .98 1.62 .74 1.12 1.6 .008 chrome | @2\n  log .75 1.15 1.6 .05 .03 .05 chrome | @2`},
 {id:136,name:'hatchback-1983',label:'Hatchback',from:1974,to:1999,plan:'car',draw:chromed,loud:1.35,voice:'engine',top:14,shape:'boxy-hatch',square:true,
  long:3.985,wide:1.665,high:1.415,base:2.475,front:1.24,tyre:.6,tread:.165,rim:'grey',
  source:'Volkswagen Golf II: 3985 x 1665 x 1415 mm, wheelbase 2475 mm (Wikipedia, Volkswagen)',
  belt:.96,cowl:[.93,1.0],brow:[1.365,.40],pillars:[[-.42,.045]],doors:[.84,-.42],handles:[-.24],sill:.34,shoulder:.84,
  lamp:[.56,.66,.11,.08],tail:[.62,.74,.14,.08],rear:[1.16,.54,.17],grille:[.66,.4,.07,3],bumper:[.44,1.955,.44,-1.955,.82,'plastic-matte #1a1b1d'],metal:'plastic-matte #17181a',
  line:[[.5,0,.6,.02]],seats:[[-.36,.8,-.3,.23],[.36,.8,-.3,.23],[0,.8,-1.1,.55]],dash:[.94,.7],plates:[.44,.6],crew:crew4(.36,.46,-.02,-.84),
  colours:'8f1f1c f1f1ee 23406b 8a8f92 2f3a3a c9bf9a 101114 b9702a b9bdc0'},
 {id:137,name:'city-car-1983',label:'Small car',from:1972,to:1996,like:'hatchback-1983',long:3.591,wide:1.584,high:1.397,base:2.407,front:1.2,tyre:.55,tread:.15,rim:'grey',
  source:'Renault Supercinq: 3590 x 1580 to 1590 x 1390 mm, wheelbase 2407 mm (Wikipedia, ultimatespecs.com)',colours:'c23a24 f1f1ee 2f5a8a c9b23a 8a8f92 e4dcc6 3a6a4a b9702a 23304a'},
 {id:138,name:'van-1983',waits:true,label:'Van',from:1965,to:2004,like:'minibus',long:4.69,wide:1.69,high:1.95,base:2.6,front:1.44,tyre:.65,tread:.17,rim:'grey',loud:1.8,voice:'engine',wears:['worker'],
  source:'A van of the largest size that Japanese law calls small, 4.7 x 1.7 m. Height and wheelbase are assumed',colours:'f1f1ee f1f1ee dfe3e6 27508c b3261e c9bf9a'},
 {id:139,name:'bus-1980',label:'City bus',from:1965,to:2005,plan:'bus',draw:boxBus,halts:true,loud:2,voice:'engine',top:12,wears:['driver'],word:'CENTRE',square:true,metal:'aluminium',post:`${black}`,edge:.05,mask:[.9,.14],
  long:11.05,wide:2.5,high:2.94,base:5.58,front:2.95,glass:[1.16,2.34],axles:[[2.95,1,0,0,.49],[-2.63,0,1,0,.49]],tyre:.98,tread:.27,rim:'truck',windows:7,doors:[[4.7,.6],[.55,.6]],bands:[1.12],
  source:'Saviem SC 10, the standard bus of France from 1965: 11.045 x 2.5 m, 2.94 to 2.96 m high, wheelbase 5.58 m (Wikipedia, transbus.org)',
  crew:[['drive',-.62,1.0,4.3],['sit*',.72,1.08,2.4],['sit*',-.72,1.08,1.2],['sit*',.72,1.08,-.9],['sit*',-.72,1.08,-2.0],['sit*',.72,1.08,-3.2],['ride*',.1,.44,1.6],['ride*',-.2,.44,.2]],colours:'2c6a4a+e4d9b8 e4e4de+2c6a4a'},
 {id:140,name:'three-wheeler',waits:true,label:'Three-wheeled truck',from:1950,to:1974,plan:'truck',draw:trike,bare:true,loud:2.4,voice:'engine',top:9,wears:['worker'],cloth:'steel-painted',
  long:2.97,wide:1.295,high:1.455,base:1.905,front:1.13,axles:[[1.13,1,0,0,.24,'grey',0],[-.775,0,0,0,.24]],tyre:.48,tread:.12,rim:'grey',
  source:'Daihatsu Midget MP5: 2970 x 1295 x 1455 mm, wheelbase 1905 mm (gtsupreme.com)',crew:[['drive',0,.62,.42]],colours:'5f8f8a 7a8f6a 8aa0a8 b9a878'},
]

// Plates by country before those of today. No number is anybody's: see plates in vehicles.js.
// Light letters on black until the sixties or later, then black on white ahead and on yellow
// behind in Britain and France. How each looked is general knowledge, the letters are assumed.
const long={half:[.26,.055],small:[.105,.065],front:0x101113,rear:0x101113,ink:0xe6e5dc}
const tags=[
 {uk:{...long,text:'XAA 000',never:'IQ'},fr:{...long,text:'000 XA 75',never:'IOU'},it:{...long,text:'X 000000',never:'IOQU'},
  us:{half:[.1524,.0762],small:[.089,.051],front:0x20293a,rear:0x20293a,ink:0xe0b84a,text:'X0 0000',never:'IOQ'}},
 {uk:{...long,front:0xf4f4f0,rear:0xf2c21a,ink:0x111111,text:'X000 AAA',never:'IQ'},fr:{...long,front:0xf4f4f0,rear:0xf2c21a,ink:0x111111,text:'000 XAA 75',never:'IOU'},it:{...long,text:'X 000000',never:'IOQU'}},
]
export const FIRST=101
let ready=false
// Puts them into the table, once. Whoever draws a map of another year asks for this,
// on the page and in the worker alike.
export function bygone(){
 if(ready)return vehicles
 ready=true
 Object.assign(rims,wheels)
 for(const r of rows){
   const own=vehicles[r.id]=asVehicle({...r,tag:tags[+(r.from>1960)],...(r.horses&&{harness,hooves,standing:r=>team(r,0,0,0,bonesOf(r)),coat:coatOf(.3)})})
   if(own.like&&!own.model)throw Error('No such vehicle: '+own.like)
 }
 return vehicles
}
