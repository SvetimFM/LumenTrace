// Somebody goes on from a pin, and the world does not end. The next square is there ahead
// of time on foot, by bicycle and by car, and nobody near notices the change: the houses,
// the ground, who walks there and what drives there go on where they are. A made-up town is
// cut into tiles, the clock is the walker's own.
import assert from 'node:assert/strict'
import {tilesOf,box} from './tiles-fixture.mjs'
import {extract} from '../dist/live-map.js'
import {district} from '../dist/district.js'
import * as stream from '../dist/stream.js'
import {attach,places,street,detailView,districtView,trafficAt} from '../dist/streets.js'
const {hypot,abs,round,sin,cos}=Math,{advance,scheduled}=stream

const fetched=[]
globalThis.fetch=async url=>{fetched.push(String(url));throw Error('The test has no network')}
const home=[47.05,8.3]
// Blocks of 90 m by 80 m with streets between them, and houses on all sides of each.
const town={building:[],transportation:[],transportation_name:[],landuse:[[{class:'residential'},'area',box(200,0,900,500)]]}
for(let x=-630;x<=990;x+=90){
 town.transportation.push([{class:x%180?'minor':'secondary'},'line',[x,-420,x,420]])
 for(let z=-400;z<400;z+=80)for(const [a,b,w,l] of [[24,22,9,7],[45,22,9,7],[66,22,9,7],[24,58,9,7],[45,58,9,7],[66,58,9,7]])
   town.building.push([{render_height:9+(x*7+z*3+a+b)%11},'area',box(x+a,z+b,w,l)])
}
for(let z=-400;z<=400;z+=80)town.transportation.push([{class:z?'minor':'secondary'},'line',[-640,z,1000,z]])
const tiles=tilesOf(home,town),jobs=[]
const make=job=>{jobs.push([job.ox||0,job.oz||0].join());return district(job,(lat,lon,_,origin)=>extract(lat,lon,tiles,origin))}
async function open(x,z){
 const g=await make({kind:'map',lat:home[0],lon:home[1],relief:false}),key='pin-'+home.map(v=>v.toFixed(6)).join('-')
 attach(key,g)
 const s=street(key,'Map pin','2026-06-14',15,null,false)
 Object.assign(s,{relief:false,target:[x,1.62,z],yaw:Math.PI/2,time:4})
 return s
}
const cityOf=s=>districtView(s,detailView(s),places.get(s.key))
const crowd=(s,r)=>trafficAt(s,cityOf(s)).filter(a=>hypot(a.x-s.target[0],a.z-s.target[2])<r).map(a=>({car:!!a.car,seed:Math.fround(a.seed),x:a.x+(s.ox||0),z:a.z+(s.oz||0)}))
const strays=(a,b,by)=>a.filter(p=>!b.some(q=>q.car===p.car&&q.seed===p.seed&&hypot(p.x-q.x,p.z-q.z)<by))
const tell=(list,s)=>list.map(a=>(a.car?'car':'walker')+' '+round(hypot(a.x-s.ox-s.target[0],a.z-s.oz-s.target[2]))+' m').join(', ')
// What stands near: houses with their heights and looks, corners of the roads.
function standing(s){
 const g=places.get(s.key),out=[],at=(x,z,...what)=>{if(hypot(x-s.target[0],z-s.target[2])<120)out.push(round(10*(x+(s.ox||0)))+','+round(10*(z+(s.oz||0)))+JSON.stringify(what))}
 for(const [h,p,b,,,{near,from,of,...f}] of g.buildings)at(p[0],p[1],h,b||0,p.length,Object.entries(f).sort())
 for(const [w,p,,,f] of g.roads)for(let i=0;i<p.length;i+=2)at(p[i],p[i+1],w,f?.kind)
 for(const [x,z] of g.trees??[])at(x,z,'tree')
 return out.sort()
}

// A change of square in the middle of the street, and three seconds after it.
{
 const s=await open(189,3),dt=.25
 s.town={name:'Musterwil',lat:home[0],lon:home[1]};s.name=s.town.name
 let before,old,moved
 const stop=stream.onMove?.((scene,by)=>{if(scene===s)moved=by})
 for(let i=0,here=s.key;s.key===here;i++){
   assert(i<60,'The next square never came')
   s.target[0]+=1.4*dt;s.time+=dt
   before={crowd:crowd(s,120),standing:standing(s),x:s.target[0],time:s.time}
   old=structuredClone(s)
   if(!advance(s,undefined,make,1000*s.time))await scheduled(s)?.ready
 }
 stop?.()
 assert.equal(s.name,'Musterwil','A town that was found by its name has lost it')
 assert.deepEqual(s.town,old.town)
 assert(abs(s.ox+s.target[0]-before.x)<1e-9,'The camera has jumped')
 const after=crowd(s,120),walkers=before.crowd.filter(a=>!a.car).length,cars=before.crowd.length-walkers
 assert(walkers>12&&cars>3,'Too empty a street to say anything: '+walkers+' and '+cars)
 assert.deepEqual(standing(s),before.standing,'Something has been built or pulled down')
 const gone=strays(before.crowd,after,.05),come=strays(after,before.crowd,.05)
 // Nobody close by. Far away a walker whose round passes the edge of a square may turn into another.
 const close=list=>list.filter(a=>hypot(a.x-s.ox-s.target[0],a.z-s.oz-s.target[2])<75)
 assert.equal(close(gone).length+close(come).length,0,`near by ${tell(close(gone),s)} have vanished and ${tell(close(come),s)} have appeared`)
 assert(gone.length<=before.crowd.length*.05,`${gone.length} of ${before.crowd.length} have vanished at a change of square: ${tell(gone,s)}`)
 assert(come.length<=before.crowd.length*.05,`${come.length} have appeared from nowhere at a change of square: ${tell(come,s)}`)
 // They go on as they would have done on the old map.
 for(let i=0;i<12;i++){s.time+=dt;old.time+=dt;trafficAt(s,cityOf(s));trafficAt(old,cityOf(old))}
 const then=crowd(old,60),now=crowd(s,60)
 const lost=strays(then.filter(a=>!a.car),now,.6)
 assert(lost.length<=then.length*.1,'After the change they went somewhere else: '+tell(lost,s))
 // The new square knows lights further ahead, so a car may brake for one. None jumps.
 for(const a of after.filter(a=>a.car&&hypot(a.x-s.ox-s.target[0],a.z-s.oz-s.target[2])<60)){
   const b=crowd(s,150).find(b=>b.car&&b.seed===a.seed),l=b&&hypot(a.x-b.x,a.z-b.z)
   assert(b&&l<3*15,'A car has gone after the change')
 }
 // Whoever drives something themselves hears by how much everything has moved.
 assert.deepEqual(moved,{dx:192,dz:0,from:old.key,to:s.key})
 // Who scrubs back to the change or copies the scene sees the same people.
 const copy=structuredClone(s)
 s.time=before.time
 assert(strays(after,crowd(s,120),1e-6).length===0,'A step back in time brings other people')
 assert(strays(now,crowd(copy,60),1e-6).length===0)
 // Back over the line: the square is still there, nothing is made again.
 const asked=jobs.length
 for(let i=0;i<40&&s.key!==old.key;i++){s.target[0]-=.35;s.time+=dt;if(!advance(s,undefined,make,1000*s.time))await scheduled(s)?.ready}
 assert.equal(s.key,old.key)
 assert.equal(jobs.length,asked,'A square in memory was made again')
 // A film that is seeked across the line finds the same square, and asks for nothing.
 const film=structuredClone(s);film.target[0]=215
 const over=await stream.visitRegion(film)
 assert.equal(over.key,moved.to,'A film stays on the old square although the next one is here')
 const back=structuredClone(over);back.target[0]=-215
 assert.equal((await stream.visitRegion(back)).key,film.key,'And does not find the way back')
 assert.equal(jobs.length,asked)
}

// In time at every speed, each square once, also around a corner. The maps are empty here.
const empty=async job=>({...job,roads:[],buildings:[],green:[],water:[],things:{}})
for(const [speed,takes] of [[1.4,20],[5,12],[15,10]]){
 const s=street([...places.keys()].find(k=>k.startsWith('pin-47.05')),'Map pin','2026-06-14',15,null,false),asked=[]
 Object.assign(s,{key:'pin-empty',relief:false,people:0,traffic:0,target:[0,1.62,0],time:0})
 attach('pin-empty',{lat:home[0],lon:home[1],ox:0,oz:0,roads:[],buildings:[],green:[],water:[],things:{}})
 const due=[],make=job=>{asked.push(job.ox+','+job.oz);return new Promise(r=>due.push([s.time+takes,()=>r(empty(job))]))}
 let late=0,changes=0
 const dt=Math.min(.5,2/speed),far=2100
 for(let d=0;d<far;d+=speed*dt){
   const a=d<far/2?1.1:.35
   s.target[0]+=sin(a)*speed*dt;s.target[2]+=cos(a)*speed*dt;s.time+=dt
   for(const q of due.splice(0))q[0]<=s.time?q[1]():due.push(q)
   for(let k=0;k<4;k++)await new Promise(setImmediate)
   if(advance(s,undefined,make,1000*s.time))changes++
   if(Math.max(abs(s.target[0]),abs(s.target[2]))>198)late+=dt
 }
 assert(changes>=9,changes+' changes of square at '+speed+' m/s')
 assert(late<=dt,`${speed} m/s: ${late.toFixed(1)} s on the old square with the next one not there, jobs of ${takes} s`)
 assert.equal(new Set(asked).size,asked.length,'Asked twice for the same square')
}

// Without a network one goes on until the map ends, hears of it once, and it goes on by itself.
{
 const s=await open(150,3),here=s.key
 // The square over there has been here above, so it is forgotten first.
 for(const k of [...places.keys()])if(k!==here)places.delete(k)
 let tries=0,words=0
 const fail=async()=>{tries++;throw Error('Offline')}
 for(let t=4;t<64;t+=.5){
   s.target[0]=Math.min(300,s.target[0]+.7);s.time=t
   assert.equal(advance(s,undefined,fail,1000*t),false)
   const e=scheduled(s);await e?.ready
   if(e?.error&&!e.warned){e.warned=true;words++}
 }
 assert.equal(s.key,here);assert.equal(words,1)
 assert(tries>=3&&tries<=6,tries+' tries in a minute')
 let there=false
 for(let t=64;t<100&&!there;t+=.5){there=advance(s,undefined,make,1000*t);await scheduled(s)?.ready}
 assert(there,'It does not go on when the network is back')
}

// Nothing is asked before somebody has chosen a place.
{
 const s=await open(0,3),n=jobs.length
 for(let i=0;i<40;i++)assert.equal(advance(s,undefined,make,1000*i),false)
 assert.equal(jobs.length,n);assert.equal(fetched.length,0,fetched[0])
}
console.log('A change of square that nobody notices, squares in time at 1.4, 5 and 15 m/s, each once, and without a network passed')
