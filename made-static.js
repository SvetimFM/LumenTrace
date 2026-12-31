// What is made and stands still becomes part of the district. A thing that was just
// placed is drawn with the moving parts, which costs a little in every picture. When the
// hand has rested, the worker that builds the district builds it again with all of them
// in its tree, where thousands cost nothing more. A city says which records it holds
// (city.made: id → the record as a word). Whatever differs from that is drawn moving,
// and a record of the tree that somebody touches is taken out of the tree at once.
import {solidsOf,shapeOf,makerOf,proxy,moves,at,day,live} from './made.js?v=a24778a34563'
import {indexInstances} from './actor-id.js?v=a24778a34563'
const {hypot,max,imul}=Math
// Off until it has been seen in the page with thousands of things: everything made goes
// with what moves then, as before. The word `built` in the address switches it on for a try.
export const built={on:/[?&]built\b/.test(globalThis.location?.search??'')}
// So long the hand must rest before the district is built again, in milliseconds.
export const REST=900
// So many solids of the district may be made ones. The streets give way for them.
export const ROOM=14000
const words=new WeakMap()
// A record as a word. Two records that say the same have the same word, in the page
// and in the worker, where a record arrives as a copy.
export function wordOf(r){
 let word=words.get(r)
 if(word===undefined)words.set(r,word=JSON.stringify(r))
 return word
}
const stills=new WeakMap()
// The records that the district can hold, and a short word for all of them.
export function still(s){
 const list=s.made
 if(!list?.length)return none
 let mine=stills.get(list)
 if(!mine){
   const records=list.filter(r=>!moves(r))
   let h=2166136261
   for(const r of records){const word=wordOf(r);for(let i=0;i<word.length;i++)h=imul(h^word.charCodeAt(i),16777619)}
   stills.set(list,mine={records,key:records.length?records.length+'.'+(h>>>0).toString(36):'',dated:records.some(r=>makerOf(r.what)?.dated)})
 }
 // What grows with the year is built again on another day.
 if(mine.dated){
   const word=s.date+'|'+s.lat
   if(mine.day?.word!==word)mine.day={word,records:mine.records,key:mine.key+'.'+word}
   return mine.day
 }
 return mine
}
const none={records:[],key:''}
// The list that has rested, for each place of this page. A drag changes the list many
// times a second, and each district takes a second to build.
const rested=new Map()
const now=()=>globalThis.performance?.now()??0
export function settled(s){
 if(!built.on)return none
 const mine=still(s)
 let place=rested.get(s.key)
 // What a place opens with has rested already.
 if(!place){rested.set(s.key,place={...mine,next:mine,since:now()});if(rested.size>8)rested.delete(rested.keys().next().value)}
 if(mine.key===place.key)return place
 if(mine.key!==place.next.key){place.next=mine;place.since=now()}
 if(now()-place.since>=REST){place.key=mine.key;place.records=mine.records}
 return place
}
// True while a list waits for its rest: somebody should ask again in a moment.
export const pending=s=>built.on&&still(s).key!==settled(s).key
// For a test, and for whoever knows that nothing more comes.
export function settle(s){
 const mine=still(s)
 rested.set(s.key,{...mine,next:mine,since:now()})
 return mine.key
}
// The solids of the still records for a view of the district, the nearest first and
// the far ones coarser. A record that is too far to be more than a few points is its box.
// What does not fit stays out of `made` and is drawn with the moving parts as before.
export function compile(records,view,room=ROOM,s=null){
 day(s)
 const solids=[],made=new Map(),order=records.map(r=>[hypot(r.at[0]-view.x,r.at[2]-view.z),r]).sort((a,b)=>a[0]-b[0]||a[1].id-b[1].id)
 let left=0
 const part=q=>{const copy=Array.from(q);copy.made=id;solids.push(copy)}
 let id=0
 for(const [d,r] of order){
   // A kind that draws its own records is not the district's to hold.
   if(makerOf(r.what)?.own)continue
   const shape=shapeOf(r,0)
   if(!shape){left++;continue}
   const k=typeof r.size==='number'?r.size:1,big=k*max(shape.hi[0]-shape.lo[0],shape.hi[1]-shape.lo[1],shape.hi[2]-shape.lo[2])
   const px=(view.pixels??1024)*big/max(1,hypot(d,view.altitude||0))
   let level=px>90?2:px>30?1:0,n=shapeOf(r,level).solids.length
   while(level&&solids.length+n>room){level--;n=shapeOf(r,level).solids.length}
   const far=px<5&&n>1
   if(solids.length+(far?1:n)>room){left++;continue}
   id=r.id
   if(far)part(proxy(r,shape))
   else solidsOf(r,part,{time:0,level})
   made.set(r.id,wordOf(r))
 }
 return {solids,made,left}
}
// Every record gets a number of its own that no solid of the street has: by it a tap
// on the district finds the record, and a touched record finds its solids.
export function tag(solids,taken){
 const tags=new Map(),byId=new Map()
 for(const q of solids){
   let t=byId.get(q.made)
   if(t===undefined){
     t=imul(q.made,0x9e3779b1)>>>0
     while(taken.has(t)||tags.has(t))t=(t+0x61c88647)>>>0
     tags.set(t,q.made);byId.set(q.made,t)
   }
   q.instance=t
 }
 return tags
}
const checked=new WeakMap()
// The records of the district's tree that are no longer what the tree holds. What a throw
// has knocked over (live, dist/falling.js) is among them: its record says where it stood.
export function stale(s,city){
 const held=city?.made
 if(!held?.size)return null
 const list=s.made??none.records,seen=checked.get(held)
 if(seen?.list===list&&seen.lively===live.size)return null
 checked.set(held,{list,lively:live.size})
 let gone=null
 for(const [id,word] of held){
   const r=at(s,id)
   if(!r||wordOf(r)!==word||live.has(id))(gone??=new Set()).add(id)
 }
 return gone
}
// Take records out of a district at once. Its tree stays as it is and their solids sink
// far below the ground, where no ray goes. The district gets a copy: whoever holds the
// old one (the card, a worker) sees by that that it has changed.
export function hide(city,ids){
 if(!ids?.size||!city.madeTags)return city
 const tags=new Set()
 for(const [t,id] of city.madeTags)if(ids.has(id))tags.add(t)
 for(const id of ids)city.made.delete(id)
 // A copy of the map, so that the check above runs again for this district.
 city.made=new Map(city.made)
 if(!tags.size)return city
 const a=new Float32Array(city.static),first=a[1],names=city.instances
 for(let k=0;k<names.length;k++)if(tags.has(names[k])){
   const o=first+16*k,type=a[o+3]
   a[o+1]-=deep
   if(type===20||type===21||type===26){a[o+5]-=deep;a[o+12]-=deep}
 }
 for(const t of tags)city.madeTags.delete(t)
 city.static=a
 indexInstances(city)
 return city
}
const deep=1e5
// Capture the static tree only after applying edits. Otherwise the
// first frame sees the old solid as well as the new moving copy.
export function syncBuilt(s,city){
 const gone=stale(s,city)
 if(gone)hide(city,gone)
}
// The record that a tap on the district found, if it found one.
export const tapped=(hit,city)=>hit?.made??(hit?.[0]===-4&&hit.instance!=null?city?.madeTags?.get(hit.instance):undefined)
const looseOf=new WeakMap()
// The records that the district does not hold as they are: these go with what moves.
export function loose(s,city){
 const list=s.made,held=city?.made
 if(!list?.length||!held?.size)return list
 let mine=looseOf.get(list)
 if(mine?.held!==held||mine.lively!==live.size)looseOf.set(list,mine={held,lively:live.size,records:list.filter(r=>held.get(r.id)!==wordOf(r)||live.has(r.id))})
 return mine.records
}
