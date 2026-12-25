// The inside of a house above its door: the stairs, and the storey on which
// somebody is, with its flats. dist/storeys.js has the plan, dist/homes.js says who
// lives there and with what, dist/panes.js where the street sees the windows. The
// wall of that storey is taken out of the painted house (shell() in dist/fabric.js)
// and built here, with an opening for every window that is painted there.
//
// Only the storey one is on has rooms. The stairs go on for one storey up and down,
// so that nobody walks faster than the next floor is built.
import {houseOf,storeyOf,roomHigh,inLift,PLASTER,WALL,WELL,THICK,roomId} from './storeys.js?v=21db25e10399'
import {panesOf} from './panes.js?v=21db25e10399'
import {outOf,within} from './premises.js?v=21db25e10399'
import {paintedWall} from './fabric.js?v=21db25e10399'
import {interiors} from './interiors.js?v=21db25e10399'
import {household,share,kindNamed,dress} from './homes.js?v=21db25e10399'
import {finish,surface} from './parts.js?v=21db25e10399'
import {substanceId} from './substance.js?v=21db25e10399'
import {raiseFloor} from './pavement.js?v=21db25e10399'
import {heightAt} from './ground.js?v=21db25e10399'
import {lotSeed} from './architecture.js?v=21db25e10399'
import {rng} from './world.js?v=21db25e10399'
const {abs,min,max,sin,cos,atan2,ceil,hypot}=Math
const SLAB=967,PANE=[0,96],LEAF=2.05
// The parts of a flight are boxes, a step has the tread of the next one under it.
const STEP=.2

// The stairs behind a house door, once for each hall. lines: the outline in its frame.
export function houseBehind(room){
 if(room.house!==undefined)return room.house
 const {q,y}=room,{lot}=q,at=(x,z)=>within(q,x,z)
 const lines=lot.edges.map(e=>[...at(e.x,e.z),...at(e.x+e.dx*e.l,e.z+e.dz*e.l)]),front=at(q.wall.x,q.wall.z)[0],to=at(q.wall.x+q.wall.dx*q.wall.l,q.wall.z+q.wall.dz*q.wall.l)[0]
 return room.house=houseOf({q,a:room.a,b:room.b,d:room.d,y},lines,[min(front,to),max(front,to)])
}
// The walls at the ends of a house that stands free, where the flats reach up to them.
const across=side=>side==='left'||side==='right'
function sideWall({q,A,B},e){
 const [u]=within(q,e.x,e.z),[U]=within(q,e.x+e.dx*e.l,e.z+e.dz*e.l)
 return abs(u-U)>.03?null:abs(u-A+PLASTER)<.03?'left':abs(u-B-PLASTER)<.03?'right':null
}
// The windows of a storey in the frame of the hall, as the wall outside has them.
// Each knows its wall. Where a neighbour leans on it there are none.
function windowsOn(H,j,seed){
 H.panes??=new Map()
 if(H.panes.has(j))return H.panes.get(j)
 const {q,lot}=H,out={front:[],back:[],left:[],right:[],walls:[]},foot=lot.base+j*H.tall
 for(const [i,e] of lot.edges.entries()){
   const side=e===q.wall||abs(within(q,e.x,e.z)[1])<.05&&e.nx*q.nx+e.nz*q.nz>.9998?'front':e.nx*q.nx+e.nz*q.nz<-.9998&&abs(within(q,e.x,e.z)[1]-H.D-PLASTER)<.03?'back':sideWall(H,e)
   if(!side)continue
   for(const run of e.runs??[[0,e.l,e.low]]){
     if(run[2]>foot+.05||run[1]-run[0]<.6)continue
     const wall=paintedWall(lot,e,run),drawn=panesOf(wall,seed,[e.nx,e.nz]),row=drawn.rows.find(r=>abs(lot.base+r.foot-foot)<.3)
     if(!row)continue
     const place=u=>within(q,wall[0]+drawn.along[0]*u,wall[2]+drawn.along[1]*u)[across(side)?1:0]
     const own={i,e,side,run,y0:lot.base+row.foot,y1:lot.base+row.top,panes:[]}
     for(const p of row.panes)if(!p.shut&&p.kind!=='opening'){
       const u=place(p.from),U=place(p.to),sill=max(0,p.sill-row.foot),head=min(roomHigh(H,j)-.04,p.head-row.foot)
       if(head-sill<.4)continue
       const pane={from:min(u,U),to:max(u,U),sill,head,look:p}
       own.panes.push(pane);out[side].push(pane)
     }
     out.walls.push(own)
   }
 }
 H.panes.set(j,out)
 return out
}
// The frame of a room: the origin in the middle of its door, v into it.
const inwards={front:[0,1],back:[0,-1],left:[1,0],right:[-1,0]}
function frameOf(H,r){
 const {q}=H,[iu,iv]=inwards[r.door.side],at=r.door.side==='front'?[r.door.at,r.v0]:r.door.side==='back'?[r.door.at,r.v1]:r.door.side==='left'?[r.u0,r.door.at]:[r.u1,r.door.at]
 const [X,Z]=outOf(q,...at),nx=q.nz*iu+q.nx*iv,nz=-q.nx*iu+q.nz*iv
 // The same place in the frame of the room: along and inward.
 const local=(u,v)=>{const x=u-at[0],y=v-at[1];return [x*iv-y*iu,x*iu+y*iv]}
 return {X,Z,nx,nz,yaw:atan2(-nx,-nz),local}
}
// The rooms of a storey as dist/chambers.js knows rooms, with their things. The one
// with the number -1 is the landing.
export function flatsOn(H,j,country,seed,year){
 H.flats??=new Map()
 if(H.flats.has(j))return H.flats.get(j)
 const {q,lot}=H,panes=windowsOn(H,j,seed),plan=storeyOf(H,j,panes),y=H.floors[j],top=roomHigh(H,j),out=[]
 const flats=new Map()
 for(const r of plan)if(r.flat>=0){const own=flats.get(r.flat);if(own)own.push(r);else flats.set(r.flat,[r])}
 for(const r of plan)if(r.flat<0)out.push(landingOf(H,j,r,top))
 for(const [flat,rooms] of flats){
   const area=rooms.reduce((n,r)=>n+r.area,0),home=household(lotSeed(H.seed,j,flat,1201),{use:lot.f.use,country,area,year,storey:j})
   const kinds=share(rooms.map(r=>({w:r.u1-r.u0,d:r.v1-r.v0,area:r.area,windows:r.holes.filter(h=>!h.way).length,front:!!r.front,wet:!!r.wet,entry:r.use==='hall'})),home)
   for(const [n,r] of rooms.entries()){
     const frame=frameOf(H,r),name=kinds[n],kind=kindNamed(name),{local}=frame
     const corners=[local(r.u0,r.v0),local(r.u1,r.v1)],a=min(corners[0][0],corners[1][0]),b=max(corners[0][0],corners[1][0]),d=max(corners[0][1],corners[1][1])
     // Its holes in its own frame.
     const windows=[],ways=[]
     for(const h of r.holes){
       if(h.way&&h.side===r.door.side&&abs((h.from+h.to)/2-r.door.at)<.01)continue
       const p=h.side==='front'?[[h.from,r.v0],[h.to,r.v0]]:h.side==='back'?[[h.from,r.v1],[h.to,r.v1]]:h.side==='left'?[[r.u0,h.from],[r.u0,h.to]]:[[r.u1,h.from],[r.u1,h.to]]
       const [[u,v],[U,V]]=p.map(k=>local(...k)),side=abs(u-U)<.001?abs(u-a)<.01?'left':'right':v<.01?'front':'back',one=side==='left'||side==='right'
       const own={side,from:one?min(v,V):min(u,U),to:one?max(v,V):max(u,U)}
       if(h.way)ways.push(own);else windows.push({...own,sill:h.sill,head:h.head})
     }
     const seeded=lotSeed(H.seed,64*j+r.i,flat,1202),i=roomId(H,j,r.i)
     const door={u:0,half:r.door.half,tall:LEAF}
     const room={q:{i,seed:seeded,...frame,w:r.door.half,over:'inside',interior:name,lot},kind,name,a,b,d,top,y,door,flat,storey:j,plan:r,H,home,windows,ways,bright:lightIn(r,top)}
     room.things=()=>room.laid??=dress({a,b,d,top,door,seed:seeded,country,windows,ways,posts:[]},name,home)
     out.push(room)
   }
 }
 H.flats.set(j,out)
 return out
}
// The share of the open sky, as skyIn() in dist/chambers.js has it for a front.
const lightIn=(r,top)=>{
 const w=r.u1-r.u0,l=r.v1-r.v0,glass=r.holes.reduce((n,h)=>n+(h.way?0:(h.to-h.from)*(h.head-h.sill)),0)
 return glass?min(.6,.04+1.28*glass/(2*w*l+2*top*(w+l))):.02
}
function landingOf(H,j,r,top){
 const {q,a,b,d,lot}=H,y=H.floors[j],kind=interiors['stair.landing']
 const seed=lotSeed(H.seed,j,0,1203),door={u:(a+b)/2,half:.4,tall:2,deep:.1}
 return {q:{i:roomId(H,j,r.i),seed,X:q.X,Z:q.Z,nx:q.nx,nz:q.nz,yaw:atan2(-q.nx,-q.nz),w:.4,over:'inside',interior:'stair.landing',lot},kind,name:'stair.landing',a,b,d,top,y,door,flat:-1,storey:j,plan:r,H,
   standing:[[a,b,H.c1-.05,d],...H.lift?[[H.lift.u0,b,H.lift.v0-.1,H.lift.v1+.1]]:[],...r.holes.filter(h=>h.way).map(h=>h.side==='left'?[a,a+.9,h.from,h.to]:[b-.9,b,h.from,h.to])],bright:lightIn(r,top)}
}
// Which pieces of the painted walls the storeys that are built take the place of:
// [{lot, i: number of the edge, u0, u1, y0, y1}], in metres along the edge.
export function bandsOf(H,j,flats,seed){
 const {q}=H,out=[],panes=windowsOn(H,j,seed)
 for(const w of panes.walls){
   if(!flats&&w.side!=='front')continue
   const end=across(w.side),open=end?[PLASTER,H.D]:flats?[H.A,H.B]:[H.a,H.b]
   // At its ends only where somebody lives: behind the stairs it stays as it is painted.
   if(end&&!storeyOf(H,j,panes).some(r=>r.flat===(w.side==='left'?0:1)))continue
   const along=n=>{const [x,z]=end?outOf(q,w.side==='left'?H.A-PLASTER:H.B+PLASTER,n):outOf(q,n,w.side==='front'?0:H.D+PLASTER);return (x-w.e.x)*w.e.dx+(z-w.e.z)*w.e.dz},[p,P]=open.map(along)
   // Whole windows only: what is cut lies on a pier.
   let u0=max(w.run[0]-.035,min(p,P)-PLASTER),u1=min(w.run[1]+.035,max(p,P)+PLASTER)
   const ends=w.panes.map(n=>[along(n.from),along(n.to)].sort((a,b)=>a-b)),inside=ends.filter(([a,b])=>a>=u0-.12&&b<=u1+.12)
   for(const [a,b] of ends)if(!inside.some(n=>n[0]===a)){if(b>u0&&a<u0)u0=b+.03;if(a<u1&&b>u1)u1=a-.03}
   if(u1-u0<.3)continue
   out.push({H,j,w,i:w.i,u0,u1,y0:w.y0,y1:w.y1,holes:w.panes.map((n,k)=>({n,u:ends[k]})).filter(({u})=>u[0]>=u0-.12&&u[1]<=u1+.12)})
 }
 return out
}
// The wall with its windows, in the plane of the painted one.
export function drawBand(A,box,{H,w,u0,u1,y0,y1,holes},fine){
 const {lot,q}=H,{e}=w,first=A.length,yaw=atan2(-e.dz,e.dx),f=lot.f,look=finish(f.material,f.colour,.5)
 const from=(a,b,y,Y,o,O,cover,code=0)=>{if(b-a>.004&&Y-y>.004)box(A,e.x+e.dx*(a+b)/2+e.nx*(o+O)/2,(y+Y)/2,e.z+e.dz*(a+b)/2+e.nz*(o+O)/2,7,(b-a)/2,(Y-y)/2,(O-o)/2,yaw,...cover,code)}
 let at=u0
 for(const {n,u:[a,b]} of [...holes].sort((p,r)=>p.u[0]-r.u[0])){
   const sill=y0+n.sill,head=y0+n.head,p=n.look
   from(at,a,y0,y1,-.105,.105,look)
   from(a,b,y0,sill,-.105,.105,look)
   from(a,b,head,y1,-.105,.105,look)
   at=b
   const paint=p.paint??finish(substanceId('painted-wood'),0xe8e4da),frame=min(.07,max(.035,p.frame||.05)),back=.105-min(.16,max(.03,p.reveal||.08))
   from(a,b,sill,sill+frame,back-.05,back,paint)
   from(a,b,head-frame,head,back-.05,back,paint)
   from(a,a+frame,sill+frame,head-frame,back-.05,back,paint)
   from(b-frame,b,sill+frame,head-frame,back-.05,back,paint)
   from(a+frame,b-frame,sill+frame,head-frame,back-.028,back-.022,PANE)
   if(fine){
     // The leaves meet in the middle, bars divide them.
     const cols=max(1,(p.lights||1)*(p.cols||1)),rows=max(1,p.rows||1),bar=max(.012,p.bar||.02)
     for(let k=1;k<cols&&cols<9;k++){const m=a+frame+(b-a-2*frame)*k/cols,wide=k%(p.cols||1)?bar/2:max(bar,p.mull||.05)/2;from(m-wide,m+wide,sill+frame,head-frame,back-.045,back-.004,paint)}
     for(let k=1;k<rows&&rows<9;k++){const m=sill+frame+(head-sill-2*frame)*k/rows;from(a+frame,b-frame,m-bar/2,m+bar/2,back-.043,back-.006,paint)}
     // A board inside, a ledge outside.
     if(n.sill>.12){from(a-.03,b+.03,sill-.02,sill+.012,-.25,back-.05,finish(substanceId('painted-wood'),0xeeeae0));from(a-.04,b+.04,sill-.05,sill,.09,.15,look)}
     if(p.rail){
       const iron=p.rail.paint??finish(substanceId('cast-iron'),0x1c1c1e),low=max(0,p.rail.from-(p.sill-n.sill)),R=y0+low,top=min(head,R+min(1.05,p.rail.to-p.rail.from)),o=min(.6,max(.06,p.rail.out||.06))+.105
       from(a-.03,b+.03,top-.03,top,o-.02,o+.02,iron);from(a-.03,b+.03,R+.06,R+.08,o-.012,o+.012,iron)
       const gap=min(.13,max(.09,p.rail.gap||.11)),many=min(16,ceil((b-a)/gap))
       for(let k=0;k<=many;k++){const m=a+(b-a)*k/many;from(m-.007,m+.007,R+.08,top-.03,o-.007,o+.007,iron)}
       if(o>.25)from(a-.06,b+.06,R-.1,R,.1,o+.04,finish(f.material,f.colour,.6))
     }
   }
 }
 from(at,u1,y0,y1,-.105,.105,look)
 for(let i=first;i<A.length;i++)A[i].instance=lot.seed
}

// Floor, ceiling and walls of a room, with a hole wherever there is a window or a way.
const T=.05
export function drawShell(A,box,room,fine){
 const {H,plan:r,kind,y,top,q:{seed}}=room,{q}=H,first=A.length,yaw=atan2(-q.nx,-q.nz),random=rng(lotSeed(seed,0,0,544))
 const from=(u,U,y0,y1,v,V,cover,code=0)=>{if(U-u<.004||y1-y0<.004||V-v<.0005)return;const [x,z]=outOf(q,(u+U)/2,(v+V)/2);box(A,x,(y0+y1)/2,z,7,(U-u)/2,(y1-y0)/2,(V-v)/2,yaw,...cover,code)}
 const floorCover=surface(kind.floor,random),wallCover=surface(kind.walls,random),ceilingCover=surface(kind.ceil,random),dado=kind.dado?.split(' '),dadoCover=dado&&surface(dado.slice(1).join(' '),random)
 const {u0,u1,v0,v1}=r,stair=r.flat<0,Y=y+top,end=stair?H.c1:v1,last=room.storey===H.top
 // Floor and ceiling leave the shaft of the lift open.
 const lift=stair&&H.lift,sheet=(y0,y1,v,V,cover,code,hole)=>{
   if(!hole)return from(u0-T,u1+T,y0,y1,v,V,cover,code)
   from(u0-T,u1+T,y0,y1,v,lift.v0,cover,code);from(lift.u1,u1+T,y0,y1,lift.v0,lift.v1,cover,code);from(u0-T,u1+T,y0,y1,lift.v1,V,cover,code)
 }
 sheet(y-(stair?THICK-.03:.06),y,v0-T,end+(stair?0:T),floorCover,0,lift)
 sheet(Y,Y+.03,v0-T,stair&&!last?end:v1+T,ceilingCover,SLAB,lift&&room.storey<H.n-1)
 const trim=dadoCover??finish(substanceId('painted-wood'),0xe4e0d6),high=dado?+dado[0]:.09,proud=dado?.016:.013
 // The walls of the stairs go on to the next landing.
 const wall=(side,from0,to0,put)=>{
   const holes=r.holes.filter(h=>h.side===side).sort((p,s)=>p.from-s.from)
   let at=from0
   for(const h of [...holes,null]){
     const a=h?max(from0,h.from):to0
     put(at,a,y,Y,-T,0,wallCover)
     if(fine||dado)put(at,a,y,y+high,0,proud,trim)
     if(!h)break
     const b=min(to0,h.to)
     put(a,b,y,y+h.sill,-T,0,wallCover);put(a,b,y+h.head,Y,-T,0,wallCover)
     if(h.sill>high&&(fine||dado))put(a,b,y,y+high,0,proud,trim)
     // The frame of a door lines the opening on the side of the room it leads to.
     if(h.way&&!h.out&&fine){
       const c=finish(substanceId('painted-wood'),0xe8e3d8)
       put(a-.06,a+.02,y,y+h.head+.06,-T,.012,c);put(b-.02,b+.06,y,y+h.head+.06,-T,.012,c);put(a+.02,b-.02,y+h.head-.02,y+h.head+.06,-T,.012,c)
     }
     // Its leaf stands open into the room, as doors inside of a flat do by day.
     if(h.way&&fine&&r.flat>=0&&r.use!=='hall'&&side===r.door.side&&b-a>.74){
       const c=finish(substanceId('painted-wood'),0xeae5da),k=b-a-.04
       put(a,a+.036,y+.01,y+h.head-.025,.014,k,c)
       for(const [p,P] of [[.16,.86],[1,h.head-.16]])put(a+.036,a+.043,y+p,y+P,.12,k-.1,c)
       put(a+.036,a+.05,y+1.02,y+1.04,k-.1,k-.06,finish(substanceId('brass'),null,.4));put(a+.05,a+.064,y+1.02,y+1.04,k-.17,k-.06,finish(substanceId('brass'),null,.4))
     }
     if(h.way)put(a,b,y-.02,y+.003,-T,0,finish(substanceId('oak'),0x8a6238))
     at=b
   }
 }
 wall('left',v0,v1,(a,b,p,P,o,O,c)=>from(u0+o,u0+O,p,P,a,b,c))
 wall('right',v0,v1,(a,b,p,P,o,O,c)=>from(u1-O,u1-o,p,P,a,b,c))
 wall('front',u0-T,u1+T,(a,b,p,P,o,O,c)=>from(a,b,p,P,v0+o,v0+O,c))
 wall('back',u0-T,u1+T,(a,b,p,P,o,O,c)=>from(a,b,p,P,v1-O,v1-o,c))
 if(stair&&!last){
   const next=H.floors[room.storey+1]-THICK+.03
   from(u0-T,u0,Y,next+THICK,H.c1,v1,wallCover);from(u1,u1+T,Y,next+THICK,H.c1,v1,wallCover);from(u0-T,u1+T,Y,next+THICK,v1,v1+T,wallCover)
 }
 for(let i=first;i<A.length;i++)A[i].instance=seed
}
// The shaft above the ceiling of the hall, up to the first landing.
export function drawWell(A,box,H,Y,kind,seed){
 const {q,a,b,c1,d}=H,yaw=atan2(-q.nx,-q.nz),random=rng(lotSeed(seed,0,0,544));surface(kind.floor,random)
 const cover=surface(kind.walls,random),top=H.floors[1]
 for(const [u,U,v,V] of [[a-T,a,c1,d],[b,b+T,c1,d],[a-T,b+T,d,d+T]]){const [x,z]=outOf(q,(u+U)/2,(v+V)/2);if(top-Y>.01){box(A,x,(top+Y)/2,z,7,(U-u)/2,(top-Y)/2,(V-v)/2,yaw,...cover);A.at(-1).instance=seed}}
}
// The two flights from storey j to the next, their rail, and what feet need.
export function drawStairs(A,box,H,j,floor,land,fine){
 const {q,a,b,c1,d}=H,{n,r,going,run}=H.flights[j],y=H.floors[j],first=A.length,yaw=atan2(-q.nx,-q.nz),m=(a+b)/2,random=rng(lotSeed(H.seed,0,0,1204))
 const kind=interiors['stair.landing'],tread=surface(kind.steps,random),iron=finish(substanceId('cast-iron'),0x1d1d1f),wood=finish(substanceId('oak'),0x5a3a20)
 const slab=(u,U,v,V,top,thick)=>{
   const [x,z]=outOf(q,(u+U)/2,(v+V)/2)
   box(A,x,top-thick/2,z,7,(U-u)/2,thick/2,(V-v)/2,yaw,...tread)
   raiseFloor(floor,x,z,(U-u)/2,(V-v)/2,cos(yaw),sin(yaw),top-heightAt(land,x,z))
 }
 const half=n/2,turn=c1+run
 for(let k=1;k<half;k++){
   slab(m+WELL/2,b,c1+(k-1)*going,c1+k*going+.02,y+k*r,STEP)
   slab(a,m-WELL/2,turn-k*going-.02,turn-(k-1)*going,y+(half+k)*r,STEP)
 }
 slab(a,b,turn,d,y+half*r,STEP)
 // The rail stands in the well between the flights.
 const post=(u,v,Y,high)=>{const [x,z]=outOf(q,u,v);box(A,x,Y+high/2,z,7,.018,high/2,.018,yaw,...iron)}
 const slope=(v,V,Y,YY)=>{const [x,z]=outOf(q,m,(v+V)/2),l=Math.hypot(V-v,YY-Y),t=atan2(YY-Y,V-v);box(A,x,(Y+YY)/2,z,7,.025,.02,l/2,yaw,...wood);const o=A.at(-1);o[14]=-sin(t);o[15]=cos(t)}
 slope(c1,turn,y+.92+r,y+half*r+.92);slope(c1,turn,y+n*r+.92,y+(half+1)*r+.92)
 if(fine)for(let k=0;k<half-1;k++){post(m+.03,c1+(k+.5)*going,y+(k+1)*r,.9);post(m-.03,turn-(k+.5)*going,y+(half+k+1)*r,.9)}
 for(let i=first;i<A.length;i++)A[i].instance=H.seed
}
// What stands before the stairs that go no further, on the highest landing.
export function drawGuard(A,box,H,j){
 const {q,b,c1}=H,m=(H.a+b)/2,yaw=atan2(-q.nx,-q.nz),y=H.floors[j],iron=finish(substanceId('cast-iron'),0x1d1d1f)
 const put=(u,Y,w,h)=>{const [x,z]=outOf(q,u,c1-.04);box(A,x,Y,z,7,w,h,.018,yaw,...iron);A.at(-1).instance=H.seed}
 put((m+b)/2,y+1,(b-m)/2,.025);put((m+b)/2,y+.1,(b-m)/2,.012)
 for(let k=0;k<=8;k++)put(m+(b-m)*k/8,y+.55,.008,.45)
}
// The shaft of the lift on one storey: walls to its sides, and the opening its cabin has.
const DOORS=.8,CASE=.05
export function drawShaft(A,box,H,j){
 const {q,lift:{u0,u1,v0,v1}}=H,y=H.floors[j],top=y+(j<H.n-1?H.floors[j+1]-y-THICK:roomHigh(H,j)),foot=j?y-THICK+.03:y,first=A.length,yaw=atan2(-q.nx,-q.nz),m=(v0+v1)/2,half=DOORS/2
 const wall=surface('painted-wood #e6e0d0|c9c2ae|8a9a92|6d3b2c',rng(lotSeed(H.seed,0,0,1207))),steel=finish(substanceId('stainless-steel'),null,.55)
 const from=(u,U,p,P,v,V,cover)=>{if(U-u<.004||P-p<.004||V-v<.004)return;const [x,z]=outOf(q,(u+U)/2,(v+V)/2);box(A,x,(p+P)/2,z,7,(U-u)/2,(P-p)/2,(V-v)/2,yaw,...cover)}
 from(u0,u1,foot,top,v0,v0+CASE,wall);from(u0,u1,foot,top,v1-CASE,v1,wall)
 from(u1-CASE,u1,foot,top,v0+CASE,m-half,wall);from(u1-CASE,u1,foot,top,m+half,v1-CASE,wall);from(u1-CASE,u1,y+2.05,top,m-half,m+half,wall)
 // A frame of steel, and the button beside it.
 from(u1,u1+.012,y,y+2.11,m-half-.06,m-half,steel);from(u1,u1+.012,y,y+2.11,m+half,m+half+.06,steel);from(u1,u1+.012,y+2.05,y+2.11,m-half,m+half,steel)
 from(u1,u1+.01,y+.98,y+1.14,m-half-.17,m-half-.1,steel)
 for(let i=first;i<A.length;i++)A[i].instance=H.seed
}
// The cabin, as a thing that moves. It is where the eye is that looks out of it, or else at
// the storey of whoever is near, so the scene needs no word for it. room: the record of
// the hall behind the house door with its field up.
export function cabinOf(room,[ex,ey,ez]){
 const {lift,floors}=room.up??{}
 if(!lift)return null
 const {u0,u1,v0,v1}=lift,[u,v]=within(room,ex,ez),m=(v0+v1)/2,far=hypot(u-u1,v-m)
 if(far>9||ey<floors[0]-1||ey>floors.at(-1)+3)return null
 const last=floors[room.up.n-1],feet=ey-1.6,level=floors.slice(0,room.up.n).reduce((n,f)=>abs(f-feet)<abs(n-feet)?f:n),inside=inLift(lift,u,v),y=inside?min(last,max(floors[0],feet)):level
 // The leaves slide apart where the cabin stands and somebody is near.
 const open=abs(y-level)>.03?0:min(1,max(0,(2.6-far)/.9)),out=[],c=cos(room.yaw),s=sin(room.yaw)
 const from=(a,A,p,P,b,B,cover,type=7)=>{const [x,z]=outOf(room,(a+A)/2,(b+B)/2);out.push([x,y+(p+P)/2,z,type,(A-a)/2,(P-p)/2,(B-b)/2,c,s,...cover,0,0,0,0,1])}
 const a=u0+.03,A=u1-CASE-.05,b=v0+CASE+.02,B=v1-CASE-.02,look=n=>surface(n,rng(lotSeed(room.seed,0,0,1208))),panel=look('walnut #5a3a24|oak #9a7448|painted-wood #d8d2c0'),steel=finish(substanceId('stainless-steel'),null,.5)
 from(a,A,-.05,.004,b,B,look('rubber #2c2c2e|terrazzo #a89c8a'));from(a,A,2.16,2.2,b,B,steel)
 from(a,a+.025,.004,2.16,b,B,panel);from(a,A,.004,2.16,b,b+.025,panel);from(a,A,.004,2.16,B-.025,B,panel)
 from(a+.025,a+.03,1,2,b+.15,B-.15,finish(substanceId('mirror'),null))
 from(a+.05,a+.08,.86,.9,b+.05,B-.05,steel)
 from(a+.3,A-.3,2.14,2.158,m-.3,m+.3,[.9,0],8)
 // Two leaves of each storey, and those of the cabin right behind them.
 const w=DOORS/4,go=open*DOORS/2*.94
 for(const k of [-1,1])for(const [o,O] of [[A,A+.02],[u1-CASE+.01,u1-CASE+.035]])from(o,O,.01,2.05,m+k*w-w+k*go*.999,m+k*w+w+k*go*.999,steel)
 return out
}
// The house over the stairs on a flat roof: walls, a lid, and a door that stands open.
export const HEAD=2.2,SHED=.12
export const hatchOf=H=>{const [x,z]=outOf(H.q,(H.a+H.b)/2,H.c1);return {x,z,dx:-H.q.nx,dz:-H.q.nz,l:H.d-H.c1,half:(H.b-H.a)/2}}
export const shedOf=H=>({u0:H.a-SHED,u1:H.b+SHED,v0:H.c0-SHED,v1:H.d+SHED})
export function drawShed(A,box,H,fine){
 const {q,lot,a,b,c0,d}=H,y=H.floors[H.top],first=A.length,yaw=atan2(-q.nx,-q.nz),f=lot.f,look=finish(f.material,f.colour,.5),m=(a+b)/2,half=.45,top=y+HEAD
 const white=finish(substanceId('plaster-smooth'),0xd9d5ca),leaf=leafOf(lotSeed(H.seed,0,0,1206)),iron=finish(substanceId('cast-iron'),0x2a2c2e)
 const from=(u,U,p,P,v,V,cover,code=0)=>{if(U-u<.004||P-p<.004||V-v<.004)return;const [x,z]=outOf(q,(u+U)/2,(v+V)/2);box(A,x,(p+P)/2,z,7,(U-u)/2,(P-p)/2,(V-v)/2,yaw,...cover,code)}
 from(a-SHED,a,y,top,c0,d,look);from(b,b+SHED,y,top,c0,d,look);from(a-SHED,b+SHED,y,top,d,d+SHED,look)
 from(a-SHED,m-half,y,top,c0-SHED,c0,look);from(m+half,b+SHED,y,top,c0-SHED,c0,look);from(m-half,m+half,y+2.02,top,c0-SHED,c0,look)
 from(a-SHED-.08,b+SHED+.08,top,top+.1,c0-SHED-.08,d+SHED+.08,finish(f.roofMaterial,f.roofColour,.4),SLAB)
 if(fine){
   from(a,b,top-.02,top-.002,c0,d,white)
   from(m-half-.05,m-half,y,y+2.07,c0-SHED-.02,c0+.02,iron);from(m+half,m+half+.05,y,y+2.07,c0-SHED-.02,c0+.02,iron);from(m-half,m+half,y+2.02,y+2.07,c0-SHED-.02,c0+.02,iron)
 }
 // The leaf is hooked back against the wall outside.
 from(m+half+.05,m+3*half,y+.02,y+2.02,c0-SHED-.1,c0-SHED-.055,leaf)
 for(let i=first;i<A.length;i++)A[i].instance=H.seed
}
// Where feet stand in a room, and in half of the wall around it: a step that ended in
// a gap between two of them would end there for good.
export function floorIn(H,r,y,floor,land){
 const {q}=H,v0=r.v0-.06,v1=r.flat<0?H.c1:r.v1+.06,u0=r.u0-.06,u1=r.u1+.06,[x,z]=outOf(q,(u0+u1)/2,(v0+v1)/2),yaw=atan2(-q.nx,-q.nz)
 raiseFloor(floor,x,z,(u1-u0)/2,(v1-v0)/2,cos(yaw),sin(yaw),y-heightAt(land,x,z))
}
// The door of a flat that is shut, as whoever stands on the landing sees it.
export function drawShut(A,box,H,h,y,seed){
 const {q,a,b}=H,yaw=atan2(-q.nx,-q.nz),u=h.side==='left'?a-.03:b+.03,first=A.length,m=(h.from+h.to)/2
 const wood=leafOf(seed),put=(U,Y,v,w,hh,l,cover)=>{const [x,z]=outOf(q,U,v);box(A,x,Y,z,7,w,hh,l,yaw,...cover)}
 put(u,y+LEAF/2,m,.025,LEAF/2,(h.to-h.from)/2,wood)
 const s=h.side==='left'?1:-1
 for(const [Y,hh] of [[.45,.28],[1.4,.5]])put(u+s*.03,y+Y,m,.008,hh,(h.to-h.from)/2-.13,wood)
 put(u+s*.06,y+1.02,h.to-.09,.02,.012,.05,finish(substanceId('brass'),null,.5))
 for(let i=first;i<A.length;i++)A[i].instance=seed
}
export const leafOf=seed=>surface('painted-wood #4a2e1a|1f3a2e|5a1c1c|2a3442|e4dfd2|6a4a2c|22262a',rng(lotSeed(seed,0,0,545)))
export {PLASTER,WALL,LEAF,THICK}
export {roomHigh}
