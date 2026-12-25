// A shop stands where the map has it, in the wall of its own house, and the
// letters over its door spell its mapped name.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street,buildCity} from '../dist/streets.js'
import {survey,roofAt} from '../dist/fabric.js'
import {inside} from '../dist/mapdata.js'
import {inPassage} from '../dist/passages.js'
import {readWall} from '../dist/solids.js'
import {settleShops,signText} from '../dist/shops.js'
import {inscription,signLabel,sculpture,textLabel,TEXT_FORM} from '../dist/lettering.js'
import {tradeProgram} from '../dist/rooms.js'
import {kindOf} from '../dist/interiors.js'
import {signs} from '../dist/parts.js'
import {styles} from '../dist/cultures.js'
import {engine} from '../dist/world.js'
import {yard,yardFrame} from './finish-fixture.mjs'
const {hypot,abs,cos,sin}=Math
const letters=226 // steel-painted
let hidden=0,hours=0,words6=0,spelled=0,fronts=0,entered=0,lit=0,plates=0,settled=0,mapped=0,upstairs=0
for(const key of ['tokyo','nyc','seattle','paris','london','venice']){
 const raw=JSON.parse(readFileSync('dist/locations/'+key+'.json')),names=raw.shops.map(q=>q[3])
 const g=attach(key,JSON.parse(readFileSync('dist/locations/'+key+'.json'))),s=street(key,key)
 buildCity(s)
 const map=survey(g),shops=settleShops.kept(g,s.seed),{list}=shops
 assert.equal(list.length,raw.shops.length)
 // When it opens is told in the words of the map, for every shop whose map says so.
 assert.deepEqual(list.map(q=>q.facts.hours),raw.shops.map(q=>q[4]?.hours))
 hours+=list.filter(q=>/\d/.test(q.facts.hours??'')).length
 mapped+=list.length
 // Side by side, never one in the other, and on a wall that looks outdoors.
 const walls=Map.groupBy(list.filter(q=>q.wall&&q.over!=='plate'&&q.over!=='floor'),q=>q.wall)
 for(const [e,own] of walls){
   own.sort((a,b)=>a.m-b.m)
   for(const [i,q] of own.entries()){
     assert(q.m-q.w>-.01&&q.m+q.w<e.l+.01,q.name+' is wider than its wall')
     if(i)assert(own[i-1].m+own[i-1].w<=q.m-q.w+.01,own[i-1].name+' and '+q.name+' share a window')
   }
 }
 // Its wall is one of the house that the map has around it, whatever step of that a
 // laser found there, or one of the same building where the map has it in parts.
 const over=(x,z)=>map.lots.filter(o=>o.base<2.2&&!o.f.open&&hypot(o.X-x,o.Z-z)<=o.reach&&inside(x,z,o.p)&&!inPassage(o,x,z))
 const building=o=>[o,o.house&&'house '+o.house.i,o.f.of&&'whole '+o.f.of].filter(Boolean)
 for(const q of list)if(q.wall){
   settled++
   const homes=over(q.x,q.z).flatMap(building)
   assert(!homes.length||building(q.lot).some(o=>homes.includes(o)),q.name+' moved to another house')
   if(!q.facts.whole)assert(hypot(q.X-q.x,q.Z-q.z)<17,q.name+' is far from its place')
 }
 // Whoever comes along sees every front, gate and door: no house stands before it.
 for(const q of [...list.filter(q=>q.wall),...shops.gates,...shops.doors]){
   const o=over(q.X+.35*q.nx,q.Z+.35*q.nz)[0]
   assert(!o,`${key}: ${q.name||'a door'} at ${q.X.toFixed(1)} ${q.Z.toFixed(1)} hides behind ${o?.f.name??'house '+o?.i}`);hidden++
 }
 // A laser that finds steps in a house takes the walls from none of its shops.
 if(raw.laser){
   const {laser,...drawn}=JSON.parse(readFileSync('dist/locations/'+key+'.json')),as=attach(key+' as drawn',drawn),w=street(key+' as drawn',key+' as drawn')
   buildCity(w)
   const [now,then]=[list,settleShops.kept(as,w.seed).list].map(l=>l.filter(q=>q.wall).length)
   assert(now>.98*then,`${key}: ${now} shops have a wall, on the map alone ${then}`)
 }
 // Look at what stands near five of them.
 const good=list.filter(q=>q.wall&&q.text&&q.open>6&&q.over==='fascia'&&abs(q.X)<300&&abs(q.Z)<300)
 for(const share of [0,.25,.5,.75,.999]){
   const q=good[Math.floor(share*good.length)]
   if(!q)continue
   const at={...s,target:[q.X+q.nx*6,1.6,q.Z+q.nz*6],yaw:Math.atan2(-q.nx,-q.nz)},city=buildCity(at),a=city.static,own=new Map(),rooms=new Map((city.rooms??[]).filter(r=>r.open).map(r=>[r.seed,r]))
   for(let k=a[1],n=0;k+16<=a.length;k+=16,n++){const v=city.instances[n],l=own.get(v);if(l)l.push(k);else own.set(v,[k])}
   for(const o of list){
     if(!o.wall||hypot(o.X-at.target[0],o.Z-at.target[2])>26)continue
     const solids=(own.get(o.seed)??[]).map(k=>a.subarray(k,k+16))
     if(!solids.length)continue
     const written=solids.filter(q=>q[3]===7&&q[10]===letters),front=solids.find(q=>q[3]===1)
     if(o.over==='fascia'||o.over==='canopy'){
       // Near by there is a room behind real panes, farther away a picture of one.
       const room=rooms.get(o.seed)
       if(room){
         assert(!front&&solids.length>12,o.name+' has a picture of a room in front of its room')
         assert.equal(room.kind,kindOf(o,shops.country),o.name+' is another kind of place inside');fronts++;entered++
       }else{
       assert(front&&front[11]===5&&readWall(front[15]).substance>0&&styles[readWall(front[15]).style]==='storefront',o.name+' has no window')
       assert.equal(front[10]%64,tradeProgram(o.kind).id,o.name+' sells something else')
       fronts++}
     }else if(o.over==='floor')upstairs++;else plates++
     lit+=solids.some(q=>q[3]===8||q[3]===6)
     if(!written.length)continue
     // Stroke by stroke: once over the door and perhaps once more on a board.
     const {parts}=inscription(o.text),times=written.length/parts.length
     assert(Number.isInteger(times)&&times<=2,`${o.name}: ${written.length} strokes for ${parts.length}`)
     // The board hangs above the front, and the tree has its own order.
     written.sort((a,b)=>a[1]-b[1])
     const right=[-o.nz,o.nx],line=written.slice(0,parts.length).map(q=>(q[0]-o.X)*right[0]+(q[2]-o.Z)*right[1])
     const want=parts.map(p=>p[0]),scale=(Math.max(...line)-Math.min(...line))/(Math.max(...want)-Math.min(...want))
     const sorted=v=>[...v].sort((a,b)=>a-b),left=sorted(line)[0],from=sorted(want)[0]
     sorted(want).forEach((v,i)=>assert(abs(left+(v-from)*scale-sorted(line)[i])<.02,o.name+' is written backwards or is another word'))
     spelled++
   }
 }
 // The letters are the map's: every word of a sign is a word of the name.
 const words=t=>signLabel(t,99).split(' ')
 for(const [i,q] of list.entries())if(q.text){
   const said=new Set([...words(names[i]??''),...words(q.en??'')]),own=words(q.text)
   assert(own.every((w,i)=>said.has(w)||i===own.length-1&&[...said].some(v=>v.startsWith(w))),q.text+' is not what the map says: '+names[i])
 }
 // A lit word is the trade of the place. Who sells houses has none.
 const trade={cafe:'CAFE',cinema:'CINEMA',nightclub:'CLUB',hotel:'HOTEL',bar:key==='tokyo'?'酒場':'BAR',bank:null,estate_agent:null,hairdresser:null}
 for(const q of list)if(q.wall&&q.kind in trade&&!/sushi|寿司|鮨|jazz|photo|写真|diner|居酒屋/i.test(q.name+(q.facts.cuisine??''))){
   assert.equal(q.word===null?null:signs[q.word],trade[q.kind],q.name+' ('+q.kind+') lights up another word');words6++
 }
}
// The lit walls of two squares are assumed: they hang outside, over the shops,
// a good part of them says who is in the house, and the slider of the signs
// puts them out. Nobody else has them. In New York the measured houses on the
// square are lower than the drawn ones, and have room for ten less.
let boards=0,by=0
const large=new Set()
for(const [key,least] of [['nyc',45],['tokyo',20],['london',0],['paris',0]]){
 const g=attach(key,JSON.parse(readFileSync('dist/locations/'+key+'.json'))),s=street(key,key)
 buildCity(s)
 const map=survey(g),{screens,list}=settleShops.kept(g,s.seed),seeds=new Set(list.map(q=>q.seed)),words=new Map()
 if(!least){assert.equal(screens.length,0,key+' has no lit walls');continue}
 assert(screens.length>=least&&screens.length<200,key+' has '+screens.length+' screens')
 for(const q of screens){
   assert(roofAt(map,q.X+q.nx*.3,q.Z+q.nz*.3)<q.y-q.tall&&q.lot.h>12&&q.y-q.tall>5&&q.y+q.tall<q.lot.eave,key+': a screen hangs in a wall')
   assert(!seeds.has(q.seed));if(q.shop){assert.equal(q.shop.lot,q.lot);by++;continue}
   const said=words.get(q.lot)??[];words.set(q.lot,said)
   assert(!said.slice(-10).includes(q.word),`${key}: a house says ${signs[q.word]} again`);said.push(q.word);large.add(q.word)
   assert(key==='tokyo'||q.word>7,`${key}: a wall says ${signs[q.word]}`)
 }
 const q=screens.find(q=>q.shop&&q.pick<.4),at={...s,target:[q.X+q.nx*25,1.6,q.Z+q.nz*25],yaw:Math.atan2(-q.nx,-q.nz)}
 const of=signs=>{const c=buildCity({...at,signs}),own=new Set(screens.map(q=>q.seed));return {said:c.stats.fronts,solids:c.instances.filter(v=>own.has(v)).length,shown:c.instances.filter(v=>v===q.seed).length}}
 const on=of(1),off=of(0)
 assert(on.said.screens>3&&on.solids>=on.said.screens,key+' shows '+on.said.screens)
 assert.equal(on.shown,1+inscription(q.shop.text).parts.length,'a lit box with the name of '+q.shop.name)
 assert.equal(off.solids,0,'the slider puts them out');assert.equal(off.said.neon,0)
 boards+=on.said.screens
}
assert(by>20,by+' screens say who is in the house')
assert(words6>200,words6+' trades')
assert(hours>1500,hours+' shops with their opening hours')
assert(settled>.75*mapped,`${settled} of ${mapped} shops have a wall`)
assert(spelled>60&&fronts>120&&lit>20&&entered>20,[spelled,fronts,lit,plates,upstairs,entered].join())
// A lit sign can be read, from the street and from behind. An L and a B have
// their longest stroke on the left. The words of the large screens shine by
// themselves: a white wall of ten metres is all that a camera sees at night.
{
 const lens=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm'))),bitmap=readFileSync('dist/type.bin'),w=96,h=144
 for(const word of ['LUX','BAR','LUNA','LUMEN'])for(const yaw of [0,Math.PI]){
   const f=yardFrame(yard({lens:105}),[[0,1.6,6,6,.5,1,.05,cos(yaw),sin(yaw),.5,1,signs.indexOf(word),0,0,0,1]]),rows=new Map()
   lens.upload(f.geometry,f.dynamic,bitmap);lens.set(f.params)
   const film=lens.batch(w,h,0,h,0,1)
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const x=(i-w/2)/w,q=lens.pick(i,j,w,h)
     if(q[5]===6&&abs(q[2])<.4&&abs(q[3]-1.6)<.93&&film[3*(j*w+i)+1]>.5)(rows.get(j)??rows.set(j,[]).get(j)).push(x)
   }
   const first=Math.min(...rows.keys()),columns=new Map()
   for(let j=first;rows.has(j);j++)for(const x of rows.get(j))columns.set(x,(columns.get(x)??0)+1)
   const all=[...columns.keys()],[stroke]=[...columns].sort((a,b)=>b[1]-a[1])[0],middle=(Math.min(...all)+Math.max(...all))/2
   assert(all.length>5&&stroke<middle,`${word} is mirrored ${yaw?'from the street':'from behind'}`)
 }
 assert(large.size>9,large.size+' words')
 for(const word of large){
   const f=yardFrame(yard({lens:105}),[[0,1.6,6,6,.5,1,.05,-1,0,.5,1,word,0,0,0,1]]),light=[]
   lens.upload(f.geometry,f.dynamic,bitmap);lens.set(f.params)
   const film=lens.batch(w,h,0,h,0,1)
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){const q=lens.pick(i,j,w,h);if(q[5]===6)light.push(Math.max(film[3*(j*w+i)],film[3*(j*w+i)+1],film[3*(j*w+i)+2]))}
   const bright=light.filter(v=>v>.5).length/light.length
   assert(light.length>999&&bright>.05&&bright<.5,`${signs[word]} shines over ${(100*bright).toFixed(0)} % of its screen`)
 }
}
// Accents and signs are drawn or left out, never replaced by a question mark.
assert.equal(signLabel('Café Kléber & Fils'),'CAFE KLEBER & FILS')
assert.equal(signText('不二家レストラン','Fujiya Restaurant'),'Fujiya Restaurant')
assert.equal(signText('不二家レストラン'),'')
assert(inscription('a&b').parts.length>inscription('ab').parts.length)
// The text sculptures of old links are as they were.
assert.equal(textLabel('A&B'),'A?B')
assert.equal(sculpture({form:TEXT_FORM,text:'A&B'}).parts.length,sculpture({form:TEXT_FORM,text:'A?B'}).parts.length)
console.log(`shops: ${settled} of ${mapped} have their wall, ${hours} their opening hours, ${fronts} fronts (${entered} with a room to walk into), ${spelled} with their name spelled out, ${plates} plates, ${upstairs} upstairs, ${lit} lit, ${boards} screens`)
