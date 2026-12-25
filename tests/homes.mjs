// Flats that nobody has seen twice. 500 of them are laid out, shared among their people
// and furnished: all are different, one gets from the door to every way, the bed, the
// stove and the basin, and nothing stands before a window that is higher than its sill.
import assert from 'node:assert/strict'
import {household,share,dress,roomKinds,kindNamed,planOf} from '../dist/homes.js'
import {kinds} from '../dist/things.js'
import {rng} from '../dist/world.js'
const {min,max,floor,hypot}=Math
const BODY=.34,countries=['fr','uk','us','jp','it',''],FLATS=+(process.env.FLATS??500)

// A flat: a hall with ways to all the others, which have their door in the front wall.
function layout(i){
 const random=rng(i*7919+13),area=20+random()*random()*110,rooms=[],make=(w,d,o)=>{rooms.push({w,d,area:w*d,windows:0,...o})}
 make(1.3+random()*.8,2.4+random()*2.6,{entry:true})
 make(1.7+random()*.7,2.1+random()*.9,{wet:true})
 if(area>60)make(1.05+random()*.3,1.55+random()*.4,{wet:true})
 if(area>85)make(1.6+random(),1.8+random(),{wet:true})
 for(let left=area-10;left>7;){const w=2.7+random()*1.9,d=2.9+random()*2;make(w,d,{windows:1+(random()<.4),front:random()<.5});left-=w*d}
 return {area,rooms,random}
}
function walls(r,random,country,rooms){
 const u=.55+random()*max(0,r.w-1.1),a=-u,b=r.w-u,windows=[],ways=[]
 for(let k=0;k<r.windows;k++){
   const wide=min(.9+random()*.6,r.w/r.windows-.3),from=a+r.w*(k+.5)/r.windows-wide/2
   windows.push({side:'back',from,to:from+wide,sill:country==='fr'&&random()<.4?.1:.8+random()*.2,head:2.1+random()*.2})
 }
 // The ways out of the hall, along its two sides and at its end.
 if(r.entry)for(let k=0,n=min(4,rooms.length-1);k<n;k++){const side=k%2?'left':'right',m=.75+floor(k/2)*max(1,r.d-1.5);if(m+.42<r.d)ways.push({side,from:m-.4,to:m+.4})}
 else if(r.windows&&random()<.2)ways.push({side:random()<.5?'left':'right',from:.9,to:1.7})
 return {a,b,d:r.d,top:2.4+floor(random()*4)*.25,door:{u:0,half:.4,tall:2.03},windows,ways}
}
// Whoever is .68 m wide walks from the door: another count than the one of furnish().
function walk(room,all){
 const S=.05,n=Math.ceil((room.b-room.a)/S),m=Math.ceil(room.d/S),shut=new Uint8Array(n*m),seen=new Uint8Array(n*m),r=BODY-.02
 const block=([p,q,s,t])=>{for(let j=max(0,floor((s-r)/S));j<min(m,(t+r)/S);j++)for(let i=max(0,floor((p-r-room.a)/S));i<min(n,(q+r-room.a)/S);i++){const u=room.a+(i+.5)*S,v=(j+.5)*S;if(hypot(max(p-u,0,u-q),max(s-v,0,v-t))<r)shut[j*n+i]=1}}
 for(const g of all.groups)for(const q of g.own)if(q.r)block(q.r)
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){const u=room.a+(i+.5)*S,v=(j+.5)*S;if(u-room.a<r||room.b-u<r||room.d-v<r||v<r&&Math.abs(u)>.12)shut[j*n+i]=1}
 const queue=[floor(-room.a/S)]
 seen[queue[0]]=1
 for(let k=0;k<queue.length;k++){const c=queue[k],i=c%n;for(const o of [i?c-1:-1,i<n-1?c+1:-1,c-n,c+n])if(o>=0&&o<n*m&&!shut[o]&&!seen[o]){seen[o]=1;queue.push(o)}}
 return (u,v,far)=>{for(let j=max(0,floor((v-far)/S));j<min(m,(v+far)/S);j++)for(let i=max(0,floor((u-far-room.a)/S));i<min(n,(u+far-room.a)/S);i++)if(seen[j*n+i])return true;return false}
}
const places=new Set(),lists=new Set(),people=new Set(),used={},wrong=[]
let rooms=0,things=0,time=0,ways=0,lacking=0,wanted=0,walked=0,shapes=0
const text=o=>o.items.map(q=>[q.name,q.f.colour,q.u.toFixed(2),q.v.toFixed(2),floor(q.turn)].join()).join(' ')
for(let i=0;i<FLATS;i++){
 const country=countries[i%6],{area,rooms:list,random}=layout(i),home=household(i*104729+7,{use:'flats',country,area,year:1870+i*37%150,storey:1+i%6}),names=share(list,home)
 people.add(home.who)
 assert.equal(names.length,list.length);assert.equal(names[0],'hall')
 // To cook, to sleep, to wash.
 const has=test=>names.some(n=>test.test(n))
 assert(has(/^kitchen|^studio(\.wash)?$/)&&has(/bed|studio/)&&has(/^bath$|wash/),'flat '+i+': '+names)
 const place=[],own=[]
 for(const [k,name] of names.entries()){
   assert(roomKinds[name],'no such kind of room: '+name)
   used[name]=(used[name]??0)+1
   const room={...walls(list[k],random,country,list),seed:i*64+k,country,posts:[]},t=process.cpuUsage().user,all=dress(room,name,home)
   time+=(process.cpuUsage().user-t)/1000;rooms++;things+=all.items.length;shapes+=all.groups.length
   place.push(text(all));own.push(all.items.map(q=>q.name).sort().join())
   if(i%50===0)assert.equal(text(dress(room,name,home)),place.at(-1),'the same room twice')
   wanted+=(kindNamed(name).needs??[]).length;lacking+=all.missing.length
   for(const m of all.missing)wrong.push(`flat ${i} ${name} ${list[k].w.toFixed(2)}x${list[k].d.toFixed(2)}: no ${m.split('|')[0]}`)
   const walker=i%5?null:walk(room,all)
   if(walker)walked++
   for(const w of room.ways){
     const u=w.side==='left'?room.a+.5:room.b-.5,v=(w.from+w.to)/2
     ways++;assert(all.reached(u,v),`flat ${i} ${name}: a way is shut`);if(walker)assert(walker(u,v,.12),`flat ${i} ${name}: nobody gets to a way`)
     // And .5 m before it stands nothing.
     for(const g of all.groups)for(const q of g.own)if(q.r)assert(!(q.r[2]<w.to-.05&&q.r[3]>w.from+.05&&(w.side==='left'?q.r[0]<room.a+.5:q.r[1]>room.b-.5)),`flat ${i} ${name}: ${q.name} stands in a way`)
   }
   if(walker)for(const g of all.groups)for(const q of g.own)if(q.r&&/^(kitchen\.(sink|hob)|basin|toilet|bed|bunk|cot|shower|bathtub)/.test(q.name)){
     let near=false
     for(let s=0;s<=1&&!near;s+=.1){const u=q.r[0]+(q.r[1]-q.r[0])*s,v=q.r[2]+(q.r[3]-q.r[2])*s;near=walker(u,q.r[2]-.4,.12)||walker(u,q.r[3]+.4,.12)||walker(q.r[0]-.4,v,.12)||walker(q.r[1]+.4,v,.12)}
     if(!near)wrong.push(`flat ${i} ${name}: nobody gets to ${q.name}`)
   }
   // What lies on a desk or a worktop may be there.
   const lying=new Set(all.groups.flatMap(g=>[...g.on,...g.own.filter(q=>q.y>.3&&q.y<1)]))
   for(const w of room.windows)for(const q of all.items){
     if(lying.has(q)||/^curtain|^blind|^radiator|^sill|^rug|^air|^lamp/.test(q.name))continue
     const S=Math.abs(Math.sin(q.turn*Math.PI/180)),C=Math.abs(Math.cos(q.turn*Math.PI/180)),[p,s,e,f]=q.o.box,half=[(s-p)/2*C*q.su+(f-e)/2*S,(s-p)/2*S*q.su+(f-e)/2*C]
     // Beds may end before a window that goes down to the floor, where there is no other place.
     const deep=/^bed/.test(q.name)&&w.sill<.4?.1:.42
     if(q.y+q.o.high>w.sill+.02&&q.y<w.head&&q.u+half[0]*.8>w.from&&q.u-half[0]*.8<w.to&&q.v+half[1]*.8>room.d-deep)wrong.push(`flat ${i} ${name}: ${q.name} before a window`)
   }
   // One clock tells the time, and one thing to wash in is enough.
   for(const n of ['clock.ball','clock.floor','toilet','shower','kitchen.sink','paper.holder'])assert(all.items.filter(q=>q.name===n).length<2,`flat ${i} ${name} has more than one ${n}`)
   for(const q of all.items)if(q.u<room.a-.06||q.u>room.b+.06||q.v>room.d+.06||q.v<-.06)wrong.push(`flat ${i} ${name}: ${q.name} in the wall`)
 }
 places.add(place.join('\n'));lists.add(own.join('\n'))
}
assert.equal(places.size,FLATS,'two flats have the same things in the same places')
assert(lists.size>=FLATS-2,`${FLATS-lists.size} flats have the things of another one`)
assert(wrong.length<=rooms*.005,wrong.length+' things are wrong:\n'+wrong.slice(0,20).join('\n'))
assert(things/rooms>9)
// Rooms of every kind can be furnished, in any house that has them.
for(const name of Object.keys(roomKinds))for(let i=0;i<6;i++){
 const home=household(i*31+5,{use:['office','hospital','school','hotel','flats','clinic'][i],country:countries[i],area:80}),w=3+i*.7,all=dress({a:-w/2,b:w/2,d:3+i*.8,top:2.7,door:{u:0,half:.42,tall:2.05},seed:i,country:countries[i]},name,home)
 assert(all.hung.some(q=>q.o.row.light),name+' has a lamp');assert(all.look.floor&&all.look.walls&&all.look.ceil&&all.look.kelvin,name)
 for(const q of all.items)assert(kinds[q.name])
}
// Many manners of the rooms that everybody has.
const manners=name=>new Set(Array.from({length:400},(_,i)=>{const home=household(i*17+3,{country:countries[i%6],area:40+i%70,year:1900+i%110});return planOf(name,home,{w:4,d:5,top:2.7,seed:i}).replace(/\$[0-9a-f|]+|=[a-z-]+/g,'').split('\n').slice(0,3).join()})).size
for(const [name,n] of Object.entries({living:10,bedroom:10,kitchen:10,studio:10,hall:10,bath:8,child:8,study:8}))assert(manners(name)>=n,name+': '+manners(name))
assert(people.size>=25);assert(time/rooms<6)
console.log(FLATS,'flats of',people.size,'households:',places.size,'different in their things and places,',lists.size,'in their things;',rooms,'rooms of',Object.keys(used).length,'kinds,',(things/rooms).toFixed(1),'things and',(time/rooms).toFixed(2),'ms each;',ways,'ways free,',lacking,'of',wanted,'needs not met,',wrong.length,'faults, walked through',walked,';',Object.keys(roomKinds).length,'kinds known')
if(wrong.length)console.log(wrong.slice(0,12).join('\n'))
