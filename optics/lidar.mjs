// What a laser measured from the air, put into the record of a city.
//
//   python3 -I -B optics/lidar.py paris POINTS     fetches the open points
//   node optics/lidar.mjs paris POINTS [--far THIN] [--out dir]  measures and writes
//   node optics/lidar.mjs paris POINTS --far THIN --witness  what was held back, for
//                                                 tests/lidar.mjs
//
// Reads dist/locations/<city>.json and the points that optics/lidar.py wrote.
// dist/laser.js does the mathematics. The rows of the map stay as they are, byte
// by byte: only the key `laser` at the end of the file is new. Whoever runs
// optics/atlas.py again runs this again. The same input gives the same bytes.
//
//   source year flown   whose points these are and when they were measured
//   shift               metres east and north that the points were moved by
//   houses  [building, top, corners, [height, base, roof, rise, direction, parapet, ring], ...]
//           a building of the map as one or more parts. Its corners have numbers:
//           first those of the map, then the new ones, steps in decimetres that
//           begin at the first corner of the map, or 0. A ring lists them, -3
//           for the three that follow, or is 0 for the outline of the map
//           [building, top, why, base, end]  the map stays, for this reason, but
//           the house begins here and is no higher than that
//   zero    the ground in the middle of the square, in metres over the sea
//   feet    for each row of `houses` the ground that its heights count from, in
//           decimetres over `zero`: on a slope some street beside the house
//   roofs   [x, z, half along, half across, yaw, foot, top, ...]  what stands on them
//   trees   one for each tree of the map: [height, radius of the crown, height at
//           which it begins, metres east and north from the trunk to its middle],
//           or 0 where no crown was seen
//   more    [x, z, height, radius, begins, ...]  crowns that no tree of the map has
//   far     the height of each box beyond the square, in the order and the unit of
//           `far`, or 0 where the map stays, or -1 for one that is a house of the
//           square once more, now that this is as high. Comes from the THIN points that
//           optics/lidar.py --far fetches, and stays as it is without them
//   raised  towers that stand on those boxes, like the list of this name in `far`
//
// Lengths of roofs, trees and more are in decimetres, places are steps from the
// one before.
//
// With --witness it writes tests/reference/lidar-<city>.i16.gz instead: a line of
// JSON, then numbers of 16 bits in decimetres above `datum`, each as the step
// from the one before. First the open ground, a cell every 4 m, then the blocks
// that every fit was kept away from, a cell of half a metre every metre. And
// far-<city>.i16.gz: for some boxes beyond the square twice the place of the
// middle, how many spots follow, then for each its place and its height.
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {unpack,fillTowers} from '../dist/facts.js'
import {landmarksIn} from '../dist/landmarks.js'
import {gridOf,thickened,offsetOf,housesOf,thingsOn,treesIn,farTops,groundAt,ownersOf,built,heldBack,BLOCK} from '../dist/laser.js'
const {round,abs,min,max,hypot,floor,ceil,sin,cos}=Math

const [,,city,file,...rest]=process.argv,option=name=>rest.includes(name)?rest[rest.indexOf(name)+1]:null,out=option('--out')??'dist/locations'
const path=`dist/locations/${city}.json`,text=readFileSync(path,'utf8')
// Points: a line of JSON, then eight bytes each.
export function points(file){
 const b=readFileSync(file),end=b.indexOf(10),head=JSON.parse(b.subarray(0,end)),n=head.count
 const raw=new ArrayBuffer(8*n);new Uint8Array(raw).set(b.subarray(end+1,end+1+8*n))
 const s=new Int16Array(raw),u=new Uint8Array(raw),x=new Int16Array(n),z=new Int16Array(n),y=new Int16Array(n),kind=new Uint8Array(n),ret=new Uint8Array(n)
 for(let i=0;i<n;i++){x[i]=s[4*i];z[i]=s[4*i+1];y[i]=s[4*i+2];kind[i]=u[8*i+6];ret[i]=u[8*i+7]}
 return {...head,x,z,y,kind,ret}
}
const {laser:old,...map}=JSON.parse(text),{unit}=map.far,g=unpack(map);fillTowers(g)
// The grid is as large as the houses reach, in whole cells of the ground.
const cloud=points(file),reach=g.buildings.reduce((r,b)=>b[1].reduce((r,v)=>max(r,abs(v)),r),0),seen=gridOf(cloud,min(4*floor(cloud.half/4),max(500,4*ceil((reach+4)/4)))),grid=thickened(seen)
const off=offsetOf(seen,g.buildings.filter(b=>!(b[2]>2)).map(b=>b[1]))
console.log(city,cloud.count,'points, off by',off.x.toFixed(2),off.z.toFixed(2),'from',off.votes,'spots')
if(max(abs(off.x),abs(off.z))>.4)throw Error(`The laser lies beside the map. Take ${off.x.toFixed(2)} and ${off.z.toFixed(2)} from its shift in optics/lidar.py.`)

const thin=option('--far')&&points(option('--far')),wide=thin&&gridOf(thin,thin.half,2)

// What tests/lidar.mjs asks: the heights that were held back. Whoever writes them
// writes no record.
if(rest.includes('--witness')){
 // Only houses are asked. Spots outside all of them say nothing.
 const mine=ownersOf(grid,g.buildings.map(b=>b[1]),g.buildings.map((_,i)=>i)),n=grid.n,floors=[],put=(list,y)=>list.push(y===y?round((y-cloud.datum)*10):-9999),half=grid.half-grid.cell
 for(const y of grid.ground)put(floors,y)
 const roofs=[],spots=[]
 for(let j=-half/BLOCK|0;j*BLOCK<half;j++)for(let i=-half/BLOCK|0;i*BLOCK<half;i++)if(heldBack((i+.5)*BLOCK,(j+.5)*BLOCK))spots.push([i,j])
 const m=BLOCK
 for(const [i,j] of spots)for(let b=0;b<m;b++)for(let a=0;a<m;a++){
   const u=round((i*BLOCK+grid.half)/grid.cell)+2*a+(b&1),v=round((j*BLOCK+grid.half)/grid.cell)+2*b+(a&1)
   put(roofs,u<n&&v<n&&u>=0&&v>=0&&mine[v*n+u]?seen.roof[v*n+u]:NaN)
 }
 // An unknown cell keeps the number before it, so that steps stay small.
 const step=list=>{const out=new Int16Array(list.length);let last=0;list.forEach((v,k)=>{if(v===-9999){out[k]=-32768;return}out[k]=v-last;last=v});return out}
 const head={city,source:cloud.source,flown:cloud.flown,datum:cloud.datum,ground:grid.m,cell:4,block:BLOCK,spots:spots.length}
 const a=step(floors),b=step(roofs),bytes=gzipSync(Buffer.concat([Buffer.from(JSON.stringify(head)+'\n'),Buffer.from(new Int16Array(spots.flat()).buffer),Buffer.from(a.buffer),Buffer.from(b.buffer)]),{level:9})
 writeFileSync(`tests/reference/lidar-${city}.i16.gz`,bytes);console.log(city,'witness',bytes.length,'bytes,',spots.length,'blocks')
}
// Beyond the square a few hundred boxes are enough: where each has its middle,
// and the heights over the street that were held back in it, two metres apart. A
// box with less than eight of them says too little about its top.
if(wide&&rest.includes('--witness')){
 const out=[],all=[]
 for(const [x,z,w,l,yaw] of g.far.rows){
   const a=yaw<0?0:yaw,c=cos(a),s=sin(a),r=hypot(w,l),spots=[]
   for(let j=ceil((z-r)/2);j<=(z+r)/2;j++)for(let i=ceil((x-r)/2);i<=(x+r)/2;i++){
     const X=2*i+1,Z=2*j+1,dx=X-x,dz=Z-z
     if(!heldBack(X,Z)||hypot(X,Z)>wide.half-9||(yaw<0?hypot(dx,dz)>w-.5:abs(dx*c-dz*s)>w-.5||abs(dx*s+dz*c)>l-.5))continue
     const y=wide.roof[floor((Z+wide.half)/wide.cell)*wide.n+floor((X+wide.half)/wide.cell)]-groundAt(wide,X,Z)
     if(y>2.5)spots.push([i,j,round(10*y)])
   }
   if(spots.length>7)all.push([round(2*x),round(2*z),...spots.filter((_,k)=>k%ceil(spots.length/16)===0)])
 }
 for(const [k,[x,z,...spots]] of all.entries())if(k%ceil(all.length/400)===0){
   out.push(x,z,spots.length)
   for(const [i,j,y] of spots)out.push(i-(x>>2),j-(z>>2),y)
 }
 const head=JSON.stringify({city,source:thin.source,flown:thin.flown}),bytes=gzipSync(Buffer.concat([Buffer.from(head+' '.repeat(1-head.length%2)+'\n'),Buffer.from(new Int16Array(out).buffer)]),{level:9})
 writeFileSync(`tests/reference/far-${city}.i16.gz`,bytes);console.log(city,'witness beyond the square',bytes.length,'bytes,',all.length,'boxes, every',ceil(all.length/400)+'th')
}
if(rest.includes('--witness'))process.exit()

// Whatever dist/landmarks.js adorns keeps the shape that its ornament was made for.
const adorned=landmarksIn(g).filter(q=>q.parts||q.also||q.edges),famous=new Set(g.buildings.flatMap((b,i)=>{const name=b[5]?.name??g.wholes?.[b[5]?.of-1]?.name;return adorned.some(q=>q.name===name&&hypot(b[1][0]-q.x,b[1][1]-q.z)<350)?[i]:[]}))
const {rows,owners}=housesOf(grid,g.buildings,{year:cloud.year,lat:g.lat,lon:g.lon,famous}),n=grid.n
const dm=v=>round(v*10)/10,topOf=p=>dm(dm(p.h-(p.sill??0))+dm(p.sill??0)),deck=new Float32Array(n*n).fill(NaN)
for(const r of rows)for(const p of r.parts??[]){
 const S=built(p.q,p),i0=round((p.q.x+grid.half)/grid.cell),j0=round((p.q.z+grid.half)/grid.cell)
 for(let k=0;k<S.length;k++)if(S[k]===S[k]){const m=(j0+(k/p.q.w|0))*n+i0+k%p.q.w,y=S[k]+r.foot;if(!(deck[m]>=y))deck[m]=y}
}
// The corners of the parts of a house: around() in dist/facts.js reads them.
function cornersOf(ring){
 const n=ring.length/2,at=new Map(),fresh=[],q=ring.map(v=>round(v*10))
 let [X,Z]=q
 for(let i=n;i--;)at.set(q[2*i]+' '+q[2*i+1],i)
 const walls=p=>{
   const out=[]
   let last=-1
   for(let i=0;i<p.length;i+=2){
     const x=round(p[i]*10),z=round(p[i+1]*10),key=x+' '+z
     if(!at.has(key)){at.set(key,n+fresh.length/2);fresh.push(x-X,z-Z);X=x;Z=z}
     const k=at.get(key)
     if(k===last)continue
     if(last>=0&&k===(last===n-1?0:last+1)){if(out.at(-1)<0)out[out.length-1]--;else out.push(-1)}else out.push(k)
     last=k
   }
   return out
 }
 return {fresh,walls}
}
const houses=rows.map(({i,top,why,base,end,parts})=>{
 if(why)return [i,dm(top),why,...base!==undefined||end!==undefined?[dm(base??(g.buildings[i][2]||0))]:[],...end!==undefined?[dm(end)]:[]]
 const {fresh,walls}=cornersOf(g.buildings[i][1])
 // What is a wall of the house next door speaks for nobody here.
 const list=[...parts].sort((a,b)=>(a.whose!==undefined)-(b.whose!==undefined)||bulk(b)-bulk(a)).map(p=>[topOf(p),dm(p.base),p.roof,dm(p.roofHeight),p.direction===undefined||p.runs?null:round(p.direction)%360,dm(p.sill??0),parts.length>1||p.shape.length>1&&p.ring.length!==g.buildings[i][1].length?walls(p.ring):0,...p.whose===undefined?[]:[p.whose]])
 return [i,dm(top),fresh.length?fresh:0,...list]
})
function bulk(p){return p.n*max(3,p.h-p.base)}
const feet=new Map(rows.map(r=>[r.i+1,r.foot])),zero=dm(groundAt(grid,0,0))
const things=thingsOn(grid,deck).map(([x,z,w,l,a,foot,top])=>{
 const own=feet.get(owners[(((z+grid.half)/grid.cell)|0)*n+(((x+grid.half)/grid.cell)|0)])
 return own===undefined?null:[x,z,w,l,a,foot-own,top-own]
}).filter(Boolean).sort((a,b)=>(a[0]/40|0)-(b[0]/40|0)||a[1]-b[1]||a[0]-b[0])
const roofs=[]
let X=0,Z=0
for(const [x,z,w,l,a,foot,top] of things){
 const u=round(x*10),v=round(z*10)
 roofs.push(u-X,v-Z,max(2,round(w*10)),max(2,round(l*10)),((round(a*180/Math.PI)%180)+180)%180,round(foot*10),round(top*10));X=u;Z=v
}
// Whose roofs are glass, which a survey takes for leaves.
const halls=['train_station','transportation','greenhouse','stadium'],glass=new Set(g.buildings.flatMap((b,i)=>halls.includes(b[5]?.use)?[i+1]:[]))
const crowns=treesIn(grid,{trunks:(g.things?.tree??[]).map(q=>[q[0],q[1]]),owners,glass}),more=[]
const trees=crowns.trunks.map(q=>q?q.map(v=>round(10*v)):0)
let U=0,V=0
for(const [x,z,...q] of crowns.more.sort((a,b)=>(a[0]/40|0)-(b[0]/40|0)||a[1]-b[1]||a[0]-b[0])){
 const u=round(x*10),v=round(z*10)
 more.push(u-U,v-V,...q.map(w=>round(10*w)));U=u;V=v
}
// The city beyond the square. What dist/landmarks.js knows stays as it knows it.
const marks=landmarksIn(g).filter(q=>q.far),known=([x,z])=>marks.some(q=>hypot(q.x-x,q.z-z)<q.far),beyond=wide&&farTops(wide,g.far.rows)
// The square has every house that reaches into it, whole. Beyond it, boxes that
// stand in one of these gave it the height that nobody had mapped.
const whole=new Set(rows.filter(r=>r.parts).map(r=>r.i+1)),within=([x,z,w,l,yaw])=>{
 const a=max(0,yaw),c=cos(a),s=sin(a);let held=0
 for(let i=-2;i<3;i++)for(let j=-2;j<3;j++){
   const u=i/2.2*w,v=j/2.2*l,X=floor((x+c*u+s*v+grid.half)/grid.cell),Z=floor((z-s*u+c*v+grid.half)/grid.cell)
   if(X>=0&&Z>=0&&X<n&&Z<n&&whole.has(owners[Z*n+X]))held++
 }
 return held>15
}
const far=wide?beyond.tops.map((h,i)=>known(g.far.rows[i])?0:within(g.far.rows[i])?-1:round(h/unit)):old?.far,raised=wide?[]:old?.raised
if(wide){
 let X=0,Z=0
 for(const [x,z,w,l,yaw,h,foot] of beyond.raised)if(!known([x,z])&&!within([x,z,w,l,yaw])){
   const u=round(x/unit),v=round(z/unit)
   raised.push(u-X,v-Z,round(w/unit),round(l/unit),round(yaw*180/Math.PI),round(h/unit),round(foot/unit),-1);X=u;Z=v
 }
}
const lines=list=>'[\n'+list.map(r=>JSON.stringify(r)).join(',\n')+'\n]'
const laser='"laser":{\n'+[`"source":${JSON.stringify(cloud.source)}`,`"year":${cloud.year}`,`"flown":${JSON.stringify(cloud.flown??String(cloud.year))}`,`"shift":${JSON.stringify(cloud.shift??[0,0])}`,`"houses":${lines(houses)}`,`"zero":${zero}`,`"feet":${JSON.stringify(rows.map(r=>round(10*(r.foot-zero))))}`,`"roofs":${JSON.stringify(roofs)}`,`"trees":${JSON.stringify(trees)}`,`"more":${JSON.stringify(more)}`,...far?[`"far":${JSON.stringify(far)}`]:[],...raised?.length?[`"raised":${JSON.stringify(raised)}`]:[]].join(',\n')+'\n}'
// This also cuts off "register", which stands behind it: run optics/register.mjs again.
const at=text.indexOf(',\n"laser":{'),before=at<0?text.replace(/\}\n$/,''):text.slice(0,at)
writeFileSync(`${out}/${city}.json`,`${before},\n${laser}}\n`)
if(far)console.log(city,far.filter(h=>h>0).length,'of',far.length,'boxes beyond the square measured,',(raised?.length??0)/8,'towers on them,',far.filter(h=>h<0).length,'that are houses of the square')
console.log(city,houses.length,'houses,',houses.reduce((a,h)=>a+(typeof h[2]==='string'?0:h.length-3),0),'parts,',things.length,'things on roofs,',trees.filter(Boolean).length,'of',trees.length,'trees of the map,',more.length/5,'more,',laser.length,'bytes')
