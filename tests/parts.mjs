// The words in which street things and ornaments are written, dist/parts.js:
// every option does what the head of the file says, for a thing that looks any
// way, and a word that nobody knows is an error, not a gap in the picture.
import assert from 'node:assert/strict'
import {copiesOf,drawnAt,letters,setPart,signs,solidsOf} from '../dist/parts.js'
import {kinds} from '../dist/things.js'
import {landmarks} from '../dist/landmarks.js'
import {extents} from '../dist/solids.js'
import {substanceId} from '../dist/substance.js'
import {hulls} from '../dist/hull.js'
import {inscription} from '../dist/lettering.js'
const {abs,sin,cos,PI}=Math
const box=(A,x,y,z,type,w,h,l,yaw=0,k=0,theme=0,code=0)=>A.push([x,y,z,type,w,h,l,cos(yaw),sin(yaw),k,theme,code,0,0,0,0])
const near=(a,b,r=1e-6)=>assert(abs(a-b)<=r,a+' is not '+b)
const make=(text,at={},f={})=>{const A=[],lamps=[];for(const p of solidsOf(text))setPart(A,box,p,{x:0,y:0,z:0,yaw:0,...at},f,lamps);return {A,lamps}}
// Where a point of a solid is: right of the thing, up, ahead of it.
const local=(q,[a,b,c],yaw=0)=>{
 const s=q[14]||0,k=q[15]||1,y=k*b-s*c,z=k*c+s*b,X=q[0]+q[7]*a+q[8]*z,Z=q[2]-q[8]*a+q[7]*z
 return [X*cos(yaw)-Z*sin(yaw),q[1]+y,X*sin(yaw)+Z*cos(yaw)]
}
for(const yaw of [0,1.1,-2.3]){
 // To the right of the thing is to the left of whoever faces it.
 const [post]=make('box .4 1 .3 .1 .5 .2 oak',{yaw}).A
 local(post,[0,0,0],yaw).forEach((v,i)=>near(v,[.4,1,.3][i]))
 // A post that leans ahead has its top ahead, a board its front edge down.
 const [lean]=make('box 0 1 0 .05 1 .05 oak t30',{yaw}).A,top=local(lean,[0,1,0],yaw)
 near(top[2],.5);near(top[1],1+cos(PI/6))
 const [board]=make('box 0 1 0 1 .02 1 oak t30',{yaw}).A
 near(local(board,[0,0,1],yaw)[1],.5);near(local(board,[0,0,-1],yaw)[1],1.5)
 // Narrower at the foot: the same solid upside down, leaning the same way.
 const [cup]=make('rod 0 1 0 .2 1 .2 oak >-1 t30',{yaw}).A
 near((cup[11]>>2&63)/63,.5,.01);near(cup[4],.4);near(local(cup,[0,-1,0],yaw)[2],.5)
}
// Every thing that has a back leans back on it, every awning sheds the rain.
{
 const back=make(kinds.bench.parts).A.find(q=>q[1]>.7&&q[4]>.5)
 assert(local(back,[0,1,0])[2]<local(back,[0,-1,0])[2],'the bench has its back to lean on')
 const awning=make(kinds.kiosk.parts).A.find(q=>q[14]&&q[4]>1)
 assert(local(awning,[0,0,1])[1]<local(awning,[0,0,-1])[1],'rain runs off the awning')
}
// Colours and materials: the row, unless the map knows better.
{
 const theme=(text,f)=>make('box 0 1 0 1 1 1 '+text,{},f).A[0].slice(9,11)
 assert.deepEqual(theme('oak ~.25'),[.25,200+substanceId('oak')])
 assert(theme('oak #204060')[0]>=1);assert.deepEqual(theme('oak $204060'),theme('oak #204060'))
 assert.notDeepEqual(theme('oak $204060',{colour:0xc02020}),theme('oak $204060'))
 assert.deepEqual(theme('oak #204060',{colour:0xc02020}),theme('oak #204060'))
 assert.equal(theme('?oak',{material:13})[1],213);assert.equal(theme('oak',{material:13})[1],200+substanceId('oak'))
 const [p]=solidsOf('rod 0 1 0 1 1 1 oak o.8 @2 %.6 !3 r45');assert.deepEqual([p.hole,p.level,p.share,p.tint],[.8,2,.6,3]);near(p.turn,PI/4)
}
// Lamps are told, signs and words are read by whoever stands before them.
{
 const {A,lamps}=make('street 0 3 .5 .1 .1 .1 -\nsign 0 5 0 1 2 .1 LUMEN ~.9 !4',{x:10,z:20,yaw:PI/2})
 assert.equal(lamps.length,1);near(lamps[0][0],10.5);near(lamps[0][1],3);assert.equal(lamps[0][3],A[0][11])
 assert.deepEqual([A[1][3],A[1][9],A[1][10],A[1][11]],[6,.9,4,signs.indexOf('LUMEN')])
 const word=make('word 0 2 0 2 .5 .1 oak =AB_LE',{yaw:.7}).A,{parts}=inscription('AB LE')
 assert.equal(word.length,parts.length)
 // Whoever faces it reads from left to right, so its first letter is on the
 // right hand of the thing.
 const u=word.map(q=>local(q,[0,0,0],.7)[0]);assert(u[0]>1&&u.at(-1)<-1)
 const B=[];letters(B,box,'AB LE',{x:0,y:2,z:0,yaw:.7,w:2,h:.5,l:.1},[0,200]);assert.deepEqual(B.map(q=>q.slice(0,9)),word.map(q=>q.slice(0,9)))
}
// Copies are stretched to a mapped outline, posts stay round.
{
 const [post,seat]=make('rod 0 1 0 .1 1 .1 oak\nbox 0 1 0 1 .1 .2 oak',{su:3,sv:2,tall:.5}).A
 assert.deepEqual([post[4],post[6],seat[4],seat[6]],[.1,.1,3,.4]);near(post[1],.5)
}
// A bar goes from one point to the other, whichever of them is named first.
for(const yaw of [0,.9,-2]){
 const ends=[[.2,.1,-.3],[-.4,1.3,.5]],length=Math.hypot(.6,1.2,.8)
 for(const [a,b] of [ends,[...ends].reverse()])for(const shape of ['strut','beam']){
   const [q]=make(shape+' '+a.join(' ')+' '+b.join(' ')+' .02 oak',{yaw}).A
   near(q[5],length/2);assert.equal(q[3],shape==='strut'?22:7)
   local(q,[0,q[5],0],yaw).forEach((v,i)=>near(v,ends[1][i]));local(q,[0,-q[5],0],yaw).forEach((v,i)=>near(v,ends[0][i]))
 }
}
// Rows of copies about the place of the solid, one line for a whole shelf.
{
 const {A}=make('box 1 2 3 .1 .2 .05 oak *3:.5 *2:0:1:.25'),at=A.map(q=>q.slice(0,3).map(v=>+v.toFixed(6)).join())
 assert.deepEqual(at.sort(),[.5,1,1.5].flatMap(u=>[[u,1.5,2.875],[u,2.5,3.125]].map(p=>p.join())).sort());assert.equal(solidsOf('box 0 0 0 1 1 1 oak *3:.5 *2:0:1')[0].times,6)
 const text='box 0 1 0 .01 .2 .1 linen #ff0000|00ff00|0000ff ~.2/.8 *40:.03 &.004 ^.3 %.8',one=make(text,{seed:5}).A,same=make(text,{seed:5}).A,other=make(text,{seed:6}).A
 assert.deepEqual(one,same);assert.notDeepEqual(one,other);assert(one.length>24&&one.length<39,one.length+' of 40 books are there')
 assert(new Set(one.map(q=>q[9])).size===3);assert(one.every(q=>q[5]<=.2&&q[5]>=.14));one.forEach(q=>near(q[1]-q[5],.8))
 assert(one.every(q=>abs(q[2])<=.004)&&one.some(q=>abs(q[2])>.0005));assert(one.some(q=>q[8]!==0))
 // What hangs is shorter from below: its top stays where it is.
 const hung=make('box 0 1 0 .01 .2 .1 linen *40:.03 ^-.3',{seed:5}).A
 assert(hung.every(q=>q[5]<=.2&&q[5]>=.14)&&new Set(hung.map(q=>q[5])).size>9);hung.forEach(q=>near(q[1]+q[5],1.2))
 // A sheet moves along its board and stays on it.
 const notes=make('box 0 1 .1 .04 .06 .001 paper *9:.1 &.03',{seed:5}).A
 assert(notes.some((q,i)=>abs(q[0]-(i-4)*.1)>.005)&&notes.every(q=>q[2]===.1&&q[8]===0))
 // A copy is where it was when the others are drawn or not: a seed gives a shelf.
 const [p]=solidsOf(text);assert.deepEqual(copiesOf({...p,share:1},5).filter(q=>one.some(o=>abs(o[0]-q.u)<1e-9)).length,one.length)
}
// What stands in for something from far away goes when one comes near.
{
 const [far,middle,near2,always]=solidsOf('box 0 0 0 1 1 1 oak @-1\nbox 0 0 0 1 1 1 oak @-2\nbox 0 0 0 1 1 1 oak @2\nbox 0 0 0 1 1 1 oak')
 assert.deepEqual([0,1,2].map(level=>[far,middle,near2,always].map(p=>+drawnAt(p,level)).join('')),['1101','0101','0011'])
}
// White light, and a sheet that one sees through.
{
 const {A}=make('tube 0 1 0 .6 .01 .01 -\npane 0 1 0 1 1 .003 -')
 assert.deepEqual([A[0][3],A[0][10],A[1][3],A[1][10]],[13,0,7,96])
}
// An arm has round ends at both points, also where everything is stretched.
for(const [su,tall,sv] of [[1,1,1],[1.3,.8,1.1],[.7,1.2,2]])for(const shape of ['strut','arm','beam']){
 const a=[.2,.1,-.3],b=[-.4,1.3,.5],size=[su,tall,sv],to=v=>v.map((x,i)=>x*size[i])
 const [q]=make(shape+' '+a.join(' ')+' '+b.join(' ')+' .02 oak'+(shape==='beam'?' d.01':''),{su,tall,sv}).A,tip=shape==='arm'?[0,0,q[5]]:[0,q[5],0]
 assert.equal(q[3],{strut:22,arm:24,beam:7}[shape])
 local(q,tip).forEach((v,i)=>near(v,to(b)[i]));local(q,tip.map(v=>-v)).forEach((v,i)=>near(v,to(a)[i]))
 assert.deepEqual([q[4],q[6]],[.02,shape==='beam'?.01:.02])
}
// Once more on the other side, on that of the driver, around an axle, and on what
// was built before, a little off its surface and turned as that is.
{
 const pair=solidsOf('box .4 1 .3 .1 .2 .3 oak r20 |');assert.deepEqual(pair.map(q=>[q.u,q.turn]),[[.4,PI/9],[-.4,-PI/9]])
 assert.deepEqual(solidsOf('box -.4 1 0 .1 .1 .1 oak driver').map(q=>q.hand),[true])
 const spokes=solidsOf('box 0 .5 0 .01 .5 .01 oak x5');assert.equal(spokes.length,5)
 for(const q of spokes)near(Math.hypot(q.y,q.v),.5),near(Math.atan2(q.v,q.y),q.tilt>PI?q.tilt-2*PI:q.tilt)
 const [,lamp]=solidsOf('box 0 1 0 .8 .5 2 oak\nbox .3 1.2 .01 .1 .05 .02 oak +f');assert.deepEqual([lamp.u,lamp.y,lamp.turn],[.3,1.2,0]);near(lamp.v,2.01)
 const [,door]=solidsOf('box 0 1 0 .8 .5 2 oak\nbox .01 1.2 .7 .1 .05 .02 oak +s');near(door.u,.81);near(door.turn,PI/2)
 const {name,at,half}=hulls.find(h=>h.at?.[1]>.5),[own]=solidsOf('hull 0 0 .1 - - - oak ='+name)
 assert.deepEqual([own.w,own.h,own.l],half);near(own.y,at[1]);near(own.v,at[2]+.1)
}
// A strap that is draped over a trunk lies on it all along, bends with it and has its
// thin side out of the surface. A straight one would go through the chest.
{
 const body='hull 0 .19 0 .175 .21 .138 oak =blouse-80\n',cuts=hulls.find(h=>h.name==='blouse-80').cuts
 // How far a point is out of that trunk, in metres.
 const off=(u,y,v)=>{const p=[abs(u),y-.19,v],h=[.175,.21,.138];return Math.max(...[...cuts,[1,0,0,1],[0,0,1,1],[0,0,-1,1]].map(([a,b,c,k])=>{const n=[a/h[0],b/h[1],c/h[2]];return (n[0]*p[0]+n[1]*p[1]+n[2]*p[2]-k)/Math.hypot(...n)}))}
 // Both ends of a beam, and the sine of the angle between its thin side and a way out.
 const ends=q=>[-1,1].map(s=>[q.u+s*q.h*sin(q.tilt)*sin(q.turn),q.y+s*q.h*cos(q.tilt),q.v+s*q.h*sin(q.tilt)*cos(q.turn)])
 const lies=(text,least)=>{
   const pieces=solidsOf(body+text).slice(1);let far=0,gap=0,last=null
   for(const q of pieces){
     const [a,b]=ends(q).sort((p,q)=>q[1]-p[1])
     for(let i=0;i<=20;i++)far=Math.max(far,abs(off(...a.map((v,j)=>v+i/20*(b[j]-v)))-.004))
     if(last)gap=Math.max(gap,Math.hypot(...a.map((v,j)=>v-last[j])));last=b
     const x=[cos(q.turn),0,-sin(q.turn)],z=[cos(q.tilt)*sin(q.turn),-sin(q.tilt),cos(q.tilt)*cos(q.turn)],thin=q.w<q.l?x:z,m=[q.u,q.y,q.v]
     const out=thin.reduce((n,v,j)=>n+v*(off(...m.map((w,k)=>w+(k===j?1e-4:0)))-off(...m))/1e-4,0)
     assert(abs(out)>least,'a strap stands on its edge: '+out)
   }
   return {n:pieces.length,far,gap}
 }
 const over=lies('beam -.055 .383 .004 -.055 .22 .004 .0025 oak +f drape d.009',.97),across=lies('beam -.055 .222 .004 .15 -.01 .004 .0025 oak +f drape d.009',.85)
 for(const s of [over,across])assert(s.n>1&&s.n<9&&s.far<.0025&&s.gap<.006,'a strap hangs in the air: '+JSON.stringify(s))
 assert(lies('beam -.055 .383 .004 .12 .02 .004 .0025 oak +f d.009',0).far>.01)
 assert.throws(()=>solidsOf('beam 0 0 0 1 1 1 .01 oak drape'))
}
for(const wrong of ['strut 0 0 0 1 1 1 oak','box 0 0 oak 1 1 1 oak','cube 0 0 0 1 1 1 oak','box 0 0 0 1 1 1 oka','box 0 0 0 1 1 oak','box 0 0 0 1 1 1 oak ?3','sign 0 0 0 1 1 1 NOWHERE','box 0 0 0 1 1 1 oak &','box 0 0 0 1 1 1 oak *2:x','box 0 0 0 1 1 1 oak +q','arm 0 0 0 1 1 1 oak','hull 0 0 0 - - - oak =nothing'])assert.throws(()=>solidsOf(wrong),Error,wrong)
// Saved scenes know the bodies of things by their numbers. Those of vehicles are in vehicles-more.mjs.
assert.deepEqual(hulls.filter(h=>h.id>=128&&h.id<160||h.id>=200&&h.id<243).map(h=>h.id+' '+h.name),['128 voussoir','129 garment','150 open','151 open-high','152 open-blouse','153 open-high-blouse','154 hips-80','155 hips-90','156 hips-100',
 // What a broken thing falls into, dist/loosen.js.
 '200 shard-dagger','201 shard-dagger-bent','202 shard-blade','203 shard-blade-bent','204 shard-thorn','205 shard-corner','206 shard-dagger-blunt','207 shard-kite','208 shard-corner-cut','209 shard-kite-long','210 shard-block','211 shard-trapezoid','212 shard-kite-low','213 shard-kite-wide','214 shard-hatchet','215 shard-ramp','216 shard-ramp-steep','217 shard-trapezoid-short','218 shard-five','219 shard-six','220 shard-five-long','221 shard-five-low','222 shard-house','223 shard-five-block','224 snap-short','225 snap','226 snap-long','228 lump-square','229 lump-wedge','230 lump-roof','231 lump-keel','232 lump-tooth','233 lump-slab','236 clod-round','237 clod-long','238 clod-flat','240 dent-corner','241 dent-edge','242 dent-sat'])
// Every row of both tables can be read, and stands on the ground.
let rows=0,solids=0
for(const [name,row] of [...Object.entries(kinds),...landmarks.filter(q=>q.parts).flatMap(q=>[q,...q.also??[]].map(part=>[q.name,part]))]){
 const {A}=make(row.parts);rows++;solids+=A.length
 for(const q of A){
   const e=extents(q);assert([...e].every(Number.isFinite),name)
   assert(q[1]-e[1]>-.6,name+' has a part that is deep in the ground: '+(q[1]-e[1]))
 }
 // A mapped height scales the whole thing, so a row has to say its own.
 const top=Math.max(...A.map(q=>{const e=extents(q);return q[1]+abs(q[15]||1)*e[1]+abs(q[14])*e[2]}))
 if(row.high)assert(abs(top-row.high)<.06*row.high+.02,name+' is '+top+' m high, not '+row.high)
}
console.log('parts: %d rows with %d solids can be read, options do what they say',rows,solids)
