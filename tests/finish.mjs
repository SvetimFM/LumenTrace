// The finish of a surface before any light falls on it. Whatever the pattern
// does, an area keeps the colour that was measured, from a hair away and from
// ten metres per pixel, in colour and in every spectral band.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync as read} from 'node:fs'
import {substances,substanceId,substanceTable,substanceRow} from '../dist/substance.js'

const load=name=>new WebAssembly.Instance(new WebAssembly.Module(read('dist/'+name+'.wasm')),
 {wasi_snapshot_preview1:{proc_exit(){},random_get(){return 1}}}).exports
const lens=load('lens'),scalar=load('lens-scalar'),table=substanceTable()
const slot=JSON.parse(execFileSync(process.env.PYTHON||'python3',['-B','-c',
 "import json,sys\nsys.path.insert(0,'optics')\nimport substance\nprint(json.dumps(substance.SLOTS))"],{encoding:'utf8'}))
const word=(id,name,i=0)=>table[id*substanceRow+slot[name]+i]
const S=Math.SQRT1_2
// kind 7: a wall of 40 by 12 m, 2: the same in the world, 3: a street.
function probe(api,id,{kind=7,axis=0,k=0,key=5,at=[0,0,.1],size=[20,6,.1],n=[0,0,1],d=[.5,-.5,-S],px=.001,still=0,nm=0,sun=n}={}){
 const p=api.finishProbe(id,kind,axis,k,key,...at,...size,...n,...d,px,still,nm,...sun)>>2
 const v=new Float32Array(api.memory.buffer,p*4,10)
 return {ink:[v[0],v[1],v[2]],slope:[v[3],v[4],v[5]],tone:v[6],seam:v[7],lost:v[8],lit:v[9]}
}
// Even samples of an area, the same in every run and out of step with every
// pattern.
const spread=i=>[(.5+i*.7548776662466927)%1,(.5+i*.5698402909980532)%1]
function mean(id,n,o,w=40,h=12){
 const ink=[0,0,0],slope=[0,0,0];let bent=0
 for(let i=0;i<n;i++){
   const [a,b]=spread(i),x=(a-.5)*w,y=(b-.5)*h
   const f=probe(lens,id,{...o,at:o.kind===3?[x,.1,y]:o.kind===2?[x,y,3.7]:[x,y,.1]})
   for(let c=0;c<3;c++){ink[c]+=f.ink[c]/n;slope[c]+=f.slope[c]/n}
   bent=Math.max(bent,Math.hypot(...f.slope))
 }
 return {ink,slope,bent}
}
const off=(a,b)=>Math.max(...a.map((v,c)=>Math.abs(v/b[c]-1)))

// M2 and M5. The sweep takes every substance through all pixel sizes. A street
// and a wall in the world use other charts of the same pattern.
let colour=0,far=0,lean=0
for(const s of substances){
 const seen=[]
 for(const still of [0,1])for(const px of [.0005,.001,.004,.015,.06,.25,1,3,10]){
   // A still draws its lines sharp and lets the samples of a pixel blur them.
   const m=mean(s.id,px<1||still?6000:300,{px,still})
   const e=off(m.ink,s.rgb);colour=Math.max(colour,e)
   assert(e<.02,s.name+' at '+px+' m is off by '+e)
   seen.push(m.ink)
   // The light side and the dark side of a relief weigh the same.
   const g=Math.max(...m.slope.map(Math.abs));lean=Math.max(lean,g)
   assert(g<.004+.03*m.bent,s.name+' leans by '+m.slope+' at '+px)
 }
 for(let c=0;c<3;c++){
   const v=seen.map(x=>x[c]),d=(Math.max(...v)-Math.min(...v))/s.rgb[c]
   far=Math.max(far,d);assert(d<.03,s.name+' changes by '+d+' with the distance')
 }
 for(const [kind,n,d] of [[2,[0,0,1],[.5,-.5,-S]],[3,[0,1,0],[.5,-S,.5]]]){
   const e=off(mean(s.id,3000,{kind,n,d,px:.01,size:kind===3?[20,.1,6]:[20,6,.1]}).ink,s.rgb)
   assert(e<.03,s.name+' on kind '+kind+' is off by '+e)
 }
}
// Under the sun as well: high above a wall, past its side, in front of it and
// below it, as for the tiles of a roof. What a relief shades is not lost, the
// rest receives it. A lap has shadows that get longer with the sun, and dark
// gaps that lie in them. Neither may count twice in a wide pixel.
let sunny=0
const suns=[[.3,1.6,1],[1.2,.8,.25],[.2,.3,1],[.3,-.5,1]].map(v=>v.map(x=>x/Math.hypot(...v)))
for(const s of substances)for(const sun of suns)for(const px of [.0005,.005,.02,.1,3]){
 let lit=0;const n=px<1?16000:300
 for(let i=0;i<n;i++){const [a,b]=spread(i),f=probe(lens,s.id,{at:[40*a-20,12*b-6,.1],px,sun});lit+=f.ink[1]*f.lit/n}
 const e=Math.abs(lit/(s.rgb[1]*sun[2])-1);sunny=Math.max(sunny,e)
 assert(e<.03,s.name+' in the sun '+sun.map(v=>v.toFixed(2))+' at '+px+' m is off by '+e)
}
// A moving view asks once for every pixel. The still that follows asks at many
// places in it and takes the mean. From one pixel to the next the moving view
// may be softer than that still, never harsher: grain that gets crisp or beats
// against the pixels crawls over a wall with every step. R: the radius of
// something turned on a lathe, from and to: a part of its circumference.
function grain(s,px,{n=120,R=0,from=0,to=1,sun=suns[0]}={}){
 const see=(u,v,ahead,still)=>{
   let o={at:[u,v,.1],d:[0,0,-1],sun}
   if(R){
     const [a,b]=[u/R,ahead/R].map(t=>[Math.cos(t),Math.sin(t)]),n=[a[0],0,a[1]]
     o={kind:22,size:[R,6,R],at:[R*a[0],v,R*a[1]],n,d:[-b[0],0,-b[1]],sun:[n[0]*sun[2]-n[2]*sun[0],sun[1],n[2]*sun[2]+n[0]*sun[0]]}
   }
   const f=probe(lens,s.id,{...o,px,still});return f.ink[1]*f.lit/s.rgb[1]/sun[2]
 }
 const step=[0,0]
 for(let i=0;i<n;i++){
   const [a,b]=spread(i),u=R?2*Math.PI*R*(from+(to-from)*a):38*a-19,v=11*b-5.5,seen=[0,1].map(k=>{
     const x=u+(i%2?0:k*px),y=v+(i%2?k*px:0);let mean=0
     for(let j=0;j<25;j++){const [c,e]=spread(j+7*i);mean+=see(x+(c-.5)*px,y+(e-.5)*px,x,1)/25}
     return [see(x,y,x,0),mean]
   })
   for(const k of [0,1])step[k]+=(seen[0][k]-seen[1][k])**2/2/n
 }
 return step.map(Math.sqrt)
}
let harsh=0,soft=0,asked=0
for(const s of substances)for(const R of [0,.2])for(const px of [.001,.003,.008,.02,.06]){
 const [moving,still]=grain(s,px,{R,n:R?100:200});harsh=Math.max(harsh,moving-still)
 if(still>.02){soft+=Math.log(Math.max(.05,moving/still));asked++}
 assert(moving<1.2*still+.04,s.name+(R?', turned,':'')+' at '+px+' m steps by '+moving.toFixed(3)+' from pixel to pixel in motion and by '+still.toFixed(3)+' in a still')
}
soft=Math.exp(soft/asked)
assert(soft>.75&&soft<1.1,'a moving view has '+soft+' of the grain of a still')
// A leg cuts through the rings of its wood, flat on one side and across on the
// next. Every side has to know how many of them a pixel spans.
for(const name of ['oak','walnut','pine','teak'])for(let k=0;k<12;k++){
 const [moving,still]=grain(substances[substanceId(name)],.003,{R:.03,from:k/12,to:(k+1)/12})
 assert(moving<1.2*still+.02,'a leg of '+name+' steps by '+moving.toFixed(3)+' on side '+k+' in motion and by '+still.toFixed(3)+' in a still')
}
// Threads are round. A pixel about as wide as one sees the mean of its slopes.
for(const s of substances)if(word(s.id,'weave')>0)for(const part of [.4,.6,.8]){
 const px=part*word(s.id,'pu');let off=0,all=0
 for(let i=0;i<60;i++){
   const [a,b]=spread(i),see=(u,v,px)=>probe(lens,s.id,{at:[38*a-19+u,11*b-5.5+v,.1],d:[0,0,-1],px,still:1}).slope,seen=see(0,0,px),mean=[0,0]
   for(let j=0;j<100;j++){const [c,d]=spread(j+7*i),one=see((c-.5)*px,(d-.5)*px,px/60);for(const k of [0,1]){mean[k]+=one[k]/100;all+=one[k]**2/100}}
   for(const k of [0,1])off+=(seen[k]-mean[k])**2
 }
 assert(off<.09*all,s.name+' at '+part+' of a thread misses '+Math.sqrt(off/all).toFixed(2)+' of its slopes')
}
// The higher the sun, the longer the shadow below a board that stands out.
for(const slope of [1,3]){
 const id=substanceId('clapboard'),sun=[0,slope,1].map(v=>v/Math.hypot(slope,1)),x=word(id,'lap')*slope;let dark=0
 for(let i=0;i<4000;i++){const [a,b]=spread(i);dark+=(probe(lens,id,{at:[40*a-20,50*word(id,'pv')*(b-.5),.1],px:2e-4,sun}).lit<.5*sun[2])/4000}
 assert(Math.abs(dark*(1+x)/x-1)<.05,'boards shade '+dark+' of a wall and not '+x/(1+x))
}
// The twelve bands of a spectral still hold the measurement itself.
let band=0
for(const s of substances){
 const cut=word(s.id,'ju')?1-(1-word(s.id,'ju')*(word(s.id,'split')?2:1)/word(s.id,'pu'))*(1-word(s.id,'jv')/word(s.id,'pv')):0
 const fill=word(s.id,'joint')>0?word(s.id,'joint'):s.id
 for(let i=0;i<12;i++){
   const want=(1-cut)*word(s.id,'band0',i)+cut*word(s.id,'jtone')*word(fill,'band0',i)
   const got=mean(s.id,6000,{px:.05,still:1,nm:410+25*i}).ink
   assert(got[0]===got[1]&&got[0]===got[2])
   const e=Math.abs(got[0]/want-1);band=Math.max(band,e)
   assert(e<.02,s.name+' band '+i+' is off by '+e)
 }
}

// A k below 1 is another piece of the same material. From 1 on it is a colour
// of its own, square roots in eight bits.
const oak=substanceId('oak'),brick=substanceId('brick-red'),paint=substanceId('paint')
const near=(a,b,e=1e-5)=>a.forEach((v,i)=>assert(Math.abs(v-b[i])<e,a+' is not '+b))
near(probe(lens,paint,{k:0}).ink,substances[paint].rgb)
near(probe(lens,paint,{k:.9}).ink,substances[paint].rgb.map(v=>v*1.12))
for(const rgb of [[.8,.1,.02],[0,1,.25],[0,0,0]]){
 const [r,g,b]=rgb.map(v=>Math.round(255*Math.sqrt(v)))
 near(probe(lens,paint,{k:1+r*65536+g*256+b}).ink,[r,g,b].map(v=>(v/255)**2))
}
assert.notDeepEqual(probe(lens,brick,{key:5}).ink,probe(lens,brick,{key:6}).ink)

// Courses and boards go around every upright corner, wherever it stands.
const size=[3.3,2.1,1.7],e=1e-4
for(const name of ['brick-red','limestone','clapboard','concrete-block','corrugated-steel','ceramic-tile','slate-cladding']){
 const id=substanceId(name)
 for(const [sx,sz] of [[1,1],[1,-1],[-1,-1]])for(let i=0;i<40;i++){
   const y=-2+.1*i+.013,a=probe(lens,id,{size,n:[0,0,sz],d:[0,0,-sz],at:[sx*(size[0]-e),y,sz*size[2]]})
   const b=probe(lens,id,{size,n:[sx,0,0],d:[-sx,0,0],at:[sx*size[0],y,sz*(size[2]-e)]})
   near(a.ink,b.ink,.02);assert(Math.abs(a.seam-b.seam)<.05,name+' breaks at a corner')
 }
}

// Around a column the pattern closes, whatever the girth, and a column that
// lies down keeps it.
const about=(id,axis,angle,h,o={})=>{
 const [r,l]=[.43,1.9],c=Math.cos(angle),b=Math.sin(angle),turn=v=>axis===1?[v[1],v[0],v[2]]:axis===2?[v[0],v[2],v[1]]:v
 return probe(lens,id,{kind:22,axis,size:[r,l,r],at:turn([r*c,h,r*b]),n:turn([c,0,b]),d:turn([-c,0,-b]),...o})
}
for(const s of substances){
 const ink=[0,0,0]
 for(let i=0;i<4000;i++){const [a,b]=spread(i),f=about(s.id,0,2*Math.PI*a,3.8*b-1.9,{px:.02,still:1});for(let c=0;c<3;c++)ink[c]+=f.ink[c]/4000}
 // A short column holds a few courses only, and boards seldom fill it.
 // What is cut from one stone has no joints, and the colour of one unit.
 const e=Math.min(off(ink,s.rgb),off(ink,[0,1,2].map(c=>word(s.id,'red',c)))-word(s.id,'vary')/2);assert(e<.08,s.name+' on a column is off by '+e)
 for(let i=0;i<30;i++){
   const h=-1.85+.12*i,[a,b]=[Math.PI-2e-5,2e-5-Math.PI].map(t=>about(s.id,0,t,h)),lying=[1,2].map(axis=>about(s.id,axis,.3+i,h))
   assert(Math.abs(a.seam-b.seam)<.05,s.name+' has a seam behind the column')
   for(const f of lying)near(f.ink,about(s.id,0,.3+i,h).ink,1e-6)
 }
}

// Small pieces are cut from one stone: a plinth, a sill, a pot. A sill of three
// metres has joints across, a column is a pile of drums. Bricks stay bricks, a
// timber frame keeps its beams and small roofs their tiles.
const cuts=(name,kind,size)=>{
 const id=substanceId(name),[w,h,l]=size,found=[0,0],r=w
 for(const i of [0,1])for(let j=0;j<3000;j++){
   const t=2*(j+.5)/3000-1,x=i?.31*w:t*w,y=i?t*h:.123*h,a=i?1:Math.PI*t
   const f=kind===22?probe(lens,id,{kind,size,at:[r*Math.cos(a),y,r*Math.sin(a)],n:[Math.cos(a),0,Math.sin(a)],d:[-Math.cos(a),0,-Math.sin(a)],px:1e-4}):
     probe(lens,id,{size,at:[x,y,l],n:[0,0,1],d:[0,0,-1],px:1e-4})
   found[i]+=f.seam>.5
 }
 return found.map(n=>n>0)
}
for(const [name,kind,size,want] of [['limestone',7,[.5,.3,.4],[false,false]],['terracotta',22,[.26,.3,.26],[false,false]],['granite-grey',7,[1.7,.06,.2],[true,false]],
 ['limestone',22,[.3,1.6,.3],[false,true]],['brick-red',7,[.2,.09,.2],[true,true]],['timber-frame',7,[1.2,1.4,.1],[true,true]],['plain-tile',7,[.3,.3,.05],[true,true]]])
 assert.deepEqual(cuts(name,kind,size),want,name+' of '+size+' has joints in the wrong places')

// One more substance is one more row of numbers. A running kernel takes it.
const rows=new Float32Array(lens.memory.buffer,lens.finishRows(),table.length)
assert.deepEqual([...rows],[...table],'both kernels read the same table')
const fresh=substances.length
rows.set(rows.slice(brick*substanceRow,(brick+1)*substanceRow),fresh*substanceRow)
rows[fresh*substanceRow+slot.pu]*=2
const joints=id=>{
 let n=0,was=0
 for(let x=-9;x<9;x+=.002){
   const s=probe(lens,id,{at:[x,-5.97,.1],px:.0005}).seam>.5
   if(s&&!was)n++
   was=s
 }
 return n
}
const [short,long]=[joints(brick),joints(fresh)]
assert(short===80&&long===40,'bricks of 0.225 and 0.45 m have '+short+' and '+long+' joints in 18 m')

// Wood is cut from a log. Without its fibres only the rings are left, and they
// meet where the end of a board touches its face.
rows.set(rows.slice(oak*substanceRow,(oak+1)*substanceRow),fresh*substanceRow)
for(const name of ['g1.u','age','ray','vary','slope'])rows[fresh*substanceRow+slot[name]]=0
const board=[.8,.011,.06],seen=[]
for(let i=0;i<60;i++){
 const z=-.055+.0018*i,top=probe(lens,fresh,{size:board,n:[0,1,0],d:[0,-1,0],at:[board[0]-1e-5,board[1],z],px:.0002}).tone
 const end=probe(lens,fresh,{size:board,n:[1,0,0],d:[-1,0,0],at:[board[0],board[1]-1e-5,z],px:.0002}).tone
 assert(Math.abs(top-end)<.03,'rings break over the edge: '+top+' '+end)
 seen.push(top)
}
assert(Math.max(...seen)-Math.min(...seen)>.05,'no rings to compare')
rows.fill(0,fresh*substanceRow,(fresh+1)*substanceRow)

// Grain shows no rows: along the lines of a grid it swings as much as between
// them, across and up.
rows.set(rows.slice(paint*substanceRow,(paint+1)*substanceRow),fresh*substanceRow)
for(const [name,v] of Object.entries({'g1.u':200,'g1.v':200,'g1.tone':1,sharp:1}))rows[fresh*substanceRow+slot[name]]=v
const swing=(up,phase)=>{
 let sum=0
 for(let i=0;i<4000;i++){
   const [a,b]=spread(i),line=(Math.floor(1000*(a-.5))+phase)/200,x=2*b-1
   sum+=(probe(lens,fresh,{at:up?[x,line,.1]:[line,x,.1],px:1e-4}).tone-1)**2
 }
 return Math.sqrt(sum/4000)
}
const rough=[0,1].map(up=>swing(up,0)/swing(up,.5))
assert(rough.every(v=>Math.abs(v-1)<.12),'grain lies in rows: '+rough)
rows.fill(0,fresh*substanceRow,(fresh+1)*substanceRow)

// Granite is black mica, grey quartz and feldspar, one to two to four.
const parts=[0,0,0];let pieces=0
for(let i=0;i<20000;i++){
 const [a,b]=spread(i),f=probe(lens,substanceId('granite-red'),{at:[8*a-4,8*b-4,.1],px:1e-4})
 if(f.seam)continue
 parts[f.tone<.5?0:f.tone<1.04?1:2]++;pieces++
}
parts.forEach((n,i)=>assert(Math.abs(n/pieces-2**i/7)<.04,'granite is made of '+parts))

// Loose stones have round backs: hardly any place lies flat, and the slope only
// jumps where one stone ends.
for(const name of ['cobble','gravel','roof-gravel','asphalt-worn']){
 const id=substanceId(name),step=word(id,'pu')/80;let flat=0,jump=0
 for(let i=0;i<4000;i++){
   const [a,b]=spread(i),at=[8*a-4,8*b-4,.1],[f,g]=[0,step].map(e=>probe(lens,id,{at:[at[0]+e,at[1],.1],px:step/9}).slope)
   flat+=Math.hypot(...f)<.12*word(id,'slope');jump+=Math.hypot(...f.map((v,j)=>v-g[j]))>.4*word(id,'slope')
 }
 assert(flat<400&&jump<280,name+' has '+flat+' flat places and '+jump+' breaks of 4000')
}

// Two triangles of one roof have normals that differ in the last bits, and the
// origin of a city can be kilometres away. They must agree about every tile.
let split=0
for(let i=0;i<200;i++){
 const [a,b]=spread(i),t=2*Math.PI*a,p=.15+1.1*b,n=[Math.sin(p)*Math.cos(t),Math.cos(p),Math.sin(p)*Math.sin(t)]
 const at=[3100*a+900*b,9,2700*b-1900],d=n.map(v=>-v),id=substanceId('plain-tile')
 const one=probe(lens,id,{kind:2,n,d,at}),two=probe(lens,id,{kind:2,n:n.map((v,j)=>v*(1+5e-6*(j-1))),d,at})
 split+=Math.abs(one.tone-two.tone)>.001||Math.abs(one.seam-two.seam)>.01
}
assert(split<=2,split+' of 200 roofs have a seam between triangles')

// Both builds of the kernel, bit by bit.
for(const s of substances)for(let i=0;i<40;i++){
 const [a,b]=spread(i),o={at:[20*a,6*b,.1],px:.0004*4**(i%6),still:i&1,nm:i%5?0:560,kind:[7,9,3,22][i%4],axis:i%3}
 assert.deepEqual(probe(lens,s.id,o),probe(scalar,s.id,o),s.name)
}
console.log('Finishes passed. Mean colour within',colour.toFixed(4)+', bands within',band.toFixed(4)+', 0.5 mm to 10 m within',far.toFixed(4)+', under four suns within',sunny.toFixed(4)+', a moving view has',soft.toFixed(2),'of the grain of a still and never',harsh.toFixed(3),'more, mean slope below',lean.toFixed(4))
