// The words in which small solids are written: a thing of the street or an
// ornament of a building is a few lines of text, no code. One solid on a line:
//   shape  u y v  w h l  substance [options]
// u to the right of the thing, v ahead, y up from its foot; w h l are half
// sizes, all in metres.
//   shape      box | rod (upright) | bar (along u) | log (along v) | ball |
//              limb | limb-u | limb-v (round with two round ends, the same ways) |
//              hull (cut from a box, =name of a row of hull.js; - - - for its
//              size leaves it as it was drawn, .05 - - all but its width, and
//              u y v then move it) |
//              glow (a warm light) | tube (a white one, !1 red, !2 amber) | led |
//              street (a lamp that comes on at dusk) |
//              lens | lights (one or three lights of a signal) |
//              pane (a clear sheet that one sees through) |
//              sign (lit, with a word of dist/type.bin in place of a substance) |
//              word (letters as large as w and h allow) |
//              strut | arm | beam (a round bar, one with round ends or a square
//              one, from one point to another: u y v  u y v  and half its
//              thickness, seven numbers)
//   substance  a name of substance.js; ?name takes the mapped one first
//   options    #rrggbb a colour, $rrggbb the mapped colour or else this,
//              ~.3 a tone, >.5 so much narrower on top (of a rod or a limb, of an
//              arm at its second point), o.8 a hole, b.3 a belly (of a limb),
//              d.01 half the depth of a beam that is not square,
//              r45 turned, t10 leaning ahead: a post with its top, a board
//              with its front edge down (degrees),
//              @1 only from the middle distance, @2 only near, @-2 until one is
//              near, @-1 only far away,
//              %.6 only in that share of the copies, !3 the tint of a sign,
//              =text what a word says, _ for a space, or the row of a hull,
//              | the same once more on the other side,
//              driver on that side, as where people drive on the right,
//              x5 so many times around the axis across, like the spokes of a wheel,
//              +s +f +b +t on the side, front, back or top of the boxes and hulls
//              before it: u, y or v is how far it stands off, w goes across, h
//              up or along and l out of the surface,
//              drape for a beam on one of them that bends where they do: its
//              thickness is out of the surface and d how wide it lies there
//   rows       *8:.04 eight copies, so far apart to the side, about the place
//              of the solid; *3:0:.3 one over the other, *4:0:0:.2 ahead. Two
//              of them make a grid, three a stack. A copy takes one of the
//              colours #a1b2c3|d4e5f6 and a tone of ~.2/.8 for itself, stands
//              up to &.01 out of its place (a sheet stays on its board), is up
//              to a share ^.2 lower than the rest (^-.2 shorter from below, as
//              what hangs) and is there with the chance %.6. A solid without a
//              row chooses among several colours in the same way.
import {substanceId} from './substance.js?v=21db25e10399'
import {rng} from './world.js?v=21db25e10399'
import {finishTone} from './facts.js?v=21db25e10399'
import {turned,limb} from './solids.js?v=21db25e10399'
import {hullId,hulls} from './hull.js?v=21db25e10399'
import {inscription} from './lettering.js?v=21db25e10399'
const {abs,asin,atan2,max,min,floor,sin,cos,hypot,PI}=Math
const RAD=PI/180

// A solid of a substance: its tone or its colour, and its theme.
export const finish=(id,colour,tone=.5)=>[colour==null?min(.999,tone):finishTone(colour),200+id]
// The same for a wall or a roof whose colour somebody has mapped.
export const dress=(id,colour,tone)=>colour==null?finish(id,null,tone):[finishTone(colour,id),200+id]

// A look is `substance [#rrggbb|...] [~a/b]`: a surface, one of its colours and
// how light it is.
export function surface(text,random){
 const [name,...rest]=text.split(' '),pick=random(),tone=random()
 let colour=null,light=.5
 for(const o of rest){
   if(o[0]==='#'){const list=o.slice(1).split('|');colour=parseInt(list[floor(pick*list.length)],16)}
   else if(o[0]==='~'){const [a,b=a]=o.slice(1).split('/').map(Number);light=a+(b-a)*tone}
   else throw Error('A look that nobody can read: '+text)
 }
 const id=substanceId(name)
 if(id===undefined)throw Error('No such substance: '+name)
 return finish(id,colour,light)
}

const shapes={box:7,rod:22,bar:22,log:22,limb:24,'limb-u':24,'limb-v':24,hull:25,ball:9,glow:8,tube:13,led:13,street:8,lens:8,lights:8,pane:7,sign:6,word:7,strut:22,arm:24,beam:7},axes={rod:0,strut:0,bar:1,log:2,limb:0,'limb-u':1,'limb-v':2,arm:2}
// The words of the lit signs, in the order of dist/type.bin.
export const signs='光学堂 渋谷 写真 居酒屋 星空 日曜日 寿司 酒場 HOTEL FILM CAFE JAZZ MUSIC OPEN LUX CLUB CINEMA TEA PARK BAR ART DINER LUNA LUMEN'.split(' ')
const oldBronze=[substanceId('bronze'),0x5a5a45]
// roles: names that somebody else gives a substance, like the paint of a car.
// before: solids that are there already and that the new ones can lie on.
export function solidsOf(text,roles=[],before=[]){
 const solids=[],all=[...before]
 for(const line of text.trim().split('\n')){
   if(!line.trim())continue
   const [shape,...rest]=line.trim().split(/\s+/),q={shape,type:shapes[shape],level:0,taper:0,hole:0,bulge:0,turn:0,tilt:0,share:1,times:1}
   const ends=shape==='strut'||shape==='arm'||shape==='beam',count=ends?7:6,drawn=shape==='hull'&&rest[4]==='-'
   if(q.type===undefined||rest.length<=count||rest.slice(0,drawn?3:count).some(n=>!Number.isFinite(+n)))throw Error('A thing has a part that nobody can read: '+line.trim())
   ;[q.u,q.y,q.v,q.w,q.h,q.l]=rest.slice(0,6).map(Number)
   const name=rest[count].replace('?','')
   q.mapped=rest[count][0]==='?'
   if(shape==='sign'){q.word=signs.indexOf(name);if(q.word<0)throw Error('No such sign: '+name)}
   else if(roles.includes(name))q.role=name
   else if(name==='bronze-old')[q.id,q.colour]=oldBronze
   else if(name!=='-'){q.id=substanceId(name);if(q.id===undefined)throw Error('No such substance: '+name)}
   for(const o of rest.slice(count+1)){
     const v=o.slice(1),each=o[0]==='*'?v.split(':'):o[0]==='~'?v.split('/'):[v]
     // Everything but a colour, a side and a word is a number.
     if(!'|#$=+'.includes(o[0])&&o!=='driver'&&o!=='drape'&&each.some(n=>!n||!Number.isFinite(+n)))throw Error('An option that nobody can read: '+o)
     if(o==='|')q.both=true
     else if(o==='driver')q.hand=true
     else if(o==='drape')q.drape=true
     else if(o[0]==='#')[q.colour,...q.colours]=v.split('|').map(c=>parseInt(c,16))
     else if(o[0]==='$'){q.colour=parseInt(v,16);q.own=true}
     else if(o[0]==='~')[q.tone,q.tones]=each.map(Number)
     else if(o[0]==='*'){const [n,du=0,dy=0,dv=0]=each.map(Number);(q.rows??=[]).push([n,du,dy,dv])}
     else if(o[0]==='&')q.loose=+v
     else if(o[0]==='^')q.lower=+v
     else if(o[0]==='>')q.taper=+v
     else if(o[0]==='o')q.hole=+v
     else if(o[0]==='b')q.bulge=+v
     else if(o[0]==='d')q.deep=+v
     else if(o[0]==='r')q.turn+=v*RAD
     else if(o[0]==='t')q.tilt+=v*RAD
     else if(o[0]==='@')q.level=+v
     else if(o[0]==='%')q.share=+v
     else if(o[0]==='!')q.tint=+v
     else if(o[0]==='=')q.text=v.replaceAll('_',' ')
     else if(o[0]==='x')q.around=+v
     else if(o[0]==='+')q.on=v
     else throw Error('An option that nobody can read: '+o)
   }
   if(q.type===13&&q.tint&&q.tint!==1&&q.tint!==2)throw Error('A tube is white, red or amber: '+line.trim())
   if(q.type===25){
     q.row=hullId(q.text);if(q.row===undefined)throw Error('No such hull: '+q.text)
     if(drawn){
       const {at,half}=hulls.find(h=>h.id===q.row)
       ;[q.w,q.h,q.l]=half;q.y+=at[1];q.v+=at[2]
       if(rest[3]!=='-')q.w=+rest[3]
     }
   }
   if(q.drape){
     const pieces=draped(all,q,[q.u,q.y,q.v],[q.w,q.h,q.l],+rest[6])
     solids.push(...pieces);all.push(...pieces)
     if(q.both)solids.push(...pieces.map(p=>({...p,u:-p.u,turn:-p.turn})))
     continue
   }
   if(ends)between(q,laid(all,q.on,q.u,q.y,q.v).at,laid(all,q.on,q.w,q.h,q.l).at,+rest[6])
   else if(q.on){
     const {at,n}=laid(all,q.on,q.u,q.y,q.v)
     ;[q.u,q.y,q.v]=at;q.turn+=atan2(n[0],n[2]);q.tilt-=asin(n[1])
   }
   // Narrower at the foot than on top: the same solid upside down.
   if(q.type===24&&q.taper<0){q.taper=-q.taper;q.over=true}
   if(q.taper<0){
     const wide=1-q.taper
     q.w*=wide;q.l*=wide;q.taper=1-1/wide;q.over=true
   }
   for(const [n] of q.rows??[])q.times*=n
   solids.push(q);all.push(q)
   if(q.both)solids.push({...q,u:-q.u,turn:-q.turn})
   for(let i=1;i<q.around;i++){
     const a=2*PI*i/q.around,c=cos(a),s=sin(a)
     solids.push({...q,y:q.y*c-q.v*s,v:q.y*s+q.v*c,tilt:q.tilt+a})
   }
 }
 return solids
}
// A bar from one point to another. An arm lies along v and is turned that way,
// the others stand upright and lean towards their upper end.
function between(q,a,b,r){
 if(q.shape!=='arm'&&b[1]<a[1])[a,b]=[b,a]
 const [du,dy,dv]=b.map((v,i)=>v-a[i]),flat=hypot(du,dv),long=hypot(flat,dy)/2
 ;[q.u,q.y,q.v]=a.map((v,i)=>(v+b[i])/2)
 q.w=r;q.h=long;q.l=q.deep??r
 q.turn+=flat>1e-9?atan2(du,dv):0
 q.tilt+=q.shape==='arm'?-atan2(dy,flat):atan2(flat,dy)
}
// A strap or a seam: a beam from a to b that bends with what it lies on. It is cut
// in two where it is furthest from the straight line, until it lies close, and it
// ends where what it lies on does.
function draped(solids,q,a,b,r){
 if(!q.on)throw Error('Nothing for it to lie on')
 const on=t=>laid(solids,q.on,...a.map((v,i)=>v+t*(b[i]-v)),true),pieces=[]
 const go=(s,p,t,n,deep)=>{
   let far=.0012,cut
   if(deep)for(let i=1;i<8;i++){
     const f=i/8,m=on(s+f*(t-s)),d=hypot(...m.at.map((v,j)=>v-p.at[j]-f*(n.at[j]-p.at[j])))
     if(d>far)far=d,cut=[s+f*(t-s),m]
   }
   if(cut){go(s,p,cut[0],cut[1],deep-1);go(cut[0],cut[1],t,n,deep-1);return}
   const piece={...q},m=on((s+t)/2).n,wide=q.deep??r
   between(piece,p.at,n.at,r)
   // The thin side of it is out of the surface. Solids turn and lean, but do not
   // roll: one that goes straight up faces the way that the surface does, one that
   // goes across has the surface at its side.
   const flat=hypot(m[0],m[2]),[du,dy,dv]=n.at.map((v,i)=>v-p.at[i]),up=dy<0?-1:1,along=up*(du*m[0]+dv*m[2])/(flat||1),aside=(du*m[2]-dv*m[0])/(flat||1)
   if(flat<.5)[piece.w,piece.l]=[wide,r]
   else if(abs(aside)<min(.005,.12*hypot(along,dy))){
     piece.w=wide;piece.l=r;piece.h=hypot(along,dy)/2
     piece.turn=q.turn+atan2(m[0],m[2]);piece.tilt=q.tilt+atan2(along,abs(dy))
   }else [piece.w,piece.l]=[r,wide]
   pieces.push(piece)
 }
 let end=1
 while(end>.5&&!on(end))end-=.02
 if(!on(0)||!on(end))throw Error('A thing has nothing there to lie on: '+a+' to '+b)
 go(0,on(0),end,on(end),3)
 return pieces
}
// A place on what the lines before have built, seen from the side, from ahead,
// from behind or from above, and how the surface lies there. The third number is
// how far the place stands off. Only boxes and hulls that stand upright count.
const views={s:[0,-1],f:[2,-1],b:[2,1],t:[1,-1]}
function laid(solids,on,...at){
 const quiet=at[3]
 at.length=3
 if(!on)return {at}
 const [axis,sign]=views[on]??[],off=at[axis]
 if(!sign)throw Error('A thing has no such side: '+on)
 let best=Infinity,n
 for(const q of solids)if((q.type===7||q.type===25)&&!q.turn&&!q.tilt){
   const mid=[q.u,q.y,q.v],half=[q.w,q.h,q.l],o=at.map((v,i)=>i===axis?-99*sign/half[i]:(v-mid[i])/half[i])
   let near=-Infinity,far=Infinity,face
   const cut=(a,k)=>{
     const rate=a[axis]*sign/half[axis],room=k-a[0]*o[0]-a[1]*o[1]-a[2]*o[2]
     if(abs(rate)<1e-9){if(room<0)far=-Infinity}
     else if(rate>0)far=min(far,room/rate)
     else if(room/rate>near){near=room/rate;face=a}
   }
   for(let i=0;i<3;i++)for(const s of [-1,1])cut([0,1,2].map(j=>i===j?s:0),1)
   for(const [a,b,c,k] of q.type===25?hulls.find(h=>h.id===q.row).cuts:[]){cut([a,b,c],k);if(a)cut([-a,b,c],k)}
   const t=near+mid[axis]*sign
   if(near<=far&&t<best){best=t;n=face.map((v,i)=>v/half[i])}
 }
 if(!n&&quiet)return
 if(!n)throw Error('A thing has nothing there to lie on: '+on+' '+at.join(' '))
 const size=hypot(...n)
 n=n.map(v=>v/size)
 at[axis]=(best-99)*sign
 return {at:at.map((v,i)=>v+off*n[i]),n}
}
// The same bar where everything is a times as wide, b times as high and c times as
// deep. It still leads from the one point to the other, and is as thick as it was.
export function pulled(p,[a,b,c]){
 const C=cos(p.turn),S=sin(p.turn),co=cos(p.tilt),si=sin(p.tilt),arm=p.shape==='arm'
 const n=arm?[a*co*S,-b*si,c*co*C]:[a*si*S,b*co,c*si*C],flat=hypot(n[0],n[2])
 return {h:p.h*hypot(flat,n[1]),turn:flat<1e-6?p.turn:atan2(n[0],n[2]),tilt:arm?-atan2(n[1],flat):atan2(flat,n[1])}
}
export const isBar=p=>p.shape==='strut'||p.shape==='arm'||p.shape==='beam'
// What is drawn at a level of detail: 0 far away, 1 the middle distance, 2 near.
export const drawnAt=(p,level)=>p.level<0?level<-p.level:p.level<=level

// The copies of a solid that is repeated. A shelf of books is one line of text.
// The same seed makes the same shelf, and at every distance the same books.
export function copiesOf(p,seed=0){
 if(!p.rows&&!p.colours?.length)return [p]
 const random=rng(seed),list=[],step=[0,0,0]
 const row=k=>{
   if(k<0)return one()
   const [n,...far]=p.rows[k]
   for(let i=0;i<n;i++){
     for(let j=0;j<3;j++)step[j]+=(i-(n-1)/2)*far[j]
     row(k-1)
     for(let j=0;j<3;j++)step[j]-=(i-(n-1)/2)*far[j]
   }
 }
 // Every copy draws the same number of times, there or not.
 const one=()=>{
   const [a,b,c,d,e,f,g]=[random(),random(),random(),random(),random(),random(),random()]
   if(a>=p.share)return
   const h=p.h*(1-abs(p.lower??0)*b),down=p.lower<0?p.h-h:h-p.h,loose=p.loose??0,flat=p.l<.0025,colours=p.colours?.length?[p.colour,...p.colours]:null
   // A sheet of paper on a board moves along it and does not leave it.
   list.push({...p,rows:null,colours:null,share:1,times:1,u:p.u+step[0]+loose*(2*c-1),y:p.y+step[1]+down,v:p.v+step[2]+(flat?0:loose*(2*d-1)),h,
     turn:p.turn+(flat?0:loose*(2*e-1)/max(.01,p.w,p.l)),...(colours&&{colour:colours[Math.floor(f*colours.length)]}),...(p.tones!=null&&{tone:p.tone+(p.tones-p.tone)*g})})
 }
 row((p.rows?.length??0)-1)
 return list
}

// A name in letters as large as the half sizes w and h allow, for those who
// look at something that looks along yaw: they see it from the other side.
export function letters(A,box,text,{x,y,z,yaw,w,h,l},cover){
 const {parts,half}=inscription(text),r=min(h/half[1],w/half[0]),a=yaw+PI,c=cos(a),d=sin(a)
 for(const [u,v,,W,H,L,lean] of parts){
   const thick=l??r*(lean?W:L)
   box(A,x+r*u*c,y+r*v,z-r*u*d,7,lean?thick:r*W,r*H,lean?r*L:thick,a+(lean?PI/2:0),...cover)
   if(lean){const o=A.at(-1);o[14]=sin(lean);o[15]=cos(lean)}
 }
}

// One solid of a thing that stands at x, y, z and looks along yaw. f holds the
// mapped material and colour, su, sv and tall stretch it. Lamps are listed.
export function setPart(A,box,p,at,f,lamps){
 if(p.rows||p.colours?.length){for(const q of copiesOf(p,at.seed))setPart(A,box,q,at,f,lamps);return}
 const {x,y,z,yaw,su=1,sv=1,tall=1,shift=0,tint=.5}=at,bar=isBar(p)
 if(bar&&(su!==1||sv!==1||tall!==1))p={...p,...pulled(p,[su,tall,sv])}
 const C=cos(yaw),D=sin(yaw),u=p.u*su+shift,v=p.v*sv,X=x+C*u+D*v,Z=z-D*u+C*v,Y=y+p.y*tall
 let cover,code=0
 if(p.shape==='word'){
   letters(A,box,p.text,{x:X,y:Y,z:Z,yaw:yaw+p.turn,w:p.w,h:p.h,l:p.l},finish(p.id,p.colour,p.tone??tint))
   return
 }
 if(p.type===6){cover=[p.tone??.8,p.tint??0];code=p.word}
 else if(p.type===8){
   // A lens of a signal turns red and green by itself. Heads with three
   // lights take turns with those who cross their way.
   cover=[p.shape==='lens'?.6:p.shape==='lights'?.84:.2,p.shape==='lights'?abs(D)>.7?1:2:0]
   if(p.shape==='street'){
     code=-9-lamps.length
     lamps.push([X,Y,Z,code,...p.light??[]])
   }
 }else if(p.type===13)cover=[0,p.tint??0]
 else if(p.shape==='pane')cover=[0,96]
 else{
   const mapped=p.mapped&&f.material!=null
   cover=finish(mapped?f.material:p.id,p.own&&f.colour!=null?f.colour:mapped?null:p.colour,p.tone??tint)
   if(p.type===22)code=turned(axes[p.shape],p.taper,p.hole)
   else if(p.type===24)code=limb(axes[p.shape],p.taper,p.bulge)
   else if(p.type===25)code=p.row
 }
 // Posts and pipes stay round when an outline stretches the rest.
 const thin=bar||p.type===22||p.type===24||p.type===8&&p.shape!=='glow',axis=axes[p.shape]
 box(A,X,Y,Z,p.type,p.w*(thin?1:su),p.h*(bar?1:axis===1?su:axis===2?1:tall),p.l*(thin?1:sv),yaw+p.turn,...cover,code)
 const lean=p.over?PI+p.tilt:p.tilt
 if(lean){const o=A.at(-1);o[14]=sin(lean);o[15]=cos(lean)}
}
