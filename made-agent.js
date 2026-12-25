// What an agent, a sentence or a script can say about the things that are made: the
// actions make, remake and unmake of lumen_edit, and the list that lumen_inspect shows.
// They write the same records as a hand does (dist/made.js).
import {add,change,remove,at,named,kinds,offer,sizeOf,boxOf,stand,spare,complete,makerOf,LIMIT} from './made.js?v=e4181a4310c5'
import {frameBasis,lensCentre} from './spatial.js?v=e4181a4310c5'
import {thrown} from './throw.js?v=e4181a4310c5'
import {substanceId} from './substance.js?v=e4181a4310c5'
const {max,min,hypot,round,PI,cos,sin}=Math
const number=(minimum,maximum,description)=>({type:'number',minimum,maximum,description})
export const madeActions=['make','remake','unmake','throw']
export const madeProperties={
 what:{type:'string',minLength:1,maxLength:80,description:'For make: what to put there, in plain words or as kind:name. "armchair", "a red double decker", "shape:box", "text:Hello". The stage lists the kinds.'},
 velocity:{type:'array',items:number(-60,60),minItems:3,maxItems:3,description:'For throw: metres a second to the east, up and north. [0,0,0] lets it fall. Default: away from the camera, as far as a hand throws.'},
 made:{type:'integer',minimum:1,description:'The id of a made thing, for remake, unmake and throw. The stage lists them.'},
 size:{anyOf:[number(.01,200,'A factor of its real size.'),{type:'array',items:number(.01,500),minItems:3,maxItems:3,description:'Width, height and depth in metres, for shapes.'}]},
 count:{type:'integer',minimum:1,maximum:2000,description:'For make: so many of them.'},
 layout:{type:'string',enum:['row','ring','grid','scatter'],description:'How several stand: in a row to the right, a ring, a grid or scattered. Default row.'},
 spacing:number(.05,200,'Metres between several, from middle to middle. Default: a little more than their width.'),
 does:{type:'object',description:'What it does by itself: {spin:rpm}, {path:[[x,y,z],…],speed,loop}, {light:lumens,kelvin}.'},
}
const linear=text=>{
 const m=/^#?([0-9a-f]{6})$/i.exec(text??'')
 if(!m)throw Error('Give a colour as #rrggbb.')
 return [0,2,4].map(i=>(parseInt(m[1].slice(i,i+2),16)/255)**2)
}
// The words of a colour that people use in a sentence.
export const colours={red:'#c8281e',green:'#3c8c46',blue:'#2f5fc4',yellow:'#e8c532',orange:'#e07a22',purple:'#7a3fa6',pink:'#e88aa8',white:'#f2f0ea',black:'#1c1c1e',
 grey:'#8a8a8a',gray:'#8a8a8a',brown:'#7a5234',gold:'#d4a83a',silver:'#c4c6c8',turquoise:'#3fb8b0',beige:'#d8c8a8'}
// What a text means: a record's what, and the colour that it names.
export function meant(text){
 if(/^[a-z]+:./.test(text)&&kinds().includes(text.split(':',1)[0]))return {what:text}
 const words=text.toLowerCase().split(/\s+/),tone=words.find(w=>colours[w])
 const [best]=named(tone?words.filter(w=>w!==tone).join(' '):text)
 if(!best||best.score<.3)throw Error('Nobody here can make "'+text+'". Kinds: '+kinds().join(', ')+'. Try a plainer name.')
 return {what:best.what,colour:tone?linear(colours[tone]):undefined}
}
// The place for something new: where the agent says, or on the ground ahead.
function placeOf(s,p,size,reach){
 if([p.x,p.y,p.z].some(v=>v!==undefined)){
   const x=p.x??s.target[0],z=p.z??s.target[2]
   return [x,p.y??stand(s,null,x,z),z]
 }
 const [forward]=frameBasis(s),flat=hypot(forward[0],forward[2])||1,away=p.depth??max(3,2.2*max(...size),1.5*reach+2)
 const [x,z]=spare(s,s.target[0]+forward[0]/flat*away,s.target[2]+forward[2]/flat*away,reach)
 return [x,stand(s,null,x,z),z]
}
export function editMade(s,input,view={}){
 const {action,made:id,...p}=input
 if(s.type!==6)throw Error('Things are made in a street. Open a city or a place first.')
 if(action==='unmake'){
   if(!at(s,id))throw Error('No made thing has the id '+id+'.')
   remove(s,id)
   return s
 }
 const patch={}
 if(p.colour!==undefined)patch.colour=p.colour==='original'?undefined:linear(colours[p.colour]??p.colour)
 if(p.substance!==undefined){
   if(p.substance!=='original'&&substanceId(p.substance)===undefined)throw Error('No such substance: '+p.substance)
   patch.matter=p.substance==='original'?undefined:p.substance
 }
 if(p.size!==undefined)patch.size=p.size
 if(p.does!==undefined)patch.does=p.does
 if(action==='remake'){
   const r=at(s,id)
   if(!r)throw Error('No made thing has the id '+id+'.')
   if(p.what!==undefined)Object.assign(patch,meant(p.what),patch)
   if(p.angle!==undefined)patch.turn=[p.angle*PI/180,r.turn[1],r.turn[2]]
   if([p.x,p.y,p.z].some(v=>v!==undefined))patch.at=[p.x??r.at[0],p.y??r.at[1],p.z??r.at[2]]
   change(s,id,patch)
   return s
 }
 if(action==='throw')return throwMade(s,id,p,patch)
 if(!p.what)throw Error('Say what to make, as in what:"armchair".')
 const first={...meant(p.what),...patch},size=sizeOf(first.what).map(v=>v*(typeof first.size==='number'?first.size:1))
 const real=Array.isArray(first.size)?first.size:size,yaw=p.angle!==undefined?p.angle*PI/180:s.yaw+PI
 const bad=makerOf(first.what)?.check?.(first)?.error
 if(bad)throw Error(bad)
 const count=p.count??1,gap=p.spacing??max(.3,1.25*max(real[0],.2))
 if((s.made?.length??0)+count>LIMIT)throw Error('This place holds '+LIMIT+' made things.')
 const places=arrange(p.layout??'row',count,gap,yaw),own=hypot(real[0],real[2])/2
 const [x,y,z]=placeOf(s,p,real,places.reduce((far,[u,v])=>max(far,hypot(u,v)),0)+own)
 const records=places.map(([u,v,turn])=>{
   const X=x+u,Z=z+v
   return {...first,at:[X,p.y??stand(s,null,X,Z),Z],turn:[turn,0,0]}
 })
 add(s,records)
 return s
}
// Throws something that lies there, or something new out of the hand of whoever looks.
// It falls, rolls, breaks and comes to rest by itself while the clock runs.
function throwMade(s,id,p,patch){
 const [f,r,u]=frameBasis(s),eye=lensCentre({...s,distance:s.distance??0}),given=[p.x,p.y,p.z].some(v=>v!==undefined)
 const from=p.x!==undefined||p.z!==undefined?placeOf(s,p,[1,1,1],0):eye.map((v,i)=>v+.7*f[i]+.2*r[i]-.25*u[i])
 if(id!==undefined){
   if(!at(s,id))throw Error('No made thing has the id '+id+'.')
   if(given)change(s,id,{at:from})
 }else{
   if(!p.what)throw Error('Say what to throw, as in what:"basketball".')
   if((s.made?.length??0)>=LIMIT)throw Error('This place holds '+LIMIT+' made things.')
   ;[id]=add(s,{...meant(p.what),...patch,at:from,turn:[p.angle!==undefined?p.angle*PI/180:s.yaw,0,0]})
 }
 const v=p.velocity??[8*f[0],8*f[1]+2,8*f[2]],l=hypot(v[0],v[2])
 thrown(s,id,v,l>.5?[.6*v[2],0,-.6*v[0]]:[0,0,0])
 return s
}
// Places about a middle for so many: [east, north, yaw].
export function arrange(layout,count,gap,yaw=0,seed=1){
 const out=[],c=cos(yaw),d=sin(yaw)
 if(layout==='ring'){
   const radius=count<2?0:max(gap*count/(2*PI),gap*.6)
   for(let i=0;i<count;i++){const a=2*PI*i/count;out.push([radius*sin(a),radius*cos(a),a+PI])}
 }else if(layout==='grid'){
   const side=Math.ceil(Math.sqrt(count))
   for(let i=0;i<count;i++){const u=(i%side-(side-1)/2)*gap,v=((i/side|0)-(Math.ceil(count/side)-1)/2)*gap;out.push([u*c+v*d,v*c-u*d,yaw])}
 }else if(layout==='scatter'){
   // The same every time: a lattice of sunflower seeds, each turned its own way.
   const radius=gap*Math.sqrt(count)*.6
   for(let i=0;i<count;i++){const r=radius*Math.sqrt((i+.5)/count),a=i*2.39996323+seed;out.push([r*sin(a),r*cos(a),(a*7.13)%(2*PI)])}
 }else for(let i=0;i<count;i++){const u=(i-(count-1)/2)*gap;out.push([u*c,-u*d,yaw])}
 return out
}
const r3=v=>+v.toFixed(3)
// What stands there, for lumen_inspect: the nearest hundred, and what can be made.
export function describeMade(s){
 if(s.type!==6)return undefined
 const list=s.made??[],[x,,z]=s.target
 const near=list.length>100?[...list].sort((a,b)=>hypot(a.at[0]-x,a.at[2]-z)-hypot(b.at[0]-x,b.at[2]-z)).slice(0,100):list
 return {count:list.length,limit:LIMIT,
   things:near.map(r=>({id:r.id,what:r.what,at:r.at.map(r3),angle:r3(r.turn[0]*180/PI),size:r.size,...(r.colour&&{colour:'#'+r.colour.map(v=>round(255*Math.sqrt(min(1,v))).toString(16).padStart(2,'0')).join('')}),...(r.matter&&{substance:r.matter}),...(r.does&&{does:r.does})})),
   ...(list.length>near.length&&{shown:'the nearest 100'}),
   kinds:Object.fromEntries(kinds().map(k=>[k,offer(k).length>40?offer(k).length+' names, such as '+offer(k).slice(0,12).map(n=>n.name).join(', '):offer(k).map(n=>n.name).join(', ')])),
   ready:complete(s)}
}
