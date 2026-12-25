// The field for any place, on elements made up here. Nothing is sent while somebody types,
// Enter means what stands in the field, and OpenStreetMap is asked once and only by choice.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const packed=await readFile(new URL('../dist/places.bin',import.meta.url)),sent=[]
globalThis.fetch=async url=>{
 url=String(url)
 if(url.endsWith('/places.bin'))return new Response(packed)
 sent.push(url)
 return Response.json([{lat:'38.7139',lon:'-9.1334',name:'Rua Augusta',display_name:'Rua Augusta, Lisboa',category:'highway',addresstype:'road',address:{city:'Lisboa',country:'Portugal',country_code:'pt'}}])
}
globalThis.icon=()=>''
const element=()=>({children:[],set:{},setAttribute(k,v){this.set[k]=v},removeAttribute(k){delete this.set[k]},append(...e){this.children.push(...e)},replaceChildren(...e){this.children=e},scrollIntoView(){},select(){}})
globalThis.document={createElement:element}
const field=element(),list=element(),some=element(),root={querySelector:s=>({'#findPlace':field,'#findList':list,'#findIdeas':some})[s]}
const {findBox,builtIn,ideasOf}=await import('../dist/find-box.js'),{find}=await import('../dist/find.js')
const taken=[],key=k=>field.onkeydown({key:k,preventDefault(){},stopPropagation(){}}),until=async f=>{for(let i=0;i<200&&!f();i++)await new Promise(r=>setTimeout(r,10));assert(f())}
findBox(root,{near:()=>({lat:47.6,lon:-122.3}),choose:p=>taken.push(p)})
for(const t of ['l','lis','lisb']){field.value=t;field.oninput()}
await until(()=>list.children.length>1)
assert.equal(list.children[0].children[0].textContent,'Lisbon')
assert.equal(list.set.hidden??list.hidden,false);assert.equal(list.children[0].set['aria-selected'],'true')
// Typed on and Enter before the list has followed.
field.value='kyoto';field.oninput();await key('Enter')
assert.equal(taken[0]?.name,'Kyoto');assert.equal(taken[0].code,'JP');assert(list.hidden)
assert.deepEqual(sent,[],'something was sent while somebody typed')
// A street: the last row, once.
field.value='rua augusta lisboa';field.oninput();await until(()=>list.children.some(li=>li.className==='ask'))
await list.children.find(li=>li.className==='ask').onclick()
await until(()=>list.children[0]?.children[0]?.textContent==='Rua Augusta')
assert.equal(sent.length,1);assert(!/47\.6|122\.3/.test(sent[0]),'the place of the person was sent')
await key('ArrowDown');await key('ArrowUp');list.children[0].onclick();assert.equal(taken[1].name,'Rua Augusta')
await key('Escape')
// Whoever has no town in mind is offered some, and each of them is really there.
assert.equal(some.children.length,5);await some.children[0].onclick();assert.equal(taken[2].name,some.children[0].textContent);assert.equal(taken[2].kind,'town')
for(const said of [0,1,2,3].flatMap(day=>ideasOf(day))){const [p]=await find(said);assert.equal(p.name,said.split(',')[0]);assert(said.endsWith(p.country)||p.name==='Edinburgh',said+' is found in '+p.country)}
// A town that is built in is not loaded a second time, its namesake is.
const [paris]=await find('Paris'),[texas]=await find('Paris, Texas')
assert(builtIn(paris)>=0);assert.equal(builtIn(texas),-1);assert.equal(builtIn(taken[0]),-1)
// A link carries a town of the public list and nothing else that somebody has chosen.
const {linkTo,route}=await import('../dist/share.js'),{generate}=await import('../dist/world.js')
const [lisbon]=await find('Lisbon'),here={...generate(),type:6,key:'a pin',name:'Lisbon',lat:lisbon.lat,lon:lisbon.lon,date:'2026-06-14',hour:15,objects:[],distance:0,target:[4,1.62,9]}
assert.equal(linkTo(here,'https://a.test/'),null,'a pin without a public name went into a link')
const town={name:lisbon.name,lat:lisbon.lat,lon:lisbon.lon},url=linkTo({...here,town},'https://a.test/')
assert.deepEqual(route(new URL(url).search,'streets').town,town)
assert.equal(route('?town=%3Cb%3E&lat=1&lon=2','streets').town,undefined);assert.equal(route('?town=A&lat=1e9&lon=2','streets').town,undefined)
console.log('find-box: typed, chosen, asked once')
process.exit(0)
