import {citySeeds} from './cities.js?v=5e3975753feb'
import {gardenOffset,worldPoint} from './spatial.js?v=5e3975753feb'
// A scene is a projection of one addressed world at a particular instant.
// Positions are sparse sums of signed dyadic offsets, in east/up/north order.
// Never add a microscopic offset to an Earth-sized floating-point coordinate.
const kinds=['earth','street','flower','bee','wing','slide','drop','world']
const seedOK=n=>Number.isInteger(n)&&n>0&&n<=16e6
const finite=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b
const civil=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&finite(Date.parse(d),-2208988800000,7258118400000)&&new Date(d).toISOString().slice(0,10)===d
export const pier={lat:47.60777757,lon:-122.34273194,anchor:[-160,1,-214],heading:Math.atan2(-42,23)}
function foldAddress(h,text){
 for(const c of text)h=Math.imul(h^c.charCodeAt(0),16777619)
 return h
}
function finishAddress(h){
 h=Math.imul(h^(h>>>16),0x7feb352d)
 h=Math.imul(h^(h>>>15),0x846ca68b)
 return (h^(h>>>16))>>>0
}
export function digest(...parts){
 return finishAddress(foldAddress(0x811c9dc5,JSON.stringify(parts)))
}
const reduce=h=>1+h%16000000
export const seedOf=(...parts)=>reduce(digest(...parts))
// Negative, exact f32 tag for coarse planting geometry. The local
// anchor disambiguates collisions in the compact GPU representation.
export const plantingTag=id=>-seedOf('planting',id)
// The two bounded decimal IDs below have the same encoding as JSON.
// Fold the potentially long world path once per mesh, preserving every
// address bit used by digest(root,path,[kind,id]) and seedOf(entity,mode).
export function instanceSeeds({root,path},fixedKind){
 const head=foldAddress(0x811c9dc5,JSON.stringify([root,path]).slice(0,-1)+',[')
 const plant=foldAddress(head,'"tree",'),solid=foldAddress(head,JSON.stringify(fixedKind||'solid')+',')
 return (tree,id,mode)=>{
   const entity=finishAddress(foldAddress(tree?plant:solid,id+']]'))
   return reduce(finishAddress(foldAddress(0x811c9dc5,'['+entity+','+mode+']')))
 }
}
const defaults={date:'2026-06-14',hour:17.25,time:0,weather:.22,rain:.13,wind:.46}
const limits={hour:[0,24],time:[0,1e8],weather:[0,1],rain:[0,1],wind:[0,2.5]}
function sampleEnv(base,s){
 const env={date:[s.date,s.worldDate,base.date].find(civil)||defaults.date}
 for(const [k,range] of Object.entries(limits))env[k]=finite(s[k],...range)?s[k]:base[k]??defaults[k]
 return env
}
export function universe(seed=8322,settings={}){
 const root=seedOK(seed)?seed:8322
 return {root,seed:root,kind:'earth',path:[],...sampleEnv(defaults,settings)}
}
// Integer cells in units of 2^-bits metres (or local units on a study slide).
// Normalize factors of two, so equal positions have one encoding.
export function cell(point,bits=10){
 if(!Number.isSafeInteger(bits)||bits<0||bits>65536||point.length!==3)throw RangeError('Cell resolution')
 const xyz=point.map(q=>{
   if(typeof q==='bigint')return q
   const n=Math.round(q*2**bits)
   if(!Number.isSafeInteger(n))throw RangeError('Supply integer ticks for deep addresses')
   return BigInt(n)
 })
 if(xyz.every(x=>!x))return [0,'0','0','0']
 while(bits&&xyz.every(q=>!(q&1n))){bits--;for(let i=0;i<3;i++)xyz[i]>>=1n}
 return [bits,...xyz.map(q=>q.toString())]
}
export function position(w){
 let bits=0,at=[0n,0n,0n]
 for(const [, ,e,...xyz] of w.path){
   const scale=Math.max(e,bits)
   at=at.map((x,i)=>(x<<BigInt(scale-bits))+(BigInt(xyz[i])<<BigInt(scale-e)))
   bits=scale
 }
 return cell(at,bits)
}
// A starting viewpoint or authored setup does not own another map.
// Match original links by numeric tag without adding any strings to
// public addresses. Nested saved specimens retain their original keys.
const starts=new Map([['grove','alpine'],['blossom','alpine'],
 ['after-rain','tokyo'],['lab','light-table'],['bells','alpine'],['eclipse','canyon']])
const oldStarts=new Map([...starts].map(([view,map])=>[digest(view),digest(map)]))
// A v26 plain city link implicitly selected this particular seed.
// Keep those six original maps as fixed points of world addressing.
const originals=new Map([...citySeeds].map(([key,seed])=>[digest(key),seed]))
function frameSeed(root,path){
 if(!path.length)return root
 if(path.length===1){
   const [[kind,tag,e,x,y,z]]=path
   if((kind===1||kind===7)&&e===0&&x==='0'&&y==='0'&&z==='0'&&root===originals.get(tag))return root
 }
 return seedOf(root,path)
}
export function descend(w,kind,tag,offset=cell([0,0,0])){
 if(kind==='world'&&!w.path.length){
   tag=starts.get(tag)??tag
   if(tag==='seattle')kind='street'
 }
 if(!kinds.includes(kind))throw RangeError('Unknown frame')
 const row=[kinds.indexOf(kind),digest(tag),...offset]
 const path=[...w.path,row]
 return {...w,kind,path,seed:frameSeed(w.root,path)}
}
export function seattle(w=universe()){
 return descend({...w,path:[]},'street','seattle')
}
export function parentFrame(w){
 const path=w.path.slice(0,-1)
 return {...w,path,kind:kinds[path.at(-1)?.[0]??0],seed:frameSeed(w.root,path)}
}
export function garden(w){
 // A wing share can come from any garden. Walk its actual ancestry.
 if(w.path.some(row=>kinds[row[0]]==='flower')){
   while(w.kind!=='flower')w=parentFrame(w)
   return w
 }
 return descend(seattle(w),'flower','waterfront',cell(pier.anchor))
}
// Signed IDs use the bee's local X axis. +X points to its anatomical
// left (X = dorsal × head). ±1 retain the original forewing addresses.
const wings=[1,-1,2,-2]
const wingTags=wings.map(id=>digest(id))
export function wingId(w){
 if(w?.kind!=='wing')return 1
 return wings[wingTags.indexOf(w.path.at(-1)?.[1])]??1
}
export function beeWing(w,id=wingId(w)){
 return descend(descend(garden(w),'bee',0),'wing',id)
}
// A whole triangle occupies one disjoint v interval. No additional
// attribute or nearest-point inference is needed, even on overlapping wings.
export const wingStrip=id=>2+wings.indexOf(id)
export function wingHit(u,v){
 if(!(u>=-1e-6&&u<=1.000001&&v<=-1.64&&v>=-5.000001))return null
 const strip=Math.round(-v),y=v+strip
 if(y<-.000001||y>.36)return null
 return {id:wings[strip-2],x:u,y}
}
export function here(s){
 const root=seedOK(s.worldSeed)?s.worldSeed:s.seed
 let w=s.continuum
 if(!w){
   const tag=s.experiment?'light-table':s.setupId||s.field||s.overlook||s.spot||(s.type===6?s.key:s.type)
   w=descend(universe(root,s),'world',tag)
 }
 return {...w,...sampleEnv(w,s)}
}
export function waterfrontOffset(point){
 return gardenOffset(point,pier.heading)
}
export function surfaceAddress(s,hit,mode){
 if(s.continuum?.kind==='flower'&&hit[5]===38)return beeWing(here(s),wingHit(hit[10],hit[11])?.id)
 const local=[hit[2],hit[3],hit[4]]
 const point=s.continuum?.kind==='flower'
   ?gardenOffset(local,s.surround?.patch?.heading??pier.heading):worldPoint(s,local)
 return descend(here(s),'slide',[mode,hit[5],hit[9]||0],cell(point,s.type===9||s.type===13?18:s.type===7?15:9))
}
export function sampleWorld(s,m,kind='drop'){
 const parent=m.continuum||here(s)
 // The same centre at a different magnification must address the same
 // specimen. Keep all significant bits when reducing the plane to a key.
 const pan=cell([m.x??0n,0n,m.y??0n],m.bits??48)
 const w=descend(parent,kind,[m.mode,m.seed,...pan])
 return {...w,time:finite(m.time,0,1e8)?m.time:parent.time}
}
export function bindWorld(s,w){
 s.continuum=w;s.worldSeed=w.root;s.worldDate=w.date
 if(s.type===6&&!s.field&&citySeeds.has(s.key)&&w.path.length===1&&w.path[0][1]===digest(s.key)){
   s.originCity=s.key
   s.seed=w.seed
 }
 for(const k of ['date','hour','time','weather','rain','wind'])s[k]=w[k]
 return s
}
// A shared address contains no arbitrary strings, URLs, uploaded assets,
// map pins or history. A private pin contributes only its opaque local key.
export function encodeWorld(w){
 if(!w||w.path.length>24||w.path.some(r=>r.slice(3).some(s=>s.replace('-','').length>128)))return ''
 const token=btoa(JSON.stringify([1,w.root,w.path,w.date,...Object.keys(limits).map(k=>w[k])])).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
 return token.length<=3000?token:''
}
export function sameLocation(a,b){
 return !!a&&!!b&&a.root===b.root&&JSON.stringify(a.path)===JSON.stringify(b.path)
}
// Local scene state survives excursions. The calendar and weather belong
// to the world. A return trip adopts the clock from the departing view.
export function revisit(destination,source){
 const to=destination.continuum,from=source.continuum
 if(!from||!to||from.root!==to.root)return destination
 const {date,hour,time,weather,rain,wind}=here(source)
 return bindWorld(destination,{...to,date,hour,time,weather,rain,wind})
}
export function decodeWorld(token){
 if(typeof token!=='string'||!token.length||token.length>3000||!/^[\w-]+$/.test(token))return null
 try{
   const [v,root,path,date,...values]=JSON.parse(atob(token.replaceAll('-','+').replaceAll('_','/')))
   if(v!==1||!seedOK(root)||!civil(date)||!Array.isArray(path)||path.length>24||values.length!==5)return null
   const w=universe(root,{date})
   for(const [i,[key,bounds]] of Object.entries(limits).entries()){
     if(!finite(values[i],...bounds))return null
     w[key]=values[i]
   }
   for(const r of path){
     if(!Array.isArray(r)||r.length!==6)return null
     const [k,tag,e,...xyz]=r
     if(!Number.isInteger(k)||!kinds[k]||!Number.isInteger(tag)||tag<0||tag>4294967295||
        !Number.isInteger(e)||e<0||e>65536||!xyz.every(x=>typeof x==='string'&&/^(0|-?[1-9]\d{0,127})$/.test(x)))return null
     w.kind=kinds[k]
   }
   if(path.length===1&&w.kind==='world')path[0][1]=oldStarts.get(path[0][1])??path[0][1]
   w.path=path
   if(path.length===1&&w.kind==='world'&&path[0][1]===digest('seattle')){
     w.kind='street'
     path[0][0]=kinds.indexOf(w.kind)
   }
   w.seed=frameSeed(root,path)
   return w
 }catch{return null}
}
