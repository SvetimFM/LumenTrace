// The kit that famous buildings are made with. A file of dist/landmarks/ calls
// these words, and what comes out are the sixteen words of solids that the
// camera reads (dist/solids.js), in metres around the middle of its foot.
//
// u goes to the right of the building and v ahead, where its front looks. y goes
// up from its foot. Unlike dist/parts.js, sizes here are whole sizes and heights
// are from and to, as in a drawing: box(u,v, from,to, width,depth, look).
//   look     a substance with a colour and a tone, `limestone #d8ccb0 ~.4`.
//            Several colours, `#d8ccb0|cfc2a6`, take turns by chance.
//   level    0 seen from kilometres (60 solids or fewer), 1 near (2,500), 2 with
//            what close() adds within 30 m of the eye
//   options  {turn,tilt} in degrees, turn as a compass: 90 looks to the right
// Frames nest: at() moves and turns what is drawn within it, mirror() draws it on
// both sides, ring() around the middle and row() along a line.
import {substanceId,styleId} from './substance.js?v=0e2865b371bb'
import {finish} from './parts.js?v=0e2865b371bb'
import {turned,limb,tint,wallWord} from './solids.js?v=0e2865b371bb'
import {hullId} from './hull.js?v=0e2865b371bb'
import {inscription} from './lettering.js?v=0e2865b371bb'
import {programOf} from './rooms.js?v=0e2865b371bb'
import {earcut} from './geo.js?v=0e2865b371bb'
import {rng} from './world.js?v=0e2865b371bb'
const {abs,sin,cos,atan2,hypot,min,max,round,sqrt,PI}=Math
const RAD=PI/180,WEDGE=hullId('wedge'),PYRAMID=hullId('pyramid')
const looks=new Map()
// A look as [substance, colours, tone].
function lookOf(text){
 let q=looks.get(text)
 if(q)return q
 const [name,...rest]=text.split(' '),id=substanceId(name)
 if(id===undefined)throw Error('No such substance: '+name)
 q={id,colours:null,tone:.5}
 for(const o of rest){
   if(o[0]==='#')q.colours=o.slice(1).split('|').map(c=>parseInt(c,16))
   else if(o[0]==='~')q.tone=+o.slice(1)
   else throw Error('A look that nobody can read: '+text)
 }
 looks.set(text,q)
 return q
}
export function kit(level=1,eye=null,seed=1){
 const out=[],random=rng(seed)
 // The frame: where its middle lies, how it is turned, and whether left is right.
 let F={x:0,y:0,z:0,c:1,s:0,m:1}
 const spot=(u,y,v)=>{const x=F.m*u;return [F.x+F.c*x+F.s*v,F.y+y,F.z-F.s*x+F.c*v]}
 const cover=look=>{const q=lookOf(look),c=q.colours;return finish(q.id,c?c.length>1?c[Math.floor(random()*c.length)]:c[0]:null,q.tone)}
 // One solid with half sizes, yaw and tilt in radians.
 function put(type,[u,y,v],w,h,l,look,code=0,yaw=0,tilt=0){
   if(!(w>0&&h>0&&l>0))throw Error('A solid without a size')
   const [x,Y,z]=spot(u,y,v),a=F.m*yaw,c=cos(a),s=sin(a),[k,theme]=Array.isArray(look)?look:cover(look)
   out.push([x,Y,z,type,w,h,l,c*F.c-s*F.s,s*F.c+c*F.s,k,theme,code,0,0,tilt?sin(tilt):0,tilt?cos(tilt):1])
   return out.at(-1)
 }
 const k={level,out,random,
   // ---- frames
   at(u,y,v,turn,draw){
     const keep=F,[x,Y,z]=spot(u,y,v),a=F.m*turn*RAD,c=cos(a),s=sin(a)
     F={x,y:Y,z,c:F.c*c-F.s*s,s:F.s*c+F.c*s,m:F.m}
     try{draw()}finally{F=keep}
   },
   // Both sides: as drawn, and with left for right.
   mirror(draw){draw(1);const keep=F;F={...F,m:-F.m};try{draw(-1)}finally{F=keep}},
   // n times around the middle, at a distance r, looking outwards.
   ring(n,r,draw,{from=0,to=360}={}){
     const whole=abs(to-from)>359.9
     for(let i=0;i<n;i++){const a=from+(to-from)*(whole||n<2?i/n:i/(n-1));k.at(r*sin(a*RAD),0,r*cos(a*RAD),a,()=>draw(i,a))}
   },
   // n places from one point of the plan to another, ends included, looking to the
   // left of the way: from left to right means ahead. gaps: the middles of n bays.
   row(n,[u0,v0],[u1,v1],draw,{gaps=false}={}){
     const turn=atan2(-(v1-v0),u1-u0)/RAD
     for(let i=0;i<n;i++){const t=gaps?(i+.5)/n:n<2?.5:i/(n-1);k.at(u0+(u1-u0)*t,0,v0+(v1-v0)*t,turn,()=>draw(i,t))}
   },
   near(draw){if(level>0)draw()},
   // Only while somebody stands within r metres of this place of the frame.
   close(u,y,v,draw,r=30){
     if(level<1||!eye)return
     const p=spot(u,y,v)
     if(hypot(p[0]-eye[0],p[1]-eye[1],p[2]-eye[2])<r)draw()
   },
   // ---- bodies
   box(u,v,y0,y1,W,L,look,{turn=0,tilt=0}={}){return put(7,[u,(y0+y1)/2,v],W/2,(y1-y0)/2,L/2,look,0,turn*RAD,tilt*RAD)},
   // A round body that stands: r at its foot, top at its top, hole as a share.
   cyl(u,v,y0,y1,r,look,{top=r,hole=0,deep=1,turn=0}={}){
     const wide=max(r,top),taper=1-min(r,top)/wide
     return put(22,[u,(y0+y1)/2,v],wide,(y1-y0)/2,wide*deep,look,turned(0,taper,hole),turn*RAD,top>r?PI:0)
   },
   cone(u,v,y0,y1,r,look,o){return k.cyl(u,v,y0,y1,r,look,{...o,top:0})},
   ball(u,y,v,ru,ry,rv,look,{turn=0,tilt=0}={}){return put(9,[u,y,v],ru,ry,rv,look,0,turn*RAD,tilt*RAD)},
   // The upper half of a ball over a drum of its own width. Its lower half lies in the drum.
   dome(u,v,y0,r,h,look){return put(9,[u,y0,v],r,h,r,look)},
   // A body of one round outline: [[height, radius], …] from the foot up.
   revolve(u,v,line,look){for(let i=1;i<line.length;i++)if(line[i][0]-line[i-1][0]>1e-4)k.cyl(u,v,line[i-1][0],line[i][0],max(1e-3,line[i-1][1]),look,{top:line[i][1]})},
   // An onion or a pointed dome: its widest place at a third of its height.
   onion(u,v,y0,r,h,look,{neck=.72,n=level?9:4}={}){
     const shape=t=>t<.3?neck+(1-neck)*sin(t/.3*PI/2):(.5+.5*cos((t-.3)/.7*PI))**.8*(1-.12*(t-.3)/.7)
     k.revolve(u,v,Array.from({length:n+1},(_,i)=>[y0+h*i/n,r*max(.008,shape(i/n))]),look)
   },
   // A disc or a ring that looks ahead.
   disc(u,y,v,r,deep,look,{hole=0,turn=0,high=1}={}){return put(22,[u,y,v],r,deep/2,r*high,look,turned(2,0,hole),turn*RAD)},
   // A round bar between two points. top: its radius at the second one.
   bar(a,b,r,look,{top=r,hole=0}={}){return between(22,a,b,r,top,look,hole)},
   // One with square edges, wide to the side and deep out of the slope.
   beam(a,b,wide,look,deep=wide){
     if(b[1]<a[1])[a,b]=[b,a]
     const d=b.map((v,i)=>v-a[i]),flat=hypot(d[0],d[2])
     return put(7,a.map((v,i)=>(v+b[i])/2),wide/2,hypot(flat,d[1])/2,deep/2,look,0,flat>1e-6?atan2(d[0],d[2]):0,atan2(flat,d[1]))
   },
   path(points,r,look){for(let i=1;i<points.length;i++)k.bar(points[i-1],points[i],r,look)},
   // An arm or a leg: round with round ends.
   limb(a,b,r,look,{top=r}={}){return between(24,a,b,r,top,look,0)},
   // A ridge along v over a rectangle, two slopes. turn 90: the ridge goes across.
   gable(u,v,y0,h,W,L,look,{turn=0}={}){
     const s=sin(turn*RAD),c=cos(turn*RAD)
     for(const side of [-1,1])put(25,[u+side*c*W/4,y0+h/2,v-side*s*W/4],L/2,h/2,W/4,look,WEDGE,turn*RAD+side*PI/2)
   },
   // High behind and down to nothing ahead.
   wedge(u,v,y0,y1,W,L,look,{turn=0}={}){return put(25,[u,(y0+y1)/2,v],W/2,(y1-y0)/2,L/2,look,WEDGE,turn*RAD)},
   pyramid(u,v,y0,h,W,L,look,{turn=0}={}){return put(25,[u,y0+h/2,v],W/2,h/2,L/2,look,PYRAMID,turn*RAD)},
   // ---- faces: what no box and no cone is. Two sides, no thickness.
   tri(a,b,c,look){
     const [p,q,r]=[a,b,c].map(p=>spot(...p)),n=hypot((q[1]-p[1])*(r[2]-p[2])-(q[2]-p[2])*(r[1]-p[1]),(q[2]-p[2])*(r[0]-p[0])-(q[0]-p[0])*(r[2]-p[2]),(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]))
     if(n<1e-6)return
     const [t,theme]=Array.isArray(look)?look:cover(look)
     out.push([...p,21,...q,0,r[0],t,theme,0,r[1],r[2],0,0])
   },
   quad(a,b,c,d,look){const l=Array.isArray(look)?look:cover(look);k.tri(a,b,c,l);k.tri(a,c,d,l)},
   // A skin over outlines of as many points each: [[u,y,v], …] from the foot up.
   loft(rings,look,{closed=true,cap=false}={}){
     for(let j=1;j<rings.length;j++){
       const a=rings[j-1],b=rings[j],n=a.length
       for(let i=0;i<(closed?n:n-1);i++)k.quad(a[i],a[(i+1)%n],b[(i+1)%n],b[i],look)
     }
     if(cap){const r=rings.at(-1);for(let i=2;i<r.length;i++)k.tri(r[0],r[i-1],r[i],look)}
   },
   // A flat outline [[u,v], …] of any form between two heights, with its roof.
   prism(p,y0,y1,look,{roof=look,open=false}={}){
     p.forEach(([a,b],i)=>{const [c,d]=p[(i+1)%p.length];k.quad([a,y0,b],[c,y0,d],[c,y1,d],[a,y1,b],look)})
     if(!open)k.flat(p,([u,v])=>[u,y1,v],roof)
   },
   // Any outline in a plane of its own, with holes: at() places its points.
   flat(p,at,look,holes=[]){
     const all=[p,...holes].flat(),starts=[];let n=p.length
     for(const h of holes){starts.push(n);n+=h.length}
     const f=earcut(all.flat(),starts.length?starts:undefined),l=cover(look)
     for(let i=0;i<f.length;i+=3)k.tri(at(all[f[i]]),at(all[f[i+1]]),at(all[f[i+2]]),l)
   },
   // ---- walls with windows that light up in the evening, as mapped houses have them.
   // rise: height of a storey, pitch: width of a bay, use: a word of dist/rooms.js.
   wall(u,v,y0,y1,W,L,look,{style='punched',rise=3.6,pitch=3,use='office',turn=0,lit}={}){
     const q=lookOf(look),p=programOf(use),q0=put(1,[u,(y0+y1)/2,v],W/2,(y1-y0)/2,L/2,[.001+.998*random(),p.id+64*min(7,round(8*(lit??p.lit)))],5,turn*RAD),s=styleId(style)
     if(s===undefined)throw Error('No such style: '+style)
     q0[14]=q.colours?tint([q.colours[0]>>16,q.colours[0]>>8&255,q.colours[0]&255].map(linear)):0
     q0[15]=wallWord(q.id,s,rise,pitch)
     return q0
   },
   // ---- light and glass
   pane(u,v,y0,y1,W,L,{turn=0}={}){return put(7,[u,(y0+y1)/2,v],W/2,(y1-y0)/2,L/2,[0,96],0,turn*RAD)},
   glow(u,y,v,r){return put(8,[u,y,v],r,r,r,[.2,0])},
   // A lamp that comes on at dusk.
   lamp(u,y,v,r){const q=put(8,[u,y,v],r,r,r,[.2,0]);q.lamp=true;return q},
   word(u,y,v,w,h,deep,text,look){
     const {parts,half}=inscription(text),r=min(h/2/half[1],w/2/half[0]),l=cover(look)
     for(const [a,b,,W,H,L,lean] of parts){
       const t=deep/2
       put(7,[u-r*a,y+r*b,v],lean?t:r*W,r*H,lean?r*L:t,l,0,PI+(lean?PI/2:0),lean||0)
     }
   },
   // ---- generators
   // Two rails and what is laced between them: x, n (one diagonal and a post) or z.
   lattice(a,A,b,B,n,r,look,kind='x'){
     const mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t)
     for(let i=0;i<n;i++){
       const p=mix(a,A,i/n),P=mix(a,A,(i+1)/n),q=mix(b,B,i/n),Q=mix(b,B,(i+1)/n)
       if(kind==='z')i%2?k.bar(q,P,r,look):k.bar(p,Q,r,look)
       else k.bar(p,Q,r,look)
       if(kind==='x')k.bar(q,P,r,look)
       if(kind==='n')k.bar(P,Q,r,look)
     }
   },
   // A girder of four rails from a to b, wide and high, laced in n fields.
   girder(a,b,wide,high,n,r,look,{lace=r*.6,kind='x',sides=4}={}){
     const du=b[0]-a[0],dv=b[2]-a[2],l=hypot(du,dv)||1,s=[dv/l*wide/2,-du/l*wide/2]
     const rail=(p,m,y)=>[p[0]+m*s[0],p[1]+y,p[2]+m*s[1]],R=[[-1,0],[1,0],[1,high],[-1,high]].map(([m,y])=>[rail(a,m,y),rail(b,m,y)])
     for(const [p,q] of R)k.bar(p,q,r,look)
     for(const [i,j] of [[1,2],[3,0],[0,1],[2,3]].slice(0,sides))k.lattice(R[i][0],R[i][1],R[j][0],R[j][1],n,lace,look,kind)
   },
   // A cable that hangs from a to b, sag metres lower in its middle than the line.
   cable(a,b,sag,n,r,look){
     const p=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*sag*t*(1-t),a[2]+(b[2]-a[2])*t]
     for(let i=0;i<n;i++)k.bar(p(i/n),p((i+1)/n),r,look)
     return p
   },
   // Steps on all sides or, with side, only ahead: the lowest is W by L.
   steps(u,v,y0,W,L,n,rise,run,look,{side=false}={}){
     for(let i=0;i<n;i++)k.box(u,side?v-i*run/2:v,y0+i*rise,y0+(i+1)*rise,side?W:W-2*i*run,side?L-i*run:L-2*i*run,look)
   },
   // Columns of the old orders. r is the radius at the foot of the shaft.
   column(u,v,y0,y1,r,look,{order='doric',slim=.84,flutes=0}={}){
     const h=y1-y0
     if(!level){k.cyl(u,v,y0,y1,r,look,{top:r*slim});return}
     let foot=y0,top=y1
     if(order!=='doric'){
       k.box(u,v,y0,y0+r*.3,2.7*r,2.7*r,look);k.cyl(u,v,y0+r*.3,y0+r*.65,r*1.3,look,{top:r*1.22});k.cyl(u,v,y0+r*.65,y0+r*.95,r*1.14,look)
       foot=y0+r*.95
     }
     const cap={doric:.9,tuscan:.9,ionic:.9,corinthian:2.2}[order]*r;top=y1-cap
     // A shaft swells a little: its lower third is straight.
     const waist=foot+(top-foot)/3
     k.cyl(u,v,foot,waist,r,look,{top:r*(1-(1-slim)*.16)});k.cyl(u,v,waist,top,r*(1-(1-slim)*.16),look,{top:r*slim})
     if(order==='corinthian'){
       k.cyl(u,v,top,y1-r*.3,r*slim,look,{top:r*1.2});k.box(u,v,y1-r*.3,y1,2.6*r,2.6*r,look)
       k.close(u,y1,v,()=>k.at(u,0,v,0,()=>{for(const [n,y,o,s] of [[8,.45,1.0,.26],[8,1.1,1.12,.26]])k.ring(n,r*o*slim,i=>k.ball(0,top+r*y,0,r*s,r*.42,r*.13,look,{tilt:14}),{from:y>1?22.5:0,to:(y>1?22.5:0)+360})}))
     }else if(order==='ionic'){
       k.cyl(u,v,top,y1-r*.35,r*slim*1.05,look,{top:r*1.05});k.box(u,v,y1-r*.25,y1,2.3*r,2.3*r,look)
       for(const s of [-1,1])put(22,[u+s*r*.95,y1-r*.6,v],r*.42,r*1.02,r*.42,look,turned(2),0)
     }else{k.cyl(u,v,top,y1-r*.42,r*slim,look,{top:r*1.24});k.box(u,v,y1-r*.42,y1,2.5*r,2.5*r,look)}
     // The edges between the flutes, for whoever stands before it.
     if(flutes)k.close(u,y0+2,v,()=>k.at(u,0,v,0,()=>k.ring(flutes,1,i=>{
       const a=(i+.5)*2*PI/flutes
       k.bar([0,foot,r-1],[0,top,r*slim-1],r*.05,look)
     })),18)
   },
   // Arches: a piece of wall W wide from y0 to top with an opening w wide that is
   // straight up to spring. rise: how high the arch is over that. Its front is at
   // v and it goes deep metres back. kinds: round, pointed, horseshoe, flat, ogee.
   arch(u,v,y0,spring,top,W,w,deep,look,{kind='round',rise=kind==='pointed'?w*.87:w/2,n=level?6:4,piers=true,trim=null,out=.12}={}){
     const mid=v-deep/2,curve=archLine(kind,w,rise,n)
     if(piers&&W>w+1e-3)for(const s of [-1,1])k.box(u+s*(W+w)/4,mid,y0,top,(W-w)/2,deep,look)
     // One half after the other, from the side to the crown.
     for(const s of [-1,1])for(let i=1;i<curve.length;i++){
       const [a,b]=curve[i-1],[A,B]=curve[i],wide=a-A
       if(wide<1e-4)continue
       if(top-spring-B>1e-3)k.box(u+s*(a+A)/2,mid,spring+B,top,wide,deep,look)
       if(B-b>1e-3)put(25,[u+s*(a+A)/2,spring+(b+B)/2,mid],deep/2,(B-b)/2,wide/2,look,WEDGE,s*PI/2,PI)
     }
     if(trim)for(const s of [-1,1])for(let i=1;i<curve.length;i++){
       const [a,b]=curve[i-1],[A,B]=curve[i]
       k.beam([u+s*a,spring+b,v+out/2],[u+s*A,spring+B,v+out/2],hypot(1,1)*out,trim,out)
     }
   },
   // n arches side by side along a line of the plan, with its front to the left of the way.
   arcade(n,from,to,y0,spring,top,w,deep,look,o={}){
     const l=hypot(to[0]-from[0],to[1]-from[1])/n
     k.row(n,from,to,i=>k.arch(0,0,y0,spring,top,l,w,deep,look,o),{gaps:true})
   },
   // The opening itself, filled: dark for a deep one, glass, or a door.
   filled(u,v,y0,spring,w,look,{kind='round',rise=kind==='pointed'?w*.87:w/2,n=level?5:3,deep=.06}={}){
     k.box(u,v,y0,spring,w,deep,look)
     const curve=archLine(kind,w,rise,n)
     for(let i=1;i<curve.length;i++){
       const [a,b]=curve[i-1],[A,B]=curve[i]
       if(B-b<1e-3)continue
       k.box(u,v,spring+b,spring+B,2*A||.01,deep,look)
       for(const s of [-1,1])if(a-A>1e-3)put(25,[u+s*(a+A)/2,spring+(b+B)/2,v],deep/2,(B-b)/2,(a-A)/2,look,WEDGE,s*PI/2)
     }
   },
   // A Gothic window: glass, lights side by side with bars between them, a wheel above.
   tracery(u,v,y0,spring,w,look,{glass='glass-tinted #20262e',lights=2,kind='pointed',rise=kind==='pointed'?w*.87:w/2,bar=w*.045}={}){
     k.filled(u,v,y0,spring,w,glass,{kind,rise})
     if(!level)return
     for(let i=1;i<lights;i++)k.box(u-w/2+w*i/lights,v+bar/2,y0,spring+rise*.25,bar,bar*1.4,look)
     const one=w/lights
     for(let i=0;i<lights;i++){
       const c=u-w/2+(i+.5)*one,line=archLine('pointed',one,one*.8,3)
       for(const s of [-1,1])for(let j=1;j<line.length;j++)k.bar([c+s*line[j-1][0],spring-one*.45+line[j-1][1],v+bar/2],[c+s*line[j][0],spring-one*.45+line[j][1],v+bar/2],bar*.5,look)
     }
     k.disc(u,spring+rise*.42,v+bar/2,w*.21,bar*1.2,look,{hole:.8})
     k.outline(u,v+bar/2,y0,spring,w,bar,look,{kind,rise})
   },
   // The frame around an opening.
   outline(u,v,y0,spring,w,r,look,{kind='round',rise=kind==='pointed'?w*.87:w/2,n=level?6:3}={}){
     const line=archLine(kind,w,rise,n)
     for(const s of [-1,1]){
       k.beam([u+s*w/2,y0,v],[u+s*w/2,spring,v],2*r,look)
       for(let j=1;j<line.length;j++)k.beam([u+s*line[j-1][0],spring+line[j-1][1],v],[u+s*line[j][0],spring+line[j][1],v],2*r,look)
     }
   },
   // A wheel window: rings and spokes.
   rose(u,y,v,r,look,{spokes=12,glass='glass-tinted #252a3a'}={}){
     k.disc(u,y,v,r,.1,glass)
     k.disc(u,y,v+.12,r,.3,look,{hole:.9})
     if(!level)return
     k.disc(u,y,v+.1,r*.3,.2,look,{hole:.72});k.disc(u,y,v+.1,r*.66,.18,look,{hole:.93})
     for(let i=0;i<spokes;i++){const a=2*PI*i/spokes;k.bar([u+r*.28*cos(a),y+r*.28*sin(a),v+.1],[u+r*.95*cos(a),y+r*.95*sin(a),v+.1],r*.018,look);k.disc(u+r*.8*cos(a+PI/spokes),y+r*.8*sin(a+PI/spokes),v+.1,r*.14,.18,look,{hole:.8})}
   },
   // Teeth along the top of a wall between two points of the plan.
   merlons([u0,v0],[u1,v1],y,look,{wide=1,gap=1,high=1.2,deep=.6}={}){
     const n=max(1,round((hypot(u1-u0,v1-v0)+gap)/(wide+gap)))
     k.row(n,[u0,v0],[u1,v1],()=>k.box(0,0,y,y+high,wide,deep,look),{gaps:true})
   },
   // Half posts of a rail with its top, along a line of the plan.
   balustrade([u0,v0],[u1,v1],y,look,{high=1,every=.45}={}){
     const l=hypot(u1-u0,v1-v0),turn=atan2(-(v1-v0),u1-u0)/RAD,u=(u0+u1)/2,v=(v0+v1)/2
     k.box(u,v,y+high-.16,y+high,l,.3,look,{turn});k.box(u,v,y,y+.14,l,.3,look,{turn})
     if(level)k.row(max(2,round(l/(level>1?every:every*3))),[u0,v0],[u1,v1],()=>k.cyl(0,0,y+.1,y+high-.1,.09,look))
   },
   // Somebody of stone or bronze, h metres high from the soles to the crown. Hands
   // are where they are given, in heights of the body: [u,y,v] from between the feet.
   figure(u,y,v,h,look,{turn=0,left=[-.17,.45,.06],right=[.17,.45,.06],robe=true,arm=.032}={}){
     k.at(u,y,v,turn,()=>{
       const p=(a,b,c)=>[a*h,b*h,c*h]
       if(robe){k.cyl(0,0,0,.52*h,.135*h,look,{top:.09*h,deep:.8});k.cyl(0,0,.5*h,.8*h,.088*h,look,{top:.11*h,deep:.68})}
       else{for(const s of [-1,1]){k.limb(p(s*.055,0,0),p(s*.05,.5,0),.05*h,look,{top:.06*h});k.ball(s*.055*h,.018*h,.04*h,.035*h,.02*h,.07*h,look)}k.limb(p(0,.46,0),p(0,.8,0),.095*h,look,{top:.1*h})}
       k.ball(0,.79*h,0,.125*h,.055*h,.07*h,look)
       k.limb(p(0,.8,0),p(0,.88,.005),.035*h,look);k.ball(0,.932*h,.01*h,.052*h,.07*h,.062*h,look)
       for(const [s,hand] of [[-1,left],[1,right]]){
         const a=[s*.115,.795,0],d=hand.map((v,i)=>v-a[i]),far=hypot(...d),bend=sqrt(max(0,.17*.17-far*far/4))
         // An elbow falls down and outwards.
         const b=[a[0]+d[0]/2+s*bend*.5,a[1]+d[1]/2-bend*.7,a[2]+d[2]/2-bend*.4]
         k.limb(p(...a),p(...b),arm*1.25*h,look,{top:arm*h});k.limb(p(...b),p(...hand),arm*h,look,{top:arm*.8*h})
       }
     })
   }
 }
 function between(type,a,b,r,top,look,hole){
   if(!(r>=top)){[a,b]=[b,a];[r,top]=[top,r]}
   const d=b.map((v,i)=>v-a[i]),flat=hypot(d[0],d[2]),taper=1-top/r,round=type===24
   // The ends of a limb go round about its two points.
   const more=round?r:0,long=hypot(flat,d[1])/2+more
   if(long<1e-4)return
   return put(type,a.map((v,i)=>(v+b[i])/2),r,long,r,look,round?limb(0,taper):turned(0,taper,hole),flat>1e-6?atan2(d[0],d[2]):0,atan2(flat,d[1]))
 }
 return k
}
const linear=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}
// Half an arch from its foot to its crown: [distance from the middle, height].
export function archLine(kind,w,rise,n){
 const r=w/2,out=[]
 if(kind==='flat')return [[r,0],[0,0]]
 for(let i=0;i<=n;i++){
   const t=i/n
   if(kind==='pointed'){
     // Two arcs whose middles lie on the line of the springing.
     const R=(r*r+rise*rise)/(2*r),end=atan2(rise,R-r),a=end*t
     out.push([max(0,r-R+R*cos(a)),R*sin(a)])
   }else if(kind==='ogee'){
     const s=t<.6?[cos(t/.6*PI*.36),.62*sin(t/.6*PI*.36)/sin(PI*.36)]:[cos(PI*.36)*(1-(t-.6)/.4)**1.6,.62+.38*(t-.6)/.4]
     out.push([r*s[0],rise*s[1]])
   }else out.push([r*cos(t*PI/2),rise*sin(t*PI/2)])
 }
 if(kind==='pointed'||kind==='ogee')out[n]=[0,rise]
 return out
}
