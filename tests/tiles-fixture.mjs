// A made-up town as vector tiles. Its shapes are given in metres, x to the east
// and z to the north. They are cut at every tile border with a small overlap,
// as a tile server cuts them, and rounded to the grid of the tiles. A server
// joins the lines of each tile by itself: every other tile here has turned
// them around, unless they lead one way.
import {project,meters} from '../dist/mapdata.js'
const unit=4096,rim=64
// `town` is {layer: [[properties, type, ...rings or lines]]} with the types
// point, line and area. A ring after the first is a hole.
export function tilesOf([lat,lon],town){
 const [x0,y0]=project(lat,lon),m=meters(lat),kinds={point:1,line:2,area:3}
 const at=(x,z)=>[(x0+x/m)*unit,(y0-z/m)*unit]
 const all=Object.entries(town).flatMap(([layer,rows])=>rows.map(([properties,type,...shapes])=>({layer,properties,type,shapes:shapes.map(p=>{
   const q=[];for(let i=0;i<p.length;i+=2)q.push(at(p[i],p[i+1]));return q
 })})))
 return async(i,j)=>{
   const layers={},box=[i*unit-rim,j*unit-rim,(i+1)*unit+rim,(j+1)*unit+rim]
   for(const {layer,properties,type,shapes} of all){
     const parts=type==='point'?shapes.filter(([p])=>p[0]>=i*unit&&p[0]<(i+1)*unit&&p[1]>=j*unit&&p[1]<(j+1)*unit):
       type==='line'?shapes.flatMap(p=>cutLine(p,box)).map(p=>(i+j)%2&&!properties.oneway?p.reverse():p):shapes.map((p,k)=>wound(cutRing(p,box),k>0)).filter(p=>p.length>2)
     if(!parts.length)continue
     const list=layers[layer]??={rows:[],get length(){return this.rows.length},feature(k){return this.rows[k]}}
     const geometry=parts.map(p=>[...p,...type==='area'?[p[0]]:[]].map(([x,y])=>({x:Math.round(x)-i*unit,y:Math.round(y)-j*unit})))
     list.rows.push({type:kinds[type],properties,extent:unit,loadGeometry:()=>geometry})
   }
   return {layers}
 }
}
// On a map with y down an outer ring runs clockwise as one looks at it.
function wound(p,hole){
 let a=0
 for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1]
 return a>0===hole?p.slice().reverse():p
}
function cutRing(p,[x,y,X,Y]){
 for(const [axis,at,sign] of [[0,x,1],[0,X,-1],[1,y,1],[1,Y,-1]]){
   const out=[]
   for(let i=0,j=p.length-1;i<p.length;j=i++){
     const a=sign*(p[j][axis]-at),b=sign*(p[i][axis]-at)
     if(a>=0!==b>=0){const t=a/(a-b);out.push([p[j][0]+(p[i][0]-p[j][0])*t,p[j][1]+(p[i][1]-p[j][1])*t])}
     if(b>=0)out.push(p[i])
   }
   p=out
 }
 return p
}
function cutLine(p,[x,y,X,Y]){
 const out=[];let run=[]
 for(let i=1;i<p.length;i++){
   let a=0,b=1
   const [u,v]=p[i-1],du=p[i][0]-u,dv=p[i][1]-v
   for(const [d,at] of [[-du,u-x],[du,X-u],[-dv,v-y],[dv,Y-v]]){
     if(!d){if(at<0)b=-1;continue}
     if(d<0)a=Math.max(a,at/d);else b=Math.min(b,at/d)
   }
   if(a>b){if(run.length>1)out.push(run);run=[];continue}
   if(!run.length||a>0){if(run.length>1)out.push(run);run=[[u+du*a,v+dv*a]]}
   run.push([u+du*b,v+dv*b])
   if(b<1){out.push(run);run=[]}
 }
 if(run.length>1)out.push(run)
 return out
}
export const box=(x,z,w,l=w)=>[x-w,z-l,x+w,z-l,x+w,z+l,x-w,z+l]
export const ring=(x,z,r,n=16)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),z+r*Math.sin(i*2*Math.PI/n)]).flat()
