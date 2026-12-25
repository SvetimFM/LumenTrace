// What the map says of a building must stand in the city that is built of it.
// The raw record is compared with nothing but the finished solids: how high
// they reach, what colour and substance they carry, how high a storey is and
// which way the roof falls. Where a laser measured the plan, the height and the
// roof of a house, these are the business of tests/lidar.mjs. The camera walks and flies until every house has
// been looked at from some distance.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {street,attach,buildCity,detailView} from '../dist/streets.js'
import {survey,lotKey,landmarksOf} from '../dist/fabric.js'
import {unpack,known} from '../dist/facts.js'
import {readWall,extents} from '../dist/solids.js'
import {inside} from '../dist/mapdata.js'
import {substances} from '../dist/substance.js'
import {covers} from '../dist/famous.js'
const {abs,hypot,max,min,round,PI,atan2}=Math

// The least share of each that must be there. 19 of 20 is what was asked for,
// and what has been reached may not be lost again. Where a floor or a wall is
// missing the map contradicts itself: 13 floors in a house of 5.7 m.
// Five roofs in Venice, of about 490, are not as mapped: fewer count since famous buildings have their own form.
const least={parts:1,height:.999,eaves:.99,floors:.97,material:.99,colour:.995,roof:.985,ridge:.9,roofMaterial:.995,roofColour:.995,empty:1},facts=Object.keys(least)
// How the planes of a roof lie: how many ways its slopes face, or a round body.
// Two gables that cross face four ways, and close their ends with walls. The
// mast of a tower is mapped as a pyramid of 90 m on a foot of two.
const shapes={flat:q=>!q.ways.length&&!q.body,skillion:q=>q.ways.length>=1,gabled:q=>q.ways.length===2||q.ways.length>2&&q.ends,hipped:q=>q.ways.length>=3&&!q.ends,pyramidal:q=>q.ways.length>=3||q.body,
 dome:q=>q.body||q.ways.length>4,onion:q=>q.body,cone:q=>q.body||q.ways.length>2,round:q=>q.ways.length>=2,mansard:q=>q.ways.length>=2,gambrel:q=>q.ways.length>=2,sawtooth:q=>q.ways.length>=1}
// The map writes sRGB, a solid the square root of the light it sends back in 8
// bits. The whitest wall returns four fifths. A colour of up to half its purity
// is kept as it is, a purer one keeps its brightest channel and its hue. What
// nobody paints lies between the mapped colour and the measured one, if these
// are alike: slate, not white bricks.
const linear=v=>.8*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),bits=[16,8,0]
const natural=/^(brick-(red|brown|stock)|concrete-(cast|block|tile)|limestone|sandstone|brownstone|granite-|marble-|travertine|slate-|zinc|lead|aluminium|stainless-steel|corten|copper-patina|pantile|plain-tile|bitumen|roof-gravel|thatch)/
function painted(words,c,id){
 const want=bits.map(k=>linear((c>>k&255)/255)),most=max(...want),pure=most?1-min(...want)/most:0
 const own=substances[id].rgb,far=natural.test(substances[id].name)?hypot(...want.map((v,i)=>Math.sqrt(v)-Math.sqrt(own[i]))):1
 if(far<.5)return [...words].some(w=>w>=1&&bits.every((k,i)=>{
   const got=w-1>>k&255,[low,high]=[want[i],own[i]].map(v=>255*Math.sqrt(v)).sort((a,b)=>a-b)
   // Two fifths of the way to the map at least, and all of it far away.
   return got>=low-1.01&&got<=high+1.01&&abs(got-255*Math.sqrt(own[i]))>=.4*(high-low)-1.01
 })&&(far>.25||bits.every((k,i)=>abs((w-1>>k&255)-255*(.4*Math.sqrt(want[i])+.6*Math.sqrt(own[i])))<=1.01)))
 return [...words].some(w=>w>=1&&bits.every((k,i)=>{
   const got=w-1>>k&255,own=255*Math.sqrt(want[i])
   // Black is drawn as the darkest paint there is.
   return max(...want)<.002?got<=10:pure<=.5||want[i]===most?abs(got-max(own,9))<=1.01:got>=own-1&&got<=255*Math.sqrt(want[i]+.4*(most-want[i]))+1
 }))
}
const normal=(a,i)=>{
 const u=[a[i+4]-a[i],a[i+5]-a[i+1],a[i+6]-a[i+2]],v=[a[i+8]-a[i],a[i+12]-a[i+1],a[i+13]-a[i+2]]
 const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=hypot(...n)||1
 return n.map(k=>k/l)
}
// What the solids of one house show.
function look(a,list){
 const q={top:0,walls:0,rises:new Set(),colours:new Set(),stuffs:new Set(),covers:new Set(),tints:new Set(),ways:[],lit:0,body:false,ends:false,fine:false}
 const way=(x,z,y)=>{if(y>.9995||y<.004)return;const b=atan2(x,z);if(!q.ways.some(o=>abs(((b-o)/PI/2-round((b-o)/PI/2))*2*PI)<.35))q.ways.push(b)}
 for(const k of list){
   // The tree of the scene comes before its solids.
   const i=a[1]+k*16,t=a[i+3],y=a[i+1]
   if(t===21){
     const n=normal(a,i);q.top=max(q.top,y,a[i+5],a[i+12]);way(n[0],n[2],abs(n[1]))
     if(abs(n[1])>.004){q.fine||=abs(n[1])<.9995;q.covers.add(a[i+10]-200);q.tints.add(a[i+9])}else{q.ends=true;q.stuffs.add(a[i+10]-200);q.colours.add(a[i+9])}
     continue
   }
   const [w,h,l]=extents(a,i),s=t===7?a[i+14]:0,c=t===7?a[i+15]||1:1,up=h*abs(c)+l*abs(s)
   q.top=max(q.top,y+up)
   if(t===1){const word=readWall(a[i+15]);q.lit=max(q.lit,a[i+10]>>6);q.walls=max(q.walls,y+h);q.rises.add(word.rise);q.stuffs.add(word.substance);q.colours.add(a[i+14]);continue}
   if(s)way(-s*a[i+8],-s*a[i+7],abs(c))
   if(t===9||t===22&&a[i+11]>0)q.body=true
   q.covers.add(a[i+10]-200);q.tints.add(a[i+9]);q.stuffs.add(a[i+10]-200);q.colours.add(a[i+9])
 }
 return q
}
const sum=Object.fromEntries(facts.map(k=>[k,[0,0]])),missing=[]
for(const key of ['tokyo','seattle','nyc','paris','london','venice']){
 const text=read('dist/locations/'+key+'.json','utf8'),raw=unpack(JSON.parse(text)),g=attach(key,JSON.parse(text)),s=street(key,key,'2026-06-14',14),map=survey(g)
 // What the map lets float a step above its own podium stands on it.
 for(const q of map.lots)if(q.f.of&&q.base>1&&q.plan.area>=100&&!q.f.open){
   const under=map.lots.filter(o=>o!==q&&o.f.of===q.f.of&&o.base<q.base-.05&&inside(q.X,q.Z,o.p)).map(o=>o.h),top=max(0,...under)
   assert(!(top<q.base-.05&&top>q.base-1.45),`${key}: ${q.f.name} hangs ${(q.base-top).toFixed(1)} m over what is below it`)
 }
 // Where a row of dist/landmarks.js draws the steps of a wheel as round bars, one
 // of these must run through the place of every step.
 const rows=landmarksOf(g,s.seed,map).filter(m=>m.redrawn.length),redrawn=new Map(rows.flatMap(m=>m.redrawn.map(q=>[q.i,m.seed])))
 const passes=(a,k,q)=>{
   const i=a[1]+16*k,L=a[i+5],d=[a[i+8]*a[i+15],-a[i+14],a[i+7]*a[i+15]],p=[q.X-a[i],(q.h+q.base)/2-a[i+1],q.Z-a[i+2]],t=max(-L,min(L,p[0]*d[0]+p[1]*d[1]+p[2]*d[2]))
   return a[i+3]===22&&hypot(p[0]-t*d[0],p[1]-t*d[1],p[2]-t*d[2])<a[i+4]+3.4
 }
 const own=raw.buildings.map(([h,ring,base=0,,,f])=>({h:f.about?0:h,base,ring,f:{...raw.wholes[f.of-1],...f}})),reached=own.map(()=>new Set())
 const flown=new Map((raw.laser?.houses??[]).filter(h=>typeof h[2]!=='string'||h[3]!==undefined).map(h=>[h[0],h]))
 // What the laser says of a part's height only counts as mapped where both agree.
 const high=(q,i)=>{const h=flown.get(i);return !h||h.length===4&&h[3][0]===q.h}
 const keys=own.map((q,i)=>{const h=flown.get(i);if(!h?.[3]?.[6])assert.deepEqual(map.lots[i].p,q.ring);return lotKey(s.seed,map.lots[i])})
 const at=[[0,s.target[1],0],[0,150,0]]
 for(const x of [-300,0,300])for(const z of [-300,0,300])at.push([x,70,z])
 // Walls end where the roof begins, if there are walls below it.
 const under=q=>q.h>0&&q.f.roofHeight>0&&q.f.roof&&q.f.roof!=='flat'&&!q.f.open&&q.h-q.f.roofHeight-q.base>.5
 // Unless the map gives a direction the ridge of a gable follows the longer
 // side of its plan. Only between the two neighbours in a terrace it does not.
 const longer=(q,{w,l})=>q.f.roof==='gabled'&&q.f.direction==null&&q.f.across==null&&q.ring.length===8&&max(w,l)>1.3*min(w,l)
 // A spire or a slab of glass is all roof. It has no wall that a colour could show on.
 const walled=map.lots.map(q=>q.eave-q.base>.3)
 // The floors that a map counts are those of the highest part that a laser saw.
 // Now and then so many do not fit into what it measured, or would be halls.
 const storey=({eave,base,f})=>(eave-(f.minFloor?0:base))/f.floors,odd=own.filter((q,i)=>flown.has(i)&&q.f.floors&&known(map.lots[i].f,'floors')==='mapped'&&!(storey(map.lots[i])>=2.2&&storey(map.lots[i])<=7.9))
 assert(odd.length<.1*own.filter(q=>q.f.floors).length,`${key}: ${odd.length} houses have other floors than their height says`)
 // A file of dist/landmarks/ draws what the map says of a famous building. How true it
 // is to the building itself is the business of tests/landmark-sizes.mjs.
 const filed=map.lots.map(q=>!!covers(g,q))
 const told=(q,i,k)=>!filed[i]&&(k==='parts'||!(flown.has(i)&&(k==='height'?!high(q,i):k==='floors'?known(map.lots[i].f,k)!=='mapped'||odd.includes(q):['eaves','roof','ridge'].includes(k)))&&(!redrawn.has(i)||k==='material'||k==='colour')&&(k!=='colour'||walled[i]||q.f.roofColour==null)&&(k==='height'?q.h>0:k==='eaves'?under(q)&&!map.lots[i].round:k==='ridge'?longer(q,map.lots[i].plan):q.f[k]!=null)&&!q.f.near?.includes(k)),open=()=>own.findIndex((q,i)=>!near.has(i)&&facts.some(k=>told(q,i,k)&&!reached[i].has(k)))
 const near=new Set()
 const visit=(x,y,z)=>{
   const view={...s,target:[x,y,z]},{static:a,instances}=buildCity(view,detailView(view)),mine=new Map([...keys,...redrawn.values()].map(k=>[k,[]]))
   for(let k=0;k<instances.length;k++)mine.get(instances[k])?.push(k)
   own.forEach(({h,base,ring,f},i)=>{
     const list=redrawn.has(i)?mine.get(redrawn.get(i)).filter(k=>passes(a,k,map.lots[i])):mine.get(keys[i]);if(!list.length)return
     const q=look(a,list),got=reached[i]
     got.add('parts')
     if(abs(q.top-h)<=.3)got.add('height')
     if(abs(q.walls-(h-f.roofHeight))<=.3)got.add('eaves')
     if([...q.rises].some(r=>r&&abs((q.walls-(f.minFloor?0:base))/r-f.floors)<.5))got.add('floors')
     if(q.stuffs.has(f.material))got.add('material')
     // Nobody has left the light on in a house in disuse.
     if(q.walls&&!q.lit)got.add('empty')
     if(f.colour!=null&&painted(q.colours,f.colour,map.lots[i].f.material))got.add('colour')
     const {plan}=map.lots[i],down=plan.w>plan.l?plan.a:plan.a+PI/2
     if(q.fine&&q.ways.length===2&&q.ways.every(b=>abs(Math.sin(b-down))<.2))got.add('ridge')
     if(q.covers.has(f.roofMaterial))got.add('roofMaterial')
     if(f.roofColour!=null&&painted(q.tints,f.roofColour,map.lots[i].f.roofMaterial))got.add('roofColour')
     // From afar a roof is a few slabs. What counts is the one of facets.
     if((shapes[f.roof]??(()=>true))(q)&&(q.fine||f.roof==='flat'||q.body&&(f.roof!=='pyramidal'||ring.length>=16)))got.add('roof')
   })
 }
 for(const q of at)visit(...q)
 // Whatever has not shown all of itself is looked at from beside its roof, first
 // whole groups of houses, then the rest one by one.
 for(const wide of [25,0]){
   near.clear()
   for(let i;(i=open())>=0;near.add(i)){
     const {X,Z,reach,h}=map.lots[i]
     visit(X+reach+6,max(6,h+4),Z)
     own.forEach((q,j)=>{if(hypot(map.lots[j].X-X,map.lots[j].Z-Z)<wide&&abs(map.lots[j].h-h)<12)near.add(j)})
   }
 }
 const line=[]
 for(const k of facts){
   const has=own.map((q,i)=>i).filter(i=>told(own[i],i,k)),got=has.filter(i=>reached[i].has(k))
   sum[k][0]+=got.length;sum[k][1]+=has.length;line.push(k+' '+got.length+'/'+has.length)
   for(const i of has)if(!reached[i].has(k)&&reached[i].has('parts')||k==='parts'&&!reached[i].has(k))missing.push([key,k,i,own[i].f[k]??own[i].h,own[i].f.name??''])
 }
 console.log(key.padEnd(8),line.join(', '))
}
const share=Object.fromEntries(facts.map(k=>[k,+(sum[k][0]/sum[k][1]).toFixed(4)]))
console.log('mapped facts in the built city:',JSON.stringify(share))
if(process.env.MISSING)for(const k of facts)console.log(k,JSON.stringify(missing.filter(q=>q[1]===k).slice(0,+process.env.MISSING).map(q=>[q[0],...q.slice(2)])))
for(const k of facts)assert(share[k]>=least[k],`${k}: only ${share[k]} of what is mapped is built`)
