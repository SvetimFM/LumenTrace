// What years leave on a road, on a pavement and on a wall. Every mark has a cause and a place:
// wheels polish two tracks in a lane, engines drip between them, rain splashes
// the foot of a wall, runs down from the ends of a sill and comes down in a pipe. None of it may
// change how bright a street is as a whole, and all of it fades before it is
// narrower than a pixel.
import strict from 'node:assert/strict'
// ALL=1 lists every check that fails instead of stopping at the first: for tuning.
const failed=[],soft=f=>(...a)=>{try{f(...a)}catch(e){failed.push(e.message.split('\n')[0])}}
const assert=process.env.ALL?Object.assign(soft(strict),{equal:soft(strict.equal),deepEqual:soft(strict.deepEqual)}):strict
import {readFileSync as read} from 'node:fs'
import {facadeStyles,substances,substanceId,substanceTable,substanceRow} from '../dist/substance.js'
import {wallWord} from '../dist/solids.js'
import {engine,pack} from '../dist/world.js'
import {tree} from '../dist/streets.js'
import {yard,yardFrame} from './finish-fixture.mjs'

const load=name=>new WebAssembly.Instance(new WebAssembly.Module(read('dist/'+name+'.wasm')),
 {wasi_snapshot_preview1:{proc_exit(){},random_get(){return 1}}}).exports
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length
const spread=a=>{const m=mean(a);return Math.sqrt(mean(a.map(v=>(v-m)**2)))}
const styleId=name=>facadeStyles.findIndex(s=>s.name===name)

for(const name of process.env.KERNELS?.split(',')??['lens','lens-scalar']){
 const api=load(name)
 const road=(x,z,{age=1,sealed=1,half=3.25,f=.004,still=0}={})=>{
   const p=api.roadProbe(age,sealed,x,z,half,f,f,still)>>2,v=new Float32Array(api.memory.buffer,p*4,3)
   return {tone:v[0],paint:v[1],polish:v[2]}
 }
 // Two lanes of 3.25 m. Their middles lie 1.625 m from the middle of the road.
 const along=(x,o)=>Array.from({length:4000},(_,i)=>road(x,.173*i+.05,o))
 const tones=(x,o)=>along(x,o).map(r=>r.tone)

 // A road is as bright as before. Its marks are a few percent of it.
 const all=[]
 for(let x=-3.2;x<3.25;x+=.05)all.push(...Array.from({length:700},(_,i)=>road(x,.97*i+.3).tone))
 assert(Math.abs(mean(all)-.97)<.035,name+': a worn road is '+mean(all)+' of a new one')
 assert(spread(all)>.05&&spread(all)<.16,name+': the marks of a road are '+spread(all))
 assert(Math.min(...all)>=.2&&Math.max(...all)<1.7,name+': tones from '+Math.min(...all)+' to '+Math.max(...all))

 // Wheels polish the stone where they run, and oil darkens the middle of a lane.
 const track=mean(tones(1.625+.8)),other=mean(tones(-1.625-.8)),middle=mean(tones(1.625)),between=mean(tones(1.625+.4))
 assert(track>middle+.08&&other>middle+.08,name+': tracks '+track+' '+other+' around a middle of '+middle)
 assert(track>between&&between>middle,name+': tone between track and middle is '+between)
 assert(mean(along(1.625+.8).map(r=>r.polish))>.7&&mean(along(1.625).map(r=>r.polish))<.1,name+': polish '+mean(along(1.625+.8).map(r=>r.polish))+' in a track, '+mean(along(1.625).map(r=>r.polish))+' beside it')
 // Dust lies along the kerb.
 assert(mean(tones(3.2))<mean(tones(2.9))-.04,name+': the gutter is as clean as the lane')

 // A new road has none of this, and a half worn one half of it.
 for(const x of [-2.4,0,1.6,3.1])for(const z of [3,57.7,412]){
   assert.deepEqual(road(x,z,{age:0}),{tone:1,paint:1,polish:0})
   const whole=road(x,z).tone,part=road(x,z,{age:.5}).tone
   if(whole>.2)assert(Math.abs(part-1-.5*(whole-1))<1e-5,name+': half the years are not half the wear')
 }

 // Cracks filled with bitumen cross the road every few metres: narrow and dark.
 let cracks=0,was=false
 for(let i=0;i<60000;i++){
   const dark=road(.3,.005*i).tone<.62*road(.3,.005*i+.06).tone
   cracks+=dark&&!was;was=dark
 }
 assert(cracks>=12&&cracks<=45,name+': '+cracks+' cracks on 300 m')
 // Covers of shafts: a disc of iron of 600 mm in a brighter collar.
 let covers=0,collars=0
 for(let z=0;z<600;z+=.05)for(let x=-3.2;x<3.25;x+=.05){
   const r=road(x,z,{f:.05}).tone
   covers+=r<.56;collars+=r>1.38
 }
 const disc=Math.PI*.3**2/.05**2,found=covers/disc
 assert(found>6&&found<18,name+': '+found+' covers on 600 m')
 assert(collars>.5*covers&&collars<1.4*covers,name+': collars '+collars+' around covers '+covers)

 // From far away a road is even, and still as bright.
 for(const [f,most] of [[.004,1],[.5,.09],[4,.03],[40,.012]]){
   const far=[]
   for(let x=-3;x<3.2;x+=.37)far.push(...Array.from({length:500},(_,i)=>road(x,1.37*i,{f}).tone))
   assert(spread(far)<most,name+': at '+f+' m a pixel the marks are '+spread(far))
   assert(Math.abs(mean(far)-mean(all))<.035,name+': at '+f+' m a pixel the road is '+mean(far)+' and near '+mean(all))
 }
 // A still and a moving picture show the same road.
 for(const f of [.002,.03,.4]){
   const a=[],b=[]
   for(let x=-3;x<3.2;x+=.21)for(let i=0;i<400;i++){a.push(road(x,.77*i,{f,still:1}).tone);b.push(road(x,.77*i,{f}).tone)}
   assert(Math.abs(mean(a)-mean(b))<.004,name+': rest '+mean(a)+' and motion '+mean(b)+' at '+f)
 }
 // Paint chips off, most where wheels cross it, and never all of it.
 const paint=x=>mean(along(x).map(r=>r.paint))
 assert(paint(1.625+.8)<paint(1.625)-.03&&paint(1.625)<.97&&paint(1.625+.8)>.6,name+': paint '+paint(1.625+.8)+' in a track, '+paint(1.625)+' beside it')

 // A pavement: gum trodden flat, what was spilled, and dust.
 const walk=(x,z,{age=1,f=.002,still=0}={})=>new Float32Array(api.memory.buffer,api.roadProbe(age,1,x,z,3.25,f,f,still),4)[3]
 const stone=[]
 for(let i=0;i<300;i++)for(let j=0;j<300;j++)stone.push(walk(40+.01*i,7+.01*j))
 const level=mean(stone),gum=stone.filter(v=>v<.8*level).length/stone.length
 assert(level>.93&&level<1.01,name+': a pavement is '+level+' of its stone')
 // Two or three pieces to a square metre, each some 8 cm2, the darker half of them.
 assert(gum>.0003&&gum<.006,name+': gum covers '+gum+' of a pavement')
 assert.equal(walk(41.3,8.1,{age:0}),1)
 for(const [f,most] of [[.002,1],[.3,.08],[3,.03]]){
   const far=[]
   for(let i=0;i<60;i++)for(let j=0;j<60;j++)far.push(walk(40+.37*i,7+.41*j,{f}))
   assert(spread(far)<most&&Math.abs(mean(far)-level)<.03,name+': at '+f+' m a pixel a pavement is '+mean(far)+' with marks of '+spread(far))
 }

 // A wall that looks towards +z. x from its middle, y from its foot.
 const wall=(style,{id=substanceId('plaster-smooth'),k=.37,w=14,storeys=5,rise=3.1,px=.002,still=0,base=0}={})=>{
   const word=wallWord(id,styleId(style),rise,0),h=storeys*rise/2
   return (x,y)=>{
     const p=api.wallProbe(word,k,0,x,y-h,w/2,h,base,0,0,-1,-.37,.55,.75,px,still)>>2,v=new Float32Array(api.memory.buffer,p*4,16)
     return {glass:v[3],soil:v[15],id:v[13]}
   }
 }
 const band=(f,y0,y1,n=40,w=13)=>{
   const a=[]
   for(let i=0;i<n;i++)for(let j=0;j<12;j++){const p=f((i+.5)/n*w-w/2,y0+(j+.5)/12*(y1-y0));if(p.glass<.5)a.push(p.soil)}
   return a
 }
 // How old a substance looks is the 23rd number of its row.
 const table=substanceTable(),ageOf=id=>table[id*substanceRow+22]
 const old=substances.filter(s=>ageOf(s.id)>=.1&&s.osm?.wall).map(s=>s.id)
 assert(old.length>3,'old walls: '+old.length)
 for(const id of old.slice(0,6)){
   const f=wall('blank',{id}),years=Math.min(1.5,ageOf(id)/.12)
   // Rain splashes dirt onto the lowest part, and damp rises into it.
   const foot=mean(band(f,.005,.04)),knee=mean(band(f,.3,.5)),chest=mean(band(f,1.4,2.4)),high=mean(band(f,4,12))
   assert(foot<knee-.08*years&&knee<chest-.02*years,name+' '+substances[id].name+': foot '+foot+', knee '+knee+', chest '+chest)
   // Above that a wall is as bright as its paint, with washes of a few percent.
   assert(Math.abs(high-1)<.05,name+' '+substances[id].name+': a wall is '+high+' of its colour')
   const s=spread(band(f,4,12))
   assert(s>.02*years&&s<.12*years,name+' '+substances[id].name+': washes of '+s)
   // The foot of a wall is where it meets the street, not where it starts.
   const up=wall('blank',{id,base:9})
   assert(Math.abs(mean(band(up,.005,.04))-mean(band(up,1.4,2.4)))<.05,name+': a wall above a roof has a dirty foot')
   // From far away it is even.
   const far=spread(band(wall('blank',{id,px:6}),4,12))
   assert(far<.4*s,name+' '+substances[id].name+': washes from far '+far+' and near '+s)
 }
 // What does not age keeps its colour.
 const young=substances.filter(s=>ageOf(s.id)<.05&&s.osm?.wall)
 if(young.length){
   const a=band(wall('blank',{id:young[0].id}),.005,12)
   assert(spread(a)<.06&&Math.min(...a)>.8,name+' '+young[0].name+' is dirty')
 }
 // A pipe of zinc brings the rain down at one end of most houses, not of all,
 // and only where a wall stands on the street.
 const zinc=[.2,.21,.22],piped=(style,k,base=0)=>{
   const word=wallWord(substanceId('brick-red'),styleId(style),3.1,0),h=5*3.1/2
   let wide=0
   for(const from of [-7,7-.9])for(let i=0;i<180;i++){
     const v=new Float32Array(api.memory.buffer,api.wallProbe(word,k,0,from+.005*i,7.3-h,7,h,base,0,0,-1,-.37,.55,.75,.002,0),16)
     wide+=zinc.every((c,j)=>Math.abs(v[j]-c)<.02)&&v[14]<.05
   }
   return wide*.005
 }
 let styles=0
 for(const style of ['punched','paired','haussmann','georgian','brownstone','prewar']){
   const widths=Array.from({length:24},(_,i)=>piped(style,(.137+.618*i)%1)),some=widths.filter(w=>w>0)
   for(const w of some)assert(w>.055&&w<.102,name+' '+style+': a pipe of '+w+' m')
   for(let i=0;i<6;i++)assert.equal(piped(style,(.137+.618*i)%1,9),0,name+' '+style+': a pipe hangs above a roof')
   if(some.length){assert(some.length>=10&&some.length<=22,name+' '+style+': '+some.length+' of 24 houses have a pipe');styles++}
 }
 assert(styles>=2,name+': only '+styles+' styles have room for a pipe')
 // Water runs off the ends of a sill and leaves a streak below each.
 const f=wall('punched'),pane=[]
 for(let y=4;y<6.2;y+=.01)for(let x=-2;x<2;x+=.01)if(f(x,y).glass>.5)pane.push([x,y])
 assert(pane.length>500,'glass found: '+pane.length)
 const low=Math.min(...pane.map(p=>p[1])),row=pane.filter(p=>p[1]<low+.05).map(p=>p[0])
 let left=Math.min(...row),right=left
 while(row.some(x=>x>right&&x<right+.25))right=Math.min(...row.filter(x=>x>right))
 const under=x=>mean(Array.from({length:20},(_,j)=>f(x,low-.45+.012*j).soil))
 const columns=[]
 for(let x=left-.5;x<right+.5;x+=.01)columns.push([x,under(x)])
 const centre=mean(columns.filter(([x])=>Math.abs(x-(left+right)/2)<.15).map(c=>c[1]))
 const ends=[left,right].map(e=>Math.min(...columns.filter(([x])=>Math.abs(x-e)<.3).map(c=>c[1])))
 assert(ends.some(e=>e<centre-.05),name+': below the ends of a sill '+ends+' and below its middle '+centre)
}

// The same in a picture, so that the marks cannot be lost on the way to it:
// one road from above, with the sun high. Columns of the picture are places
// across the road.
const cam=engine(new WebAssembly.Module(read('dist/lens.wasm'))),atlas=read('dist/type.bin')
const side=96,rows=64
function seen(half,id){
 const s=yard({target:[0,0,30],pitch:Math.PI/2,distance:16,lens:35,alt:1.1})
 const f=yardFrame(s,[[0,.01,30,3,half,.01,40,1,0,.5,0,1,0,0,200+id,1]])
 cam.upload(f.geometry,f.dynamic,atlas);cam.set(f.params)
 const sum=cam.batch(side,rows,0,rows,0,24).slice(0,3*side*rows),lum=[]
 for(let i=0;i<side*rows;i++)lum.push((.2126*sum[3*i]+.7152*sum[3*i+1]+.0722*sum[3*i+2])/24)
 return lum
}
const worn=substanceId('asphalt-worn')
const middle=a=>a.filter((_,i)=>Math.abs(i%side-side/2)<side/6&&Math.abs((i/side|0)-rows/2)<rows/3)
// The same road of paint, which does not age, tells how much of the spread is
// grain of the picture and shade.
const inner=middle(seen(3.25,worn)),plain=middle(seen(3.25,substanceId('paint')))
const marks=spread(inner)/mean(inner),grain=spread(plain)/mean(plain)
console.log('a worn road from above: marks',marks.toFixed(4),'and without wear',grain.toFixed(4))
assert(marks>grain+.02,'a worn road in a picture is as even as a painted one: '+marks+' and '+grain)
if(failed.length){console.log(failed.join('\n'));process.exit(1)}
console.log('Roads wear in their tracks and walls at their foot, in both kernels and in a picture: passed')
