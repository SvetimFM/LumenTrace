// The ground around a chosen pin (dist/satellite.js) from an archive that is made up here:
// files of the same format, cut into blocks, whose pixels follow a formula. Every number
// that comes out can be compared with it. SHOW=1 prints the measured errors.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {project} from '../dist/mapdata.js'
import {wide} from '../dist/country.js'
import {utm,openImage,readWindow} from '../dist/imagery.js'
import {landColour,waterColour,groundSquare} from '../dist/ground-colour.js'
import {side,cells,head,home,tangent} from '../dist/surroundings.js'
import {groundOf,chooseDays,closer} from '../dist/satellite.js'

const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
globalThis.OffscreenCanvas??=class{constructor(w,h){return createCanvas(w,h)}}
const place={lat:45.31,lon:9.52},epsg=32632,[E,N]=utm(place.lat,place.lon,epsg),many=side*side
const {sin,cos,hypot,abs,min,max,log,round,ceil,floor,sqrt,PI}=Math,show=!!process.env.SHOW
const failures=[],check=(name,ok,detail)=>{if(show)console.log(ok?'ok  ':'FAIL',name,JSON.stringify(detail));if(!ok)failures.push(name+' '+JSON.stringify(detail))}

// --- The ground, in metres east and north of the pin ---
const lake={x:300,y:-1500,r:700},roof={x:-900,y:400,r:70},town={x:-1300,y:-900,r:500}
const cloud={x:1500,y:1300,r:600},shadow={x:1100,y:1900,r:500}
// A cloud that no class knows, one that hangs there on both days, and a wood with a gorge
// in deep shade.
const missed={x:-2000,y:1800,r:300},twice={x:-1900,y:-2100,r:250},wood={x:2150,y:-1900,r:350},gorge={x:2150,y:-1900,r:120}
const within=(o,x,y,more=0)=>hypot(x-o.x,y-o.y)<o.r+more
function ground(x,y,band){
 if(within(lake,x,y))return [.03,.06,.05,.012][band]
 if(within(wood,x,y))return [.03,.045,.028,.28][band]
 if(max(abs(x-roof.x),abs(y-roof.y))<roof.r)return .72
 const field=sin(x/2100)*sin(y/1700)
 return [.11+.04*field,.10+.02*field,.07+.015*field,.27-.05*field][band]
}
// --- The days over it ---
// cover: what the catalogue says about the file with the pin and about its neighbour.
const bands=['red','green','blue','nir'],clear=()=>5,overcast=()=>9
const days=[
 // For the catalogue the clearest day of all. Over the pin it is not.
 {satellite:'S2A',date:'2026-06-10',cover:[.5,40],sun:1,at:(x,y)=>hypot(x,y)<30000?9:5},
 {satellite:'S2B',date:'2026-06-20',cover:[3,30],sun:1,at:(x,y)=>hypot(x-cloud.x,y-cloud.y)<cloud.r?9:hypot(x-shadow.x,y-shadow.y)<shadow.r?3:5},
 {satellite:'S2A',date:'2026-07-05',cover:[8,20],sun:.82,at:(x,y)=>hypot(x+16000,y)<10000?8:5},
 {satellite:'S2C',date:'2026-08-01',cover:[60,5],sun:1.1,at:(x,y)=>x>-15000?9:5},
 // The neighbour has cloudless days on which the pin has none. Sorted by their clouds,
 // these files would push out those of the good days.
 ...Array.from({length:42},(_,k)=>({satellite:'S2B',date:`2026-0${6+(k/28|0)}-${String(1+k%28).padStart(2,'0')}`,cover:[95,0],sun:1,at:overcast})).filter(d=>!['2026-06-10','2026-06-20','2026-07-05'].includes(d.date))]
let edge=1e9,sheds=false
// ESA takes a little less haze off one file than off its neighbour.
const extra=[.004,.005,.008,.001]
function pixel(day,band,x,y,file=0){
 if(x>edge)return 0
 const good=day===days[1],b=bands.indexOf(band),double=!sheds&&within(twice,x,y),inRoof=sheds?good&&abs(x)%300<25&&abs(y)%300<25:max(abs(x-roof.x),abs(y-roof.y))<roof.r
 const kind=inRoof||double&&day.at(x,y)===5?9:day.at(x,y)
 if(band==='scl')return kind
 // The rim of a cloud is hazy, and no class says so.
 const haze=(kind===5&&good&&within(cloud,x,y,70)?.06:0)+(file?extra[b]:0)
 const seen=double?good?.65:.42:good&&within(missed,x,y)?.5:within(gorge,x,y)?[.012,.018,.024,.07][b]:inRoof||kind===5?ground(x,y,b)*day.sun:kind===3?.02:.65
 return round(1e4*(seen+haze))
}

// --- Its files: two for each day, which overlap east of the pin ---
const tiles=[{id:'32TNR',origin:[E-85000,N+55432]},{id:'32TPR',origin:[E+15000,N+55432]}],reach=109800
const nameOf=(day,k)=>`${day.satellite}_${tiles[k].id}_${day.date.replaceAll('-','')}_0_L2A`
const tile=256,scale=10,full=10980,start=1<<20,widths=[1,2,4,8,16].map(k=>ceil(full/k))
function adler(b){let a=1,c=0;for(let i=0;i<b.length;){const end=min(i+3800,b.length);for(;i<end;i++){a+=b[i];c+=a}a%=65521;c%=65521}return (c<<16|a)>>>0}
// Packed without packing: the length of every block is known before anybody asks for it.
const packed=n=>n+6+5*ceil(n/65535)
function store(raw){
 const out=new Uint8Array(packed(raw.length)),v=new DataView(out.buffer);out[0]=0x78;out[1]=1
 let at=2
 for(let i=0;i<raw.length;i+=65535){const n=min(65535,raw.length-i);out[at]=+(i+n===raw.length);v.setUint16(at+1,n,true);v.setUint16(at+3,65535-n,true);out.set(raw.subarray(i,i+n),at+5);at+=5+n}
 v.setUint32(at,adler(raw))
 return out
}
const files=new Map()
function file(url){
 if(files.has(url))return files.get(url)
 const [,name,band]=/\/([^/]+)\/(\w+)\.tif$/.exec(url),day=days.find(d=>[0,1].some(k=>nameOf(d,k)===name)),origin=tiles.find(t=>name.includes(t.id)).origin
 const size=band==='scl'?1:2,first=band==='scl'?1:0
 // The classes begin with pixels of 20 m.
 const levels=widths.slice(first).map(w=>({w,across:ceil(w/tile),pixel:scale*full/w,bytes:packed(tile*tile*size)}))
 const top=new Uint8Array(200000),v=new DataView(top.buffer)
 v.setUint16(0,0x4949);v.setUint16(2,42,true)
 let at=8,data=start,link=4
 for(const [i,l] of levels.entries()){
   l.first=data;data+=l.bytes*l.across**2
   const n=l.across**2,tags=[[256,4,[l.w]],[257,4,[l.w]],[258,3,[8*size]],[259,3,[8]],[277,3,[1]],[317,3,[size===2?2:1]],[322,3,[tile]],[323,3,[tile]],
     [324,4,Array.from({length:n},(_,k)=>l.first+k*l.bytes)],[325,4,Array(n).fill(l.bytes)],...i?[]:[[33550,12,[l.pixel,l.pixel,0]],[33922,12,[0,0,0,...origin,0]]]]
   v.setUint32(link,at,true);v.setUint16(at,tags.length,true)
   let rest=at+6+12*tags.length
   tags.forEach(([tag,type,values],k)=>{
     const p=at+2+12*k,step={3:2,4:4,12:8}[type]
     v.setUint16(p,tag,true);v.setUint16(p+2,type,true);v.setUint32(p+4,values.length,true)
     const put=(o,x)=>type===3?v.setUint16(o,x,true):type===4?v.setUint32(o,x,true):v.setFloat64(o,x,true)
     if(step*values.length<=4)values.forEach((x,j)=>put(p+8+step*j,x))
     else{v.setUint32(p+8,rest,true);values.forEach((x,j)=>put(rest+step*j,x));rest+=step*values.length}
   })
   link=at+2+12*tags.length;at=rest+rest%2
 }
 const f={day,band,size,levels,top,origin}
 files.set(url,f)
 return f
}
const asked=[]
let refuse=null
async function get(url,a,b){
 refuse?.(url,a)
 const f=file(url),out=new Uint8Array(b-a+1),note={url,day:f.day.date,band:f.band,bytes:out.length,head:a<start}
 asked.push(note)
 if(a<start){out.set(f.top.subarray(a,min(f.top.length,b+1)));return out}
 const l=f.levels.find(l=>a>=l.first&&a<l.first+l.bytes*l.across**2),k=(a-l.first)/l.bytes
 assert(Number.isInteger(k)&&out.length===l.bytes,'whole blocks')
 const i=k%l.across,j=floor(k/l.across),raw=new Uint8Array(tile*tile*f.size),as=f.size===2?new Uint16Array(raw.buffer):raw
 note.pixel=l.pixel
 for(let y=0;y<tile;y++){
   const north=f.origin[1]-(j*tile+y+.5)*l.pixel-N;let last=0
   for(let x=0;x<tile;x++){
     const v=(i*tile+x<l.w&&j*tile+y<l.w)?pixel(f.day,f.band,f.origin[0]+(i*tile+x+.5)*l.pixel-E,north,+(f.origin===tiles[1].origin)):0
     if(f.size===2){as[x+y*tile]=v-last;last=v}else as[x+y*tile]=v
   }
 }
 return store(raw)
}
const searches=[]
async function post(url,body){
 searches.push(body)
 const [from,to]=body.datetime.split('/').map(t=>t.slice(0,10)),lt=body.query['eo:cloud_cover'].lt
 // A point lies in the first file alone, the box of the square in both.
 const list=days.flatMap(d=>(body.intersects?[0]:[0,1]).map(k=>({d,k}))).filter(({d,k})=>d.date>=from&&d.date<=to&&d.cover[k]<lt)
 if(body.sortby)list.sort((a,b)=>a.d.cover[a.k]-b.d.cover[b.k])
 return {features:list.slice(0,body.limit).map(({d,k})=>({id:nameOf(d,k),
   properties:{datetime:d.date+'T10:20:00Z','eo:cloud_cover':d.cover[k],'proj:epsg':epsg,'earthsearch:boa_offset_applied':true,'s2:nodata_pixel_percentage':0},
   assets:Object.fromEntries([...bands,'scl'].map(b=>[b,{href:'https://archive/'+nameOf(d,k)+'/'+b+'.tif'}]))}))}
}
// --- The map: a lake and a town ---
const ring=({x,y,r},n)=>Array.from({length:n+1},(_,k)=>tangent(place)(x+r*sin(2*k*PI/n),y+r*cos(2*k*PI/n)))
const shape=(rim,properties,i,j,z)=>({length:1,feature:()=>({type:3,properties,extent:4096,loadGeometry:()=>[rim.map(({lat,lon})=>{const [x,y]=project(lat,lon,z);return {x:(x-i)*4096,y:(y-j)*4096}})]})})
const map=async(i,j,z)=>({layers:{water:shape(ring(lake,63),{class:'lake'},i,j,z),landuse:shape(ring(town,32),{class:'residential'},i,j,z)}})
// --- The wide land: the same ground a quarter brighter, as another satellite has it ---
const usual=landColour([.11,.10,.07,.27]),other=1.25
async function read(){
 const ground=new Uint8ClampedArray(8*wide*wide).fill(255),cover=new Uint8ClampedArray(4*wide*wide)
 for(let i=0;i<2*wide*wide;i++)for(let c=0;c<3;c++)ground[4*i+c]=round(255*sqrt(other*usual[c]))
 for(let i=0;i<wide*wide;i++)cover[4*i+1]=68
 return {ground,cover}
}
const how={get,post,tile:map,read}
const cellAt=(words,l,x,y)=>words[head+l*many+floor(x/cells[l]+side/2)+floor(side/2-y/cells[l])*side]
const rgb=w=>[w&255,w>>>8&255,w>>>16&255],code=v=>255*sqrt(v)
const off=(w,want)=>max(...rgb(w).map((v,c)=>abs(v-code(want[c])))),ratio=(w,want)=>max(...rgb(w).map((v,c)=>abs(2*log(max(1,v)/code(want[c])))))
const truth=(x,y)=>landColour(bands.map((_,b)=>ground(x,y,b)))
async function all(more={}){const steps=[];for await(const s of groundOf(place,{...how,...more}))steps.push(s);return steps}

// --- The files themselves ---
{
 const im=await openImage('https://archive/'+nameOf(days[1],0)+'/red.tif',get)
 assert.equal(im.levels.length,5);assert.equal(im.levels[4].width,widths[4])
 const px=await readWindow(im,0,[5000,5000,5003,5002],get)
 assert.equal(px[4],pixel(days[1],'red',tiles[0].origin[0]+50015-E,tiles[0].origin[1]-50015-N),'pixels of a file')
}
// --- Which days ---
{
 asked.length=searches.length=0
 const chosen=await chooseDays(place,{image:url=>openImage(url,get),get,post})
 assert.deepEqual(chosen.map(q=>q.name),['S2B 2026-06-20','S2A 2026-07-05'],'the classes over the pin decide, not the catalogue')
 assert(chosen.every(q=>q.scenes.length===2),'a day comes with all of its files')
 assert(searches.every(b=>b.intersects?b.limit<=12&&b.sortby[0].direction==='asc':b.datetime.slice(0,10)===b.datetime.slice(21,31)),'short answers')
 assert(asked.every(q=>q.band==='scl'),'classes alone are enough to choose')
}
// --- All squares ---
asked.length=0
const steps=await all(),last=steps.at(-1).words
assert.deepEqual(steps.map(s=>s.source),[160,80,40,20,10])
for(const {words,source} of steps){
 const f=new Float32Array(words.buffer,0,8)
 assert.equal(words.length,head+9*many);assert.equal(words[0],9+256*side)
 assert.equal(f[5],10);assert.equal(f[6],source);assert.equal(f[7],home)
}
{
 // Clear ground has the colour that the formula has.
 let worst=0
 for(let l=0;l<5;l++)for(const [x,y] of [[-300,900],[800,-300],[-2000,-1700],[2200,300],[-1500,2100]]){const s=cells[l]/20;if(!within(lake,x*s,y*s,300))worst=max(worst,off(cellAt(last,l,x*s,y*s),truth(x*s,y*s)))}
 check('clear ground keeps its colour, also across two files',worst<2.5,worst)
 // Under the cloud, its shadow and its haze another day shows the ground, tied to the first.
 // From far away the cloud is small and its surroundings take its place.
 const veiled=[0,0,0,0,0];let n=0
 for(let l=0;l<5;l++)for(const c of [cloud,shadow])for(let k=0;k<60;k++){
   const r=(c.r+90)*sqrt((k+.5)/60),x=c.x+r*cos(2.4*k),y=c.y+r*sin(2.4*k)
   veiled[l]=max(veiled[l],ratio(cellAt(last,l,x,y),truth(x,y)));n++
 }
 check('another day shows what a cloud hides',max(...veiled.slice(0,3))<.05,veiled)
 check('and from far away there is no cloud either',max(...veiled.slice(3))<.4,veiled)
 // The classes know neither this cloud nor that a cloud on two days is no roof.
 const near=(o,l=0)=>ratio(cellAt(last,l,o.x,o.y),truth(o.x,o.y))
 check('a cloud that no class knows is found',near(missed)<.06&&near(missed,2)<.06,[near(missed),near(missed,2)])
 check('a cloud on both days is no roof',max(near(twice),near(twice,2))<.25,[near(twice),near(twice,2)])
 // Shaded woods are dark green.
 const [r,g,b]=rgb(cellAt(last,0,gorge.x,gorge.y)).map(v=>(v/255)**2),[R,G,B]=rgb(cellAt(last,0,wood.x+250,wood.y)).map(v=>(v/255)**2)
 check('a shaded wood keeps its hue',abs(log(b/g/(B/G)))<.12&&abs(log(r/g/(R/G)))<.12&&g<.7*G,[[r,g,b],[R,G,B]].map(v=>v.map(x=>+x.toFixed(4))))
 // A white roof is a cloud on every day.
 check('a white roof stays white',rgb(cellAt(last,0,roof.x,roof.y)).every(v=>v>200),rgb(cellAt(last,0,roof.x,roof.y)))
 check('the ground beside it keeps its colour',off(cellAt(last,0,roof.x+130,roof.y),truth(roof.x+130,roof.y))<3,off(cellAt(last,0,roof.x+130,roof.y),truth(roof.x+130,roof.y)))
 // Banks come from the map, the colour of the water from the picture.
 const wet=(l,x,y)=>cellAt(last,l,x,y)>>>28,mean=waterColour([.03,.06,.05,.012]),banks=[wet(0,lake.x,lake.y),wet(0,lake.x+lake.r-25,lake.y),wet(3,lake.x,lake.y),wet(0,lake.x+lake.r+25,lake.y)]
 check('the lake of the map is water',banks.join()==='15,15,15,0',banks)
 check('with the colour of its water',off(cellAt(last,0,lake.x,lake.y),mean)<14,[rgb(cellAt(last,0,lake.x,lake.y)),mean.map(v=>round(code(v)))])
 // The light of the land tiles falls on the houses of the map.
 const lamp=(x,y)=>cellAt(last,0,x,y)>>>24&15
 check('the light of a town falls on its houses',lamp(town.x,town.y)>0&&lamp(1500,1300)===0,[lamp(town.x,town.y),lamp(1500,1300)])
}
{
 // Where the fine squares end the wide ones go on in the same colour, and far away they
 // are what they were.
 let step=0
 for(let k=0;k<48;k++)step=max(step,ratio(cellAt(last,5,1.12*home*cos(k*PI/24),1.12*home*sin(k*PI/24)),usual))
 const far=rgb(cellAt(last,8,560000,0)).map((v,c)=>(v/255)**2/usual[c])
 check('no ring where the fine squares end',step<.09,step)
 check('far away the land is that of the globe',far.every(v=>abs(v-other)<.03),far)
 check('a wide square repeats the finer one',off(cellAt(last,5,2000,4000),truth(2000,4000))<6,off(cellAt(last,5,2000,4000),truth(2000,4000)))
}
{
 // Before its files are there, a square shows the pixels of the one around it.
 const early=steps[0].words,part=l=>{const colour=new Uint8ClampedArray(4*many),cover=new Uint8ClampedArray(4*many);for(let i=0;i<many;i++){const w=early[head+l*many+i];colour.set([...rgb(w),255],4*i);cover.set([w>>>28,w>>>24&15,0,255],4*i)}return {colour,cover}}
 const fine=closer(part(4)),there=part(3)
 let wrong=0;for(let i=0;i<4*many;i++)if(i%4<3)wrong+=fine.colour[i]!==there.colour[i]
 check('the first step is complete',wrong===0,wrong)
}
{
 // What it costs. The second day is read where the first has clouds. In the squares where
 // they are a handful of cells the widest one tells what lies under them.
 const bytes=asked.reduce((s,q)=>s+q.bytes,0),of=(day,p)=>asked.filter(q=>q.day===day&&q.band!=='scl'&&abs(q.pixel-p)<1).length
 const used=new Set(asked.filter(q=>q.band!=='scl').map(q=>q.day)),blocks=asked.filter(q=>q.band==='red'&&!q.head).map(q=>q.url+q.pixel)
 check('no more than the squares need',bytes<70e6&&asked.length<700,{bytes,n:asked.length})
 check('the second day only where the first has clouds',of('2026-07-05',10)>0&&of('2026-07-05',160)>0&&of('2026-07-05',80)===0,[160,80,40,20,10].map(p=>of('2026-07-05',p)))
 check('nothing from days that do not help',used.size===2,[...used])
 const beside=blocks.filter(b=>b.includes('32TPR')).map(b=>round(+b.split('.tif')[1]))
 // One file has more haze than the other. No line shows where they meet.
 const line=[0,0,0]
 for(let k=0;k<40;k++){const y=-30000+1500*k,[a,b]=[24720,24880].map(x=>rgb(cellAt(last,4,x,y)).map((v,c)=>(v/255)**2/truth(x,y)[c]));a.forEach((v,c)=>line[c]+=log(v/b[c])/40)}
 const seam=max(...line.map(abs))
 check('no line where two files meet',seam<.012,seam)
 check('the neighbour only where the first file ends',beside.length>0&&beside.every(p=>p===160),beside)
}
// --- What can go wrong ---
{
 // The swath of the satellite ends 25 km east of the pin. What it did not see comes from
 // the wide land, in the colours of what it saw, and nobody finds the line.
 edge=25000;files.clear()
 const {value:{words}}=await groundOf(place,{...how,finest:4}).next()
 // From the last cell that it saw to the first that it did not.
 let line=0
 for(let k=0;k<60;k++)line=max(line,ratio(cellAt(words,4,edge+240,-30000+1000*k),rgb(cellAt(words,4,edge-240,-30000+1000*k)).map(v=>(v/255)**2)))
 const beyond=max(...[27000,31000,36000,40000].flatMap(x=>[-20000,0,20000].map(y=>ratio(cellAt(words,4,x,y),usual))))
 check('what no day shows has the colour of its surroundings',beyond<.12,beyond)
 check('the end of the swath is no line',line<.05,line)
 edge=1e9;files.clear()
}
{
 // Small white roofs all over a town are no clouds. No second day has to look at them.
 const at=days[1].at;days[1].at=clear;sheds=true;files.clear();asked.length=0
 await all()
 const used=new Set(asked.filter(q=>q.band!=='scl'&&q.pixel<100).map(q=>q.day))
 check('small white roofs cost nothing',used.size===1,[...used])
 days[1].at=at;sheds=false;files.clear()
}
{
 // Without the map of the water the picture has to say where it is.
 const {value}=await groundOf(place,{...how,tile:async()=>{throw Error('offline')},finest:4}).next()
 check('water without a map',cellAt(value.words,4,lake.x,lake.y)>>>28===15&&cellAt(value.words,4,3000,3000)>>>28===0,cellAt(value.words,4,lake.x,lake.y)>>>28)
 // Whoever stops gets no further request.
 const stop=Object.assign(Error('stop'),{name:'AbortError'}),run=groundOf(place,how)
 await run.next();refuse=()=>{throw stop}
 const before=asked.length
 await assert.rejects((async()=>{for await(const _ of run);})(),{name:'AbortError'})
 check('a stop ends all requests',asked.length===before,asked.length-before)
 refuse=null
 // A rainy summer: one clear day in spring has to do. No clear day at all is an error.
 const kept=days.splice(0,days.length,...days.slice(4,8),{satellite:'S2A',date:'2025-03-02',cover:[1,1],sun:1,at:clear});files.clear()
 const spring=await groundOf(place,{...how,finest:4}).next()
 check('the rest of the year helps out',spring.value.days.join()==='2025-03-02',spring.value.days)
 days.forEach(d=>d.at=overcast);files.clear()
 await assert.rejects(groundOf(place,{...how,finest:4}).next(),/No clear day/)
 days.splice(0,days.length,...kept)
}
// --- Haze over the sea ---
{
 // Outside a calm dock with clear water the sea is as hazy as ever. Nothing about it may
 // show the shape of a window around the dock.
 const none=new Uint8Array(many),square=dock=>{
   const water=new Uint8Array(many),film=bands.map(()=>new Float32Array(many))
   for(let i=0;i<many;i++){
     const x=i%side,y=floor(i/side),inside=dock&&x>=78&&x<98&&y>=236&&y<276,wet=x>=100||inside
     water[i]=wet?255:0;[wet?inside?.05:.115:.2,wet?inside?.06:.125:.19,wet?inside?.05:.1:.17,wet?inside?.012:.09:.25].forEach((v,b)=>film[b][i]=v)
   }
   return groundSquare(20,film,{water,built:none,streets:none,zoom:14},()=>0).colour
 },open=square(false),beside=square(true),at=(c,x)=>[0,1,2].map(b=>c[4*(x+256*side)+b])
 let step=0;for(let x=103;x<300;x++)step=max(step,...at(beside,x).map((v,b)=>abs(v-at(beside,x-1)[b])))
 let near=0;for(let x=110;x<300;x++)near=max(near,...at(beside,x).map((v,b)=>abs(2*log(v/at(open,x)[b]))))
 check('a calm dock says little about the sea outside',step<=2&&near<.12,[step,near])
}
// --- The worker of the page ---
{
 // Six connections at most, whole answers only for the range that was asked for, and a
 // second try after a failure. The land comes from the files that ship.
 let running=0,peak=0,ranges=true;const failed=new Set(),out=[]
 globalThis.self={};globalThis.postMessage=(message,moved)=>out.push({message,moved})
 globalThis.createImageBitmap=async blob=>Object.assign(await loadImage(Buffer.from(await blob.arrayBuffer())),{close(){}})
 globalThis.fetch=async(url,{method,body,headers}={})=>{
   if(String(url).startsWith('file:'))return new Response(readFileSync(new URL(url)))
   if(!String(url).startsWith('https://archive/')&&method!=='POST')throw Error('offline')
   peak=max(peak,++running);await new Promise(r=>setTimeout(r,1));running--
   if(method==='POST')return Response.json(await post(url,JSON.parse(body)))
   const [a,b]=headers.Range.match(/\d+/g).map(Number)
   if(url.endsWith('/blue.tif')&&!failed.has(url)){failed.add(url);return new Response('',{status:503})}
   return new Response(await get(url,a,b),{status:ranges?206:200})
 }
 await import('../dist/satellite-worker.js')
 await self.onmessage({data:{place,survey:null,finest:4}})
 check('the worker hands over its squares',out.length===2&&out[0].message.source===160&&out[0].moved[0]===out[0].message.words.buffer&&out[1].message.done,out.map(o=>[o.message.source,o.message.error,o.message.done]))
 check('with six requests at once and a second try',peak===6&&failed.size>1,[peak,failed.size])
 ranges=false;out.length=0;files.clear()
 await self.onmessage({data:{place,survey:null,finest:4}})
 check('whole files are refused',out.length===1&&!!out[0].message.error,out.map(o=>o.message.error))
}
assert.deepEqual(failures,[])
console.log('A chosen pin gets the ground of its clearest days: clouds filled, roofs kept, no ring, banks from the map')
