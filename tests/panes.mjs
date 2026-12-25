// The windows of dist/panes.js are those that the kernel paints. The judge is
// the C kernel: along lines across real walls of the six cities every edge of its
// glass, bars and railings included, has to lie where the port has it. Then a
// ray in a scene looks for the same windows on every face of a turned box, and
// night pictures show whether the lamps and the rooms behind them are the same.
// Walls of the city as it is built today: CITY=paris,nyc WALLS=600 node tests/panes.mjs
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity} from '../dist/streets.js'
import {engine,pack} from '../dist/world.js'
import {readWall} from '../dist/solids.js'
import {programId} from '../dist/rooms.js'
import {facadeStyles,styleId} from '../dist/substance.js'
import {panesOf,behind,archDrop,looks,SLOTS,PARTS,FIRST} from '../dist/panes.js'
import {front,yard,yardFrame} from './finish-fixture.mjs'
const {abs,floor,max,min,hypot}=Math

const source=JSON.parse(execFileSync(process.env.PYTHON||'python3',['-B','-c',
 "import json,sys\nsys.path.insert(0,'optics')\nimport facade as f\nprint(json.dumps([f.NAMES,list(f.parts),{'room':f.FIRST_ROOM,'part':f.FIRST_PART,'style':f.FIRST_STYLE}]))"],{encoding:'utf8'}))
assert.deepEqual([SLOTS,PARTS,FIRST],source,'dist/panes.js reads the wrong slots of the table')

// One kernel for all of it, its bare functions included.
const Instance=WebAssembly.Instance;let lens
WebAssembly.Instance=function(...a){const made=new Instance(...a);lens=made.exports;return made}
const cam=engine(new WebAssembly.Module(read('dist/lens.wasm')));WebAssembly.Instance=Instance
const atlas=read('dist/type.bin')

// Glass by the kernel, straight before the face towards +z.
const painted=q=>(u,y)=>{
 const at=lens.wallProbe(q[15],q[9],q[14],u,y-q[5],q[4],q[5],q[1]-q[5],0,0,-1,0,0,1,.0004,0)>>2
 return new Float32Array(lens.memory.buffer,at*4,4)[3]>.5
}
// The same out of the numbers of the port, as somebody would build it.
const built=({rows,tall,half,turn})=>(u,y)=>{
 const row=rows[max(0,min(rows.length-1,floor(y/tall)))],p=row.panes.find(p=>u>=p.from&&u<=p.to)
 if(!p||p.shut||!p.glass||u<p.glass.from||u>p.glass.to||y<p.glass.low||y>p.glass.up)return false
 const hw=(p.to-p.from)/2,x=u-(p.from+p.to)/2,inner=hw-p.frame,low=p.whole.sill+p.frame+p.panel,up=p.whole.head-p.frame,mod=(a,b)=>a-b*floor(a/b)
 if(p.arch&&y>min(up-archDrop(p.arch,x,inner),p.whole.head-archDrop(p.arch,x,hw)))return false
 const light=(2*inner-(p.lights-1)*p.mull)/p.lights,t=mod(x+inner,light+p.mull),near=(a,period,width)=>min(mod(a,period),period-mod(a,period))<width/2
 if(t>light||p.cols>1&&near(t,light/p.cols,p.bar)||p.rows>1&&near(y-low,(up-low)/p.rows,p.bar)||p.meet&&abs(y-low-p.meet*(up-low))<.024)return false
 const r=p.rail
 return !(r&&y>r.from&&y<r.to&&(!r.gap||mod(half+turn*u,r.gap)<r.baluster||y>r.to-.045||y>r.from+.05&&y<r.from+.075))
}
// Where glass begins and ends along a line.
function edges(f,line,length,step){
 const found=[],n=Math.ceil(length/step);let was=f(...line(.5/n*length))
 for(let i=1;i<n;i++){
   const t=(i+.5)/n*length,now=f(...line(t))
   if(now!==was){let a=t-length/n,b=t;for(let k=0;k<9;k++){const m=(a+b)/2;if(f(...line(m))===was)a=m;else b=m}found.push((a+b)/2)}
   was=now
 }
 return found
}
// Walls that buildCity() made in the six cities: height of the middle, half the
// width and the height, number of the house, colour, word. First the seed.
const sample={
 tokyo:[447992,'4.25 2.9714093 4.25 0.16954935 8420730 11862149,4.65 4.50732 4.65 0.38888046 6641485 11837588,2.8 4.8988543 2.8 0.19518735 13352614 11718793,26.6 1.8538424 26.6 0.52633107 12497567 11800713,86.9 6.106705 86.9 0.5366271 12500150 7082375,6.7 5.3701954 6.7 0.31922898 0 7254428,15.45 3.4573529 15.45 0.43705988 10198694 6697512,30.7 3.7068524 30.7 0.2297543 0 6808105,5.5 10.403913 5.5 0.061055444 0 6533673,86.55 5.933614 86.55 0.27059835 0 6591017,10.95 2.0362496 10.95 0.90216875 0 11773313,45 59.54813 45 0.41110557 12038308 11883911,12.45 6.981222 12.45 0.93064517 13487045 12854813,15.05 4.838707 15.05 0.4343376 8752016 12830237,10.05 5.51518 10.05 0.87687695 0 12846597,17.12118 14.292279 17.12118 0.025749626 11577759 12813844,19.721306 10.931424 19.721306 0.50499004 13288632 15390356,27.5 26 27.5 0.81428605 12497567 15419017,5.6 6.5051236 5.6 0.13840705 12500150 15976733,5.6 7.84541 5.6 0.13840705 12500150 15976733,2.1132143 3.4 2.1132143 0.990575 12938331 9718300,2.2 3.8853228 2.2 0.95283175 11095375 8677916,2.25 3.0843673 2.25 0.81993896 0 15534761,6.3844566 9.84453 6.3844566 0.31904596 0 15657605,2.65 1.8877007 2.65 0.16843478 12496279 16079636,12.75 1.578535 12.75 0.21928903 13946306 16018185,10.6 21.095402 10.6 0.5218196 9467490 15403924,17.7 3.4224963 17.7 0.11209951 0 15465370,29.066668 13.910518 3.6333334 0.48950464 0 12822021,47.272728 4.353854 4.7272725 0.55237347 11825504 12895764,96.333336 2.588909 5.6666665 0.86772364 0 11908485,106.97931 1.5199243 3.8206897 0.5694767 8752016 11785629,21.09375 27.989695 16.40625 0.8021958 0 6599209,174.56572 3.2540836 5.134286 0.05427006 0 6627880,7.6 6.595869 2.2 0.2482395 13352614 11677833,13.95 4.760458 8.15 0.27834275 13487045 11894919,66.25 49.029133 40.75 0.4115062 8752016 7152029,104.46429 4.7639003 2.5357144 0.4115062 8752016 7152029,14.333333 9.784872 2.8666666 0.33373213 12496279 16108308,15.5 3.1662936 3.4 0.1040086 14078406 16145161,9.333333 7.777093 1.8666667 0.13840705 12500150 15976733,9.333333 3.185397 1.8666667 0.13840705 12500150 15976733'],
 paris:[212198,'8.45 7.137667 8.45 0.21578199 11184289 11755655,8.5 20 8.5 0.8321019 9737877 11907207,1.95 2.6852753 1.95 0.5813464 0 11264266,2.75 4.3300085 2.75 0.29491347 0 11370762,12.75 9.193862 12.75 0.51724654 0 6500904,13.639178 19.005968 13.639178 0.17262898 0 6513193,3.6 2.0349338 3.6 0.18767914 0 11690634,11.5 17 11.5 0.18323764 0 11752074,11 31.5 11 0.57520837 0 11776650,11.95 11.372659 11.95 0.15262263 0 11797130,12.85 10.001215 12.85 0.4272889 0 11744650,13.25 12 13.25 0.2629058 0 11752842,1.4757857 3.7 1.4757857 0.35854593 12938331 8059500,1.3761874 2.8 1.3761874 0.30615976 6631986 8047212,5.066081 10.1277075 5.066081 0.19236904 13352614 15534728,13.889486 12.196287 13.889486 0.43683803 0 15723146,15.666667 2.4286704 3.1333334 0.33068904 0 11739786,13 2.2396584 6 0.48723948 0 11690634,26.5875 3.2043848 1.6125 0.29988965 0 11715210,11.257143 2.8323202 8.442857 0.23705712 0 11719306,23.008333 11.215005 4.0916667 0.97749335 0 11785610,16.25 8 9.75 0.32765654 0 11724170,21.46875 3.300345 1.43125 0.96382844 11184289 11722887,18.5 10 8.5 0.4902628 13682613 11731080,18.6 1.7348272 3.1 0.18872222 0 6496808,26 14.157499 2 0.8822057 0 6554152,5.025 4.029058 1.675 0.23988193 0 11231498,23.75 21 6.75 0.222892 0 11714826']
}
const off=[],styles={},lost=[],cities=process.env.CITY?.split(',')??Object.keys(sample);let lines=0,walls=0,windows=0
for(const key of cities){
 let seed,list
 if(process.env.CITY){
   attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
   const s=street(key,key,'2026-06-17',12),all=buildCity(s).static
   seed=s.seed;list=[]
   for(let i=all[1];i+16<=all.length;i+=16)if(all[i+3]===1&&all[i+11]===5&&readWall(all[i+15]).style)list.push(Array.from(all.slice(i,i+16)))
   const share=min(1,+(process.env.WALLS??600)/list.length)
   list=list.filter((q,i)=>(i*.618034)%1<share)
 }else{
   seed=sample[key][0]
   list=sample[key][1].split(',').map(t=>t.split(' ').map(Number)).map(([y,w,h,k,ink,word])=>[0,y,0,1,w,h,.1,1,0,k,1,5,0,0,ink,word])
 }
 cam.set(pack({...yard(),seed}))
 for(const q of list){
   const grid=panesOf(q,seed,[q[8],q[7]]),name=grid.style,mine=built(grid),theirs=painted(q),wide=min(2*q[4],14),from=(walls*.37%1)*(2*q[4]-wide)-q[4]
   const own=styles[name]??=[];walls++;windows+=grid.rows.reduce((n,r)=>n+r.panes.length,0)
   const compare=(line,length)=>{
     const a=edges(theirs,line,length,.013),b=edges(mine,line,length,.013);lines++
     if(a.length!==b.length)lost.push([key,name,q,a.length,b.length,...line(0),line(1)])
     else a.forEach((v,i)=>own.push(100*abs(v-b[i])))
   }
   for(const row of new Set([grid.rows[0],grid.rows[1],grid.rows.at(-1)]))if(row){
     for(const share of [.27,.61])compare(t=>[from+t,row.foot+share*grid.tall],wide)
     const p=row.panes[floor(walls*.618%1*row.panes.length)]
     if(p)compare(t=>[p.from+.31*(p.to-p.from),row.foot+t],grid.tall)
   }
 }
}
for(const [name,own] of Object.entries(styles)){own.sort((a,b)=>a-b);off.push(...own)}
off.sort((a,b)=>a-b)
if(process.env.SAY){for(const [n,o] of Object.entries(styles))console.log(n,o.length,'median',o[o.length>>1]?.toFixed(3),'worst',o.at(-1)?.toFixed(3),'cm');console.log(lost.slice(0,12))}
assert(off.length>3000,'only '+off.length+' edges')
assert(lost.length<=.002*lines,lost.length+' of '+lines+' lines cross other glass, such as '+JSON.stringify(lost[0]))
assert(off.at(-1)<1,'an edge lies '+off.at(-1)+' cm beside that of the kernel')

// The place in the world, with everything that turns and mirrors: a ray straight
// at the wall meets glass just inside the edge that the port names and none
// just outside, on all four sides of a box that stands at an angle.
const look=(p,n,more)=>{const s=yard({target:p,yaw:Math.atan2(-n[0],-n[2]),pitch:0,distance:0,...more});cam.set(yardFrame(s,[]).params);return s}
let rays=0
for(const [name,yaw,deep] of [['punched',.7,3.4],['venetian-plain',-2.3,5.2],['storefront',.2,.055],['punched',2.9,.105]]){
 const s=yard(),q=front(3,14,13,name==='storefront'?4.2:9.6,{style:styleId(name),yaw,deep,k:.731,rise:name==='storefront'?4.1:3.2}),{geometry,dynamic}=yardFrame(s,[q])
 cam.upload(geometry,dynamic,atlas)
 const C=q[7],D=q[8],sides=deep>1?[[D,C],[-D,-C],[C,-D],[-C,D]]:[undefined]
 for(const out of sides){
   const grid=panesOf(q,s.seed,out),{along,normal,rows}=grid,mine=built(grid),row=rows[rows.length>1?1:0]
   if(out)assert(hypot(normal[0]-out[0],normal[1]-out[1])<1e-6,'the wrong side of the box')
   else assert.equal(Math.sign(normal[0]*D+normal[1]*C),name==='storefront'?1:-1,'a wall looks into its house')
   const glass=(u,y)=>{
     const p=[q[0]+u*along[0]+(grid.deep+3)*normal[0],q[1]-q[5]+y,q[2]+u*along[1]+(grid.deep+3)*normal[1]]
     look(p,[normal[0],0,normal[1]]);rays++
     const hit=cam.pick(16,12,32,24,true)
     assert(hit[5]===1&&abs(hypot(hit[2]-p[0],hit[4]-p[2])-3)<.01,'the ray misses the wall')
     return hit[9]
   }
   // The storey with the doors, which tell one end of the wall from the other,
   // and the one above it, whose shutters do.
   for(const r of new Set([rows[0],row]))for(const p of r.panes){
     const g=p.glass
     if(!g)continue
     const at=[.5,.41,.33,.62,.71].map(t=>g.low+t*(g.up-g.low)).find(y=>p.shut||mine(g.from+.02,y)&&mine(g.to-.02,y))
     if(at===undefined)continue
     for(const u of [g.from+.02,g.to-.02])assert.equal(glass(u,at)===p.pane,!p.shut,name+': '+(p.shut?'glass in a closed':'no glass in an open')+' window '+p.bay+' of storey '+r.level)
     for(const u of [g.from-.02,g.to+.02])assert.notEqual(glass(u,at),p.pane,name+' has glass beside window '+p.bay)
   }
 }
}
assert(rays>150)

// What is painted behind a window: one tenant's room stays the same picture when
// the wall asks for the room that behind() names, and becomes another when not.
const evening={az:1,alt:-.5,lens:35},homes=['palace','office','bedroom','kitchen'].map(programId)
const shoot=(q,s0,p,grid,more)=>{
 const u=(p.from+p.to)/2,{along,normal}=grid,y=q[1]-q[5]+(p.glass.low+p.glass.up)/2,d=grid.deep+1.6
 look([q[0]+u*along[0]+d*normal[0],y,q[2]+u*along[1]+d*normal[1]],[normal[0],0,normal[1]],{...evening,...more})
 return cam.batch(24,16,0,16,0,1)
}
const wallOf=(program,lit,o)=>front(2,14,24,9.3,{style:styleId('paired'),rise:3.1,program,lit,yaw:2.6,k:.417,base:0,...o})
const put=q=>{const f=yardFrame(yard(),[q]);cam.upload(f.geometry,f.dynamic,atlas);return q}
const light=film=>film.reduce((a,v)=>a+v,0)/film.length
{
 const s=yard(),living=wallOf(1,7),grid=panesOf(living,s.seed),row=grid.rows[1],panes=row.panes,told=panes.map(p=>behind(living,s.seed,row.level,p.bay))
 assert(new Set(told.map(b=>b.look)).size>2,'everybody lives in the same room')
 const pictures=program=>{put(wallOf(program,7));return panes.map(p=>shoot(living,s,p,grid,{hour:20}))}
 const own=pictures(1),each=homes.map(pictures),same=(a,b)=>a.every((v,i)=>v===b[i])
 panes.forEach((p,i)=>each.forEach((film,l)=>assert.equal(same(own[i],film[i]),l===told[i].look,'behind window '+p.bay+' is no '+looks[told[i].look])))
}
// The hours of the lamps: each window through one evening and night, dark ones,
// those of a shop and those of people who are never home included.
let hours=0
for(const [program,lit] of [[1,4],[7,7]]){
 const q=put(wallOf(program,lit)),s=yard(),grid=panesOf(q,s.seed),row=grid.rows[1]
 for(const p of row.panes){
   const seen=[]
   for(const [date,hour] of [['2026-06-19',17.2],['2026-06-19',19.4],['2026-06-19',21.6],['2026-06-19',23.4],['2026-06-20',1.2],['2026-06-20',5]]){
     const evening=hour<3?new Date(Date.parse(date)-864e5).toISOString().slice(0,10):date
     seen.push([behind(q,s.seed,row.level,p.bay,{date:evening}).lit(hour),light(shoot(q,s,p,grid,{date,hour}))])
   }
   for(const [a,b] of seen)for(const [c,d] of seen)if(a>c+.1){hours++;assert(b>d*1.03,'window '+p.bay+' should be lit '+a+' and '+c+', it shines '+b+' and '+d)}
 }
}
assert(hours>60)
console.log('Panes passed:',walls,'walls,',windows,'windows,',off.length,'edges in',Object.keys(styles).length,'styles, median',off[off.length>>1].toFixed(3),'cm, worst',off.at(-1).toFixed(3),'cm.',rays,'rays at turned boxes,',hours,'pairs of hours')
