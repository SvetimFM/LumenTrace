// Water and street light around a place, drawn from the tiles of the map on the
// grid of its satellite picture (dist/imagery.js). A picture has the colour of
// a river, the map knows where its banks are.
import {vector,project,unproject,meters,features} from './mapdata.js?v=e4181a4310c5'
import {make} from './earth-coast.js?v=e4181a4310c5'
import {offset,tangent} from './surroundings.js?v=e4181a4310c5'
const {min,max,round,floor,log2}=Math

// About four tiles of the map across the square, never finer than the map is.
export const zoomFor=(lat,cell,side)=>max(0,min(14,round(log2(meters(lat,0)/(side*cell/4)))))

// How brightly a street of a class is lit, and how wide its light falls.
const lit={motorway:.8,trunk:.9,primary:1,secondary:.85,tertiary:.7,minor:.55,residential:.55,busway:.7,service:.2}
const settled=new Set(['residential','commercial','industrial','retail','railway','hospital','university','school','stadium'])
const wide={river:9,canal:8,stream:2,drain:1.5,ditch:1}
const glow=17

// Shares from 0 to 255 for every cell, north first.
export async function coverOf(place,cell,side,{tile=vector}={}){
 const z=zoomFor(place.lat,cell,side),reach=cell*side/2,n=2**z,point=tangent(place),jobs=[]
 // Towards the pole the same square is wider on the map.
 const rim=[-1,0,1].flatMap(a=>[-1,0,1].map(b=>{
   const {lat,lon}=point(a*reach,b*reach)
   return project(lat,place.lon+((lon-place.lon+540)%360-180),z)
 })),[x,X]=[min(...rim.map(p=>p[0])),max(...rim.map(p=>p[0]))],[y,Y]=[min(...rim.map(p=>p[1])),max(...rim.map(p=>p[1]))]
 for(let j=floor(y-.02);j<=floor(Y+.02);j++)for(let i=floor(x-.02);i<=floor(X+.02);i++)
   if(j>=0&&j<n)jobs.push(tile(i,j,z).then(t=>[t,i,j]))
 const tiles=await Promise.all(jobs),c=make(side)
 function trace(f,i,j){
   c.beginPath()
   for(const line of f.loadGeometry())line.forEach((q,k)=>{
     const [lat,lon]=unproject(i+q.x/f.extent,j+q.y/f.extent,z),[e,m]=offset(place,lat,lon)
     k?c.lineTo(e/cell+side/2,side/2-m/cell):c.moveTo(e/cell+side/2,side/2-m/cell)
   })
 }
 function layer(draw){
   c.fillStyle='#000';c.fillRect(0,0,side,side);c.fillStyle=c.strokeStyle='#fff';c.lineJoin='round'
   for(const [t,i,j] of tiles)draw(t,i,j)
   const rgba=c.getImageData(0,0,side,side).data
   return Uint8Array.from({length:side*side},(_,k)=>rgba[4*k])
 }
 const water=layer((t,i,j)=>{
   for(const f of features(t,'water')){
     if(f.type!==3||f.properties.intermittent||f.properties.brunnel==='tunnel')continue
     trace(f,i,j);c.fill('evenodd')
   }
   if(cell<=20)for(const f of features(t,'waterway')){
     const w=wide[f.properties.class]
     if(f.type!==2||!w||f.properties.intermittent||f.properties.brunnel==='tunnel')continue
     trace(f,i,j);c.lineWidth=w/cell;c.stroke()
   }
 })
 const built=layer((t,i,j)=>{
   for(const f of features(t,'landuse'))if(f.type===3&&settled.has(f.properties.class)){trace(f,i,j);c.fill('evenodd')}
 })
 const streets=layer((t,i,j)=>{
   for(const f of features(t,'transportation')){
     const p=f.properties,k=lit[p.class]
     if(f.type!==2||!k||p.brunnel==='tunnel')continue
     trace(f,i,j);c.globalAlpha=k;c.lineWidth=glow/cell;c.stroke()
   }
   c.globalAlpha=1
 })
 return {water,built,streets,zoom:z}
}
