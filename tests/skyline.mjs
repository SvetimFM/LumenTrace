// The city beyond the detailed square is the real one: its boxes come from
// mapped footprints, stand where the map has them, and stay out of the water.
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import {readFileSync,statSync} from 'node:fs'
import {spots,inside} from '../dist/mapdata.js'
import {attach,street,buildCity,detailView,places} from '../dist/streets.js'
import {survey} from '../dist/fabric.js'
import {farHouseAt,skylineOf} from '../dist/neighbourhood.js'
import {landmarksIn} from '../dist/landmarks.js'
import {readWall} from '../dist/solids.js'
const {abs,cos,sin,hypot,min,max,PI}=Math
// Well known buildings outside the squares: latitude, longitude, metres. The
// heights are published ones, the tolerance allows for spires and antennas.
const known={
 nyc:[['Empire State Building',40.74844,-73.98566,381,70],['Chrysler Building',40.75162,-73.97532,282,45],['MetLife Building',40.75336,-73.97669,246,12]],
 paris:[['Eiffel Tower with its mast',48.85826,2.29450,330,3],['Palais de Chaillot',48.86206,2.28826,30,14]],
 seattle:[['Space Needle',47.62045,-122.34927,184,14],['Columbia Center',47.60457,-122.33066,285,14],['Smith Tower',47.60187,-122.33175,141,14]],
 london:[["St Paul's Cathedral",51.51382,-.09838,111,12],['South Bank Tower',51.50760,-.10720,155,6],['Centre Point',51.51610,-.12980,117,5]],
 tokyo:[['Park Court Shibuya The Tower',35.66419,139.69779,143,6]],
 venice:[['San Giorgio Maggiore, its campanile',45.42946,12.34382,75,6]]
}
// How often a ring runs across itself.
const side=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
function knots(p){
 const q=Array.from({length:p.length/2},(_,i)=>[p[2*i],p[2*i+1]]),e=q.map((a,i)=>[a,q[(i+1)%q.length]])
 let n=0
 e.forEach(([a,b],i)=>{for(const [c,d] of e.slice(i+1))if(side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0)n++})
 return n
}
let boxes=0,checked=0,landmarks=0,rings=0,guesses=0
const doubles=[]
let hung=0,led=0
// Whether a box reaches a place, or ends at most so far beside it.
const reaches=(q,x,z,m)=>{const a=q.a<0?0:q.a,dx=x-q.x,dz=z-q.z;return abs(dx*cos(a)-dz*sin(a))<=q.w+m&&abs(dx*sin(a)+dz*cos(a))<=q.l+m}
const grid=q=>{const a=q.a<0?0:q.a,out=[];for(let u=-1;u<=1;u+=.25)for(let v=-1;v<=1;v+=.25)out.push([q.x+u*q.w*cos(a)+v*q.l*sin(a),q.z-u*q.w*sin(a)+v*q.l*cos(a)]);return out}
for(const [,key,lat,lon] of spots){
 const file='dist/locations/'+key+'.json',raw=JSON.parse(readFileSync(file,'utf8'))
 // What the map says of the city beyond the square, and what a laser saw of it.
 const {far:_,...square}=raw,seen=raw.laser?.raised??[],beyond=JSON.stringify(raw.far).length+(raw.laser?.far?JSON.stringify([raw.laser.far,seen]).length:0)
 assert(beyond<=250000,key+': the far city is larger than 250 kB')
 if(raw.laser?.far){assert.equal(raw.laser.far.length,raw.far.boxes.length/6+raw.far.raised.length/8,key+': the laser has other boxes than the map');square.laser={...raw.laser,far:undefined,raised:undefined}}
 const near=JSON.stringify(square)
 assert(statSync(file).size<=900000+beyond,key+': the record is larger than 900 kB')
 assert(gzipSync(near,{level:9}).length<=230000,`${key}: the square weighs ${gzipSync(near,{level:9}).length} bytes on the wire`)
 // Houses on land come first. The second list is what the map puts over the
 // water or above the street: piers, wheels, bridges between towers. A box that
 // is a house of the square once more is in neither.
 const mapped=raw.far.boxes.length/6,again=(raw.laser?.far??[]).map((h,i)=>h<0&&i),land=mapped-again.filter(i=>i!==false&&i<mapped).length,raised=raw.far.raised.length/8-again.filter(i=>i>=mapped).length
 attach(key,raw)
 assert.equal(raw.far.rows.length,land+raised+seen.length/8)
 const g=places.get(key),s=street(key,key)
 for(const [kind,p] of [...g.water,...g.green]){rings++;assert.equal(knots(p),0,`${key}: a ${kind} runs across itself at ${p[0]}, ${p[1]}`)}
 const wet=g.water.map(([,p])=>{
   const b=[Infinity,Infinity,-Infinity,-Infinity]
   for(let i=0;i<p.length;i+=2){b[0]=Math.min(b[0],p[i]);b[1]=Math.min(b[1],p[i+1]);b[2]=Math.max(b[2],p[i]);b[3]=Math.max(b[3],p[i+1])}
   return {p,b}
 })
 const water=(x,z)=>wet.some(({p,b})=>x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]&&inside(x,z,p))
 let drowned=0
 boxes+=land+raised
 for(const [x,z,w,l,yaw] of g.far.rows.slice(0,land)){
   const c=cos(yaw),d=sin(yaw)
   for(const [u,v] of [[0,0],[.8,.8],[-.8,.8],[.8,-.8],[-.8,-.8]]){checked++;if(water(x+c*u*w+d*v*l,z-d*u*w+c*v*l))drowned++}
 }
 assert(drowned<=.002*5*land,key+': '+drowned+' corners of far houses stand in the water')
 const piers=g.far.rows.slice(land).filter(([x,z,,,,,foot])=>!foot&&water(x,z)).length
 assert(piers<.05*land,key+': '+piers+' houses stand on piers')
 for(const [name,la,lo,high,slack] of known[key]){
   const x=(lo-g.lon)*111319.5*cos(g.lat*PI/180),z=(la-g.lat)*111132
   const near=g.far.rows.filter(r=>hypot(r[0]-x,r[1]-z)<Math.max(45,1.4*hypot(r[2],r[3])))
   const top=Math.max(0,...near.map(r=>r[5]))
   assert(abs(top-high)<=slack,`${key}: ${name} is ${top} m high at its place, not ${high}`)
   landmarks++
 }
 // A house on the edge of the square is in the record, whole. The seam of two
 // tiles cuts it in two, and no half of it stands in it a second time.
 const own=survey(g).lots.filter(q=>q.base<2.2&&!q.f.open)
 let twice=0,ground=0
 for(const [x,z,w,l,yaw,h] of g.far.rows){
   const c=cos(yaw),d=sin(yaw),near=own.filter(q=>hypot(q.X-x,q.Z-z)<q.reach+hypot(w,l)&&h<=1.3*q.h+1)
   let held=0
   if(near.length)for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const u=i/2.2*w,v=j/2.2*l,X=x+c*u+d*v,Z=z-d*u+c*v;if(near.some(q=>inside(X,Z,q.p)))held++}
   ground+=4*w*l;if(held>15)twice+=4*w*l
 }
 assert(twice<.0003*ground,`${key}: ${twice.toFixed(0)} m2 of the far city stand in houses of the square`)
 doubles.push(twice/ground)
 // Nothing hangs in the air but a narrow bridge: a part stands on another part,
 // on a house of the square or on the street. What the map leaves out below it
 // is filled, and its height is still the mapped one.
 const all=skylineOf(g)
 for(const q of all){
   if(q.led)led++
   if(q.foot<=2.5)continue
   const spots=grid(q),under=o=>o.foot<q.foot&&o.h>=q.foot-1.7&&hypot(o.x-q.x,o.z-q.z)<hypot(o.w,o.l)+hypot(q.w,q.l)+3&&(spots.some(([x,z])=>reaches(o,x,z,1.6))||reaches(q,o.x,o.z,1.6))
   if(all.some(under)||own.some(o=>o.h>=q.foot-1.7&&hypot(o.X-q.x,o.Z-q.z)<o.reach+hypot(q.w,q.l)&&spots.some(([x,z])=>inside(x,z,o.p))))continue
   assert(min(q.w,q.l)<5&&q.h-q.foot<9,`${key}: a part of ${(2*q.w).toFixed()} by ${(2*q.l).toFixed()} m hangs ${q.foot} m over the ground at ${q.x} ${q.z}`);hung++
 }
 // A column of the Molo is 1.7 m thick, and carries a capital that is wider.
 if(key==='venice')for(const [x,z] of [[347,-512],[327,-519.5]])assert(g.far.rows.some(r=>hypot(r[0]-x,r[1]-z)<3&&!r[6]&&r[5]===14),'a column of the Molo is missing')
 const tops=new Set(g.far.rows.map(r=>[r[0],r[1],r[5]].join()))
 for(const q of all)assert(q.guess||tops.has([q.x,q.z,q.h].join()),key+': a height has changed')
 // A height that is not mapped comes from a house of about the same depth. The
 // convent beside a bell tower of 55 m has not got 55 m.
 const deep=g.far.rows.map(([x,z,w,l,,h,foot])=>[x,z,min(w,l),h,foot]),around=(x,z,r)=>[...deep.filter(q=>q[3]&&!q[4]),...survey(g).lots.map(q=>[q.X,q.Z,min(q.plan.w,q.plan.l),q.h])].filter(q=>hypot(q[0]-x,q[1]-z)<560&&q[2]>r/2.6)
 for(const [x,z,r,h,foot] of deep)if(!h&&!foot&&r>14){
   const own=farHouseAt(g,x,1,z),most=max(30,...around(x,z,r).map(q=>q[3]))
   assert(!own||!own.guess||own.h<=most+.1,`${key}: ${own?.h.toFixed(0)} m for a block at ${x} ${z}, nobody near is higher than ${most}`);guesses++
 }
 // Streets and yards end where the houses do, and no sooner. From high above
 // whatever goes on looks as if it had been forgotten there.
 const out=p=>{let m=0;for(let i=0;i<p.length;i+=2)m=max(m,hypot(p[i],p[i+1]));return m}
 for(const [,p] of [...g.far.roads,...g.areas])assert(out(p)<2302,`${key}: something on the ground goes on to ${out(p).toFixed()} m`)
 if(key!=='venice')assert(g.far.roads.filter(q=>out(q[1])>2298).length>9,key+': its streets end before the houses do')
 const marks=landmarksIn(g).filter(q=>q.far)
 // What is drawn there is these boxes and nothing else.
 // From the street only what rises above the roofs is built.
 for(const view of [detailView(s),{...detailView(s),altitude:260}]){
   const city=buildCity(s,view),rows=new Map()
   for(const r of g.far.rows){const k=Math.round(r[0]/40)+','+Math.round(r[1]/40);(rows.get(k)??rows.set(k,[]).get(k)).push(r)}
   assert(city.stats.neighbourhood>(view.altitude?3000:250),key+': the far city is missing')
   const a=city.static
   let far=0,strange=0
   for(let k=a[1];k+16<=a.length;k+=16){
     if(a[k+3]!==1||a[k+11]!==5||Math.max(abs(a[k]),abs(a[k+2]))<500)continue
     far++
     // A tower of offices has windows, however high it is. Only a famous one may not.
     if(min(a[k+4],a[k+6])>2.5&&a[k+5]>2.3&&!marks.some(q=>hypot(q.x-a[k],q.z-a[k+2])<q.far))assert(readWall(a[k+15]).style,`${key}: ${(2*a[k+4]).toFixed()} by ${(2*a[k+6]).toFixed()} m without a window up to ${(a[k+1]+a[k+5]).toFixed()} m at ${a[k]} ${a[k+2]}`)
     const i=Math.round(a[k]/40),j=Math.round(a[k+2]/40)
     let found=false
     for(let u=-1;u<2&&!found;u++)for(let v=-1;v<2&&!found;v++)for(const r of rows.get((i+u)+','+(j+v))??[])if(hypot(r[0]-a[k],r[1]-a[k+2])<.6){found=true;break}
     // The square has a few long houses on its edge.
     if(!found&&!survey(g).lots.some(q=>hypot(q.X-a[k],q.Z-a[k+2])<q.reach+1))strange++
   }
   assert(far>(view.altitude?1300:60),key+': only '+far+' far walls')
   assert(strange<=.01*far,key+': '+strange+' of '+far+' far walls are not on the map')
 }
}
assert(guesses>150,guesses+' blocks without a height')
assert(led>150&&hung<40,led+' parts are led down, '+hung+' hang')
{
 // One of each: on nothing, on a podium, on a shaft too thin to be a box of its
 // own, beside a tower that carries it, and a bridge.
 const g=attach('parts',{version:2,lat:47,lon:8,roads:[],buildings:[],water:[],green:[],paths:[],areas:[],edges:[],rails:[],decks:[],things:{},shops:[],
   far:{roads:[],rows:[[700,0,10,10,0,90,20,null],[800,0,20,20,0,12,0,null],[800,0,8,8,0,70,16,null],[900,0,1,1,0,40,0,null],[900,0,15,15,0,46,40,null],[1000,0,10,10,0,60,0,null],[1016,0,6,6,0,50,30,null],[1100,0,2,20,0,24,18,null]]}})
 survey(g)
 const foot=(x,h)=>skylineOf(g).find(q=>q.x===x&&q.h===h).foot
 assert.deepEqual([foot(700,90),foot(800,70),foot(900,46),foot(1016,50),foot(1100,24)],[0,12,40,30,18])
}
console.log(`skyline: ${boxes} far boxes from the map, ${guesses} deep ones without a height as high as their like, ${checked} corners on dry land, ${landmarks} landmarks at their place and height, at most ${(100*max(...doubles)).toFixed(2)} % of the ground built over twice, ${led} parts led down to what is below them, ${hung} narrow ones in the air`)
