import assert from 'node:assert/strict'
import {scout} from '../dist/scout.js'
import {heightAt,n,step} from '../dist/ground.js'
import {coverAt} from '../dist/land-cover.js'
import {syntheticTile} from '../dist/pin-terrain.js'
import {sunlight} from '../dist/mapdata.js'

const s={lat:45,lon:6,date:'2026-06-15',hour:8,lens:28,seed:219,focus:9,time:1}
sunlight(s)
const original=structuredClone(s),near=(x,y)=>Math.abs(x-y)<1e-7
const polygon=(left,right)=>[left,-480,right,-480,right,480,left,480]
const blank=()=>({buildings:[],roads:[],water:[],trees:[],green:[],
 ground:{n,step,code:1,y:new Float32Array(n*n)}})
function survey(g,count=24,light=s){
 const initial=structuredClone(g),seen=new Set(),names=new Set()
 for(let seed=1;seed<=count;seed++){
   const shot=scout(g,light,seed)
   assert(shot)
   assert.deepEqual(shot,scout(g,light,seed))
   const {target:[x,y,z],yaw,pitch,focus,name}=shot
   assert([x,y,z,yaw,pitch,focus].every(Number.isFinite)&&focus>0)
   assert(Math.hypot(x,z)<130&&near(y-heightAt(g.ground,x,z),1.62))
   assert(!['building','road'].includes(coverAt(g,x,z,2)))
   if(g.ground.code!==4)assert.notEqual(coverAt(g,x,z,2),'water')
   assert(g.trees.every(([X,Z])=>Math.hypot(X-x,Z-z)>=2.6))
   if(name==='Shoreline'){
     const d=Math.sqrt(focus**2-(y-.004)**2)
     assert.equal(coverAt(g,x+d*Math.sin(yaw),z+d*Math.cos(yaw)),'water')
   }
   if(name==='Tree study'||name==='Grove'){
     assert(g.trees.some(([X,Z,h])=>{
       const d=Math.hypot(X-x,Z-z),v=heightAt(g.ground,X,Z)+h*.4-y
       return near(focus,Math.hypot(d,v))&&near(pitch,-Math.atan2(v,d))&&
         Math.cos(yaw-Math.atan2(X-x,Z-z))>.98
     }),'focus and pitch must match a real stem in the frame')
   }
   if(name==='Sunward'){
     assert(light.alt>0&&Math.cos(yaw-light.az)>.96)
     assert(near(pitch,light.alt)&&near(focus*Math.sin(pitch),y))
   }
   seen.add(x+','+z);names.add(name)
 }
 assert.equal(seen.size,count)
 assert.deepEqual(g,initial)
 return names
}

const land=blank()
land.roads.push([12,[-180,0,180,0]])
land.buildings.push([32,polygon(-100,-16)])
land.water.push(['lake',polygon(42,480)])
assert(survey(land).has('Shoreline'))
// The eastern half of the tile is water, but an intervening ridge hides
// it from every permissible station. Shoreline must never be selected.
const bank=blank()
bank.water.push(['lake',polygon(0,480)])
bank.roads.push([42,[-20,-480,-20,480]])
for(let j=0;j<n;j++)bank.ground.y[j*n+19]=20
assert(!survey(bank).has('Shoreline'))
const blocked=blank()
blocked.buildings.push([12,polygon(-480,480)])
assert.equal(scout(blocked,s,45),null)
assert.equal(scout({},s,45),null)
const slope=blank()
for(let i=0;i<n*n;i++)slope.ground.y[i]=(i%n-20)*2
survey(slope)
assert.deepEqual([...survey(blank())],['Open ground'])
for(const biome of ['forest','tundra','arid','sea']){
 const g=syntheticTile({home:{lat:s.lat,lon:s.lon,biome},seed:432})
 const names=survey(g)
 if(biome==='forest')assert(names.has('Tree study')&&names.has('Grove'))
 if(biome==='sea'){
   const sunward=survey(g,12,{...s,alt:.22})
   assert(sunward.has('Sunward')&&sunward.has('Sea horizon'))
   assert.deepEqual([...survey(g,12,{...s,alt:-.22})],['Sea horizon'])
 }
}
assert.deepEqual(s,original)
console.log('Repeatable terrain scouting, clear stations, focal planes, shorelines and solar reflections passed.')
