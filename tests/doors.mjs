// Whoever walks up to an open door gets in, everywhere in the room, and out
// again. The walker's own collision code goes through every door of the six
// cities, with the walls, the furniture and the street that a view has there.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street,buildCity} from '../dist/streets.js'
import {survey} from '../dist/fabric.js'
import {settleShops} from '../dist/shops.js'
import {settleRooms,outOf,within,DRUM} from '../dist/premises.js'
import {doorOf} from '../dist/chambers.js'
import {substanceId} from '../dist/substance.js'
import {interiors} from '../dist/interiors.js'
import {barriers,move} from '../dist/walk.js'
import {extents,inTheWay,roundPost} from '../dist/solids.js'
import {heightAt} from '../dist/ground.js'
import {floorAt} from '../dist/pavement.js'
const {abs,max,min,hypot,floor,round}=Math
// Nobody walks farther than 310 m from the middle of a map.
const EYE=1.6,STEP=.2,BODY=.34,WORLD=290
// A share of the doors is enough to see that something broke. All of them take
// a few minutes: DOORS=1 node tests/doors.mjs. NAME='Kubode|Berry' takes only the
// shops with such a name, KIND='church|station' only such rooms.
const share=+(process.env.DOORS??.03)
const only=process.env.CITY?.split(','),named=new RegExp(process.env.NAME??''),of=new RegExp(process.env.KIND??'')
let doors=0,colours=0,cells=0,unbuilt=[],slowest=0,steps=0,narrow=[]
const wrong=[],ways={}
for(const key of ['tokyo','paris','nyc','london','venice','seattle']){
 if(only&&!only.includes(key))continue
 const g=attach(key,JSON.parse(readFileSync('dist/locations/'+key+'.json'))),s=street(key,key)
 buildCity(s)
 const map=survey(g),shops=settleShops.kept(g,s.seed),settled=settleRooms(g,s.seed,map,shops)
 const all=[...settled.fronts.keys()].flatMap(lot=>settled.of(lot)).filter(r=>!r.q.blocked&&max(abs(r.q.X),abs(r.q.Z))<WORLD&&named.test(r.q.name)&&of.test(r.q.interior)),left=new Set(all.filter((r,i)=>(i*.618034)%1<share))
 for(const first of left){
   if(!left.has(first))continue
   // On a Wednesday, in the middle of the hours of this trade.
   const [from,to]=interiors[first.q.interior].hours,[x,z]=outOf(first.q,first.door.u,-3)
   const view={...s,target:[x,EYE,z],date:'2026-06-17',hour:((from+to)/2)%24,time:0},city=buildCity(view),grid=barriers(city.static,view.ground,city.floor)
   const byRoom=new Map(all.map(r=>[r.q.seed,r]))
   for(const r of city.rooms){
     const room=byRoom.get(r.seed)
     if(!room||!left.has(room)||room!==first&&(!r.open||r.far>6))continue
     left.delete(room)
     const name=[key,room.q.name,r.kind].join(' ')
     if(!r.open){unbuilt.push(name);continue}
     doors++
     // Whoever puts people into the rooms reads `dark` as a room without light.
     assert(!('dark' in r),name+' says that it is dark')
     // Everything that is wrong is named, not only the first of it.
     try{framed(city.static,r,name);walk(city,grid,{...view,floor:city.floor},r,room,name)}catch(e){if(e.code!=='ERR_ASSERTION')throw e;wrong.push(e.message)}
   }
 }
}
// The leaves move, so they are drawn apart from the front. Their frame has to
// have the colour of those around the panes, which lie in a plane of their own.
function framed(a,r,name){
 const metal=200+substanceId('aluminium'),front=new Set()
 for(let k=a[1];k+16<=a.length;k+=16)if(a[k+10]===metal&&hypot(a[k]-r.X,a[k+2]-r.Z)<r.w+.5){
   // Not that of the shop next door.
   const [u,v]=within(r,a[k],a[k+2])
   if(abs(u)<r.w&&abs(v+.065)<.004)front.add(a[k+9])
 }
 const [x,z]=outOf(r,r.door.u,-1)
 for(const q of doorOf(r,[x,EYE,z]).solids)if(q[10]===metal&&front.size)assert(front.has(Math.fround(q[9])),name+': the frame of the door has another colour than the panes')
 colours+=front.size>0
}
// The solid in the way there, for whoever reads that something is wrong.
function blocking(a,ground,[x,y,z]){
 for(let k=a[1];k+16<=a.length;k+=16){
   const alone=new Float32Array(4+16);alone[0]=1;alone[1]=4;alone.set(a.subarray(k,k+16),4)
   const pos=[x,y,z];move(barriers(alone,ground),pos,0,0,null,ground)
   if(hypot(pos[0]-x,pos[2]-z)>.001)return [...alone.slice(4)].map(v=>+v.toFixed(2)).join(' ')
 }
}
// One step of the real walker, and whether it arrives where it wants to.
function go(grid,view,at,x,z,off=.02){
 const pos=[...at];steps++
 move(grid,pos,x-at[0],z-at[2],view,view.ground)
 return hypot(pos[0]-x,pos[2]-z)<off?pos:null
}
function walk(city,grid,view,r,room,name){
 const {door:{u:du,half}}=r,place=(u,v)=>{const [x,z]=outOf(r,u,v);return [x,z]},eye=(u,v)=>{const [x,z]=place(u,v),bed=heightAt(view.ground,x,z);return [x,bed+floorAt(view.floor,x,z,.4)+EYE,z]}
 // From the street through the middle of the door, in and out again. Where a flight
 // of steps comes down before the house, from the foot of it.
 const OUT=[-1.6,-1.3,-1].find(v=>[v,v-.4].every(w=>abs(eye(du,w)[1]-eye(du,-.5)[1])<.05))??-1
 let at=eye(du,OUT)
 const start=go(grid,view,at,at[0],at[2])
 assert(start,name+': something stands before the door: '+blocking(city.static,view.ground,at))
 // Around the post of a revolving one, on the right in and on the right out.
 const turns=r.way==='revolve',inward=turns?[[0,OUT],[.3,-.3],[.3,.4],[.42,DRUM],[.3,2*DRUM-.4],[.3,2*DRUM+.3],[0,2.7]]:[[0,OUT],[0,.8]]
 for(const way of [inward,inward.map(([u,v])=>[-u,v]).reverse()]){
   at=eye(du+way[0][0],way[0][1])
   for(let k=1;k<way.length;k++){
     const [[a,b],[c,d]]=[way[k-1],way[k]],n=Math.ceil(hypot(c-a,d-b)/.1)
     for(let i=1;i<=n;i++){const u=a+(c-a)*i/n,v=b+(d-b)*i/n,[x,z]=place(du+u,v),next=go(grid,view,at,x,z)
       assert(next,name+': stuck in the door at '+u.toFixed(1)+' '+v.toFixed(1)+': '+blocking(city.static,view.ground,[x,at[1],z]))
       // The eye stays level: no more than a step on stairs, and always as high above the floor.
       assert(abs(next[1]-at[1])<.07,name+': a jump of '+(next[1]-at[1]).toFixed(2)+' in the door');at=next}
   }
 }
 ways[r.way]=(ways[r.way]??0)+1
 {const [x,y,z]=eye(du,turns?2.7:.8);assert(abs(y-EYE-r.y)<.02,name+': the floor lies '+(y-EYE-r.y).toFixed(2)+' away');assert(go(grid,view,[x,y,z],x,z),name+': nobody can stand inside')}
 // Away from the house at least 3 m, or along it, wherever the street leads.
 const seen=new Map(),key=(i,j)=>i+','+j,near=(i,j)=>[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>[i+a,j+b])
 // The free floor of the room by the grid of the walker, from the door on.
 const flood=(i0,j0,inside)=>{
   const out=new Map([[key(i0,j0),[i0,j0,eye(du+i0*STEP,j0*STEP),null]]]),queue=[[i0,j0]]
   for(let n=0;n<queue.length;n++){
     const [i,j]=queue[n],from=out.get(key(i,j))[2]
     for(const [a,b] of near(i,j)){
       if(out.has(key(a,b))||!inside(du+a*STEP,b*STEP))continue
       const [x,z]=place(du+a*STEP,b*STEP),next=go(grid,view,from,x,z)
       if(next){out.set(key(a,b),[a,b,next,key(i,j)]);queue.push([a,b])}
     }
   }
   return out
 }
 const street=flood(0,round(OUT/STEP),(u,v)=>v<-.5&&v>-4.6&&abs(u-du)<6)
 assert([...street.values()].some(([i,j])=>j*STEP<-3||abs(i*STEP)>4),name+': the door leads nowhere')
 const at0=performance.now(),room_=flood(0,turns?13:4,(u,v)=>u>r.a&&u<r.b&&v>.2&&v<r.d)
 slowest=max(slowest,performance.now()-at0);cells+=room_.size
 // Where nothing solid is within reach the walker gets, and nowhere is there
 // anything solid in somebody who stands.
 const a=city.static,near_=[]
 const c=place((r.a+r.b)/2,r.d/2),reach=hypot(r.b-r.a,r.d)/2+1
 for(let k=a[1];k+16<=a.length;k+=16){
   const q=a.subarray(k,k+16)
   if(q[3]!==1&&!inTheWay(q[3])||hypot(q[0]-c[0],q[2]-c[1])>reach+hypot(q[4],q[6]))continue
   const [w,h,l]=extents(q),foot=max(heightAt(view.ground,q[0],q[2]),r.y)
   if(q[3]!==1&&(q[10]>=101&&q[10]<200||abs(q[14])>.1||q[1]+h<foot+.36+.02||q[1]-h-.1>foot+EYE-.02))continue
   if(q[3]===1&&(q[1]-h>foot+1.6||q[1]+h<foot+1.5))continue
   const post=roundPost(q,0);near_.push([q[0],q[2],q[7],q[8],post?max(w,l):w,l,post,[...q].map(v=>+v.toFixed(2)).join(' ')])
 }
 const gap=(x,z)=>{let best=9;for(const [X,Z,C,S,w,l,post] of near_){const dx=x-X,dz=z-Z,u=dx*C-dz*S,v=dx*S+dz*C;best=min(best,post?hypot(dx,dz)-w:hypot(max(0,abs(u)-w),max(0,abs(v)-l)))}return best}
 // The leaves meet nothing when they open.
 if(!turns)for(const far of [0,3,3.5,4]){
   const from=place(du,-far)
   for(const q of doorOf(r,[from[0],EYE,from[1]]).solids)for(const e of [-1,-.5,0,.5,1]){
     const x=q[0]+q[7]*q[4]*e,z=q[2]-q[8]*q[4]*e,[u,v]=[-r.nz*(x-r.X)+r.nx*(z-r.Z),-(r.nx*(x-r.X)+r.nz*(z-r.Z))]
     if(v>.26)assert(gap(x,z)>.01,name+': a leaf opens into something at '+u.toFixed(1)+' '+v.toFixed(1))
   }
 }
 let free=0,lost=0
 for(let i=floor((r.a-du)/STEP);i<=(r.b-du)/STEP;i++)for(let j=1;j<=r.d/STEP;j++){
   const u=du+i*STEP,v=j*STEP
   if(u<=r.a||u>=r.b||v<=.2||v>=r.d)continue
   const [x,z]=place(u,v),there=room_.has(key(i,j)),g=gap(x,z)
   if(there)assert(g>BODY-.06,name+': stands in something at '+u.toFixed(1)+' '+v.toFixed(1)+' '+g.toFixed(2)+' '+near_.find(([X,Z,C,S,w,l,post])=>{const dx=x-X,dz=z-Z,u=dx*C-dz*S,v=dx*S+dz*C;return (post?hypot(dx,dz)-w:hypot(max(0,abs(u)-w),max(0,abs(v)-l)))<=g+1e-9})?.[7])
   if(g<BODY+.11)continue
   free++;if(!there)lost++
 }
 assert(free>4,name+' has no room to stand in')
 if(lost>free*.08)narrow.push(name+' '+lost+' of '+free)
 // The way back from the farthest places, step by step.
 for(const [,last] of [...room_].slice(-6)){
   let [,,p,back]=last
   while(back){const [,,[x,,z],next]=room_.get(back);p=go(grid,view,p,x,z,.05);assert(p,name+': no way back');back=next}
 }
}
for(const text of process.env.DOORS?wrong:wrong.slice(0,12))console.log(text)
assert.equal(wrong.length,0,wrong.length+' of '+doors+' doors do not work')
// One of a hundred rooms has a corner that nobody gets into, and a small share of the
// doors may well hold one of them.
assert(narrow.length<=max(1,doors*.02),narrow.slice(0,8).join('; '))
assert(unbuilt.length<=Math.max(4,(doors+unbuilt.length)*.05),unbuilt.length+' doors have no room behind them: '+unbuilt.slice(0,8).join('; '))
console.log(`doors: through ${doors} of them in and out again (${Object.entries(ways).map(([k,n])=>n+' '+k).join(', ')}), ${cells} places to stand, ${narrow.length} rooms with a corner out of reach, ${unbuilt.length} without a room, ${steps} steps, at most ${slowest.toFixed(0)} ms for a room, ${colours} leaves in the colour of their panes`)
assert(process.env.NAME||process.env.KIND||colours>doors/4,'the colour of hardly any door could be seen')
