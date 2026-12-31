// Trains on the viaducts of a map. They go by a timetable that follows from the map and
// the clock alone: nobody has to be asked what happened before, and to jump to a moment is
// the same as to have watched. The rules of the street are not for them, since nobody
// crosses their way. Metres, seconds, radians.
import {chains,dotted} from './chains.js?v=a24778a34563'
import {compile,drawn,rides} from './ways.js?v=a24778a34563'
import {heightOf} from './pavement.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
import {vehicles,vehicleId,paintTone} from './vehicles.js?v=a24778a34563'
const {min,max,abs,floor,round,sqrt,hypot,atan2,ceil,sin,cos,PI}=Math
// So far from the middle of a map its lines may just begin: there nobody looks closely.
const EDGE=380
// Between the middles of two tracks there is more than the width of a train. Lines that
// come closer share a switch, and only one of them has trains.
const ROOM=.35
// How a metro starts and brakes, metres a second each second, what a bend may press
// sideways, and the seconds at a platform (assumed, from ordinary timetables).
const START=.9,BRAKE=.9,ASIDE=.9,DWELL=28,PACE=15,STEP=4
// Nobody rides between one and half past four.
const asleep=hour=>hour>=1&&hour<4.5
const kindOf=()=>vehicles[vehicleId('metro-train')]??vehicles[vehicleId('streetcar')]
const long=p=>{let l=0;for(let i=2;i<p.length;i+=2)l+=hypot(p[i]-p[i-2],p[i+1]-p[i-1]);return l}
const turned=p=>{const q=[];for(let i=p.length-2;i>=0;i-=2)q.push(p[i],p[i+1]);return q}
// Halls of stations, where a train may end and where it stops.
const halls=g=>(g.buildings??[]).filter(b=>b[5]?.use==='train_station'||/monorail|station/i.test(b[5]?.en??b[5]?.name??'')).map(b=>b[1])
const within=(list,x,z,far=0)=>list.some(p=>inside(x,z,p)||far&&[0,1,2,3,4,5,6,7].some(k=>inside(x+far*sin(k*PI/4),z+far*cos(k*PI/4),p)))
// The height of the rails along a line of pieces, by its places every half metre.
function railsUp(dots,list){
 const tops=list.map(q=>({far:heightOf(q),p:q.p})),out=dots.map(([x,z,,o])=>{
   const {far,p}=tops[o]
   let best=Infinity,at=0,run=0
   for(let i=2;i<p.length;i+=2){
     const X=p[i]-p[i-2],Z=p[i+1]-p[i-1],l=hypot(X,Z)
     if(l<=.05)continue
     const t=min(1,max(0,((x-p[i-2])*X+(z-p[i-1])*Z)/(l*l))),d=hypot(p[i-2]+X*t-x,p[i-1]+Z*t-z)
     if(d<best){best=d;at=run+t*l}
     run+=l
   }
   return far(at)+list[o].rise
 })
 // A deck bends at its corners, a rail does so over some metres.
 return out.map((_,i)=>{const m=min(6,i,out.length-1-i);let y=0;for(let k=-m;k<=m;k++)y+=out[i+k];return y/(2*m+1)})
}
// How the middle of a train goes from `from` to `to`, with stops: a table of moments.
function run(line,from,to,stops,length){
 const n=max(2,ceil((to-from)/STEP)+1),ds=(to-from)/(n-1),v=new Float64Array(n).fill(PACE),{at,step}=line,came=new Float64Array(n),left=new Float64Array(n)
 // Every part of a train is in a bend before the last one is out of it.
 const slow=new Float64Array(ceil(line.d/STEP)+1).fill(PACE)
 for(let i=0;i<slow.length;i++){
   const a=3*max(0,min(line.n-1,round((i*STEP-8)/step))),b=3*max(0,min(line.n-1,round((i*STEP+8)/step))),turn=at[b+2]-at[a+2]
   if(b>a)slow[i]=max(4,min(PACE,sqrt(ASIDE*(b-a)/3*step/max(1e-6,abs(turn-2*PI*round(turn/(2*PI)))))))
 }
 const halt=new Map(stops.map(s=>[max(0,min(n-1,round((s-from)/ds))),DWELL]))
 for(let i=0;i<n;i++){
   const s=from+i*ds
   for(let k=max(0,floor((s-length/2)/STEP));k<=min(slow.length-1,ceil((s+length/2)/STEP));k++)v[i]=min(v[i],slow[k])
   if(halt.has(i))v[i]=0
 }
 for(let i=1;i<n;i++)v[i]=min(v[i],sqrt(v[i-1]**2+2*START*ds))
 for(let i=n-2;i>=0;i--)v[i]=min(v[i],sqrt(v[i+1]**2+2*BRAKE*ds))
 left[0]=halt.get(0)??0
 for(let i=1;i<n;i++){came[i]=left[i-1]+2*ds/(v[i-1]+v[i]);left[i]=came[i]+(halt.get(i)??0)}
 return {from,ds,n,v,came,left,all:left[n-1]}
}
// Where it is after so many seconds, how fast, and how hard it pulls.
function placed(r,t){
 let a=0,b=r.n-1
 if(t<=r.left[0])return [r.from,t<0?0:r.v[0],0]
 while(a<b){const m=a+b+1>>1;if(r.came[m]<=t)a=m;else b=m-1}
 if(t<=r.left[a]||a===r.n-1)return [r.from+a*r.ds,r.v[a],0]
 const u=t-r.left[a],pull=(r.v[a+1]**2-r.v[a]**2)/(2*r.ds)
 return [r.from+a*r.ds+r.v[a]*u+pull*u*u/2,r.v[a]+pull*u,pull]
}
// The lines of a map that have trains, each with its timetable.
const known=new WeakMap()
export function railways(g){
 if(!g?.rails)return []
 const last=known.get(g)
 if(last)return last
 const out=[],row=kindOf(),left=!!row&&leftHand(g)
 known.set(g,out)
 // A monorail sits astride its beam. On a deck the rails are sixteen centimetres high.
 const list=g.rails.filter(([kind,,f])=>f?.top>0&&!f.service&&/^(?:rail|subway|light_rail|monorail)$/.test(kind)).map(([kind,p,f])=>({kind,p,f,rise:kind==='monorail'?-.3:.16}))
 if(!list.length)return out
 const stations=halls(g),gap=row.wide+ROOM
 // A beam ends nowhere but at a station.
 const ends=({p,of})=>[0,1].map(k=>{
   const x=p.at(k?-2:0),z=p.at(k?-1:1)
   return within(stations,x,z,6)?'hall':hypot(x,z)>EDGE?'edge':list[of[0]].kind==='monorail'?'hall':null
 })
 // What is short is a piece between two switches: a train would come out of nowhere there.
 const lines=chains(list).map(c=>({...c,l:long(c.p),near:min(...nearest(c.p))})).filter(c=>c.l>240&&!ends(c).includes(null)&&ends(c).join()!=='hall,hall'&&(c.l>400||within(stations,...c.p,6)||within(stations,...c.p.slice(-2),6)))
 // Those that come nearest to where people are choose first.
 lines.sort((a,b)=>a.near-b.near||b.l-a.l)
 const taken=[],cells=new Map()
 for(const c of lines){
   const spots=dotted(c,3,3).map(([x,z])=>[x,z])
   if(spots.some(q=>beside(cells,q,gap)))continue
   for(const [i,q] of spots.entries())if(i){
     const k=cell(q[0],q[1])
     if(!cells.has(k))cells.set(k,[])
     cells.get(k).push([spots[i-1],q])
   }
   taken.push(spots);c.spots=spots
 }
 for(const [i,c] of lines.filter(c=>c.spots).entries()){
   let own=c
   const [a,b]=ends(c),side=aside(c.spots,taken)
   // From the edge into the hall, or in the direction in which one drives here: what
   // comes the other way is on the side of the driver.
   if(a==='hall'||b!=='hall'&&(side?side>0!==left:i%2))own={p:turned(c.p),of:c.of.slice().reverse()}
   const dots=dotted(own,.5,4),line=compile(drawn(dots,[{lane:'viaduct '+i,rank:9}]))
   if(line.d<150)continue
   const up=railsUp(dots,list),shuttle=a==='hall'||b==='hall'
   line.up=Float32Array.from({length:line.n},(_,k)=>up[round(k*(up.length-1)/(line.n-1))])
   // Two short units where there is room, a long one alone.
   const units=!shuttle&&row.long<40&&line.d>5*row.long?2:1,pitch=row.long+.7,length=units*pitch,stops=[]
   if(shuttle&&line.d<length+40)continue
   let first=null,till=0
   for(let s=0;s<line.d;s+=4){const k=3*round(s/line.step);if(within(stations,line.at[k],line.at[k+1])){first??=s;till=s}}
   if(!shuttle&&first!==null)stops.push((first+till)/2)
   const enter=run(line,-length/2,shuttle?line.d-length/2-2:line.d+length/2,shuttle?[line.d-length/2-2]:stops,length)
   // Every few minutes one, and the next one only when this one is gone.
   const busy=shuttle?2*enter.all-DWELL:enter.all,every=max(150+i%3*20,shuttle?ceil(busy+25):0)
   out.push({line,row,units,pitch,length,enter,shuttle,busy,every,phase:(i*.618+.21)%1*every,seed:(.137+i*.0713)%1,stops,cars:new Map()})
 }
 return out
}

// A station footprint can include the concourse below a viaduct, the
// platforms and several roofs. Cut only the strip swept by the vehicles
// out of the walls. Leave the ground floor and any rooms above intact.
// The track samples already used by the carriages are half a metre apart.
const sheds=new WeakMap()
export function stationShell(lot,g){
 if(lot.f.use!=='train_station'||lot.f.open||lot.deck)return lot
 const saved=sheds.get(lot)
 if(saved?.g===g)return saved.shell
 const cuts=new Map()
 let floor=Infinity,ceiling=-Infinity
 for(const {line:{at,up,n},row} of railways(g)){
   const r=.5*row.wide+.46,reach2=(lot.reach+r)**2
   for(let i=0;i<n;i++){
     const x=at[3*i],z=at[3*i+1]
     if((x-lot.X)**2+(z-lot.Z)**2>reach2)continue
     const y0=up[i]-.38-lot.up,y1=up[i]+row.high+.36-lot.up
     if(lot.h<y0-.1||lot.base>y1)continue
     let met=false
     for(const e of lot.edges){
       const u=(x-e.x)*e.dx+(z-e.z)*e.dz
       if(u< -r||u>e.l+r)continue
       const v=(x-e.x)*e.dz-(z-e.z)*e.dx
       if(abs(v)>=r)continue
       const half=sqrt(r*r-v*v),u0=max(0,u-half),u1=min(e.l,u+half)
       if(u1<=u0)continue
       let bands=cuts.get(e)
       if(!bands)cuts.set(e,bands=[])
       const b=bands.at(-1)
       if(b&&b.u1>=u0-.1&&b.u0<=u1+.1&&b.y0<y1&&b.y1>y0){
         b.u0=min(b.u0,u0);b.u1=max(b.u1,u1);b.y0=min(b.y0,y0);b.y1=max(b.y1,y1)
       }else bands.push({u0,u1,y0,y1})
       met=true
     }
     if(met||((y0<floor||y1>ceiling)&&inside(x,z,lot.p))){
       floor=min(floor,y0);ceiling=max(ceiling,y1)
     }
   }
 }
 let shell=lot
 if(ceiling>lot.base){
   // A low podium sits just under the rails. For a hall, take headroom
   // from the pitch of the roof before changing its ridge. The measured
   // lot stays untouched for the map and for rooms on the lower floors.
   const below=lot.h<floor+1.2&&floor>lot.base+.5
   const h=below?min(floor-.04,lot.h):max(lot.h,ceiling+.14)
   const eave=below?min(lot.eave,h):max(lot.eave,ceiling)
   const top={...lot.top,roofHeight:h-eave}
   const edges=lot.edges.map(e=>cuts.has(e)?{...e,bands:[...e.bands??[],...cuts.get(e)]}:e)
   shell={...lot,of:lot.of??lot,top,h,eave,edges,shed:true,banded:true,exact:true,costs:undefined,walls:undefined}
 }
 sheds.set(lot,{g,shell})
 return shell
}
// People drive on the left there, and trains do so in more countries than cars.
const leftHand=({lat,lon})=>lat>49&&lat<61&&lon>-11&&lon<2||lat>30&&lat<46&&lon>129&&lon<146
function nearest(p){
 const out=[]
 for(let i=2;i<p.length;i+=2){
   const X=p[i]-p[i-2],Z=p[i+1]-p[i-1],l=X*X+Z*Z||1,t=min(1,max(0,-(p[i-2]*X+p[i-1]*Z)/l))
   out.push(hypot(p[i-2]+X*t,p[i-1]+Z*t))
 }
 return out
}
// Is a place nearer than `gap` to a line that has trains already?
const CELL=8,cell=(x,z)=>floor(x/CELL)*65536+floor(z/CELL)
function beside(cells,[x,z],gap){
 for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const [[a,b],[c,d]] of cells.get(cell(x+i*CELL,z+j*CELL))??[]){
   const X=c-a,Z=d-b,t=min(1,max(0,((x-a)*X+(z-b)*Z)/(X*X+Z*Z||1)))
   if(hypot(a+X*t-x,b+Z*t-z)<gap)return true
 }
 return false
}
// On which side the tracks beside this one are: over 0 on the right.
function aside(spots,all){
 const m=spots.length>>1,[x,z]=spots[m],[X,Z]=spots[min(spots.length-1,m+1)],a=atan2(X-x,Z-z)
 let sum=0
 for(const o of all)if(o!==spots){
   let best=9,u=0
   for(const [p,q] of o){const d=hypot(p-x,q-z);if(d<best){best=d;u=(p-x)*cos(a)-(q-z)*sin(a)}}
   if(best<9)sum+=Math.sign(u)/best
 }
 return sum
}
// Everything on them at one moment, as participants of the traffic.
export function trainsAt(g,{time,hour=12}){
 const out=[]
 if(asleep(hour))return out
 for(const [i,w] of railways(g).entries()){
   const {line,row,enter,every,busy,shuttle}=w
   for(let k=floor((time-w.phase)/every);(time-w.phase)-k*every<busy;k--){
     const t=time-w.phase-k*every,back=shuttle&&t>enter.all
     // Out again is the way in, backwards.
     const [mid,speed,pull]=placed(enter,back?busy-t:t),way=back?-1:1
     for(let n=0;n<w.units;n++){
       const s=mid+(w.units-1)*w.pitch/2-n*w.pitch
       // One comes in from the edge as a whole.
       if(s<row.long/2||s>line.d-row.long/2)continue
       const {x,z,angle,steer,folds,way:rolled,drawn:behind,lift,climb,nods}=rides(line,row,s),v=way*speed
       const id=(k%4096+4096)%4096*8+n
       // Whoever draws keeps notes on a participant from one picture to the next.
       let a=w.cars.get(id)
       if(!a){
         const seed=(w.seed+id/32768*.0613+i*1e-7)%1,colours=row.colours?.split(' ')??['8f9498']
         if(w.cars.size>8)w.cars.clear()
         w.cars.set(id,a={seed,car:true,kind:row.id,train:i,paint:paintTone(parseInt(colours[floor(w.seed*811.7%1*colours.length)],16),row.cloth)})
       }
       out.push(Object.assign(a,{x,z,angle,steer,folds,lift,climb,nods,way:rolled,drawn:behind,travel:s,speed:abs(v),vx:v*sin(angle),vz:v*cos(angle),brake:!back&&pull<-.2,climate:undefined,crew:undefined}))
     }
   }
 }
 return out
}
