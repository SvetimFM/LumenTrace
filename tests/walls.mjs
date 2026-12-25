// Mapped walls: a style is a row of numbers, and the wall that it draws agrees
// with the solid that those numbers describe. The reference here walks along a
// ray in small steps and only asks of a point whether it is inside the wall.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync as read} from 'node:fs'
import {facadeStyles,styleId,substances,substanceId,substanceTable,substanceRow} from '../dist/substance.js'
import {readWall,wallWord} from '../dist/solids.js'
import {engine} from '../dist/world.js'
import {front,yard,yardFrame} from './finish-fixture.mjs'

const load=name=>new WebAssembly.Instance(new WebAssembly.Module(read('dist/'+name+'.wasm')),
 {wasi_snapshot_preview1:{proc_exit(){},random_get(){return 1}}}).exports
const lens=load('lens'),scalar=load('lens-scalar'),table=substanceTable()
const source=JSON.parse(execFileSync(process.env.PYTHON||'python3',['-B','-c',
 "import json,sys\nsys.path.insert(0,'optics')\nimport facade as f\nprint(json.dumps([f.NAMES,f.FIRST_STYLE,f.FIRST_PART,list(f.parts),[r[0] for r in f.rooms],f.FIRST_ROOM]))"],{encoding:'utf8'}))
const [names,firstStyle,firstPart,parts,rooms,firstRoom]=source

// Saved scenes hold these numbers. New ones go to the end.
assert.deepEqual(facadeStyles.map(s=>s.name).slice(0,24),['blank','punched','paired','ribbon','curtain','haussmann','georgian','victorian','brownstone','prewar',
 'loft','modern-panel','zakkyo','danchi','machiya','gothic-venetian','venetian-plain','craftsman','warehouse','brutalist','storefront','church','station','garage'])
assert.deepEqual(rooms.slice(0,39),['none','living','bedroom','kitchen','office','meeting','shop','clothes','grocery','books','restaurant','cafe','bar','bank','pharmacy',
 'salon','hotel','lobby','class','clinic','gym','museum','stage','nave','workshop','stair','cars','store','hall','laundry','electronics','arcade','furniture','florist',
 'bakery','jewellery','gallery','travel','palace'])
for(const s of facadeStyles)assert(s.label.length>5&&s.label!==s.name,s.name+' has no name for visitors')

const slot=(row,name)=>table[row*substanceRow+names.indexOf(name)]
const unit=v=>v.map(x=>x/Math.hypot(...v)),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
// A wall that looks towards +z. x from its middle, y from its foot.
function wall(style,{api=lens,id=1,k=.37,ink=0,w=14,storeys=6,rise=3.1,pitch=0,base=0,d=[0,0,-1],s=[-.4,.6,.7],px=.002,still=0}={}){
 const word=wallWord(id,style,rise,pitch),h=storeys*rise/2,D=unit(d),S=unit(s)
 return (x,y)=>{
   const p=api.wallProbe(word,k,ink,x,y-h,w/2,h,base,...D,...S,px,still)>>2,v=new Float32Array(api.memory.buffer,p*4,15)
   return {ink:[v[0],v[1],v[2]],glass:v[3],sun:v[4]*S[2]+v[5],n:[v[6],v[7],v[8]],x:v[9],y:v[10],bay:v[11],level:v[12],id:v[13],main:v[14]}
 }
}

// Both ends of the code, for everything that fits into it.
for(const s of substances)for(const f of facadeStyles)for(const [rise,pitch] of [[2.4375,0],[3.125,2.625],[7.9375,3.875]]){
 const word=wallWord(s.id,f.id,rise,pitch)
 assert.deepEqual(readWall(word),{substance:s.id,style:f.id,rise,pitch});assert.equal(word,Math.fround(word),'a wall fits into a float')
}
for(const s of substances)assert.equal(wall(styleId('blank'),{id:s.id})(1.234,5).id,s.id)

// How many windows stand across and up. Along a line glass begins that often.
const runs=(f,line,n=6000)=>{let c=0,was=false;for(let i=0;i<n;i++){const g=f(...line((i+.5)/n)).glass>.5;c+=g&&!was;was=g}return c}
const open=styleId('punched')
for(const [w,pitch] of [[6,2.5],[14,2.75],[23.7,3.5]])for(const storeys of [2,5,9]){
 const o={w,pitch,storeys,base:40},f=wall(open,o),bays=Math.round((w-2*slot(firstStyle+open,'corner'))/pitch)
 // Two panes in every window of this style.
 assert.equal(runs(f,t=>[(t-.5)*w,3.1*1.55]),2*bays,w+' m have the wrong number of windows')
 const x=(.5-.5*bays)*(w-2*slot(firstStyle+open,'corner'))/bays+.3
 assert.equal(runs(f,t=>[x,t*3.1*storeys]),storeys,storeys+' storeys have the wrong number of windows')
}

// Doors and shops belong to the street. The same wall above a lower house has none.
for(const name of ['punched','haussmann','georgian','victorian','warehouse','garage']){
 const row=firstStyle+styleId(name),ground=slot(row,'ground')||row,door=slot(ground,'door'),code=slot(door,'leaf')-1
 const leaf=[16,8,0].map(b=>((code>>b&255)/255)**2)
 assert(door>=firstPart&&door<firstPart+parts.length&&slot(door,'panel')>1,name+' has no door')
 const doors=base=>{
   const f=wall(styleId(name),{base,w:20}),seen=new Set()
   for(let i=0;i<4000;i++){
     const q=f((i/4000-.5)*20,1),tone=q.ink[1]/leaf[1]
     if(q.main<.01&&q.glass<.01&&tone>.3&&tone<1.01&&leaf.every((v,c)=>Math.abs(q.ink[c]-tone*v)<1e-3*tone))seen.add(q.bay)
   }
   return seen.size
 }
 assert(doors(0)>0,name+' has no way in');assert.equal(doors(3.1*4),0,name+' has a door in the air')
 // The storey below the first floor differs from the ones above only at the street.
 const row1=[0,3.1*4].map(base=>{const f=wall(styleId(name),{base,w:20});let g=0;for(let i=0;i<900;i++){const a=(i*.7548776662)%1,b=(i*.569840290998)%1;g+=f((a-.5)*20,b*3.1).glass/900}return g})
 if(slot(row,'ground'))assert(Math.abs(row1[0]-row1[1])>.01,name+' has the same ground floor in the air')
}

// The solid that a row describes: depth of the wall at a point in front of or
// behind its plane. Only parts without a railing are modelled.
function body(name,{w=14,storeys=6,rise=3.1}){
 const g=n=>slot(firstStyle+styleId(name),n),corner=g('corner'),bays=Math.round((w-2*corner)/g('pitch')),pitch=(w-2*corner)/bays,hw=.5*Math.min(g('wide'),pitch-g('pier'))
 const [c,r]=[g('centre'),g('radius')],drop=(x,half)=>r?half*(Math.sqrt(r-c*c)-Math.sqrt(Math.max(0,r-(c+Math.min(1,Math.abs(x)/half))**2))):0
 const jamb=g('jamb'),ledge=g('ledge'),stand=g('stand'),sill=g('sill'),reveal=g('reveal'),post=.5*g('pilaster')
 const shelf=level=>level<1||level>=storeys+4?[0,0]:g('first')===level||g('last')===storeys+4-level?[g('slab'),g('out')]:level===1||g('each')?[g('course'),g('proud')]:[0,0]
 return (x,y,z)=>{
   if(z>g('eaves')+1)return false
   const X=x+w/2,j=Math.max(0,Math.min(storeys-1,Math.floor(y/rise))),level=j+4,b=Math.floor((X-corner)/pitch),u=X-corner-(b+.5)*pitch,v=y-j*rise
   if(y>storeys*rise-g('cornice'))return z<g('eaves')
   const head=Math.min(rise-g('drop')-g('fall')*Math.max(0,level-1),sill+g('tall')),inside=b>=0&&b<bays
   const [height,out]=shelf(level)
   if(v<height)return z<out
   if(post&&Math.min(Math.abs(X-corner-Math.round((X-corner)/pitch)*pitch))<post&&z<g('depth'))return true
   if(inside&&Math.abs(u)<hw&&v>sill&&v<head-drop(u,hw))return z<-reveal
   if(inside&&ledge&&Math.abs(u)<hw+jamb+.03&&v>sill-ledge&&v<=sill)return z<stand
   if(inside&&jamb+g('lintel')+ledge>0&&Math.abs(u)<hw+jamb&&v>sill-ledge&&v<head+g('lintel')-drop(u,hw+jamb))return z<stand
   return z<0
 }
}
// First place where a ray enters it, and the way that place faces.
function enter(solid,p,d,from,to){
 const n=Math.ceil((to-from)/.018),at=t=>p.map((v,i)=>v+t*d[i])
 let t=from
 for(let i=0;i<n;i++){
   const next=from+(i+1)*(to-from)/n
   if(solid(...at(next))){
     let a=t,b=next
     for(let k=0;k<14;k++){const m=(a+b)/2;if(solid(...at(m)))b=m;else a=m}
     return at(b)
   }
   t=next
 }
 return null
}
const spread=i=>[(.5+i*.7548776662466927)%1,(.5+i*.5698402909980532)%1]
let worst=0,most=0
for(const name of ['punched','paired','victorian','brownstone','loft','modern-panel','warehouse','brutalist','church','station'])for(const [d,s] of [[[.5,.3,-1],[-.4,.6,.7]],[[-.7,-.4,-1],[-.4,.6,.7]],[[.2,.9,-1],[.5,.35,.6]]]){
 const rise=['church','station'].includes(name)?5.625:3.125,D=unit(d),S=unit(s),solid=body(name,{rise}),f=wall(styleId(name),{rise,base:rise*4,d,s}),g=n=>slot(firstStyle+styleId(name),n)
 let mean=0,want=0,wrong=0,panes=0,missed=0,n=0
 for(let i=0;i<400;i++){
   const [a,b]=spread(i),x=(a-.5)*12.4,y=1+b*(6*rise-2.6),q=f(x,y)
   const p=enter(solid,[x,y,0],D,-1.6/Math.abs(D[2]),2)
   assert(p)
   // Which way it faces: the air next to it. Then whether the sun gets there.
   const e=2e-3,faces=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1]].filter(m=>!solid(p[0]+e*m[0],p[1]+e*m[1],p[2]+e*m[2]))
   if(!faces.length)continue
   const m=faces.find(v=>dot(v,D)<0&&!solid(...p.map((c,i)=>c-1e-3*D[i]+e*v[i])))||faces[0],o=p.map((c,i)=>c+4e-3*m[i])
   const deep=p[2]<-g('reveal')+.004&&g('reveal')>0,light=dot(m,S)>0&&!enter(solid,o,S,.003,3)?dot(m,S):0
   n++
   // Behind the frame lies glass. Its light is another matter, its place is not.
   if(deep!==(q.glass>.5)&&q.glass>.5)missed++
   if(q.glass>.5){
     panes++
     const corner=g('corner'),bays=Math.round((14-2*corner)/g('pitch')),pitch=(14-2*corner)/bays,hw=.5*Math.min(g('wide'),pitch-g('pier'))
     if(deep)assert(Math.abs(2*hw*(q.x-.5)-(p[0]+7-corner-(q.bay+.5)*pitch))<.004&&Math.abs(q.y*rise-(p[1]-Math.floor(p[1]/rise)*rise))<.004,name+' looks into the wrong part of the room')
     continue
   }
   mean+=q.sun;want+=light;wrong+=Math.abs(q.sun-light)>.2
 }
 // What stands out is drawn without its sides, which is all that may differ.
 worst=Math.max(worst,Math.abs(mean-want)/n);most=Math.max(most,wrong/n)
 assert(Math.abs(mean-want)/n<.035,name+' sends back '+mean/n+' of the sun, not '+want/n)
 assert(wrong/n<.07&&missed/n<.02,name+' has '+wrong+' of '+n+' places in the wrong light, '+missed+' without their pane')
 assert(panes>5,name+' shows no glass')
}

// From two millimetres to ten metres a pixel: the same colour, the same glass
// and the same sunlight, for all its bars, railings, shadows and joints.
const area=(f,n,w,h)=>{
 const m=[0,0,0]
 for(let i=0;i<n;i++){const [a,b]=spread(i),q=f((a-.5)*w,b*h),ink=(q.ink[0]+q.ink[1]+q.ink[2])/3;m[0]+=ink/n;m[1]+=q.glass/n;m[2]+=ink*q.sun/n}
 return m
}
const drift=[0,0,0]
for(const {id,name} of facadeStyles)for(const d of [[0,0,-1],[.5,.3,-1],[-1.2,-.5,-1],[.2,1.5,-1]]){
 const near=area(wall(id,{d}),9000,14,18.6)
 for(const px of [.02,.1,.3,1,3,10]){
   const far=area(wall(id,{d,px}),px<1?9000:2500,14,18.6),off=[Math.abs(far[0]/near[0]-1),Math.abs(far[1]-near[1]),Math.abs(far[2]/near[2]-1)]
   off.forEach((v,i)=>drift[i]=Math.max(drift[i],v))
   assert(off[0]<.05&&off[1]<.035&&off[2]<.12,name+' changes from '+near+' to '+far+' at '+px+' m')
 }
}

// The parts of a pixel never add up to more than one, whatever its size.
const rows=new Float32Array(lens.memory.buffer,lens.finishRows(),table.length),kept=rows.slice()
const slots=JSON.parse(execFileSync(process.env.PYTHON||'python3',['-B','-c',
 "import json,sys\nsys.path.insert(0,'optics')\nimport substance\nprint(json.dumps(substance.SLOTS))"],{encoding:'utf8'}))
for(let row=0;row<substances.length;row++){
 for(const c of ['red','green','blue','jtone'])rows[row*substanceRow+slots[c]]=1
 for(const c of ['joint','vary','age','g1.u','g2.u','g3.u'])rows[row*substanceRow+slots[c]]=c==='joint'?-1:0
}
for(let row=firstPart;row<firstStyle+facadeStyles.length;row++)for(const n of ['paint','paint2','leaf','shutter','shutter2','iron','apron'])if(slot(row,n)>=256)rows[row*substanceRow+names.indexOf(n)]=2**24
let most1=0
for(const {id,name} of facadeStyles)for(const px of [.002,.05,.3,2,10])for(let i=0;i<500;i++){
 const [a,b]=spread(i),[u,v]=spread(i+977),q=wall(id,{px,d:[3*u-1.5,3*v-1.5,-1],s:[u-.5,v,.6]})((a-.5)*14,b*18.6),sum=Math.max(...q.ink)+q.glass
 most1=Math.max(most1,sum);assert(sum<1.001&&q.sun<1.0001,name+' sends back '+sum+' at '+px)
}
rows.set(kept)

// One more style is one more row. A running kernel takes it.
const fresh=facadeStyles.length,from=(firstStyle+open)*substanceRow,to=(firstStyle+fresh)*substanceRow
rows.set(rows.slice(from,from+substanceRow),to);rows[to+names.indexOf('cols')]=5;rows[to+names.indexOf('wide')]=2
assert.equal(runs(wall(fresh,{w:14,pitch:2.75,base:40}),t=>[(t-.5)*14,3.1*1.55]),5*5,'five windows of five panes')
rows.fill(0,to,to+substanceRow)

// Both builds of the kernel, bit by bit.
for(const {id} of facadeStyles)for(let i=0;i<60;i++){
 const [a,b]=spread(i),o={px:.0007*4**(i%8),still:i&1,base:3.1*(i%3),k:a,pitch:i%4?0:2.5,d:[2*a-1,1.5*b-.7,-1]},x=(b-.5)*14,y=a*18.6
 assert.deepEqual(wall(id,o)(x,y),wall(id,{...o,api:scalar})(x,y))
}

// In the evening as many windows have light as the wall says, sevenths of them.
const cam=engine(new WebAssembly.Module(read('dist/lens.wasm'))),atlas=read('dist/type.bin'),glow=lit=>{
 const s=yard({az:1,alt:-.5,hour:20,yaw:0,pitch:0,target:[0,9,0],distance:0,lens:24,sunMode:6}),W=60,H=40
 const f=yardFrame(s,[front(0,18,22,18.6,{style:open,lit,yaw:Math.PI,base:0})])
 cam.upload(f.geometry,f.dynamic,atlas);cam.set(f.params)
 const film=cam.batch(W,H,0,H,0,6);let bright=0
 for(let i=0;i<W*H;i++)bright+=film[3*i+1]/6/W/H
 return bright
}
const evening=[0,2,4,7].map(glow)
assert(evening.every((v,i)=>!i||v>1.15*evening[i-1]),'rooms do not follow the share of light: '+evening)
assert(Math.abs((evening[2]-evening[0])/(evening[3]-evening[0])-4/7)<.2,'four sevenths of the windows give '+evening)
// One more kind of room is two more numbers.
{
 const Instance=WebAssembly.Instance;let own
 WebAssembly.Instance=function(...a){const made=new Instance(...a);own=made.exports;return made}
 const eye=engine(new WebAssembly.Module(read('dist/lens.wasm')));WebAssembly.Instance=Instance
 const sheet=new Float32Array(own.memory.buffer,own.finishRows(),table.length),at=n=>(firstRoom+(n>>2))*substanceRow+16*(n%4)
 const s=yard({az:1,alt:-.5,hour:20,yaw:0,pitch:0,target:[0,9,0],distance:0,lens:24,sunMode:6}),W=90,H=60
 // Near enough to see the furniture.
 const look=program=>{
   const f=yardFrame(s,[front(0,4,22,18.6,{style:open,lit:7,program,yaw:Math.PI})])
   eye.upload(f.geometry,f.dynamic,atlas);eye.set(f.params)
   return eye.batch(W,H,0,H,0,2)
 }
 const shop=rooms.indexOf('shop'),next=rooms.length,before=look(next)
 sheet[at(next)]=sheet[at(shop)];sheet[at(next)+1]=sheet[at(shop)+1]
 const after=look(next)
 assert.notDeepEqual(before,after,'a new room looks like nothing');assert.deepEqual(after,look(shop),'a new room is not what its numbers say')
}
// The glow of the street ends somewhere up a wall, but nowhere at a line. The wall
// is of paint, which carries no years. A wall of stone has dust in the corner at
// its foot and a splash zone above it (soil in optics/facade.wgsl): a dark seam of
// some centimetres just where the glow is strongest. That line is dirt, not light,
// and tests/street-wear.mjs keeps it.
{
 const s=yard({az:1,alt:-.5,hour:20,yaw:0,pitch:0,target:[0,9,0],distance:0,lens:24,sunMode:6}),W=16,H=160,rows=[]
 const f=yardFrame(s,[front(0,18,14,18.6,{style:styleId('blank'),id:substanceId('paint'),yaw:Math.PI-.7})])
 cam.upload(f.geometry,f.dynamic,atlas);cam.set(f.params)
 const film=cam.batch(W,H,0,H,0,16)
 for(let y=0;y<H;y++){let sum=0;for(let x=6;x<10;x++){if(cam.pick(x+.5,y+.5,W,H,true)[5]!==1)sum=NaN;sum+=film[3*(y*W+x)+2]/64}rows.push(sum)}
 const steps=rows.slice(1).map((v,i)=>Math.abs(v-rows[i])).filter(Number.isFinite),high=Math.max(...rows.filter(Number.isFinite))
 assert(steps.length>100&&rows.find(Number.isFinite)<.3*high,'the wall has no glow')
 assert(Math.max(...steps)<.08*high,'the glow has an edge of '+(Math.max(...steps)/high).toFixed(3))
}
console.log('Walls passed. Sunlight within',worst.toFixed(3),'of the solid,',(100*most).toFixed(1)+'% of places differ. From 2 mm to 10 m: colour',(100*drift[0]).toFixed(1)+'%, glass',drift[1].toFixed(3)+', sunlight',(100*drift[2]).toFixed(1)+'%. At most',most1.toFixed(3))
