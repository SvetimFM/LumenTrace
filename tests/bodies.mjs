// People against people who were measured. Everything here is measured on the solids
// that are drawn, not on the table that they come from: how tall and how broad they
// are, whether their clothes fit, whether two of them look the same.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,pack} from '../dist/world.js'
import {attach,street,buildCity,tree,trafficAt} from '../dist/streets.js'
import {bodyOf,dressed,personOf,setPerson,pose,newPose,bones,frames} from '../dist/people.js'
import {outfitOf} from '../dist/wardrobe.js'
import {sit} from '../dist/postures.js'
import {startWalk,walkOn,walkAt,newWalk,walking} from '../dist/gait.js'
import {yard} from './finish-fixture.mjs'

const {abs,min,max,sin,cos,PI,floor}=Math,golden=i=>(i*.6180339887+.013)%1
const buf=new Float32Array(16*400),climates=['hot','warm','mild','cool','cold']
// The solids of somebody at the origin who looks ahead, each with its bone.
function drawn(kit,p,level=4){
 const ids=[]
 pose(kit.s,p)
 const n=setPerson(buf,0,kit,level,{x:0,z:0,c:1,d:0},(i,part)=>ids[i]=part-1)
 return Array.from({length:n},(_,i)=>({q:buf.slice(16*i,16*i+16),bone:bones[kit.bone[ids[i]]]}))
}
// How far a solid reaches up, or to the side (axis 1 and 0).
function reach({q},axis){
 const [c,s,b,a]=[q[7],q[8],q[14],q[15]],limb=q[3]===24||q[3]===22,k=limb?q[11]&3:0,[A,B,C]=[q[4],q[5],q[6]],w=k===1?B:A,h=k===1?A:k===2?C:B,l=k===2?B:C
 // Round ones reach as far as their ellipsoid or the ball at their end.
 if(q[3]===9)return axis?Math.hypot(h*a,l*b):Math.hypot(w*c,Math.hypot(h*b,l*a)*s)
 return axis?abs(h*a)+abs(l*b):abs(w*c)+abs((abs(h*b)+abs(l*a))*s)
}
const top=l=>max(...l.map(p=>p.q[1]+reach(p,1))),foot=l=>min(...l.map(p=>p.q[1]-reach(p,1)))
const upright=kit=>{const p=newPose(),{s}=kit;p.hips=[0,s.hip,0];for(const j of [0,1]){Object.assign(p.foot[j],{u:(j?1:-1)*s.hips,y:s.ankle,v:0,yaw:0});p.arm[j]={ahead:0,out:0,bend:0}};p.knees=0;return p}
const share=(list,p)=>{const l=[...list].sort((a,b)=>a-b);return l[floor(p*l.length)]}

// The 5th, 50th and 95th percentile of ANSUR II, the survey of US Army personnel of
// 2012: 4,082 men and 1,986 women, millimetres. shoulders: across both upper arms,
// legs: the height of the crotch, sitting: from the seat to the top of the head, lap:
// from there to the top of the thighs.
const measured=[{
 stature:[1525,1626,1740],sitting:[803,857,912],shoulders:[406,450,499],lap:[145,167,191],legs:[712,780,857],hips:[311,353,400],hand:[165,180,199],headlong:[178,190,202],headwide:[140,147,156]
},{
 stature:[1648,1755,1870],sitting:[860,918,977],shoulders:[459,509,567],lap:[157,180,207],legs:[771,845,925],hips:[308,344,387],hand:[177,193,210],headlong:[188,200,211],headwide:[146,154,163]
}]
const found=[{},{}]
let adults=0
for(let i=0;adults<2000;i++){
 const kit=personOf(golden(i),'warm',' bare'),{s,b,look}=kit
 if(b.age<18)continue
 adults++
 const f=found[b.sex],put=(name,v)=>(f[name]??=[]).push(1000*v),parts=drawn(kit,upright(kit)),of=(...names)=>parts.filter(p=>names.includes(p.bone))
 const skull=of('head')[0],sole=look.feet.sole??.012,sleeve=(look.over??look.top).sleeves??0,ease=max(.008,look.bottom.loose)
 assert.equal(skull.q[3],9)
 put('stature',top([skull])-sole);put('headlong',2*skull.q[6]);put('headwide',2*skull.q[4])
 // Clothes are taken off again: as much as the row says that they are wider.
 put('shoulders',2*max(...of('upperL','upperR').map(p=>abs(p.q[0])+reach(p,0)))-2*sleeve*.8)
 put('legs',foot(of('rump'))-sole+.5*look.bottom.loose);put('hips',2*max(...of('rump').map(p=>reach(p,0)))-2*ease+(look.top.tucked&&!look.over?0:.008))
 const hand=of('handL'),wrist=kit.s.hip+s.waist+s.shoulder-s.upper-s.fore
 put('hand',wrist-foot(hand))
 // On a seat that lets the thighs lie level.
 const p=newPose(),seat=s.shin+s.ankle-s.seat;sit(p,s,{seat,lean:0,ahead:0})
 const seated=drawn(kit,p);put('sitting',top([seated.filter(p=>p.bone==='head')[0]])-seat);put('lap',top(seated.filter(p=>p.bone==='thighL'))-seat-2*look.bottom.loose)
}
let worst=['',0]
for(const sex of [0,1])for(const [name,row] of Object.entries(measured[sex]))[.05,.5,.95].forEach((p,i)=>{
 const off=share(found[sex][name],p)/row[i]-1
 if(abs(off)>abs(worst[1]))worst=[`${sex?'men':'women'} ${name} ${100*p}`,off]
 assert(abs(off)<.03,`${sex?'men':'women'}: ${name} is ${share(found[sex][name],p).toFixed(0)} mm at ${100*p} %, measured ${row[i]}`)
})
// Children: the 5th, 50th and 95th percentile of the CDC growth charts of 2000, in cm.
const charts=[[1,4.04,95.58,102.51,109.52],[1,8.04,118.81,128.12,137.83],[1,12.04,137.33,149.31,161.87],[1,16.04,160.78,173.61,185.46],
 [0,4.04,94.04,101.03,108.42],[0,8.04,118.54,127.83,137.9],[0,12.04,139.22,151.49,163.46],[0,16.04,151.94,162.57,173.24]]
for(const [sex,age,...row] of charts){
 const l=Array.from({length:900},(_,i)=>{
   const seed=golden(i),b=bodyOf(seed,{sex,age})
   if(i%30)return b.stature
   // Some of them are drawn: they are as tall as their numbers say.
   const kit=dressed(b,outfitOf(seed,b,'mild',' bare')),tall=top([drawn(kit,upright(kit)).filter(p=>p.bone==='head')[0]])-kit.look.feet.sole
   assert(abs(tall-b.stature)<.01,`a child of ${age} is drawn ${tall} m tall, not ${b.stature}`)
   return b.stature
 })
 ;[.05,.5,.95].forEach((p,i)=>assert(abs(100*share(l,p)/row[i]-1)<.03,`${sex?'boys':'girls'} of ${age}: ${100*share(l,p)} cm at ${100*p} %, the chart has ${row[i]}`))
}
// Skin has every tone that people have. L* of 426 people went from
// 29 to 73 (Xiao et al. 2017, none of them from Africa), so that it goes further down
// here. In tenths of the way from the darkest to the lightest, none is rare.
{
 const linear=c=>c<.04045?c/12.92:((c+.055)/1.055)**2.4,tones=Array.from({length:2000},(_,i)=>{
   const c=outfitOf(golden(i),bodyOf(golden(i)),'mild',' bare').skinned,y=[[.2126,16],[.7152,8],[.0722,0]].reduce((n,[w,k])=>n+w*linear((c>>k&255)/255),0)
   return 116*Math.cbrt(y)-16
 }),low=min(...tones),high=max(...tones)
 assert(low>22&&low<29&&high>70&&high<75,`skin from L* ${low} to ${high}`)
 for(let i=0;i<10;i++)assert(tones.filter(v=>floor((v-low)/(high-low)*9.999)===i).length>60,'hardly anybody has a tone in tenth '+i)
}

// No two people in one view look the same: not as tall, dressed and coloured alike.
const keys=['tokyo','seattle','nyc','paris','london','venice']
let people=0,numbers=0
for(const key of keys){
 const {city,s}=place(key),seen=new Map()
 for(const a of trafficAt(s,city)){
   if(a.car)continue
   const kit=personOf(a.seed,'mild'),{look:l,b}=kit,cut=[l.top,l.over,l.bottom,l.feet,l.hat].map(q=>q?(q.name??'dress')+q.colour:'-').join()+l.hair.name+l.hair.colour
   for(const [x,z,tall,other] of seen.get(cut)??[])assert(abs(tall-b.stature)>.02||Math.hypot(x-a.x,z-a.z)>60,`${key}: ${cut} walks there twice`)
   if(!seen.has(cut))seen.set(cut,[]);seen.get(cut).push([a.x,a.z,b.stature,a.seed]);people++
 }
 // Nor do two have the same number, however many are out: two ways may begin at the
 // same place.
 for(const hour of [9,17.5]){
   const all=new Set()
   for(const a of trafficAt(Object.assign(s,{hour,people:1.5,traffic:1.5}),city)){
     const id=Math.fround(a.seed)+(a.car?' drives':' walks')
     if(a.route?.pet)continue
     assert(!all.has(id),`${key}: two people or vehicles have the number ${id} at ${hour}`);all.add(id);numbers++
   }
 }
}
assert(people>900&&numbers>5000)
function place(key){
 attach(key,JSON.parse(read(`dist/locations/${key}.json`)))
 const s=street(key,key,'2026-06-14',15);return {s,city:buildCity(s)}
}

// Straps, zips and pockets go with a back that leans, whichever way they face on it:
// their longer side has the direction that it has in the frame of the body.
let turned=0
for(let i=0;i<120;i++){
 const kit=personOf(golden(i),'mild'),p=upright(kit),ids=[]
 p.lean=.3;p.chestLean=.55;p.chestYaw=.2;pose(kit.s,p)
 const n=setPerson(buf,0,kit,4,{x:0,z:0,c:1,d:0},(i,part)=>ids[i]=part-1)
 for(let i=0;i<n;i++){
   const own=kit.q.subarray(16*ids[i]),q=buf.subarray(16*i),f=frames.subarray(8*kit.bone[ids[i]]),tall=own[5]>=own[6],long=max(own[5],own[6])
   if(own[7]>.99||own[3]!==7||long<3*min(own[5],own[6])||own[4]>long)continue
   const axis=q=>tall?[q[14]*q[8],q[15],q[14]*q[7]]:[q[15]*q[8],-q[14],q[15]*q[7]],[x,y,z]=axis(own),[C,S,sa,ca]=f.subarray(3,7)
   const h=y*ca-z*sa,v=y*sa+z*ca,[X,Y,Z]=axis(q),same=X*(x*C+v*S)+Y*h+Z*(v*C-x*S)
   assert(same>.99,`${kit.look.top.name}: a part of ${bones[kit.bone[ids[i]]]} is off by ${(180/PI*Math.acos(same)).toFixed(0)} degrees`);turned++
 }
}
assert(turned>300)
// A hand closes around the handle of what it carries, and hangs open otherwise.
{
 const shut=[],open=[]
 for(let i=0;i<300;i++){
   const kit=personOf(golden(i),'mild'),ids=[]
   pose(kit.s,upright(kit))
   const n=setPerson(buf,0,kit,4,{x:0,z:0,c:1,d:0},(i,part)=>ids[i]=part-1),wrist=kit.s.hip+kit.s.waist+kit.s.shoulder-kit.s.upper-kit.s.fore
   for(const j of [0,1]){
     const own=Array.from({length:n},(_,i)=>i).filter(i=>kit.hand[ids[i]]>=0&&bones[kit.bone[ids[i]]]===['handL','handR'][j])
     assert.equal(own.length,6)
     ;(kit.look.extra.held.some(g=>g.side===j&&g.name!=='cup of coffee')?shut:open).push((wrist-min(...own.map(i=>buf[16*i+1]-reach({q:buf.subarray(16*i,16*i+16)},1))))/kit.b.hand)
   }
 }
 assert(shut.length>20&&max(...shut)<.66&&min(...open)>.93,`closed hands reach ${max(...shut)} of their length, open ones ${min(...open)}`)
}

// Clothes. Level rays from three metres away meet them, without the arms.
const cam=engine(new WebAssembly.Module(read('dist/lens.wasm'))),atlas=read('dist/type.bin'),plain=yard({lens:60,distance:0,orbit:false})
const without=['upperL','upperR','foreL','foreR','handL','handR','thing'].reduce((m,b)=>m&~(1<<bones.indexOf(b)),-1)
// Cloth is painted 27 and what is worn under it 57.
function hang(kit,p){
 const ids=[]
 pose(kit.s,p)
 const n=setPerson(buf,0,kit,1,{x:0,z:0,c:1,d:0},(i,part)=>ids[i]=part-1,-1,without),skirt=!!kit.look.bottom.skirt
 const parts=Array.from({length:n},(_,i)=>{
   const q=[...buf.subarray(16*i,16*i+16)],bone=bones[kit.bone[ids[i]]],over=/skirt|tail|hem|chest/.test(bone)||skirt&&bone==='rump'
   q[9]=0;q[10]=over?227:257
   return {q,bone}
 })
 cam.upload(tree(parts.map(p=>p.q),0,true),tree([]),atlas)
 return parts
}
function meet(a,y,u=0){
 const c=cos(a),d=sin(a)
 cam.set(pack({...plain,target:[3*d+u*c,y,3*c-u*d],yaw:a+PI,pitch:0}))
 return cam.pick(100,100,200,200,true)
}
let rows=0,ledges=0,rays=0,torn=0
const states=[]
for(let k=0;k<=40;k++){const d=new Float64Array(20);d[2]=1.34*k/8;d[4]=1.34;if(k)walkOn(d,0,states[k-1],.3,states[k-1][15],1/8);else startWalk(d,0,.3,0,0,0,1.34);states.push(d)}
// The last ones wear a coat or a jacket over something long.
for(const i of [...Array(60).keys(),82,96,99]){
 const kit=personOf(golden(i),climates[i%5],' bare'),{s,look}=kit,name=[look.top.name+(look.top.tucked?' tucked in':''),look.over?.name,look.bottom.name].filter(Boolean).join(', ')
 hang(kit,upright(kit))
 // The outline of a trunk has no ledge: from one height to the next, four
 // millimetres on, it goes in or out by no more than a belt is thick.
 for(const a of [0,PI/2,PI]){
   let last=null
   for(let y=s.hip+.02;y<s.hip+s.waist+s.shoulder-.09;y+=.004){
     const h=meet(a,y),r=h[0]===-2?0:3-h[1],step=last===null?0:abs(r-last)
     assert(step<.02,`${name}: a ledge of ${(1000*step).toFixed(0)} mm, ${(y-s.hip-s.waist).toFixed(2)} m from the waist`)
     rows++;if(step>.007)ledges++
     last=r
   }
 }
 // Nor does a leg come through the cloth that hangs over it, all through a stride.
 const p=newPose(),walk=newWalk(),tucked=look.top.tucked&&!look.over&&!look.bottom.skirt
 let own=0,bad=0
 for(let f=0;f<6;f++){
   const t=3+f/6*1.06,k=floor(8*t),g=8*t-k,[A,B]=[states[k],states[k+1]]
   walkAt(walk,A,B,0,g);walking(p,s,walk,0,A[2]+g*(B[2]-A[2]),()=>0,t,.3)
   const parts=hang(kit,p),low=tucked?max(...parts.filter(p=>p.bone==='rump').map(({q})=>q[1]+q[5]))-.04:min(...parts.filter(p=>/skirt|tail|hem/.test(p.bone)).map(({q})=>q[1]-q[5]*q[15]+q[6]*abs(q[14])))
   for(let j=0;j<8;j++)for(let y=low+.07;y<s.hip+s.waist*.8;y+=.04)for(const u of [-.1,-.03,.03,.1]){
     const h=meet(j*PI/4,y,u)
     if(h[0]===-2)continue
     own++;if(h[9]!==227)bad++
   }
   // What is tucked in stays in, from the waistband down.
   if(tucked)for(let j=0;j<8;j++)for(let y=s.hip+.02;y<low;y+=.02)for(const u of [-.08,0,.08])assert(meet(j*PI/4,y,u)[9]!==227,name+' comes out of the trousers')
 }
 assert(bad<=.08*own,`${name}: legs come through at ${bad} of ${own} places`)
 rays+=own;torn+=bad
}
assert(ledges<.002*rows&&torn<.004*rays,`${ledges} ledges in ${rows} rows, ${torn} of ${rays} rays meet what the cloth should cover`)
console.log(`bodies: ${adults} adults within ${(100*abs(worst[1])).toFixed(1)} % of ANSUR II (${worst[0]} %), ${charts.length} growth charts, ${people} people without a double, ${ledges} ledges in ${rows} rows, ${torn} of ${rays} rays through cloth`)
