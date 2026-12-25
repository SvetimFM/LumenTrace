// What the card and the agent say about a place. A line that says "mapped" must
// be in the raw record, a line that says anything else must not be there, and
// what a person reads must say which of the two it is.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'

// As in a browser, the questions go to a worker and come back copied.
globalThis.self={}
globalThis.Worker=class{
 postMessage(letter){
   const there=structuredClone(letter)
   queueMicrotask(()=>{
     globalThis.postMessage=(value,transfer=[])=>{const back=structuredClone(value,{transfer});queueMicrotask(()=>this.onmessage({data:back}))}
     self.onmessage({data:there})
   })
 }
}
globalThis.document={}
await import('../dist/district-worker.js')
const {street,attach,buildCity,detailView}=await import('../dist/streets.js'),{whatIs,placeOf}=await import('../dist/stream.js')
const {engine}=await import('../dist/world.js'),{sceneFrame}=await import('../dist/scene-frame.js'),{inside}=await import('../dist/mapdata.js')
const {survey,lotKey}=await import('../dist/fabric.js'),{unpack}=await import('../dist/facts.js'),{landmarks}=await import('../dist/landmarks.js'),{substances}=await import('../dist/substance.js')
const {famous}=await import('../dist/landmark-index.js'),{fileOf}=await import('../dist/famous.js')
const {treesOf}=await import('../dist/flora.js'),{treeKey}=await import('../dist/canopy.js')
const {basis,basisOf,whatStands,describeHouse}=await import('../dist/gazetteer.js'),{placeCard,wordsFor}=await import('../dist/place-card.js')

const lens=engine(new WebAssembly.Module(read('dist/lens.wasm'))),type=read('dist/type.bin'),w=640,h=400
const facts={Height:'height',Floors:'floors',Use:'use',Walls:'material','Wall colour':'colour',Roof:'roof','Roof cover':'roofMaterial','Roof colour':'roofColour',Built:'year'}
// What a line must read if the map has the fact.
const says={height:v=>Math.round(10*v)/10+' m',floors:String,use:v=>v.replace(/[_:;]+/g,' ').trim(),material:v=>substances[v].label,colour:v=>'#'+v.toString(16).padStart(6,'0'),
 roof:v=>v.replace(/[_:;]+/g,' '),roofMaterial:v=>substances[v].label,roofColour:v=>'#'+v.toString(16).padStart(6,'0'),year:String}
// The rows of the years that are for the building at a point, by registers or by descriptions.
const datedBy=(raw,x,z,word)=>{
 const at=raw.buildings.filter(b=>inside(x,z,b[1])).map(b=>b[5].of??b)
 return (raw.years?.rows??[]).filter(([i,,source=0])=>raw.years.sources[source][1]===word&&at.includes(raw.buildings[i][5].of??raw.buildings[i]))
}
const inRoom={rooms:0,fronts:0,fittings:0,published:0,doors:0}
const count={dated:0,mapped:0,measured:0,kept:0,other:0,published:0,names:0,unnamed:0,far:0,beyond:0,trees:0,things:0,shops:0,streets:0,nothing:0,crowns:0,young:0,taller:0},grades=new Set()
const seen=[]
for(const key of ['tokyo','seattle','nyc','paris','london','venice']){
 const text=read('dist/locations/'+key+'.json','utf8'),raw=unpack(JSON.parse(text)),g=attach(key,JSON.parse(text)),known=new Set(raw.shops.map(q=>q[3]))
 const start=street(key,key,'2026-06-14',14),above={...start,target:[start.target[0]-60,150,start.target[2]-60],pitch:-.55}
 for(const s of [start,above]){
   const city=buildCity(s,detailView(s)),f=sceneFrame(s,{city,aspect:w/h,instant:true})
   lens.upload(f.geometry,f.dynamic,type);lens.set(f.params)
   for(let y=7;y<h;y+=19)for(let x=7;x<w;x+=19){
     const hit=lens.pick(x,y,w,h);if(!hit)continue
     const place=await whatIs(s,hit)
     if(hit[0]===-2||hit.actor){assert.equal(place,null,'the sky and who walks past are not on the map');continue}
     if(!place){count.nothing++;continue}
     seen.push(place)
     for(const l of place.lines){
       assert(l.what&&l.value&&l.known,JSON.stringify(place));assert(basis.some(([word])=>l.known.startsWith(word)),l.known);grades.add(basisOf(l.known)[1])
     }
     const X=hit[2]-.25*hit[6],Z=hit[4]-.25*hit[8]
     if(place.kind==='building'){
       if(place.title==='Building in the distance'){
         const line=place.lines.find(q=>q.what==='Height'),rows=raw.far.rows??raw.far
         if(line.known==='mapped'){assert(JSON.stringify(rows).length>100);count.far++}
         // One that a laser saw is a row with what the map says at its end.
         else if(line.known.startsWith('measured')){assert(rows.some(r=>r[9]!==undefined&&Math.hypot(r[0]-X,r[1]-Z)<=Math.hypot(r[2],r[3])+1&&Math.abs(r[5]-parseFloat(line.value))<=.5),`${key}: no laser saw ${line.value} at ${X} ${Z}`);assert(line.known.endsWith(' in '+raw.laser.year)&&place.note.includes(raw.laser.source));count.beyond++}
         continue
       }
       // All parts that the map has at this height, and what their whole says.
       const here=raw.buildings.filter(b=>inside(X,Z,b[1])&&(b[2]||0)<=hit[3]+.3&&(!b[0]||b[0]>=hit[3]-.3)).map(b=>({height:b[0]||undefined,...raw.wholes[b[5].of-1],...b[5]}))
       // A famous building has a file of its own, and its card reads that instead of the map.
       const row=famous.find(q=>q.name===place.title),file=row&&fileOf(row)
       if(place.name&&!file){assert(raw.buildings.some(b=>b[5].name===place.name||raw.wholes[b[5].of-1]?.name===place.name),key+' knows no '+place.name);count.names++}
       else if(!file){assert(!here.length||here.some(b=>!b.name),key+' keeps a name to itself');count.unnamed++}
       if(here.length!==1)continue
       const [own]=here
       for(const {what,value,known} of place.lines){
         const fact=facts[what];if(!fact)continue
         if(file){assert.equal(known,'from published descriptions');assert({year:[file.year],height:file.dims.flatMap(d=>value.startsWith('about')?[Math.round(d.m)]:[d.m])}[fact]?.includes(parseFloat(value.replace('about ',''))),`${key}: ${what} ${value} of ${place.title} is not in its file`);count.published++;continue}
         const v=own.near?.includes(fact)||fact==='height'&&own.about?undefined:own[fact]
         if(known==='mapped'){
           assert(v!=null,`${key}: ${what} ${value} of ${place.title} is not on the map`)
           assert(value.toLowerCase().includes(says[fact](v).toLowerCase()),`${key}: ${what} is ${v}, not ${value}`);count.mapped++
         }else if(known.startsWith('measured from the air')){
           // Only a height or a roof, out of a row of the record. What the map
           // says instead has a line of its own. What others stand on or hide has
           // no roof that a laser saw, but it begins and ends where they do.
           const flown=raw.laser.houses.filter(h=>inside(X,Z,raw.buildings[h[0]][1])),rows=flown.filter(h=>typeof h[2]!=='string'),parts=rows.flatMap(h=>h.slice(3))
           const between=flown.filter(h=>typeof h[2]==='string'&&h[3]!==undefined).map(h=>{const [high,,low=0]=raw.buildings[h[0]];return Math.min(h[4]??Infinity,high<h[3]+Math.min(1,high-low)?high+h[3]-low:high)})
           assert(known.endsWith(' in '+raw.laser.year)&&['height','roof'].includes(fact),`${key}: ${what} is not ${known}`)
           assert(fact==='height'?[...parts.map(q=>q[0]),...between].some(y=>value===Math.round(10*y)/10+' m'):parts.some(q=>value.toLowerCase().startsWith(q[2].replace('-',' '))||value.toLowerCase().startsWith(q[2])),`${key}: no laser saw a ${what} of ${value}`)
           const said=place.lines.find(q=>q.what===what+' on the map'),apart=fact==='roof'?v&&!value.toLowerCase().startsWith(says.roof(v).toLowerCase()):v&&!rows.some(h=>Math.abs(v-Math.max(...h.slice(3).map(q=>q[0])))<=2)
           if(apart&&rows.length===1&&parts.length===1){assert(said?.value.toLowerCase()===says[fact](v).toLowerCase()&&said.known==='mapped',`${key}: nobody says that the map has the ${what} of ${place.title}, ${v}`);count.kept++}
           assert(place.note.includes(raw.laser.source),'who measured it?');count.measured++
         }else if(known==='from published descriptions'){
           assert.equal(v,undefined);assert(landmarks.some(q=>q.known?.[fact]!=null&&q.name===place.name)||fact==='year'&&datedBy(raw,X,Z,'told').length,what+' of '+place.title);count.published++
         }else if(known==='from the city\'s records'){
           // A year alone, and one that a row of the record has for this building.
           const of=datedBy(raw,X,Z,'records');assert.equal(v,undefined);assert(fact==='year'&&of.some(q=>value===String(q[1])||q[3]&&value.startsWith('around ')),`${key}: no register dates ${place.title} to ${value}`);count.dated++
         }else{
           // The floors that the map counts are those of the main part. A wing that
           // only the laser told apart has its own.
           const wing=fact==='floors'&&raw.laser?.houses.some(h=>typeof h[2]!=='string'&&h.length>4&&inside(X,Z,raw.buildings[h[0]][1]))
           if(!wing)assert.equal(v,undefined,`${key}: the map has the ${what} of ${place.title}, ${v}, but it says ${known}`)
           if(known==='from its mapped floors')assert(own.floors)
           count.other++
         }
       }
     }else if(place.kind==='shop'){
       const name=place.lines.find(q=>q.what==='Name')
       assert.equal(name.known==='mapped',known.has(name.value),key+' has no shop '+name.value);count.shops++
     }else if(place.kind==='tree'){
       const line=place.lines[0];if(line.known==='mapped'&&line.value==='As on the map')count.trees++
       // The crown that was hit is that of the tree that the card tells of.
       const row=treesOf.kept(g,s.seed).find(q=>treeKey(s.seed,q[0],q[1])===hit.instance)
       if(row&&hit.instance!=null){assert.equal(place.lines.find(q=>q.what==='Height').value.replace('about ',''),(row[8]||(raw.things.tree??[]).some(q=>q[0]===row[0]&&q[1]===row[1]&&q[2]?.h)?Math.round(10*row[2])/10:Math.round(row[2]))+' m');count.crowns++}
     }else if(place.kind==='thing')count.things++
     else if(place.kind==='street')count.streets++
   }
 }
 // In a room the name and the trade are mapped, and nothing else is.
 {
   const first=buildCity({...start,date:'2026-06-17'},detailView({...start,date:'2026-06-17'}))
   const {settleShops}=await import('../dist/shops.js'),{outOf}=await import('../dist/premises.js'),{kinds}=await import('../dist/things.js'),every=settleShops.kept(g,start.seed).every,titles=new Set(Object.values(kinds).map(k=>k.title))
   const church=every.filter(q=>q.gate&&!q.blocked&&q.wall&&Math.max(Math.abs(q.X),Math.abs(q.Z))<290&&q.over==='portal')[0]
   for(const q of [(first.rooms??[]).filter(r=>r.open).sort((a,b)=>a.far-b.far)[0],church]){
     if(!q)continue
     const s={...start,date:'2026-06-17',hour:12,pitch:0},[x,z]=outOf(q,q.door?.u??0,-3);s.target=[x,1.6,z]
     const r=buildCity(s,detailView(s)).rooms?.find(r=>r.open&&r.X===q.X&&r.Z===q.Z)
     if(!r)continue
     // From just behind the door towards the back, and from the back to the street.
     for(const [v,turn] of [[.9,0],[r.d-.7,Math.PI]]){
       const [X,Z]=outOf(r,r.door.u,v);s.target=[X,1.6,Z];s.yaw=r.yaw+turn
       const city=buildCity(s,detailView(s)),f=sceneFrame(s,{city,aspect:w/h,instant:true});lens.upload(f.geometry,f.dynamic,type);lens.set(f.params);inRoom.rooms++
       const front=every.find(q=>q.seed===r.seed)
       for(let y=7;y<h;y+=19)for(let x=7;x<w;x+=19){
         const hit=lens.pick(x,y,w,h);if(!hit||hit[0]===-2||hit.actor)continue
         const [u,v]=[-r.nz*(hit[2]-r.X)+r.nx*(hit[4]-r.Z),-(r.nx*(hit[2]-r.X)+r.nz*(hit[4]-r.Z))]
         if(u<r.a-.1||u>r.b+.1||v<.3||v>r.d+.1)continue
         const place=await whatIs(s,hit);assert(place,key+' '+front.name+': nothing is known about '+hit.slice(2,6))
         for(const l of place.lines)if(l.known==='mapped')assert(['Trade','Name','Cuisine','Level','Use','Door','Hours'].includes(l.what),`${key}: ${l.what} in a room is not on the map`)
         if(place.kind==='thing'){inRoom.fittings++;assert(titles.has(place.title),place.title);assert(place.lines.find(l=>l.what==='Place').value.startsWith('In the ')&&/Nobody has mapped/.test(place.note));if(place.lines.some(l=>l.known==='from published descriptions'))inRoom.published++}
         else{
           inRoom.fronts++;assert.equal(place.kind,every.indexOf(front)<raw.shops.length?'shop':'door',key+' '+front.name)
           assert.equal(place.lines.find(l=>l.what==='Room').known,'assumed');assert.equal(place.lines.find(l=>l.what==='Open')?.known??place.lines.find(l=>l.what==='Hours').known,place.lines.some(l=>l.what==='Open')?'assumed':'mapped');assert(/room.*assumed/i.test(place.note))
           if(front.name)assert(place.title===front.name);if(place.kind==='door')inRoom.doors++
         }
         seen.push(place)
       }
     }
   }
 }
 // The whole map, counted. Its numbers are those of the raw record. A roof that
 // a laser saw is no longer the one of the map, unless a tower hangs over it.
 const flown=new Set((raw.laser?.houses??[]).filter(h=>typeof h[2]!=='string'&&(h.length>4||h[3][7]===undefined)).map(h=>h[0]))
 const sum=await placeOf(start),tagged=k=>raw.buildings.filter((b,i)=>{const f={...raw.wholes[b[5].of-1],...b[5]};return f[k]!=null&&!f.near?.includes(k)&&!(k==='roof'&&flown.has(i))}).length
 assert(sum.buildings-raw.buildings.length<30,key+' counts wings as buildings')
 if(raw.laser){const said='measured from the air in '+raw.laser.year;assert.equal(sum.buildingFacts.roof[said],flown.size);assert(sum.buildingFacts.height[said]>.8*flown.size);assert.equal(sum.laser.source,raw.laser.source)}
 assert.equal(sum.streets,raw.roads.length);assert.equal(sum.shops,raw.shops.length)
 for(const k of ['use','material','colour','roof','year','name'])assert(Math.abs((sum.buildingFacts[k].mapped??0)-tagged(k))<=sum.buildings-raw.buildings.length,`${key}: ${k} ${sum.buildingFacts[k].mapped} and ${tagged(k)}`)
 // Wherever the laser overruled the map, whoever asks hears both.
 for(const [i,,corners,...parts] of raw.laser?.houses??[]){
   const [height,,,,,f]=raw.buildings[i],lot=survey(g).lots[i],{x,z}=lot.plan
   if(typeof corners==='string'||parts.length===1&&parts[0][7]!==undefined||!inside(x,z,lot.p)||lot.f.open)continue
   const {roof}={...raw.wholes[f.of-1],...f},high=Math.max(...parts.map(q=>q[0]))
   if(!(height>0&&Math.abs(height-high)>2)&&!(roof&&roof!==parts[0][2]))continue
   const {lines,note,title}=whatStands(g,{point:[x,lot.h,z],normal:[0,1,0],type:21,instance:lotKey(1,lot)},1),said=what=>lines.find(q=>q.what===what)
   // Somebody else may stand on the middle of it.
   if(said('Height').value!==Math.round(10*lot.h)/10+' m')continue
   const apart=height>0&&[high,lot.h].every(h=>Math.abs(height-h)>2)
   assert.deepEqual(said('Height on the map'),apart?{what:'Height on the map',value:says.height(height),known:'mapped'}:undefined,key+' '+title);count.kept+=apart
   if(roof&&roof!==parts[0][2]){assert.equal(said('Roof on the map').value.toLowerCase(),says.roof(roof));count.kept++}
   assert.equal(said('Floors on the map')?.value,lot.f.mapped?.floors?.toString(),key+' '+title)
   assert(said('Roof').known.startsWith('measured from the air')&&(lot.h===height||said('Height').known===said('Roof').known)&&note.includes(raw.laser.source),key+' '+title)
 }
 // The same for its trees. The laser has the last word on how high they are, the
 // map on what they are and where they stand.
 for(const [i,[x,z,f]] of (raw.laser?.trees?raw.things.tree??[]:[]).entries()){
   const q=raw.laser.trees[i],row=treesOf.kept(g,start.seed).find(r=>r[0]===x&&r[1]===z)
   if(!row){assert(!q&&f.h>6,`${key}: where is the tree at ${x} ${z}?`);continue}
   const {lines,note}=whatStands(g,{point:[x,3,z],normal:[0,1,0],type:9,instance:treeKey(start.seed,x,z)},start.seed),said=what=>lines.find(l=>l.what===what)
   assert.equal(said('Place').known,'mapped');assert.equal(said('Species').known,f?.species?'mapped':raw.register?.trees[2*i]?`from the city's register of ${raw.register.year}`:'assumed');assert(note.includes(raw.laser.source))
   if(!q){assert(note.startsWith('The laser saw no crown here.')&&!said('Crown'));count.young++;continue}
   assert.deepEqual(said('Height'),{what:'Height',value:q[0]/10+' m',known:'measured from the air in '+raw.laser.year})
   assert.equal(said('Height on the map')?.value,f?.h&&Math.abs(f.h-q[0]/10)>2?says.height(f.h):undefined,`${key}: the tree at ${x} ${z}`);if(said('Height on the map'))count.taller++
 }
 for(const row of Object.values(sum.buildingFacts))for(const word of Object.keys(row))assert(word==='from its mapped floors'||Object.keys(sum.known).some(w=>word.startsWith(w)),word)
}
assert(count.mapped>900&&count.other>1500&&count.names>500&&count.unnamed>200,JSON.stringify(count))
for(const k of ['dated','published','beyond','trees','things','shops','streets'])assert(count[k]>5,k+' '+JSON.stringify(count))
assert(count.far>0,'no box of the far city keeps the height of the map: '+JSON.stringify(count))
assert.deepEqual([...grades].sort(),['assumed','derived','sure'])
assert(inRoom.rooms>=12&&inRoom.fronts>500&&inRoom.fittings>500&&inRoom.published>50&&inRoom.doors>100,JSON.stringify(inRoom))

// A guess must make sense to be told at all.
const floors=(use,from=['use'])=>describeHouse({use,floors:9,from,near:[]},30).some(l=>l.what==='Floors')
assert.deepEqual([floors('apartments'),floors('church'),floors('triumphal_arch'),floors('church',['use','floors'])],[true,false,false,true])
assert.equal(describeHouse({use:'retail',empty:1,from:['use'],near:[]},30).find(l=>l.what==='Use').value.toLowerCase(),'retail, in disuse')
// No version, no answer: places of old links are not from a map.
assert.equal(whatStands({buildings:[]},{point:[0,0,0],normal:[0,1,0]},1),null)
// A far part that the map leaves in the air is drawn down to the street. Who
// asks hears that this is a guess, and that its height is not.
{
 const g=attach('parts',{version:2,lat:47,lon:8,roads:[],buildings:[],water:[],green:[],paths:[],areas:[],edges:[],rails:[],decks:[],things:{},shops:[],far:{roads:[],rows:[[700,0,10,10,0,90,20,null],[800,0,10,10,0,90,0,null]]}})
 const said=x=>Object.fromEntries(whatStands(g,{point:[x-10,10,0],normal:[-1,0,0],type:1,instance:1e6},1).lines.map(q=>[q.what,q.known]))
 assert.equal(said(700).Foot,'assumed');assert.equal(said(700).Height,'mapped');assert.equal(said(800).Foot,undefined)
}
// A laser saw the first two of these. The map has a height for the first and for
// the last, and the first two are not the same.
{
 const g=attach('flown',{version:2,unit:.1,lat:47,lon:8,roads:[],buildings:[],water:[],green:[],paths:[],areas:[],edges:[],rails:[],decks:[],things:{},shops:[],laser:{source:'a survey',year:2023,flown:'2023-03-02',houses:[],roofs:[],far:[48,48,0]},
   far:{unit:.5,boxes:[1400,0,20,20,0,180,200,0,20,20,0,0,200,0,20,20,0,60],raised:[],green:[],roads:[]}})
 const card=x=>whatStands(g,{point:[x-10,10,0],normal:[-1,0,0],type:1,instance:1e6},1),said=x=>card(x).lines.filter(q=>q.what.startsWith('Height')).map(q=>[q.what,q.value,q.known])
 assert.deepEqual(said(700),[['Height','24 m','measured from the air in 2023'],['Height on the map','90 m','mapped']]);assert.deepEqual(said(800),[['Height','24 m','measured from the air in 2023']]);assert.deepEqual(said(900),[['Height','30 m','mapped']])
 assert(card(700).note.includes('a survey, 2023-03-02')&&!card(900).note.includes('a survey'))
}

// A street that is closed to cars says so, and one whose kerbs nobody has
// mapped says what its width comes from.
{
 const road=(z,f)=>[8,[-90,z,90,z],0,0,{kind:'residential',...f}],g=attach('streets',{version:2,lat:47,lon:8,roads:[road(0,{how:'walks',shut:1}),road(60,{how:'kerbs'}),road(120)],buildings:[],water:[],green:[],paths:[],areas:[],edges:[],rails:[],decks:[],things:{},shops:[],far:{roads:[],rows:[]}})
 const said=z=>Object.fromEntries(whatStands(g,{point:[0,0,z],normal:[0,1,0],type:3},1).lines.map(q=>[q.what,[q.value,q.known]]))
 assert.deepEqual([0,60,120].map(z=>said(z)['Between the kerbs'][1]),['from its mapped sidewalks','mapped','assumed'])
 assert.deepEqual([0,60].map(z=>said(z).Cars),[['Kept out','mapped'],undefined])
}

// What a person reads. Nothing here understands markup: a name is only text.
class Node{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.style={};this.attributes={};this.classes=new Set();this.own=''
   this.classList={add:c=>this.classes.add(c),remove:c=>this.classes.delete(c)}}
 set textContent(t){this.children=[];this.own=String(t)}
 get textContent(){return this.own+this.children.map(q=>q.textContent).join(' ')}
 set innerHTML(t){assert.fail('markup from a map: '+t)}
 append(...list){this.children.push(...list)}
 replaceChildren(...list){this.own='';this.children=list}
 setAttribute(k,v){this.attributes[k]=String(v)}
}
globalThis.document={createElement:tag=>new Node(tag)}
const parts={card:new Node('aside'),name:new Node('span'),more:new Node('button'),facts:new Node('div')},card=placeCard(parts)
card.hide();assert(parts.more.hidden&&parts.facts.hidden)
for(const place of new Map(seen.map(q=>[JSON.stringify(q),q])).values()){
 card.show(place)
 assert(parts.name.textContent.startsWith(place.title));assert(!parts.card.hidden&&!parts.more.hidden&&parts.facts.hidden)
 parts.more.onclick();assert(!parts.facts.hidden);assert.equal(parts.more.attributes['aria-expanded'],'true')
 // The list may open away from the card, so it names what it is about.
 const [head,{children:rows}]=parts.facts.children
 assert.equal(head.textContent,parts.name.textContent)
 assert.equal(rows.length,place.lines.length)
 for(const [i,l] of place.lines.entries()){
   assert(rows[i].textContent.includes(l.what)&&rows[i].textContent.includes(l.value))
   assert(rows[i].textContent.includes(wordsFor(l.known)),'it does not say how '+l.what+' is known')
   assert.equal(rows[i].dataset.known,basisOf(l.known)[1])
 }
 assert(parts.facts.textContent.includes('© OpenStreetMap contributors'))
}
const trick='<img src=x onerror=alert(1)>'
card.show({title:trick,lines:[{what:'Name',value:trick,known:'mapped'}],note:trick})
assert.equal(parts.name.textContent,trick);assert(parts.facts.textContent.includes(trick))
card.hide();assert.equal(parts.facts.children.length,0)
assert(count.measured>15&&count.kept>10&&count.crowns>40&&count.young>20&&count.taller>200,'the laser is not on the card: '+JSON.stringify(count))
console.log('gazetteer:',JSON.stringify(count),'in rooms',JSON.stringify(inRoom))
