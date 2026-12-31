// The face of somebody from near: eyes that look somewhere and close, brows, a nose,
// lips, cheeks with blood under them, and hair in locks. All of it is words of
// parts.js on a head that is .154 wide, .2 long and .233 high, seen from its middle,
// as people.js scales it to the head of a body.
//   measured   how far the eyes are apart, how long the face is from the root of the
//              nose to the chin, how wide the cheeks and how long the ears: ANSUR II
//              (bodies.js). An eyeball of 24 mm, an iris of 11.7 mm, a lid that
//              leaves 9 to 10 mm open: textbook anatomy of the eye.
//              Of the face 41 % are nose, 18 % upper lip and 41 % the rest down to the
//              chin (Farkas 1994, Anthropometry of the Head and Face, means of adults)
//   assumed    everything in which one face differs from the next beyond that
// Somebody blinks 17 times a minute at rest (Bentivoglio et al. 1997, Movement
// Disorders 12:1028), for about a third of a second, and looks at something else
// every second or two.
const {abs,min,max,sqrt,sin,cos,floor,atan2,hypot,PI}=Math
const f=n=>String(+n.toFixed(4))
// A number between 0 and 1 from a seed and a place in a list: the same person always
// has the same face.
const lot=(seed,i)=>{const x=sin(seed*9301.77+i*127.13)*43758.5453;return x-floor(x)}
// The skull and the jaw as people.js draws them: how far ahead the skin is at a
// place of the face.
const ball=(u,y,c,r)=>{const k=1-((y-c[1])/r[1])**2-(u/r[0])**2;return k>0?c[2]+r[2]*sqrt(k):-1}
const skull=[[0,.024,-.004],[.077,.0925,.0985]]
// What parts of a face move, and which number setPerson of people.js has for each.
export const moves={lid:1,lash:6,iris:2,pupil:3,brow:4,lip2:5}
// What is only there up to a level: the almond of an eye, until the eye itself is.
export const upTo={almond:3}
// On an ellipsoid the axis bits are zero. The remaining bits describe
// surface zones so pores, whiskers and highlights stay on a moving face.
// optics/sight.wgsl uses the same order.
export const faceZone={crownSkin:4,jaw:8,chin:12,cheek:16,ear:20,iris:24,pupil:28,white:32,lid:36,under:40,lip2:44,sunLens:48,clearLens:52}
// How far an iris and a pupil are from the middle of their eye, how far a lid and
// its lashes come ahead when they shut (they turn over the ball), and how far a brow
// and a lower lip go at most. Metres.
export const reach={iris:.0098,pupil:.0128,lid:.005,lash:.0021,brow:.005,lip:.0065}
// A lid is a ball that cuts the ball of the eye in a circle through its middle: seen
// from ahead its rim is an arch from one corner of the eye to the other. r: of the
// eye, d: how far the middle of the lid is from the one of the eye, up: how high the
// rim is at its middle, as an angle (for the lower lid: how low). The middle of a
// lid lies behind the one of the eye, or it would close the eye from below. Returns
// the middle of the lid and its radius. The nearer the two middles, the less the lid
// stands out over the eye: a lid 9 mm off buried the brow. The lashes are a lid nearer
// still and a little lower, so that only their rim shows under the lid.
const lid=(r,d,up,under=false)=>[(under?-1:1)*d*cos(up),-d*sin(up),sqrt(d*d+r*r)]

// The numbers of one face. b: the body, scale: of its head against the one above.
export function faceOf(b,scale,seed=0){
 const [sx,sy]=scale,man=b.sex&&b.age>15,young=b.age<13,old=max(0,min(1,(b.age-50)/30))
 const v=i=>lot(seed,i)*2-1
 const jaw=[[0,-.044,.0195],[(man?.062:.058)+.003*v(1),.067,.064]]
 const front=(u,y)=>max(ball(u,y,...skull),ball(u,y,...jaw))
 // From the chin up: the root of the nose, and below it the nose, the lip and the mouth.
 const chin=-.116,long=max(.104,min(.128,b.face/sy)),root=chin+long,eyes=root-.007
 const under=root-.41*long,mouth=under-.18*long,apart=b.eyes/2/sx
 return {man,young,old,jaw,front,chin,root,eyes,under,mouth,apart,v,
   eye:(young?1.1:1)*(1+.06*v(2)),open:.0008*v(3)-.0006*old,cheeks:b.cheeks/2/sx,ear:b.ear/2/sy*(1+.1*old),
   brow:(man?.0042:.0031)*(1+.2*v(4)),browUp:(man?.0145:.0165)+.0015*v(5),slant:.002*v(6),
   wide:(1+.14*v(7))*(1+.08*old)*(man?1.06:.96),out:(1+.13*v(8))*(young?.8:1),tip:.003*v(9),
   lips:(.0245+.002*v(10))*(young?.9:1),full:(man?.9:1.12)*(1+.2*v(11))*(1-.25*old),chinWide:(man?.036:.031)+.002*v(12)}
}
// The two portrait grids share the same upper fold and its back edge.
// Return millimetres in the head frame and the tint at a point on a
// radial band. The frame of a pair of glasses uses that edge too.
const radii=[.23,.47,.68,.85,1,.8]
const bell=x=>Math.exp(-x*x)
const fade=(x,a,b)=>{const s=max(0,min(1,(x-a)/(b-a)));return s*s*(3-2*s)}
export function earOf(F){
 const tall=F.ear*1000,wide=16.1+.19*(tall-30)+.64*F.v(26)
 const spread=1.85*F.v(39),lean=.144+.031*F.v(43)
 const attached=.5+.5*F.v(27)
 return (row,up,front)=>{
   const r=radii[row]??0
   const lobe=fade(-up,.51,.96),tragus=bell((up+.21)/.28)*max(0,front)
   const arch=(1-lobe)*(1-.9*fade(front,.19,.98))
   const Y=-.14*(1-r)+up*r*(1-(.025+.048*attached)*lobe)
   const curl=.96+.175*Y-.065*lobe
   const Z=.21*(1-r)+r*(front*curl+.13*lobe-.154*tragus)
   const y=-9+tall*Y,z=-3+wide*Z-lean*tall*Y
   // A raised fork above the hollow curves into the antihelix.
   // Lower down, both ridges flatten and meet at the lobule.
   const fork=bell((up-.78)/.27)*max(0,-front)
   let ridge=-2.1,light=.29
   if(row===0){ridge=1.2*fork+2.95*tragus;light=.49+.29*tragus}
   if(row===1){ridge=4.1*arch+3.6*tragus-1.7*fork;light=.84+.15*arch}
   if(row===2){ridge=-1.45*arch+4.7*fork+1.6*lobe;light=.8-.24*arch+.31*fork}
   if(row===3){ridge=4.25*(1-.86*lobe)-2*tragus;light=.99-.22*tragus}
   if(row===4){ridge=.26;light=.83}
   if(row===5){ridge=-13;light=.57}
   const x=81.7+spread-4.23*Z+ridge+.58*Y-(.6+2.3*attached)*lobe*r
   return [x,y,z,light]
 }
}
// Fit both rims to the same landmarks as the portrait. The widest
// frames need room for the nose even on a face with close-set eyes.
// Halfway across the rim profile the lens meets the frame. Run each
// temple out past the side of the head, then back to the ear.
export function spectacles(F,{w,h,opening,wrap}){
 const x=max(F.apart,w+.0075),y=F.eyes-.0015
 const z=max(.099,F.front(F.apart,F.eyes)+.017)
 const wire=wrap?.00165:.0014,depth=wrap?.0032:.00165
 const aperture=(1+opening)*.5
 const place=[x,y,z].map(f).join(' '),tilt=wrap?' r5 t3':''
 const rise=.3*h,edge=.952*w*aperture
 const slope=wrap?sin(5*PI/180)*edge:0,high=z+(wrap?.0523*rise:0)
 const pinna=earOf(F),rim=pinna(4,1,0),root=pinna(5,1,0)
 // Seat the centre of the wire on the slope behind the upper rim.
 const seat=[0,1,2].map(i=>.001*(.62*rim[i]+.38*root[i]))
 const top=y+rise,ear=seat[1]
 const hinge=[x+edge,top,high-slope].map(f).join(' ')
 const bend=[.074,.55*top+.45*ear,.063].map(f).join(' ')
 return [
   `log ${place} ${w} ${wire} ${h} frame o${opening}${tilt} | @3`,
   `ball ${place} ${f(w*aperture)} ${f(h*aperture)} ${depth} ${wrap?'sunLens':'clearLens'}${tilt} | @3`,
   `bar 0 ${f(top)} ${f(high+slope)} .0013 ${f(x-edge)} .0014 frame @4`,
   `strut ${hinge} ${bend} ${wire} frame | @4`,
   `strut ${bend} ${seat.map(f).join(' ')} ${wire} frame | @4`,
 ].join('\n')
}

// The words of a face. level 3 has a dark almond for an eye, level 4 an eye.
export function face(b,scale,seed=0,F=faceOf(b,scale,seed)){
 const {front,eyes:ye,apart:e,jaw}=F,L=[]
 L.push(`ball 0 .024 -.004 .077 .0925 .0985 crownSkin`,
  `ball 0 -.044 .0195 ${f(jaw[1][0])} .067 .064 jaw @2`,
  `ball 0 -.083 .045 ${f(F.chinWide+.003)} .033 .032 chin @3`,
  `ball .073 -.009 -.003 .0105 ${f(F.ear)} .017 ear t-11 | @2`)
 // Cheekbones: as wide as they were measured, and a little redder than the rest.
 {
   // They lie in the face and lift it by about a millimetre: a ball that reached past
   // the side of the head made cheeks like a hamster's.
   const u=F.cheeks-.035,y=ye-.032,z=front(u,y)
   L.push(`ball ${f(u)} ${f(y)} ${f(z-.0145)} .0235 .019 .014 cheek r31 | @3`)
 }
 // An eye: the ball, wider than high as the lids leave it open, the iris as a disc
 // on it and the pupil in that, an upper lid with its lashes and a lower one. From
 // less near it is a dark almond. The ball stands 5.6 mm out of the skull: a head
 // without hollows beside the nose would else cover the white on that side.
 const k=F.eye,r=.012*k,wide=1.25,ze=front(e,ye)-r+.0056*k
 const ball=(y,z,R,role,w=wide)=>`ball ${f(e)} ${f(ye+y)} ${f(ze+z)} ${f(R*w)} ${f(R)} ${f(R)} ${role} | @4`
 const [uy,uz,uR]=lid(r,.005*k,.3+F.open),[ly,lz,lR]=lid(r,.003*k,.38,true),[hy,hz,hR]=lid(r,.002*k,.23+F.open)
 L.push(`ball ${f(e)} ${f(ye-.0006)} ${f(ze+.0052*k)} ${f(.0118*k)} ${f(.0042*k)} ${f(.0075*k)} almond | @3`,
  ball(0,0,r,'white'),ball(uy,uz,uR,'lid'),ball(hy,hz,hR,'lash'),ball(ly,lz,lR,'under'),
  `ball ${f(e)} ${f(ye)} ${f(ze+reach.iris*k)} ${f(.0059*k)} ${f(.0059*k)} ${f(.004*k)} iris | @4`,
  `ball ${f(e)} ${f(ye)} ${f(ze+reach.pupil*k)} ${f(.0022*k)} ${f(.0022*k)} ${f(.0012*k)} pupil | @4`)
 // Brows lie on the bone over the eyes and thin out to the temples.
 {
   const y=ye+F.browUp,a=e-.02,c=e+.025
   L.push(`arm ${f(a)} ${f(y-.0015-F.slant)} ${f(front(a,y)+.0019)} ${f(c)} ${f(y+F.slant-.002)} ${f(front(c,y-.002)+.0029)} ${f(F.brow)} brow >.5 | @3`)
 }
 // The nose: its back from the tip up to its root, the tip, the wings and what is
 // dark under them.
 {
   const y=F.under+.0085+F.tip,z=front(0,y)+.0105*F.out,w=F.wide
   L.push(`arm 0 ${f(y+.003)} ${f(z+.002)} 0 ${f(F.root)} ${f(front(0,F.root)-.001)} ${f(.0084*w)} skin >.42 @3`,
    `ball 0 ${f(y)} ${f(z)} ${f(.0118*w)} .0095 .0105 skin @3`,
    `ball ${f(.0122*w)} ${f(y-.003)} ${f(z-.0085)} ${f(.0078*w)} .0062 .0088 skin | @4`,
    `ball ${f(.0058*w)} ${f(y-.0082)} ${f(z-.004)} ${f(.0034*w)} .0022 .0046 deep | @4`)
 }
 // The mouth: two lips that thin out to its corners, the line between them, and
 // the dark behind it when the lower one goes down.
 {
   const y=F.mouth,z=front(0,y)+.0018,m=F.lips,zc=front(m,y)+.0029,t=F.full
   L.push(`arm .0004 ${f(y+.0034*t)} ${f(z+.001)} ${f(m)} ${f(y+.0006)} ${f(zc-.002)} ${f(.0037*t)} lips >.4 | @3`,
    `ball 0 ${f(y-.0042*t)} ${f(z-.0004)} ${f(m*.88)} ${f(.0045*t)} .0048 lip2 @3`,
    `arm 0 ${f(y)} ${f(z+.0004+.0026*t)} ${f(m)} ${f(y+.0004)} ${f(zc-.0004)} .0012 deep >.2 | @4`,
    `ball 0 ${f(y-.002)} ${f(z-.0045)} ${f(m*.7)} .006 .006 deep @4`)
 }
 return L.join('\n')
}

// Fit the beard between the lower lip and the chin. The templates supply
// its width and length. Fitting against an average head can bury both lips
// in hair, or leave a moustache hanging above the upper lip.
export function fitBeard(F,scale,q){
 const [,up,out]=scale
 if(q[3]===24&&(q[11]&3)===1){
   // Two lobes, fitted to the actual curve from the philtrum to
   // either corner of the mouth. Leave the upper lip uncovered.
   const half=min(.031*scale[0],q[5]),radius=.56*half
   const x=half-radius,h=min(.0055*up,q[4]),y=F.mouth+.0049+h/up
   q[0]=x;q[1]=y*up;q[2]=(F.front(x/scale[0],y)-.0012)*out
   q[3]=9;q[4]=radius;q[5]=h;q[6]*=.86;q[11]=0
   const other=q.slice()
   other[0]=-x
   return other
 }else if(q[0]===0){
   const bottom=q[1]-q[5],top=(F.mouth-.010)*up
   q[1]=(top+bottom)/2;q[5]=(top-bottom)/2
   if(q[3]===9){
     // The point of a goatee stands a little ahead of the chin.
     q[2]=.091*out-q[6]
   }
 }
}
// --- hair -----------------------------------------------------------------
// Locks on a cut of wardrobe.js: strands of three tones that lie on the cap, fall
// over the forehead and hang down behind. A point of the cap by its bearing from
// the front and its height.
const cap=[[0,.036,-.014],[.0825,.093,.1015]]
const on=(az,y,out=1)=>{const k=sqrt(max(.02,1-((y-cap[0][1])/cap[1][1])**2));return [cap[1][0]*out*k*sin(az),y,cap[0][2]+cap[1][2]*out*k*cos(az)]}
const tones=['hair2','hair3','hair']
// A strand from a to b.
const strand=(a,b,r,i,taper=.4,level=4)=>`arm ${a.map(f).join(' ')} ${b.map(f).join(' ')} ${f(r)} ${tones[i%3]} >${taper} @${level}`
// How high the cap is over a place of the head.
const over=(u,v,out=1)=>cap[0][1]+cap[1][1]*out*sqrt(max(.03,1-(u/cap[1][0])**2-((v-cap[0][2])/cap[1][2])**2))
// A strand over the cap from one place to another, in two pieces so that it lies in
// it as a ridge and does not go through the head.
function ridge(L,u0,v0,u1,v1,r,i,from=.94,to=.94){
 const um=(u0+u1)/2,vm=(v0+v1)/2,a=[u0,over(u0,v0,from),v0],m=[um,over(um,vm,.945),vm],c=[u1,over(u1,v1,to),v1]
 L.push(strand(a,m,r,i,0),strand(m,c,r,i,.25))
}
// Rows of strands over the top of the head: back from the forehead, or to both sides
// of a parting. parting: where it is, to the left or right of the middle, or null.
function combed(seed,parting=null,r=.0105,n=5){
 const L=[]
 for(let i=0;i<n;i++){
   const t=(i+.5)/n,w=.002*lot(seed,40+i)
   if(parting!=null){
     const v=-.088+.15*t
     for(const side of [-1,1])ridge(L,parting+side*.004,v,side*.071,v+.004,r+w,i+(side>0?1:0),.95,.93)
   }else{
     const u=(t*2-1)*.062
     ridge(L,u*.8,.066,u,-.094,r+w,i,.9,.93)
   }
 }
 return L
}
// What falls over the forehead: how far down, and to which side it is swept.
function fringe(seed,low=.055,n=6,sweep=0,r=.0075){
 const L=[]
 for(let i=0;i<n;i++){
   const az=((i+.5)/n*2-1)*.8,a=on(az,.1,.97),k=low+.012*lot(seed,50+i)
   const u=a[0]*.96+sweep*.018,z=ball(u,k,...skull)+.002
   L.push(strand(a,[u,k,z],r,i,.5))
 }
 return L
}
// What hangs down behind the ears to the height y, as ridges on the fall of hair of
// wardrobe.js, which is w wide and l deep about a middle that lies `back`.
function hanging(seed,y,n=8,w=.09,l=.07,back=-.046,r=.0125){
 const L=[]
 for(let i=0;i<n;i++){
   const az=PI-((i+.5)/n*2-1)*1.56,a=on(az,.035,.97),low=y+.006+.02*lot(seed,70+i)
   L.push(strand(a,[w*.95*sin(az),low,back+l*.95*cos(az)],r+.002*lot(seed,60+i),i,.3))
 }
 return L
}
const side=s=>lot(s,31)<.5?-.03:.03
// Small overlapping curls follow the volume of the cut. Stagger the
// whorls so that the silhouette stays irregular in profile and from above.
function coils(seed){
 const out=[]
 for(const [ring,n,offset] of [[0,9,0],[1,6,.46],[2,2,.19]])for(let i=0;i<n;i++){
   const k=100+ring*40+i*4,angle=2*PI*(i+offset+.24*lot(seed,k))/n
   const y=[.076,.137,.166][ring]+.012*(lot(seed,k+1)-.5)
   const reach=[.097,.075,.029][ring],r=.028+.011*lot(seed,k+2)
   const x=reach*sin(angle),z=-.029+.94*reach*cos(angle)
   const colour=tones[Math.floor(3*lot(seed,k+3))]
   out.push(`ball ${[x,y,z,r,1.12*r,.98*r].map(f).join(' ')} ${colour} @${(i+ring)%2?4:3}`)
 }
 return out
}
const styles={
 afro:coils,
 cropped:s=>combed(s,null,.0082),
 short:s=>[...combed(s),...fringe(s,.078,5,0,.007)],
 'side parting':s=>[...combed(s,side(s)),...fringe(s,.066,5,-side(s)*27,.007)],
 quiff:s=>combed(s),
 pixie:s=>[...combed(s,side(s)),...fringe(s,.064,4,-side(s)*30)],
 bob:s=>[...combed(s,side(s),.0115,4),...fringe(s,.058,4),...hanging(s,-.1,7,.094,.069,-.051)],
 long:s=>[...combed(s,side(s),.0115,4),...fringe(s,.066,3,-side(s)*30),...hanging(s,-.23,7)],
 'long, parted in the middle':s=>[...combed(s,0,.0115,4),...hanging(s,-.26,7)],
 ponytail:s=>combed(s),bun:s=>combed(s),braids:s=>combed(s,0),
 'shoulder-long':s=>[...combed(s,side(s),.0115,4),...hanging(s,-.17,7,.088,.068)],
}
export const locks=(cut,seed)=>(styles[cut]?.(seed)??[]).join('\n')

// --- what a face does -------------------------------------------------------
// How far the lids are shut at a moment: a blink closes in 80 ms and opens in 200.
// Every 3.5 s on average, and never two within a second.
export function blink(seed,time){
 const every=3.5,n=floor(time/every)
 let shut=0
 for(const i of [n-1,n]){
   const t=time-(i*every+lot(seed,i*7+3)*(every-1)-.2)
   if(t>0&&t<.28)shut=max(shut,t<.08?t/.08:1-(t-.08)/.2)
 }
 return shut
}
// Where the eyes look, as angles to the right and up from straight ahead of the
// head: at something new every second or two, mostly a little down the way.
export function glance(seed,time,out){
 const every=1.1+.9*lot(seed,11),n=floor(time/every+seed*5),a=lot(seed,n*3+17)*2-1,b=lot(seed,n*3+18)
 out[0]=.3*a*abs(a);out[1]=-.12*b
 return out
}
// The head and the eyes of somebody towards a point: how far the head turns (it
// leaves the rest to the eyes) and how far the eyes then look aside and up.
// du, dy, dv: where the point is from the eyes, in the frame of the body.
export function towards(du,dy,dv,headYaw,out){
 const yaw=atan2(du,dv),up=atan2(dy,hypot(du,dv))
 out[0]=max(-.5,min(.5,yaw-headYaw));out[1]=max(-.35,min(.35,up))
 return out
}
// Whoever comes near is looked at for a moment, and then left alone: nobody stares.
// near: metres to them. Returns how much of the attention they have, 0 to 1.
export function notice(seed,time,near){
 if(near>6)return 0
 const every=5+4*lot(seed,23),t=(time+seed*40)%every,long=1.2+1.3*lot(seed,29)
 const here=t<long?min(1,t/.25,(long-t)/.3):0
 return here*min(1,(6-near)/2)
}
