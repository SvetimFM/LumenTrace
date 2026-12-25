// The house that somebody draws on the ground (dist/made-house.js): its size, its door,
// its storeys and rooms, the people in it, and the same house as a building of Paris.
// Everything is measured from the solids, not asked from the plan that made them.
//
// Sizes that others wrote down:
//  International Residential Code (2021): a door to go out by leaves at least 32 inches
//  (.813 m) by 78 inches (1.981 m) free (R311.2), a step rises at most 7 3/4 inches
//  (.196 m, R311.7.5.1), a ceiling is at least 7 feet (2.134 m) high (R305.1).
//  DIN 18101: the leaf of a usual door is .61 to .985 m wide and 1.985 or 2.11 m high.
//  The brief: a storey is 2.6 to 3.5 m.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import * as made from '../dist/made.js'
import {house,solids,wallsOf,roomsOf,doorOf,dwellers,check,lotOf,withHouses,roofs} from '../dist/made-house.js'
import {substanceId} from '../dist/substance.js'
import {cultures} from '../dist/cultures.js'
import {tint} from '../dist/solids.js'
const {abs,min,max,hypot,cos,sin,round}=Math

// Is a point within a solid? Its frame is turned by the yaw, then tipped.
function within(q,x,y,z){
 const X=x-q[0],Y=y-q[1],Z=z-q[2],u=q[7]*X-q[8]*Z,v=q[8]*X+q[7]*Z,h=q[15]*Y+q[14]*v,l=q[15]*v-q[14]*Y
 if(q[3]===7)return abs(u)<=q[4]&&abs(h)<=q[5]&&abs(l)<=q[6]
 const axis=q[11]&3,[a,b,long,half]=axis===0?[u/q[4],l/q[6],h,q[5]]:axis===1?[h/q[4],l/q[6],u,q[5]]:[u/q[4],h/q[6],l,q[5]]
 return a*a+b*b<=1&&abs(long)<=half
}
const at=(A,x,y,z,but=()=>false)=>A.find(q=>!but(q)&&within(q,x,y,z))
const glass=q=>q[10]===96
const wallOf=A=>A[0][10] // the first solid is a pier of the outer wall
const house10=(id,does,more)=>({id:1,what:'house:'+id,at:[0,0,0],turn:[0,0,0],size:[10,6,8],...(does&&{does}),...more})
const upright=q=>q[14]===0
// How far solids reach at a height, left, right, before and behind.
function outline(A,y){
 const out=[0,0,0,0]
 for(const q of A)if(upright(q)&&q[3]===7&&abs(q[1]-y)<=q[5]){
   const w=abs(q[7])*q[4]+abs(q[8])*q[6],l=abs(q[8])*q[4]+abs(q[7])*q[6]
   out[0]=min(out[0],q[0]-w);out[1]=max(out[1],q[0]+w);out[2]=min(out[2],q[2]-l);out[3]=max(out[3],q[2]+l)
 }
 return out
}
const top=A=>A.reduce((n,q)=>max(n,q[1]+made.reach(q)[1]),0)

// --- one name for each culture, and a plain house ------------------------
const names=house.names()
assert.equal(names.length,cultures.length,'one for each culture, and house:plain for the world')
assert.equal(new Set(names.map(n=>n.name)).size,names.length)
assert.equal(new Set(names.map(n=>n.label)).size,names.length)
assert.deepEqual(names.map(n=>n.id).sort(),['plain',...cultures.slice(0,-1).map(c=>c.name.toLowerCase().replace(/[^a-z]+/g,'-'))].sort(),'each culture finds its house')
for(const n of names){assert.match(n.name,/^[a-z-]+$/);assert.ok(n.label.length>4&&n.words.length&&n.size.length===3)}
assert.equal(made.named('Paris house')[0].what,'house:paris')
assert.equal(made.named('chalet')[0].what,'house:alps')
assert.equal(made.named('a riad')[0].what,'house:morocco')
assert.equal(made.named('house')[0].what,'house:plain')

// --- the size, the eaves and the roof ------------------------------------
// Morocco builds flat roofs, the Alps two slopes, Italy four, Paris a mansard.
const shape={morocco:'flat',alps:'gabled',italy:'hipped',paris:'mansard'}
for(const [id,roof] of Object.entries(shape))for(const [W,H,D,door] of [[10,6,8,0],[7,3,12,1],[12.5,9.3,9,2],[6,6,11,3]]){
 const r=house10(id,{door},{size:[W,H,D]}),A=solids(r,2),say=JSON.stringify([id,W,H,D,door])
 assert.ok(A.every(q=>q.length===16&&q.every(Number.isFinite)&&(q[3]===7||q[3]===22)),'boxes and round tiles only '+say)
 assert.ok(A.every(q=>abs(hypot(q[7],q[8])-1)<1e-4&&abs(hypot(q[14],q[15])-1)<1e-4&&min(q[4],q[5],q[6])>0),say)
 // The walls at the height of a chest: the size that was asked for.
 const [w,e,s,n]=outline(A,1.7)
 for(const [v,want] of [[-w,W/2],[e,W/2],[-s,D/2],[n,D/2]])assert.ok(v>=want-.001&&v<=want+.15,'width and depth '+say+' '+[w,e,s,n])
 // With the eaves and the step before the door nothing is farther out than .6 m.
 for(const q of A){const [a,,b]=made.reach(q);assert.ok(abs(q[0])+a<=W/2+.6&&abs(q[2])+b<=D/2+.6,'eaves '+say)}
 // The eaves: walls end there in the middle of a long side, and only a roof is above.
 const own=wallOf(A),high=A.filter(q=>q[10]===own&&upright(q)&&abs(abs(q[2])-(D/2-.12))<.02&&q[4]*2>.3).reduce((h,q)=>max(h,q[1]+q[5]),0)
 const crown=top(A)
 if(roof==='flat'){
   const deck=A.filter(q=>upright(q)&&within(q,0,H-.02,0)).reduce((h,q)=>max(h,q[1]+q[5]),0)
   assert.ok(abs(deck-H)<.01,'a flat roof lies at the height of the eaves '+say+deck)
   assert.ok(crown>H+.3&&crown<H+.9,'with a parapet '+say+crown)
   assert.ok(A.every(upright),say)
 }else{
   if(W>=D)assert.ok(abs(high-H)<.01,'the walls end at the eaves '+say+high)
   assert.ok(crown>H+1&&crown<H+9.7,'a roof above them '+say+crown)
   assert.ok(A.filter(q=>q[14]>.1&&q[3]===7).length>=2,'of slopes '+say)
 }
 // No hole in the roof: whatever falls on the house stays on top of it.
 const cover=A.filter(q=>q[1]+made.reach(q)[1]>H-.3)
 for(let x=-W/2+.13;x<W/2;x+=.53)for(let z=-D/2+.13;z<D/2;z+=.47){
   let y=crown+.1
   while(y>H-1&&!at(cover,x,y,z))y-=.04
   assert.ok(y>H-.25,'rain comes in at '+[x,z]+' down to '+y+' '+say)
 }
}
// The roof that somebody asks for, on any house.
for(const roof of roofs)for(const id of ['tokyo','paris','morocco']){
 const A=solids(house10(id,{roof}),2),flat=A.every(upright)
 assert.equal(flat,roof==='flat',id+' '+roof)
 assert.ok(top(A)>6.3&&A.length<440,id+' '+roof+' '+A.length)
}

// --- the door ------------------------------------------------------------
// From the middle of the opening to its edges, in each of the four walls.
const way=[[0,-1],[1,0],[0,1],[-1,0]]
for(const id of ['paris','tokyo','morocco','plain'])for(const door of [0,1,2,3]){
 const r=house10(id,{door}),A=solids(r,2),d=doorOf(r),[nx,nz]=way[door]
 assert.deepEqual([d.dx,d.dz],[nx,nz],'the side of the door '+door)
 assert.ok(abs(d.x*nx+d.z*nz-((door%2?10:8)/2-.12))<.01,'it is in that wall')
 const see=(s,y)=>at(A,d.x+s*nz,y,d.z-s*nx)
 for(let y=.12;y<2;y+=.1)assert.equal(see(0,y),undefined,'nothing is in the middle of the door at '+y)
 const edge=(sign,y)=>{let s=0;while(s<3&&!see(sign*s,y))s+=.005;return s}
 let head=.12;while(head<3&&!see(0,head))head+=.005
 const wide=edge(-1,1.2)+edge(1,1.2),high=head-.1
 assert.ok(wide>=.813&&wide<=1.0,'wide enough to go out by, and no gate: '+wide)
 assert.ok(high>=1.981&&high<=2.15,'high enough: '+high)
 for(const s of [-1,1])assert.equal(see(s*(wide/2+.12),1.2)?.[10],wallOf(A),'left and right of it is wall')
}

// --- the windows ---------------------------------------------------------
// Each pane is in a hole of the wall: light comes through to the room behind it.
for(const id of ['paris','tokyo','morocco','alps']){
 const A=solids(house10(id),2),panes=A.filter(glass)
 assert.ok(panes.length>=16,id+' has windows: '+panes.length)
 for(const q of panes){
   assert.equal(q[9],0);assert.ok(q[5]*2>.4&&q[5]*2<2.2)
   const across=min(q[4],q[6])===q[4],nx=(abs(q[7])>.5)===across?1:0,nz=1-nx
   for(const s of [-.3,-.1,.1,.3])for(const u of [-.1,.1]){
     const hit=at(A,q[0]+nx*s+nz*u,q[1]+.1,q[2]+nz*s+nx*u,glass)
     assert.equal(hit,undefined,id+': something is in the window at '+[q[0],q[1],q[2],s])
   }
 }
}

// --- somebody walks through it -------------------------------------------
// A person who needs 2 m of height (R311.7.2 asks for 2.03 above a stair) and .4 m of
// width walks on whatever is flat, up and down steps of at most .196 m, from two steps
// before the door. Returns the rooms that were reached.
const CELL=.125
function walk(r,A=solids(r,2)){
 const rooms=roomsOf(r),d=doorOf(r),[W,H,D]=r.size,nx=round((W+3)/CELL),nz=round((D+3)/CELL),columns=Array.from({length:nx*nz},()=>[])
 const X=i=>(i+.5)*CELL-(W+3)/2,Z=j=>(j+.5)*CELL-(D+3)/2,inside=(i,j)=>i>=0&&j>=0&&i<nx&&j<nz
 for(const q of A){
   if(!upright(q)||q[1]-q[5]>H-.1)continue
   const w=abs(q[7])*q[4]+abs(q[8])*q[6],l=abs(q[8])*q[4]+abs(q[7])*q[6]
   for(let i=max(0,Math.ceil((q[0]-w+(W+3)/2)/CELL-.5));i<nx&&X(i)<=q[0]+w;i++)for(let j=max(0,Math.ceil((q[2]-l+(D+3)/2)/CELL-.5));j<nz&&Z(j)<=q[2]+l;j++)columns[i*nz+j].push([q[1]-q[5],q[1]+q[5]])
 }
 // Free from the knee to the head, there and a little around.
 const free=(i,j,y)=>[[0,0],[1,0],[-1,0],[0,1],[0,-1]].every(([a,b],k)=>inside(i+a,j+b)&&columns[(i+a)*nz+j+b].every(([p,q])=>q<=y+(k?.45:.01)||p>=y+2))
 const seen=new Set(),start=[round((d.x+d.dx*.7+(W+3)/2)/CELL-.5),round((d.z+d.dz*.7+(D+3)/2)/CELL-.5),0],list=[start],found=new Set()
 while(list.length){
   const [i,j,y]=list.pop()
   for(const [k,o] of rooms.entries())if(abs(y-o.y)<.03&&abs(X(i)-o.x)<o.w*.7&&abs(Z(j)-o.z)<o.l*.7)found.add(k)
   for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
     const I=i+a,J=j+b
     if(!inside(I,J))continue
     for(const h of [0,...columns[I*nz+J].map(c=>c[1])])if(abs(h-y)<=.196){
       const key=(I*nz+J)*8192+round(h*100)
       if(!seen.has(key)&&free(I,J,h)){seen.add(key);list.push([I,J,h])}
     }
   }
 }
 return {rooms,found,cells:seen.size}
}
const plots=[[10,6,8],[10,6,6],[7.5,6,8],[6,9,10],[4.4,6,10],[5,5.6,14],[18,6,12],[24,3.2,9],[20,6,17],[9,3,20],[12,3,5]]
for(const [n,size] of plots.entries())for(const id of n<4?['paris','tokyo','morocco']:['holland']){
 const r=house10(id,{door:n%4},{size}),{rooms,found}=walk(r),say=id+' '+size
 const missed=rooms.filter((o,k)=>!found.has(k)).map(o=>[o.kind,o.storey,o.x.toFixed(1),o.z.toFixed(1),o.w.toFixed(1),o.l.toFixed(1)].join(' '))
 assert.deepEqual(missed,[],'every room of every storey can be reached on foot: '+say)
 const real=rooms.filter(o=>o.kind==='room'&&!o.storey)
 for(const o of real)assert.ok(4*o.w*o.l>=6-.01&&min(o.w,o.l)*2>=2.1,'a room has 6 square metres: '+say+' '+4*o.w*o.l)
 if(size[0]*size[2]>=60)assert.ok(real.length>=2,'at least two rooms: '+say+' '+real.length)
 for(const o of rooms)assert.ok(abs(o.x)+o.w<=size[0]/2&&abs(o.z)+o.l<=size[2]/2,say)
}
// The one who walks does not go through walls: with the door shut nobody gets in.
{
 const r=house10('paris'),A=solids(r,2),d=doorOf(r)
 const shut=[...A,[d.x,1.1,d.z,7,.5,1.1,.1,1,0,.5,200,0,0,0,0,1]]
 assert.equal(walk(r,shut).found.size,0)
}

// --- taller by its size --------------------------------------------------
for(const {name} of names)for(const [H,want] of [[3,1],[6,2],[9,3]]){
 const r=house10(name,undefined,{size:[10,H,8]}),A=solids(r,2),rooms=roomsOf(r),floors=[...new Set(rooms.map(o=>o.y))].sort((a,b)=>a-b)
 assert.equal(floors.length,want,name+' of '+H+' m has '+want+' storeys')
 for(const [k,y] of floors.entries()){
   const next=k+1<want?floors[k+1]:H
   assert.ok(abs(y-k*H/want)<=.1+1e-9&&(H/want>=2.6-1e-9&&H/want<=3.5),'a storey of a usual height')
   for(const o of rooms.filter(o=>o.y===y&&o.kind==='room')){
     assert.ok(at(A,o.x,y-.03,o.z),'a floor to stand on')
     const over=A.filter(q=>upright(q)&&within(q,o.x,q[1],o.z));let ceiling=y+.05;while(ceiling<H+1&&!at(over,o.x,ceiling,o.z))ceiling+=.01
     assert.ok(ceiling-y>=2.134&&ceiling<=next,'a ceiling above: '+name+' '+H+' '+(ceiling-y))
   }
 }
 // A stair from two storeys on: something to step on between the floors.
 const s=A.filter(q=>upright(q)&&q[3]===7&&floors.some((y,k)=>k+1<want&&q[1]+q[5]>y+.3&&q[1]+q[5]<floors[k+1]-.3)&&4*q[4]*q[6]>.08&&q[5]<.2&&q[10]===200+substanceId('oak'))
 assert.equal(s.length>0,want>1,name+' of '+H+' m '+s.length)
}
assert.ok(top(solids(house10('paris',undefined,{size:[10,9,8]})))>top(solids(house10('paris')))+2.9)

// --- colour and matter ---------------------------------------------------
{
 const plain=solids(house10('paris'),2),colour=[.2,.4,.6]
 const both=solids(house10('paris',undefined,{matter:'brick-red',colour}),2)
 assert.equal(both.length,plain.length);assert.notEqual(wallOf(plain),wallOf(both))
 assert.deepEqual(both.filter(glass),plain.filter(glass),'and not the glass')
 // Along the middle of the four walls: what was the stone of Paris is blue brick now.
 const along=[];let walls=0
 for(let y=.15;y<5.9;y+=.31){for(let x=-4.9;x<5;x+=.17)along.push([x,y,-3.88],[x,y,3.88]);for(let z=-3.9;z<4;z+=.17)along.push([-4.88,y,z],[4.88,y,z])}
 for(const p of along)if(at(plain,...p)?.[10]===wallOf(plain)){walls++;const q=at(both,...p);assert.deepEqual([q[9],q[10]],[tint(colour),200+substanceId('brick-red')],'at '+p)}
 assert.ok(walls>along.length*.6,'most of it is wall: '+walls+' of '+along.length)
 const painted=solids(house10('paris',undefined,{colour}),2)
 assert.equal(painted.filter(q=>q[9]===tint(colour)).length,both.filter(q=>q[9]===tint(colour)).length);assert.equal(wallOf(painted),wallOf(plain),'a colour alone keeps the stone')
 assert.equal(solids(house10('paris',undefined,{matter:'no such stone'}),2)[0][10],wallOf(plain))
}

// --- how many ------------------------------------------------------------
let most=0
for(const {name,size} of names){
 const r=house10(name),n=[2,1,0].map(level=>solids(r,level).length)
 most=max(most,n[0])
 assert.ok(n[0]<400&&n[0]>150,name+' 10 x 8 m, two storeys: '+n)
 assert.ok(n[1]<n[0]*.55&&n[2]<=12&&n[2]>=2,name+' '+n)
 assert.ok(solids({what:'house:'+name,at:[0,0,0],size:1}).length>100)
 // A far house is as large as a near one.
 const far=solids(r,0),near=solids(r,1)
 assert.ok(abs(top(far)-top(near))<1.2,name+' '+top(far)+' '+top(near))
}
for(const size of [[60,60,60],[60,3,60],[2,60,2],[60,30,20]]){
 const n=[2,1,0].map(level=>solids(house10('italy',undefined,{size}),level).length)
 assert.ok(n[0]<6000&&n[1]<6000&&n[2]<=12,size+': '+n)
}
// The hand in the page gives each drawn house a seed, so each draw of each place counts.
let drawn=0
for(const {name} of names)for(const seed of [1,2,3,4]){
 const r=house10(name,{seed}),n=[2,1,0].map(level=>solids(r,level))
 drawn=max(drawn,n[0].length)
 assert.ok(n.every(A=>A.flat().every(Number.isFinite)),name+' '+seed)
 assert.ok(n[0].length>150&&n[0].length<500&&n[2].length<=12,name+' '+seed+' '+n.map(A=>A.length))
}
console.log('houses: at most',most,'solids for 10 x 8 m with two storeys, with a seed',drawn)

// --- the same twice ------------------------------------------------------
{
 const again=await import('../dist/made-house.js?again')
 for(const does of [undefined,{seed:7},{seed:8,door:2,roof:'hipped'}])for(const id of ['tokyo','italy']){
   const r=house10(id,does,{id:4})
   assert.deepEqual(again.solids(r,2),solids(r,2));assert.deepEqual(solids({...r,id:99},2),solids(r,2),'the number of a record does not change its house')
   assert.deepEqual(again.dwellers(r),dwellers(r))
 }
 const looks=new Set([1,2,3,4,5,6,7,8].map(seed=>JSON.stringify(solids(house10('italy',{seed}),1))))
 assert.ok(looks.size>3,'seeds give houses that differ: '+looks.size)
 made.register(house)
}

// --- who lives there -----------------------------------------------------
for(const door of [0,1,2,3])for(const [size,many] of [[[10,6,8],6],[[5,3,5],1],[[30,9,18],12]]){
 const r=house10('london',{door,seed:5},{size,at:[40,1,-9],turn:[.7,0,0]}),list=dwellers(r),A=solids(r,2),d=doorOf(r),rooms=roomsOf(r)
 assert.equal(list.length,many,'one for 25 square metres, at most 12')
 const local=p=>{const x=p.at[0]-40,z=p.at[2]+9;return [cos(.7)*x-sin(.7)*z,p.at[1]-1,sin(.7)*x+cos(.7)*z]}
 for(const [i,p] of list.entries()){
   const [x,y,z]=local(p)
   assert.match(p.what,/^person:(someone|child)$/);assert.ok(Number.isInteger(p.does.who)&&p.size===1)
   assert.ok(abs(x)<size[0]/2-.3&&abs(z)<size[2]/2-.3,'within the walls '+[x,z])
   assert.ok(rooms.some(o=>abs(o.y-y)<.002&&abs(x-o.x)<=o.w&&abs(z-o.z)<=o.l),'on a floor of a room')
   for(const h of [.3,1,1.6])assert.equal(at(A,x,y+h,z),undefined,'nobody stands in a wall or on the stair')
   assert.ok(at(A,x,y-.02,z),'with a floor below')
   if(!i){assert.ok(hypot(x-d.x,z-d.z)<.8,'the first is at the door');const [vx,vz]=[sin(p.turn[0]-.7),cos(p.turn[0]-.7)];assert.ok(vx*d.dx+vz*d.dz>.99,'and looks out')}
   for(const o of list)if(o!==p)assert.ok(hypot(o.at[0]-p.at[0],o.at[2]-p.at[2])>.5||abs(o.at[1]-p.at[1])>1)
 }
}
assert.equal(dwellers(house10('paris',{people:0})).length,0)
assert.equal(dwellers(house10('paris',{people:3})).length,3)
assert.deepEqual(dwellers(house10('paris',{seed:3},{id:1})),dwellers(house10('paris',{seed:3},{id:2})))
assert.notDeepEqual(dwellers(house10('paris',{seed:3})),dwellers(house10('paris',{seed:4})))

// --- what stands in the way ----------------------------------------------
for(const door of [0,1,2,3]){
 const r=house10('paris',{door}),A=solids(r,2),walls=wallsOf(r),d=doorOf(r)
 assert.equal(walls.length,5)
 const blocked=(x,z)=>walls.some(([X,Z,w,l,c,s])=>{const u=c*(x-X)-s*(z-Z),v=s*(x-X)+c*(z-Z);return abs(u)<=w&&abs(v)<=l})
 for(const w of walls)assert.ok(w.length===7&&w[6]===6)
 let n=0
 for(let x=-5.4;x<5.5;x+=.09)for(let z=-4.4;z<4.5;z+=.09)if(max(abs(x)-5,abs(z)-4)>-.23){
   // Below the sills the ring of the outer walls is whole, but for the door.
   n++;assert.equal(blocked(x,z),A.some(q=>q[10]===wallOf(A)&&within(q,x,.3,z)),[door,x,z].join(' '))
 }
 assert.ok(n>800)
 assert.equal(blocked(d.x,d.z),false,'one can go in');assert.equal(blocked(d.x+.7*d.dz,d.z-.7*d.dx),true)
}

// --- in the list of what is made -----------------------------------------
{
 const s={time:0,target:[0,1.6,0]},yaw=1.1,[id]=made.add(s,[{what:'house:tokyo',at:[100,2,-50],turn:[yaw,0,0],size:[10,6,8]}]),r=made.at(s,id),world=[]
 assert.equal(made.solidsOf(r,q=>world.push(q.slice())),solids(r,2).length)
 // Undone by hand: a quarter of a turn to the east takes north to east.
 for(const [i,q] of solids(r,2).entries()){
   const w=world[i],x=100+cos(yaw)*q[0]+sin(yaw)*q[2],z=-50+cos(yaw)*q[2]-sin(yaw)*q[0]
   assert.ok(hypot(w[0]-x,w[1]-2-q[1],w[2]-z)<1e-6);assert.deepEqual([w[4],w[5],w[6],w[9],w[10],w[14],w[15]],[q[4],q[5],q[6],q[9],q[10],q[14],q[15]])
 }
 const d=doorOf(r),X=100+cos(yaw)*d.x+sin(yaw)*d.z,Z=-50+cos(yaw)*d.z-sin(yaw)*d.x
 assert.equal(at(world,X,3.2,Z),undefined,'the door is open in the world as well')
 assert.ok(at(world,X+.7*cos(yaw),3.2,Z-.7*sin(yaw)))
 // One number for the size is a factor of the usual house, for the walls and the people too.
 const [big]=made.add(s,[{what:'house:plain',at:[0,0,0],size:2}]),R=made.at(s,big),usual=names.find(n=>n.name==='plain').size,B=[]
 made.solidsOf(R,q=>B.push(q.slice()))
 const [w,e]=outline(B,3)
 assert.ok(abs(e-w-2*usual[0])<.3)
 assert.ok(abs(max(...wallsOf(R).map(v=>abs(v[0])+v[2]))-usual[0])<.01)
 for(const p of dwellers(R))assert.ok(at(B,p.at[0],p.at[1]-.02,p.at[2]))
}

// --- what cannot be ------------------------------------------------------
const wrong=[[{},'house'],[{what:'thing:chair'},'house'],[{what:'house:atlantis'},'atlantis'],[{what:'house:paris',size:[1,6,8]},'2 by 2'],[{what:'house:paris',size:[10,6,90]},'60'],
 [{what:'house:paris',size:[10,1,8]},'2.2'],[{what:'house:paris',size:[10,400,8]},'60'],[{what:'house:paris',size:[10,NaN,8]},'three numbers'],[{what:'house:paris',size:'big'},'metres'],
 [{what:'house:paris',size:[10,6,8],does:{roof:'banana'}},'banana'],[{what:'house:paris',does:{door:7}},'door'],[{what:'house:paris',does:{people:900}},'12'],
 [{what:'house:paris',does:{seed:1.5}},'whole'],[{what:'house:paris',matter:'cheese'},'cheese']]
for(const [r,word] of wrong){
 const {error}=check(r)
 assert.ok(typeof error==='string'&&error.includes(word)&&/^[A-Z].*\.$/.test(error)&&error.length<200,JSON.stringify(r)+' '+error)
 for(const level of [0,1,2]){
   const A=solids(r,level)
   assert.ok(A.length>1&&A.length<6000&&A.flat().every(Number.isFinite),'a sound house all the same '+JSON.stringify(r))
 }
 assert.equal(wallsOf(r).length,5);dwellers(r);lotOf(r)
}
assert.deepEqual(solids(house10('atlantis'),2),solids(house10('plain'),2),'who is not known builds the plain one')
for(const {name,size} of names)assert.deepEqual(check({what:'house:'+name,size}),{ok:true})
assert.deepEqual(check(house10('paris',{roof:'hipped',door:3,seed:9,people:4})),{ok:true})
for(const bad of [null,undefined,{what:'house:paris',size:[-5,1e9,null],does:null,turn:null,at:null}])assert.ok(solids(bad).length>50&&dwellers(bad))

// Nothing goes anywhere, nothing is left to chance or to the clock.
const source=read(new URL('../dist/made-house.js',import.meta.url),'utf8')
assert.doesNotMatch(source,/fetch|XMLHttpRequest|sendBeacon|WebSocket|Math\.random|Date\b|\b(?:document|window|navigator|localStorage)\./)

// --- as a building of Paris ----------------------------------------------
// The same record as a row of the map: the district draws it like its neighbours.
const {attach,street,buildCity}=await import('../dist/streets.js')
const {survey}=await import('../dist/fabric.js')
const map=JSON.parse(read(new URL('../dist/locations/paris.json',import.meta.url)))
attach('paris',map)
const s=street('paris','Paris'),clock=()=>performance.now()
let t=clock()
buildCity(s);const first=clock()-t;t=clock()
const before=buildCity(s),plainTime=clock()-t
// Every solid of a district that is higher than a kerb: [x, z, how high it reaches]. A
// packed tree has its solids from a[1] on. A facet (20, 21) names its three corners.
function tall(city){
 const a=city.static,out=[]
 for(let i=a[1],end=i+8*(a[0]+1);i<end;i+=16){
   const q=a.subarray(i,i+16),facet=q[3]===20||q[3]===21,high=facet?max(q[1],q[5],q[12]):q[1]+made.reach(q)[1]
   if(high>.6&&high<60)out.push(facet?[(q[0]+q[4]+q[8])/3,(q[2]+q[6]+q[13])/3,high]:[q[0],q[2],high])
 }
 return out
}
// A spot of open ground near the camera, where nothing stands within 9 m.
const [tx,,tz]=s.target,lots=survey(map).lots,things=tall(before)
let spot=null
for(let i=20;i<4000&&!spot;i++){
 const d=2.2*Math.sqrt(i),a=i*2.39996323,x=round(tx+d*sin(a)),z=round(tz+d*cos(a))
 if(lots.every(l=>hypot(l.X-x,l.Z-z)>l.reach+9)&&things.every(t=>hypot(t[0]-x,t[1]-z)>9))spot=[x,0,z]
}
assert.ok(spot,'there is room for a house')
const yaw=.4,record=H=>({id:12,what:'house:tokyo',at:spot,turn:[yaw,0,0],size:[10,H,8]})
// How many solids stand in the rectangle, and how high they reach.
function standing(city){
 const own=tall(city).filter(([X,Z])=>{const x=X-spot[0],z=Z-spot[2];return abs(cos(yaw)*x-sin(yaw)*z)<5.3&&abs(sin(yaw)*x+cos(yaw)*z)<4.3})
 return {n:own.length,high:round(100*own.reduce((h,t)=>max(h,t[2]),0))/100}
}
const none=standing(before)
const rows=map.buildings.length,larger=withHouses(map,[record(6)])
assert.equal(map.buildings.length,rows,'the map itself stays as it is');assert.equal(larger.buildings.length,rows+1)
assert.equal(withHouses(map,[record(6)]),larger,'the same houses give the same map');assert.equal(withHouses(map,[]),map);assert.equal(withHouses(map,[{what:'thing:chair'}]),map)
t=clock();const small=buildCity(s,undefined,larger),withTime=clock()-t;t=clock()
buildCity(s,undefined,larger);const againTime=clock()-t
const six=standing(small),twelve=standing(buildCity(s,undefined,withHouses(map,[record(12)])))
console.log('in Paris at',spot.join(' '),{none,six,twelve},'ms:',{first:round(first),again:round(plainTime),withHouse:round(withTime),withHouseAgain:round(againTime)})
const cap=six.high-6
assert.equal(none.n,0,'nothing stands there without it')
assert.ok(six.n>0&&cap>.5&&cap<3.5,'a house up to its ridge')
assert.ok(abs(twelve.high-six.high-6)<.3,'twice the levels, twice the walls')
const own=survey(larger).lots.at(-1)
assert.equal(own.f.floors,2);assert.equal(own.f.roof,'gabled');assert.ok(abs(own.plan.area-80)<.1&&abs(own.rise-3)<.01&&abs(own.eave-6)<.01)
console.log('made houses ok')
