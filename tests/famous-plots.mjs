// What the map and the land do where a famous building stands: a house of the map goes as a
// whole, the plot is level at the height of the ground before its front, a height model
// that carries its roof loses it, and what is cut into a rock looks out on a level court.
//   node tests/famous-plots.mjs
import assert from 'node:assert/strict'
import {famous} from '../dist/landmark-index.js'
import {baseAt,covers,famousIn,openSight,plots,raiseFamous,sown} from '../dist/famous.js'
import {bareEarth} from '../dist/slopes.js'
import {tilesOf,box} from './tiles-fixture.mjs'
import {extract} from '../dist/live-map.js'
import {district} from '../dist/district.js'
import {support} from '../dist/solid-outline.js'
import {n,half as middle,step} from '../dist/ground.js'
import {landAt} from '../dist/earth-ground.js'
import {invented} from '../dist/relief.js'
const {abs,hypot,exp,floor}=Math,RAD=Math.PI/180
const at=id=>{const q=famous.find(q=>q.id===id);return {lat:q.at[0],lon:q.at[1]}},turned=(id,ring)=>{const a=famous.find(q=>q.id===id).to*RAD,c=Math.cos(a),s=Math.sin(a);return ring.flatMap(([u,v])=>[u*c+v*s,v*c-u*s])}
const rect=(u,v,w,l=w)=>[[u-w,v-l],[u+w,v-l],[u+w,v+l],[u-w,v+l]],lot=(p,f,base=0)=>({X:p.reduce((a,x,i)=>i%2?a:a+x,0)*2/p.length,Z:p.reduce((a,x,i)=>i%2?a+x:a,0)*2/p.length,p,f,base})
{
 // An arch in Paris, and houses of a map around it.
 const id='arc-de-triomphe',{foot:{w,l}}=famous.find(q=>q.id===id),of=(ring,f,base=0)=>[9,turned(id,ring),base,0,0,f]
 const body=rect(0,0,w/2,l/2),wing=rect(w/2+14,0,6),other=rect(w/2+40,0,6),g={...at(id),buildings:[of(body,{of:7}),of(wing,{of:7}),of(other,{of:8})]}
 const taken=(ring,f,base)=>covers(g,lot(turned(id,ring),f,base))?.id
 assert.equal(taken(body,{of:7}),id);assert.equal(taken(wing,{of:7}),id,'the wing of a house that is gone still stands')
 assert.equal(taken(other,{of:8}),undefined,'a house further on is gone as well');assert.equal(taken(wing,{}),undefined)
 // Most of its plan lies in the foot, most of its corners do not: they are a porch with many steps.
 const steps=Array.from({length:12},(_,i)=>[w/2+3+4*(i%2),-l/2+l*i/11]),porch=[[-w/2,-l/2],[w/2,-l/2],...steps,[w/2,l/2],[-w/2,l/2]]
 assert(porch.filter(([u])=>abs(u)<=w/2).length<.3*porch.length);assert.equal(taken(porch,{}),id,'the size of a plan does not count')
 // A gable that hangs in the air beside it has nothing left to hang on.
 const gable=rect(0,l/2+6,3,2);assert.equal(taken(gable,{},14),id,'a piece of the old house hangs in the air');assert.equal(taken(gable,{},0),undefined)
}
{
 // Where a building stands: on the ground before its front, whatever a model says of its middle.
 const q={x:0,z:0,to:0,foot:{w:50,l:40}},roof=(x,z)=>.02*x+(abs(x)<21&&abs(z)<19?30:0)
 assert(abs(baseAt(q,roof).base)<.6,'it stands on its own roof: '+baseAt(q,roof).base)
 assert(abs(baseAt(q,(x,z)=>-.2*z).base+4.4)<.1,'its door is not at the height of the ground before it')
 const cliff=(x,z)=>z>45?0:z<0?40:40*(1-z/45),deep={...q,deep:true}
 // On a mountain its file counts from the ground at its middle, and nobody pours a base for it.
 assert.deepEqual(baseAt(deep,(x,z)=>90-1.5*hypot(x,z)),{base:90,low:0},'it does not stand on its mountain')
assert.deepEqual(baseAt({...deep,stand:[0,50]},cliff),{base:0,low:0},'a temple in a rock hangs above the ground before it')
 const falls=baseAt({...q,foot:{p:[[-25,20],[25,20],[25,-20],[-25,-20]]}},(x,z)=>.2*z);assert(falls.low>4&&falls.low<20,'nothing holds it up behind: '+falls.low)
}
{
 // A level court before what is cut into a rock, and no plot in the rock itself.
 const row={id:'no-such-temple',at:[22.3,31.6],to:90,high:30,foot:{w:50,l:40},deep:true},g=()=>({lat:22.3,lon:31.6})
 famous.push(row);assert.equal(plots(g()).length,0)
 Object.assign(row,{stand:[0,50],court:[[-40,0],[40,0],[40,70],[-40,70]]})
 const [plot]=plots(g());assert(plot?.court&&hypot(plot.p[0],plot.p[1]-40)<1e-6&&hypot(plot.front[0][0]-50,plot.front[0][1])<1e-6,'the court lies elsewhere: '+JSON.stringify(plot))
 famous.pop()
}
// A plain that rises a little to the east, with a bump of 30 m where the model has a roof.
async function town(id,bump){
 const home=at(id),up=(x,z)=>.03*x+bump*exp(-(x*x+z*z)/900),relief=invented('plain',7)
 relief.local=Float32Array.from({length:n*n},(_,i)=>up((i%n-middle)*step,(floor(i/n)-middle)*step))
 const map={building:[-1,1].flatMap(i=>[-1,1].map(j=>[{render_height:9},'area',box(i*150,j*150,12)])),transportation:[-120,120].map(x=>[{class:'minor'},'line',[x,-300,x,300]]),landuse:[[{class:'residential'},'area',box(0,0,300)]]}
 return district({kind:'map',...home,relief:true},(a,b,_,from)=>extract(a,b,tilesOf([home.lat,home.lon],map),from),async()=>relief)
}
{
 const id='brandenburg-gate',g=await town(id,30),c=at(id);assert(!bareEarth(c.lat,c.lon))
 assert(g.ground?.y,'there is no land');assert(abs(landAt(g,0,0)-landAt(g,...plots(g).find(q=>q.id===id).front[1]))<.4,'its plot is not level')
 assert(landAt(g,0,0)<3,`it stands on its own roof, ${landAt(g,0,0).toFixed(1)} m up`)
 // Where laser flights have shown the soil, a hill is a hill.
 const hill=await town('washington-monument',30),h=at('washington-monument');assert(bareEarth(h.lat,h.lon))
 assert(landAt(hill,0,0)>5,`the hill under it is gone: ${landAt(hill,0,0).toFixed(1)} m`)
}
{
 // The land knows the gorge before a temple only as a slope, and ways of the map climb over it:
 // the court is level all the same.
 const row={id:'no-such-temple',at:[22.3,31.6],to:0,high:30,foot:{w:50,l:20},deep:true,stand:[0,60],court:[[-30,2],[30,2],[30,74],[-30,74]]};famous.push(row)
 const up=(x,z)=>-20*Math.max(0,Math.min(1,z/60)),relief=invented('plain',7);relief.local=Float32Array.from({length:n*n},(_,i)=>up((i%n-middle)*step,(floor(i/n)-middle)*step))
 const map={transportation:[...[14,30,46].map(z=>[{class:'minor'},'line',[-200,z,200,z]]),[{class:'path'},'line',[0,160,0,4]],[{class:'minor'},'line',[-200,150,200,150]]]}
 const g=await district({kind:'map',lat:22.3,lon:31.6,relief:true},(a,b,_,from)=>extract(a,b,tilesOf([22.3,31.6],map),from),async()=>relief);famous.pop()
 const all=[-22,-10,0,10,22].flatMap(x=>[10,25,30,45,66].map(z=>landAt(g,x,z))),low=Math.min(...all),high=Math.max(...all)
 assert(high-low<.5,`the court rises by ${(high-low).toFixed(1)} m`);assert(low<-15,'the court lies on the slope: '+low.toFixed(1))
}
{
 // Whoever stands before one gets all of it, also where the city has used up its room.
 const id=famous.find(q=>q.foot.p&&!q.deep&&!q.afloat).id,g=at(id),mark=famousIn(g).find(q=>q.id===id),a=mark.to*RAD,view={x:150*Math.sin(a),z:150*Math.cos(a),altitude:0,pixels:900}
 const own=(room,most)=>{const A=[];raiseFamous(A,g,view,null,null,room,[],most);return A.filter(p=>p.instance===mark.seed)}
 const full=own(20000,20000).length,little=own(300,20000).length;assert(full>1000&&little===full,`${little} of its ${full} solids`)
 // Masonry below a foot of any outline, where the land falls away.
 const lowest=land=>{const A=[];raiseFamous(A,g,view,null,land,20000,[],20000);return Math.min(...A.filter(p=>p.instance===mark.seed).map(p=>p[3]===21?Math.min(p[1],p[5],p[12]):p[1]-support(p,[0,-1,0])))}
 const v=Math.min(...mark.foot.p.map(q=>q[1])),front=Math.max(...mark.foot.p.map(q=>q[1])),level=lowest(()=>0),falls=lowest((x,z)=>.3*(x*Math.sin(a)+z*Math.cos(a)))
 assert(falls<Math.min(level+.3*front,.3*v+.6),`its foot ends at ${falls.toFixed(1)} m, on level land at ${level.toFixed(1)} m, and the ground behind it lies at ${(.3*v).toFixed(1)} m`)
}
{
 // Nobody knows where the trees of a wood seen by satellites are, so none stands in the view.
 assert(sown([0,0,9,.5,1]));assert(sown([0,0,9,.5,1,1,0,'park']));assert(!sown([0,0,9,.5,1,1,0,'mapped'])&&!sown([0,0,9,.5,1,1,0,'air'])&&!sown([0,0,9,.5,1,1,0,'row']))
 const g=at('eiffel-tower');assert(openSight(g,0,0))
}
console.log('famous-plots: a house goes as a whole, plots are level before the front, no roof in the land, a court before a rock')
