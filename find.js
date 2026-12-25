// Finding a place by its name, without asking anyone. dist/places.bin holds the
// names of the towns, islands, mountains and sights of the Earth (GeoNames,
// packed by optics/places.mjs). Nothing is read before the first question.
// find() answers from that file. lookup() asks the public search of
// OpenStreetMap, once for each search that a person has started.
import {famous} from './landmark-index.js?v=e4181a4310c5'
const {min,max,abs,hypot,cos,exp,round}=Math

// The kinds, in the order of the packed file. New ones go to the end.
export const kinds=['town','quarter','island','mountain','sight','nature','water','park','airport','station','country','region']

// Two spellings of a name become one key: no case, no accents, no word that people leave out.
const letters={ß:'ss',ø:'o',æ:'ae',œ:'oe',đ:'d',ð:'d',þ:'th',ł:'l',ı:'i',ŋ:'n',ə:'a',ħ:'h',أ:'ا',إ:'ا',آ:'ا',ٱ:'ا',ة:'ه',ى:'ي',ی:'ي',ې:'ي',ک:'ك',ګ:'ك',گ:'ك',ς:'σ',ґ:'г'}
const plain=/^[a-z0-9 ]*$/
export function fold(text){
 let s=text.toLowerCase()
 if(plain.test(s))return s
 s=s.replace(/[-‐-―.,;/_()=·・]/g,' ')
 if(/[^\x00-\x7f]/.test(s))s=s.normalize('NFKD').replace(/[\u0300-\u036f\u0591-\u05c7\u0610-\u061a\u064b-\u065f\u0670\u200b-\u200f]/g,'').normalize('NFC').replace(/[ßøæœđðþłıŋəħأإآٱةىیېکګگςґ]/g,c=>letters[c])
 return s.replace(/['’‘`´ʻʼʿʾ"“”!?*]/g,'')
}
const same={saint:'st',sainte:'st',sankt:'st',sint:'st',ste:'st',mount:'mt',fort:'ft',and:'',the:'','&':''}
export const wordsOf=text=>{
 const all=fold(text).split(/\s+/).filter(Boolean),kept=all.map(w=>same[w]??w).filter(Boolean)
 return kept.length?kept:all
}
export const keyOf=text=>wordsOf(text).join('')

// How well known a place is, 0 to 1: its people and the number of its names.
// What nobody lives in has only its names. People seldom look for airports and seas.
const quiet=new Set(['water','airport','station','nature'].map(k=>kinds.indexOf(k)))
export const fameOf=(people,renown,capital,kind=0)=>{
 const names=min(1,max(0,(renown-2.5)/4))
 return people?min(1,.6*max(0,(people/2-3)/4.3)+.4*names+(capital?.1:0)):kind?(.1+.75*names)*(quiet.has(kind)?.6:1):.4*names
}

const bits=key=>{let m=0;for(let i=0;i<key.length;i++){const c=key.charCodeAt(i);m|=1<<(c>96&&c<123?c-97:26+c%6)}return m}
const count=m=>{m-=m>>>1&0x55555555;m=(m&0x33333333)+(m>>>2&0x33333333);return (m+(m>>>4)&0x0f0f0f0f)*0x01010101>>>24}

let opened
// The one file, once. After a failure the next question tries again.
const atlas=()=>opened??=read().catch(error=>{opened=null;throw error})
async function read(){
 const answer=await fetch(new URL('./places.bin?v=e4181a4310c5',import.meta.url),{credentials:'omit'})
 if(!answer.ok)throw Error('The list of places did not arrive.')
 return unpack(await answer.arrayBuffer())
}
async function unpack(packed){
 const all=new Uint8Array(await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())
 const start=all.indexOf(10)+1,say=new TextDecoder(),head=JSON.parse(say.decode(all.subarray(0,start))),part={}
 let at=start
 for(const [name,size] of head.sizes)part[name]=all.subarray(at,at+=size)
 const lines=name=>say.decode(part[name]).split('\n'),n=head.count
 const names=lines('names'),alts=lines('alts'),lat=new Int32Array(n),lon=new Int32Array(n),region=new Uint16Array(n),fame=new Float32Array(n)
 const step=(p,i)=>{const v=part[p+0][i]|part[p+1][i]<<8|part[p+2][i]<<16;return v&1?-(v+1>>1):v>>1}
 const keys=[],place=[]
 let a=0,b=0
 for(let i=0;i<n;i++){
  lat[i]=a+=step('lat',i);lon[i]=b+=step('lon',i)
  region[i]=part.region0[i]|part.region1[i]<<8
  fame[i]=fameOf(part.people[i],part.renown[i]&7,part.renown[i]&8,part.kind[i])
  keys.push(keyOf(names[i]));place.push(i)
 }
 // The first n keys are the names themselves, the others follow.
 for(let i=0;i<n;i++)if(alts[i])for(const k of alts[i].split('\t')){keys.push(k);place.push(i)}
 const mask=Int32Array.from(keys,bits),exact=new Map(),next=new Int32Array(keys.length).fill(-1)
 for(let i=keys.length;i--;){const was=exact.get(keys[i]);if(was!==undefined)next[i]=was;exact.set(keys[i],i)}
 const countries=lines('countries').map(l=>{const [code,name,capital,...others]=l.split('\t');return {code,name,capital:+capital,keys:[keyOf(name),...others]}})
 const byCode=new Map(countries.map((c,i)=>[c.code,i]))
 const regions=lines('regions').map((l,i)=>{const [code,name,short='']=l.split('\t');return {i,country:byCode.get(code),name,short,key:keyOf(name),largest:-1}})
 for(let i=0,most=[];i<n;i++)if(part.kind[i]<1){const r=region[i],p=part.people[i]*99+fame[i];if(!(p<=most[r])){most[r]=p;regions[r].largest=i}}
 return {n,names,lat,lon,region,fame,kind:part.kind,people:part.people,keys,place:Int32Array.from(place),mask,exact,next,countries,byCode,regions}
}

// Letters that are wrong, missing, too many or swapped, up to `most`: of the
// whole key, and of the part of it that has been typed so far.
let rows=[new Uint8Array(64),new Uint8Array(64),new Uint8Array(64)]
const wrong={whole:0,start:0}
function slips(q,k,most){
 const n=q.length,m=min(k.length,n+most)
 let [old,row,now]=rows
 for(let j=0;j<=m;j++)row[j]=j
 for(let i=1;i<=n;i++){
  const c=q.charCodeAt(i-1);let least=now[0]=i
  for(let j=1;j<=m;j++){
   const d=k.charCodeAt(j-1);let v=min(row[j]+1,now[j-1]+1,row[j-1]+(c===d?0:1))
   if(i>1&&j>1&&c===k.charCodeAt(j-2)&&d===q.charCodeAt(i-2))v=min(v,old[j-2]+1)
   now[j]=v;if(v<least)least=v
  }
  if(least>most)return false
  const spare=old;old=row;row=now;now=spare
 }
 let start=99
 for(let j=max(0,n-most);j<=m;j++)start=min(start,row[j])
 wrong.start=start;wrong.whole=m===k.length?row[m]:99
 return start<=most
}

const river=/^ (?:upon|on|am|an|im|in|ob|aan|de|del|della|di|du|do|en|sur|saale|oder)\b/
const far=(at,la,lo)=>{const y=(la-at.lat)*111.2,x=((lo-at.lon+540)%360-180)*111.2*cos(at.lat*.01745);return hypot(x,y)}
const inFilter=(A,f,i)=>f.at?far(f.at,A.lat[i]/1000,A.lon[i]/1000)<60&&i!==f.at.i:f.regions.has(A.region[i])||f.countries.has(A.regions[A.region[i]].country)
const inAll=(A,filters,i)=>{for(const f of filters)if(!inFilter(A,f,i))return false;return true}

// All places that a key may mean: place → [what it is worth, how well the name matches].
// A whole name counts by itself, and fame decides between namesakes. While a name is
// still being typed nobody has said which one it is, so there fame decides nearly alone.
// That goes for whole names of up to four letters too: "san" is hardly San in Mali.
// `said` is what was typed, with its spaces: St. Louis before Saint-Louis, and San José before Sanaa.
function match(A,q,filters,close,said){
 const found=new Map(),n=q.length,{keys,mask,place}=A
 const whole=filters.length?.12:n>4||close?.3:.5,part=filters.length?.3:.5
 const note=(i,v,weight=whole)=>{
  const p=place[i];if(i>=A.n)v*=weight===part?.86:.985
  const s=v-weight*(1-A.fame[p]),was=found.get(p)
  if(s>.2&&!(was&&was[0]>=s)&&(!filters.length||inAll(A,filters,p)))found.set(p,[s,v])
 }
 const spelled=i=>i<A.n?fold(A.names[i]).trim().replace(/\s+/g,' '):''
 const same=(key,v)=>{for(let i=A.exact.get(key)??-1;i>=0;i=A.next[i])note(i,v+(spelled(i)===said?.01:0))}
 same(q,1)
 // Muenchen, Goeteborg, Aarhus.
 const bare=q.replace(/([aou])e/g,'$1').replace(/aa/g,'a');if(bare!==q)same(bare,.98)
 if(close)return found
 const most=n<4?0:n<6?1:n<9?2:3,mine=bits(q),first=q.charCodeAt(0)
 if(n>60)return found
 for(let i=0;i<keys.length;i++){
  if(count(mine&~mask[i])>most)continue
  const k=keys[i],m=k.length
  // Newcastle is Newcastle upon Tyne to all who live around it.
  if(n>4&&m>n&&k.startsWith(q)&&A.kind[place[i]]<1&&spelled(i).startsWith(said+' ')&&river.test(spelled(i).slice(said.length))){note(i,.985);continue}
  if(k.startsWith(q)){if(m>n)note(i,.82+.05*n/m+(spelled(i).startsWith(said+' ')?.05:0),part);continue}
  if(!most||m<n-most)continue
  if(n>5&&k.includes(q))note(i,.42+.2*n/m,.3)
  if(!slips(q,k,most))continue
  const loss=k.charCodeAt(0)===first?0:.08
  if(wrong.whole<=most)note(i,1-1.25*wrong.whole/max(n,m)-loss,filters.length?.12:.3)
  if(m>n&&wrong.start<n/4)note(i,(1-1.5*wrong.start/n)*(.8+.05*n/m)-loss,part)
 }
 return found
}

// What stands behind the name of a place: a country, a state, its letters, or
// a town that it lies in or near.
function where(A,text,{comma,strict}){
 const key=keyOf(text),raw=text.trim(),big=raw===raw.toUpperCase(),f={regions:new Set(),countries:new Set()}
 if(!key)return null
 const code=key.toUpperCase()
 A.countries.forEach((c,i)=>{if(c.keys.includes(key)||key.length===2&&c.code===code&&(big||comma&&!strict))f.countries.add(i)})
 for(const r of A.regions)if(r.key&&(r.key===key||r.short&&r.short.toLowerCase()===key&&(big||!strict)))f.regions.add(r.i)
 if(f.regions.size||f.countries.size)return f
 if(strict)return null
 if(comma||key.length>3){
  A.countries.forEach((c,i)=>{if(c.keys[0].startsWith(key))f.countries.add(i)})
  for(const r of A.regions)if(r.key.startsWith(key))f.regions.add(r.i)
  if(f.regions.size||f.countries.size)return {...f,part:true}
 }
 let best=-1
 for(let i=A.exact.get(key)??-1;i>=0;i=A.next[i]){const p=A.place[i];if(A.fame[p]>.33&&(best<0||A.fame[p]>A.fame[best]))best=p}
 return best<0?null:{at:{i:best,lat:A.lat[best]/1000,lon:A.lon[best]/1000}}
}

const show=(A,i,score,exact)=>{
 const r=A.regions[A.region[i]],c=A.countries[r.country]
 return {name:A.names[i],region:r.name,country:c.name,code:c.code,lat:A.lat[i]/1000,lon:A.lon[i]/1000,kind:kinds[A.kind[i]],size:A.people[i],score:round(1000*min(1,max(0,score)))/1000,exact}
}

// What it is worth to lie d km from the visitor. It decides between namesakes of about
// the same size. Beside Paris in Texas, Paris is still the one in France.
const beside=d=>.07*exp(-d/400)+.04*exp(-d/120)
function search(A,text,{near,limit=6,strict=false}={}){
 const pieces=text.split(',').map(s=>s.trim()).filter(Boolean),got=[]
 if(!pieces.length)return got
 const ask=(name,filters,worth)=>{
  const key=keyOf(name)
  if(!key)return
  for(const [i,[v,m]] of match(A,key,filters,strict,fold(name).trim().replace(/\s+/g,' '))){
   // A town as a place to look near helps only if the name itself is right.
   if(m<.85&&filters.some(f=>f.at))continue
   const s=v-m*(1-worth)+(near?beside(far(near,A.lat[i]/1000,A.lon[i]/1000)):0)
   if(s>.3)got.push({i,s,exact:m>.95&&worth===1})
  }
  if(filters.length)return
  // A country or a state is answered with its capital or its largest town.
  const start=(k,all)=>k===key?1:!strict&&all&&key.length>2&&k.startsWith(key)?.75:0
  A.countries.forEach((c,j)=>{const m=max(...c.keys.map((k,i)=>start(k,!i)));if(m&&c.capital>=0)got.push({i:c.capital,s:m*worth-.06,exact:m===1&&worth===1,kind:'country',name:c.name})})
  for(const r of A.regions){const m=r.key&&start(r.key,true);if(m&&r.largest>=0)got.push({i:r.largest,s:m*worth-.2,exact:m===1&&worth===1,kind:'region',name:r.name})}
 }
 const tail=pieces.slice(1).map(p=>where(A,p,{comma:true,strict}))
 if(strict&&tail.includes(null))return got
 if(pieces.length>1){
  const lost=tail.filter(f=>!f).length
  ask(pieces[0],tail.filter(Boolean),.6**lost*(tail.some(f=>f?.part)?.97:1))
 }
 if(pieces.length<2||!got.length){
  const words=pieces[0].split(/\s+/)
  ask(pieces.join(' '),[],1)
  for(let n=1;n<=min(4,words.length-1)&&pieces.length<2;n++){
   const end=where(A,words.slice(-n).join(' '),{strict});if(end)ask(words.slice(0,-n).join(' '),[end],end.part?.94:.995)
   const start=where(A,words.slice(0,n).join(' '),{strict:true});if(start?.countries.size)ask(words.slice(n).join(' '),[start],.96)
  }
 }
 got.sort((a,b)=>b.s-a.s||a.i-b.i)
 const list=[]
 for(const g of got){
  const q=show(A,g.i,g.s,g.exact)
  if(g.kind){if(g.name===q.name||list.some(o=>o.name===g.name&&o.code===q.code))continue;Object.assign(q,{name:g.name,kind:g.kind,region:g.kind==='region'?'':q.region})}
  // The same place under two of its names, or a town and its island.
  if(list.some(o=>o.lat===q.lat&&o.lon===q.lon&&(o.name===q.name||!g.kind)||keyOf(o.name)===keyOf(q.name)&&far(o,q.lat,q.lon)<20))continue
  list.push(q)
  if(list.length>=limit)break
 }
 return list
}

// A pair of degrees as people copy it: from a map, a link or a table.
const number='([-+−]?\\d{1,3}(?:\\.\\d+)?)',exactly='([-+−]?\\d{1,3}\\.\\d+)'
const degrees='(\\d{1,3}(?:\\.\\d+)?)\\s*(?:°|º|deg|d)?\\s*(?:(\\d{1,2}(?:\\.\\d+)?)\\s*[\'′’]\\s*)?(?:(\\d{1,2}(?:\\.\\d+)?)\\s*(?:"|″|”|\'\'|’’)\\s*)?'
const pairs=[
 [new RegExp('!3d'+exactly+'!4d'+exactly)],[new RegExp('[?&#]m?lat='+number+'&m?lon='+number)],[new RegExp('#map=[\\d.]+/'+number+'/'+number)],
 [new RegExp('@'+number+','+number)],[new RegExp('geo:'+number+','+number)],
 [new RegExp('(?:^|[^\\d.])'+exactly+'°?\\s*(?:[,;/]|%2C|\\s)\\s*(?:\\+|%20)?'+exactly+'(?![\\d.])')],[new RegExp('^\\s*\\(?'+number+'\\s*[,;]\\s*'+number+'\\)?\\s*$')]
]
const compass=new RegExp('(?:^|[^\\w.])'+degrees+'([NS])[\\s,;/]*'+degrees+'([EWO])(?![a-z])','i'),before=new RegExp('(?:^|[^\\w.])([NS])\\s*'+degrees+'[\\s,;/]*([EWO])\\s*'+degrees,'i')
export function coordinates(text){
 let lat,lon,at
 const sum=(d,m=0,s=0)=>+d+m/60+s/3600
 if(at=text.match(compass)){lat=sum(at[1],at[2],at[3])*(/s/i.test(at[4])?-1:1);lon=sum(at[5],at[6],at[7])*(/w/i.test(at[8])?-1:1)}
 else if(at=text.match(before)){lat=sum(at[2],at[3],at[4])*(/s/i.test(at[1])?-1:1);lon=sum(at[6],at[7],at[8])*(/w/i.test(at[5])?-1:1)}
 else for(const [shape] of pairs)if(at=text.match(shape)){[lat,lon]=[at[1],at[2]].map(v=>+v.replace('−','-'));break}
 if(!at||!(abs(lat)<=90&&abs(lon)<=180))return null
 const say=(v,a,b)=>+abs(v).toFixed(4)+'° '+(v<0?b:a)
 return {place:{name:say(lat,'N','S')+', '+say(lon,'E','W'),region:'',country:'',code:'',lat,lon,kind:'point',size:0,score:1,exact:true},from:at.index,to:at.index+at[0].length}
}

// The famous buildings that are modelled for this app are known here by themselves. Who
// types a whole name wants the building, whatever town has the same word. A part of it
// ("skytree") comes after every name that is right, and before all guesses.
const common=new Set('tower bridge cathedral basilica building state great pyramid house st of in at s'.split(' '))
const slip=(a,b)=>{
 if(a===b)return true
 if(min(a.length,b.length)<5||abs(a.length-b.length)>1)return false
 let i=0,j=0
 while(i<a.length&&a[i]===b[i])i++
 while(j<min(a.length,b.length)-i&&a.at(-1-j)===b.at(-1-j))j++
 const x=a.slice(i,a.length-j),y=b.slice(i,b.length-j)
 return x.length<2&&y.length<2||x.length===2&&x===y[1]+y[0]
}
function buildings(text){
 const asked=wordsOf(text),out=[]
 for(const q of famous){
  const name=wordsOf(q.name),place=wordsOf(q.city+' '+q.country),all=[...name,...wordsOf(q.words),...place,'of','in']
  const whole=name.every(w=>asked.some(a=>slip(a,w)))&&asked.every(a=>all.some(w=>slip(a,w)))
  const part=asked.every((a,i)=>name.includes(a)||i===asked.length-1&&a.length>2&&name.some(w=>w.startsWith(a)))&&asked.some(a=>a.length>3&&!common.has(a)&&!place.some(w=>w.startsWith(a)))
  // Its name in another language, if that is one long word: ayasofya.
  const also=asked.length===1&&asked[0].length>6&&!place.includes(asked[0])&&wordsOf(q.words).includes(asked[0])
  if(whole||part||also)out.push({name:q.name,region:q.city,country:q.country==='USA'?'United States':q.country,code:'',lat:q.at[0],lon:q.at[1],kind:'sight',size:0,score:whole?.99:part?.7:.6,exact:whole,building:q.id})
 }
 return out
}
// Which of them a sight of the file is, if any. The square in front is a place of its own.
export function buildingOf({kind,name,lat,lon,building}){
 if(building||kind!=='sight')return building
 const said=wordsOf(name)
 let best,near=.35
 for(const q of famous){
  const d=far({lat,lon},...q.at),all=wordsOf([q.name,q.words,q.city].join(' '))
  const named=said.every(w=>all.includes(w))&&wordsOf(q.name).some(w=>!common.has(w)&&said.includes(w))
  if(d<near&&(named||d<.07&&!/square|piazza|platz/i.test(name))){best=q.id;near=d}
 }
 return best
}

// The places that a text may mean, best first. `size` is a class: a town of
// class s has about 10^(s/2) people, everything else has 0. Above a score of
// .75 the name is right, below .55 it is a guess.
export async function find(text,{near,limit=6}={}){
 text=String(text??'').slice(0,200)
 const pin=coordinates(text)
 if(pin)return [pin.place]
 if(!keyOf(text))return []
 const own=buildings(text),list=search(await atlas(),text,{near,limit})
 if(!own.length)return list
 // The file may have it as well, under the same name or another one.
 for(const q of own)q.score=max(q.score,...list.filter(p=>buildingOf(p)===q.building).map(p=>p.score))
 const others=list.filter(p=>!own.some(q=>q.building===buildingOf(p)||q.exact&&p.kind==='sight'&&far(p,q.lat,q.lon)<.35))
 return [...others,...own].sort((a,b)=>b.score-a.score).slice(0,limit)
}

// Words of a sentence that are also the names of towns. A capital inside the
// sentence makes any of them a name. The first list is never one after "in" or "at" either.
const never=new Set(`rain rainy raining snow snowy snowing fog foggy mist misty haze hazy storm stormy thunder lightning wind windy cloud clouds cloudy clear sun sunny moon stars sky night day morning noon midday afternoon evening midnight dawn dusk sunrise sunset twilight spring summer autumn fall winter january february march april may june july august september october november december today tomorrow yesterday now later first last next before after soon always never once again
a an the of and or but not no yes ok okay it its is are was be been am i me my we us our you your he him his she her they them their this that these those here there where when who what why how which while if then than so as by for from with without within on off up down out into onto over under above below behind near far left right front back top bottom middle center centre between through across along around
make made making take taken go going goes went come coming get give show see look looking turn put set let want need like please help stop start move walk walking run drive fly ride sit stand wait keep hold open close add remove change try play watch find search again more less much many most few some any all none both each every other another same only just very too also even still almost about
one two three four five six seven eight nine ten hundred thousand half double bit lot little big small large tiny huge long short high low tall wide narrow deep fast faster slow slower quick slowly quickly bright brighter dark darker light lights lamp lamps hot cold warm cool warmer cooler wet dry clean dirty new old young good better best bad worse great fine soft hard loud quiet empty full busy calm
red green blue yellow orange pink purple white black grey gray brown golden silver color colour colours
person people man men woman women child children kid kids girl boy crowd dog dogs cat cats bird birds horse car cars bus buses taxi train trains tram bike bikes bicycle boat boats ship plane truck traffic house houses home building buildings tower street streets road roads corner bridge river sea ocean lake beach island mountain mountains hill hills forest tree trees leaf leaves flower flowers grass garden park field wood stone water ice fire smoke glass metal gold window windows door doors roof room wall walls floor table chair bed shop shops market cafe bar restaurant bench sign signs umbrella umbrellas puddle puddles reflection reflections shadow shadows
picture photo photograph photos film movie camera lens focus zoom shot frame view scene place world earth globe space time hour hours minute minutes second seconds week month year speed height eye level ground town city village country side end hello hi thanks thank sorry`.split(/\s+/))
const often=new Set('nice reading bath split cork tours lens deal sale rugby battle halle male lima buffalo phoenix hull rye eye barking poole wells mold bury ware corby stoke'.split(' '))
const leads=new Set('in to at near over from around visit nach bei à en'.split(' '))

// The longest run of words in a sentence that is a place, and what is left of
// the sentence: at its start or its end, after "in", "to" or "at", or with capitals.
export async function spot(text){
 text=String(text??'').slice(0,400)
 const without=(from,to)=>(text.slice(0,from).replace(/(^|\s)(in|to|at|near|over|from|around|nach|bei|à|en)\s*$/i,'$1')+' '+text.slice(to)).replace(/\s+/g,' ').replace(/\s+([,.;!?])/g,'$1').replace(/([,;])(\s*[,;.])+/g,'$1').replace(/^[\s,.;:!?-]+|[\s,;:-]+$/g,'')
 const pin=coordinates(text)
 if(pin)return {place:pin.place,rest:without(pin.from,pin.to)}
 const words=[...text.matchAll(/[^\s,;:!?()"“”]+/g)].map(m=>{const word=m[0].replace(/[.]+$/,s=>m[0].length<5?s:'');return {word,low:word.toLowerCase(),from:m.index,to:m.index+word.length}})
 if(!words.length)return null
 const A=await atlas(),n=words.length,runs=[]
 const capital=w=>/^\p{Lu}/u.test(w.word),other=w=>/^\p{Lo}/u.test(w.word)
 const shout=words.length>2&&words.every(w=>w.word===w.word.toUpperCase()&&!other(w))
 for(let i=0;i<n;i++)for(let j=min(n,i+6);j>i;j--){
  const run=words.slice(i,j),after=i>0&&leads.has(words[i-1].low),named=!shout&&run.some((w,k)=>i+k>0&&capital(w))&&capital(run[0])
  if(i>0&&j<n&&!after&&!named&&!run.every(other))continue
  if(/[;:!?()"“”]|\p{L}{4,}\.\s/u.test(text.slice(run[0].from,run.at(-1).to)))continue
  runs.push({run,after,named,first:i===0&&capital(run[0]),length:j-i,
   // San out of San Fransisco: the name goes on.
   cut:j<n&&!shout&&capital(run.at(-1))&&capital(words[j])&&/^\s+$/.test(text.slice(run.at(-1).to,words[j].from))})
 }
 const common=q=>q.run.every(w=>never.has(w.low)||often.has(w.low)||leads.has(w.low))
 const refused=q=>q.named?false:q.run.every(w=>never.has(w.low)||leads.has(w.low))||!q.after&&common(q)&&n>1||never.has(q.run[0].low)&&(leads.has(q.run.at(-1).low)||q.length>1&&common(q))
 const sure=q=>q.named||q.after||q.first||n===q.length
 runs.sort((a,b)=>b.length-a.length||(b.after||b.named)-(a.after||a.named)||a.run[0].from-b.run[0].from)
 const answer=(q,place)=>({place,rest:without(q.run[0].from,q.run.at(-1).to)})
 for(const q of runs){
  if(refused(q))continue
  const [place]=search(A,text.slice(q.run[0].from,q.run.at(-1).to),{limit:1,strict:true})
  // Without a capital or an "in", only what many people know.
  if(place?.exact!==undefined&&place.score>(q.cut?.9:sure(q)?.66:.8))return answer(q,place)
 }
 // A slip of the pen, but only where a name must stand.
 for(const q of runs)if(q.length<4&&(q.after||q.named||n===q.length)&&!refused(q)&&!common(q)){
  const said=text.slice(q.run[0].from,q.run.at(-1).to)
  if(keyOf(said).length<6)continue
  const [place]=search(A,said,{limit:1})
  if(place?.score>.75&&abs(keyOf(place.name).length-keyOf(said).length)<3)return answer(q,place)
 }
 return null
}

// The search of OpenStreetMap, for streets and for places that the file does
// not have. Its rules: a person has asked for it, one question at a time, not
// more than one in a second, and an answer is not asked for twice.
// Nothing but the text itself is sent.
const answers=new Map(),running=new Map()
let free=0,line=Promise.resolve()
const pause=(ms,signal)=>new Promise((done,stop)=>{
 const end=()=>{clearTimeout(timer);stop(signal.reason)},timer=setTimeout(()=>{signal?.removeEventListener('abort',end);done()},ms)
 signal?.addEventListener('abort',end,{once:true})
})
const drawn={town:'town',city:'town',village:'town',hamlet:'town',municipality:'town',borough:'quarter',suburb:'quarter',quarter:'quarter',neighbourhood:'quarter',island:'island',islet:'island',peak:'mountain',volcano:'mountain',road:'street',house:'address',building:'address',country:'country',state:'region',county:'region',aeroway:'airport',railway:'station',water:'water',river:'water',park:'park',tourism:'sight',historic:'sight'}
async function ask(text,signal){
 const turn=line.then(async()=>{signal?.throwIfAborted();const wait=free-Date.now();if(wait>0)await pause(wait,signal);free=Date.now()+1000})
 line=turn.catch(()=>{})
 await turn
 if(globalThis.navigator?.onLine===false){free=0;throw Error('You are offline. Towns and sights can still be found by name.')}
 let answer
 try{answer=await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&addressdetails=1&q='+encodeURIComponent(text),{signal,credentials:'omit'})}
 catch(error){if(signal?.aborted)throw signal.reason;throw Error('The search of OpenStreetMap cannot be reached. Towns and sights can still be found by name.',{cause:error})}
 if(!answer.ok)throw Error(answer.status===429?'The search of OpenStreetMap is busy. Try again in a minute.':'The search of OpenStreetMap does not answer now.')
 const key=keyOf(text)
 return (await answer.json()).map((r,i)=>{
  const a=r.address??{},name=r.name||r.display_name.split(',')[0]
  return {name,region:a.city??a.town??a.village??a.state??'',country:a.country??'',code:(a.country_code??'').toUpperCase(),lat:+r.lat,lon:+r.lon,kind:drawn[r.addresstype]??drawn[r.category]??'sight',size:0,score:round(100*(.9-.08*i))/100,exact:keyOf(name)===key,credit:'© OpenStreetMap'}
 }).filter(r=>abs(r.lat)<=90&&abs(r.lon)<=180)
}
export async function lookup(text,{near,signal}={}){
 text=String(text??'').trim().replace(/\s+/g,' ').slice(0,200)
 if(!text)return []
 signal?.throwIfAborted()
 const key=text.toLowerCase()
 if(!answers.has(key)){
  // Two who ask the same at once share one question, unless one of them can stop it.
  let going=running.get(key)
  if(!going||signal){going=ask(text,signal);if(!signal){running.set(key,going);going.catch(()=>{}).finally(()=>running.delete(key))}}
  const list=await going
  if(answers.size>99)answers.delete(answers.keys().next().value)
  answers.set(key,list)
 }
 const list=answers.get(key).map(r=>({...r}))
 // Where the person is stays here: it only orders what came back, by one place or so.
 return near?list.map(r=>[r,r.score+.12*exp(-far(near,r.lat,r.lon)/100)]).sort((a,b)=>b[1]-a[1]).map(q=>q[0]):list
}
