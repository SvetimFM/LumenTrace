// A town on a hill, with hundreds of parks whose outlines have thousands of corners, as around
// the Colosseum and at Borobudur. The land leaves room for the town, whatever its parks look like,
// and a park that is the same ground as the land around it does not cut that to pieces.
import assert from 'node:assert/strict'
import {tilesOf,box} from './tiles-fixture.mjs'
import {extract} from '../dist/live-map.js'
import {district} from '../dist/district.js'
import {n,half as middle,step} from '../dist/ground.js'
import {landAt,groundMesh} from '../dist/earth-ground.js'
import {detailView,attach,street,buildCity} from '../dist/streets.js'
import {invented} from '../dist/relief.js'
import {unproject} from '../dist/mapdata.js'
const {hypot,sin,cos,PI,floor,abs}=Math

const home=unproject(8415.026,5384.026)
// A star with many points around x, z.
const ragged=(x,z,r,m)=>Array.from({length:m},(_,i)=>{const a=2*PI*i/m,k=r*(i%2?.62:1);return [x+k*sin(a),z+k*cos(a)]}).flat()
const parks=[]
for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++)parks.push([{class:(i+j)%3?'grass':'wood'},'area',ragged(62*i+11*sin(5*j),62*j+9*cos(3*i),24,40)])
const blocks=[];for(let i=-4;i<4;i++)for(let j=-4;j<4;j++)blocks.push([{render_height:9},'area',box(i*62+31,j*62+31,9)])
const lines=[-186,-124,-62,0,62,124,186]
const town={building:blocks,landcover:parks,transportation:lines.flatMap(x=>[[{class:'minor'},'line',[x,-240,x,240]],[{class:'minor'},'line',[-240,x,240,x]]]),landuse:[[{class:'residential'},'area',box(0,0,300)]]}
const relief=invented('alpine',7);relief.local=Float32Array.from({length:n*n},(_,i)=>.09*(i%n-middle)*step+6*sin((floor(i/n)-middle)*step/90))
const g=await district({kind:'map',lat:home[0],lon:home[1],relief:true},(a,b,_,from)=>extract(a,b,tilesOf(home,town),from),async()=>relief)
assert(g.ground.graded&&g.green.length>200,`${g.green.length} parks`)
const corners=g.green.reduce((s,[,p])=>s+p.length/2,0),limit=11000
attach('ragged',g)
const s=street('ragged','ragged','2026-06-14',11);s.target=[2,landAt(g,2,2)+1.65,2]
const mesh=groundMesh(g,s.date,limit,detailView(s,g)),area=t=>abs((t[4]-t[0])*(t[13]-t[2])-(t[8]-t[0])*(t[6]-t[2]))/2
assert(mesh.length<1.6*limit,`${mesh.length} triangles for a limit of ${limit}`)
// No hole: the pieces cover the square around the eye as before.
const near=mesh.filter(t=>[[t[0],t[2]],[t[4],t[6]],[t[8],t[13]]].every(([x,z])=>abs(x)<=320.01&&abs(z)<=320.01)).reduce((sum,t)=>sum+area(t),0)
assert(abs(near/640**2-1)<.002,`${near.toFixed(0)} m² of ${640**2}`)
const city=buildCity(s)
assert(city.static.length>1000&&city.stats.footprints>10,'the town has no houses')
console.log(`ragged parks: ${g.green.length} with ${corners} corners, ${mesh.length} triangles`)
