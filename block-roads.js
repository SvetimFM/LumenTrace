// A streamed grid has no natural route endpoints at the edge of a
// downloaded tile. Split its centrelines at the actual intersections,
// then walk the right-hand faces to close the lanes and pavements. The
// first station is the midpoint of a canonical edge, never a clip point.
import {lotSeed} from './architecture.js?v=e4181a4310c5'

const {min,max,abs,atan2,hypot}=Math
const within=(x,z,r)=>max(abs(x),abs(z))<=r
function crossingGraph(roads){
 const across=[],along=[],junctions=new Map()
 for(const [w,[x,z,u,v],,bridge] of roads){
   const side=x!==u,axis=side?across:along
   const lo=side?min(x,u):min(z,v),hi=side?max(x,u):max(z,v)
   if(hi>lo)axis.push({w,lo,hi,fixed:side?z:x,bridge:bridge||0,breaks:[]})
 }
 const split=(line,x)=>{
   // Bridge kits end two metres inside the opposite bank road.
   if(abs(line.lo-x)<=2.01)line.lo=x
   if(abs(line.hi-x)<=2.01)line.hi=x
   line.breaks.push(x)
 }
 const covers=(l,x)=>l.lo-2.01<=x&&x<=l.hi+2.01
 for(const h of across)for(const v of along)if(covers(h,v.fixed)&&covers(v,h.fixed)){
   split(h,v.fixed);split(v,h.fixed)
 }
 function node(x,z){
   const k=x+':'+z
   if(!junctions.has(k))junctions.set(k,{x,z,roads:[],degree:0,xWidth:0,zWidth:0})
   return junctions.get(k)
 }
 function connect(a,b,dir,line){
   if(!a.roads[dir])a.degree++
   a.roads[dir]={a,b,dir,w:line.w,bridge:line.bridge,l:hypot(b.x-a.x,b.z-a.z)}
   if(dir%2)a.xWidth=max(a.xWidth,line.w)
   else a.zWidth=max(a.zWidth,line.w)
 }
 for(const axis of [across,along])for(const line of axis){
   const horizontal=axis===across,dir=horizontal?1:0
   const points=[...new Set([line.lo,...line.breaks,line.hi])].sort((a,b)=>a-b)
   const f=line.fixed
   let prior
   for(const x of points){
     const at=horizontal?node(x,f):node(f,x)
     if(prior){connect(prior,at,dir,line);connect(at,prior,dir+2,line)}
     prior=at
   }
 }
 return [...junctions.values()].sort((a,b)=>a.x-b.x||a.z-b.z)
}
function phase(node,dir){
 const {xWidth,zWidth}=node
 return {clear:(dir%2?zWidth:xWidth)*.56+3.65,group:(dir%2?xWidth>zWidth:zWidth>=xWidth)?1:2}
}
function edgePose(e){
 const {a,b,l,w,bridge}=e
 return {x:a.x,z:a.z,l,w,bridge,a:atan2(b.x-a.x,b.z-a.z)}
}
function face(start){
 const edges=[]
 let e=start
 while(!e.seen){
   e.seen=true;edges.push(e)
   const r=e.b.roads,k=e.dir
   e=r[(k+1)%4]||r[k]||r[(k+3)%4]||r[(k+2)%4]
 }
 if(e!==start||edges.length<4||edges.some(e=>e.b.degree<2))return
 // The exterior face winds the other way. It includes unfinished
 // edges that will be completed as neighbouring charts load.
 const area=edges.reduce((sum,{a,b})=>sum+a.z*b.x-a.x*b.z,0)
 if(area<=0)return
 // Start halfway along the longest straight segment. Sorting the
 // vertices above gives a stable tie break across signed origins.
 let first=0
 for(let j=1;j<edges.length;j++)if(edges[j].l>edges[first].l)first=j
 return edges.slice(first).concat(edges.slice(0,first))
}
function circuit(s,edges){
 const start=edges[0],tx=[],junctions=[]
 let d=0,best=Infinity,width=0
 const seed=lotSeed(s.seed,start.a.x+(s.ox||0),start.a.z+(s.oz||0),401+start.dir)
 for(let i=0;i<=edges.length;i++){
   const edge=edges[i%edges.length],v=edgePose(edge)
   if(!i||i===edges.length)v.l*=.5
   if(!i){v.x=(edge.a.x+edge.b.x)/2;v.z=(edge.a.z+edge.b.z)/2}
   tx.push({...v,d})
   best=min(best,hypot(v.x,v.z));width+=v.w*v.l;d+=v.l
   if(i<edges.length&&edge.b.degree>=3)junctions.push({at:d,...phase(edge.b,edge.dir)})
 }
 return {tx,d,best,w:width/d,ring:true,circuit:true,one:false,junctions,seed}
}
function approaches(node){
 const near=[]
 for(const e of node.roads){
   if(!e)continue
   const dir=(e.dir+2)%4,j=phase(node,dir)
   // The same signed stop line drives the signal, the marking and
   // the traffic solver. Walk across contiguous bridge end pieces.
   const tx=[]
   let d=0,part=e
   while(part&&d<26){
     const v=edgePose(part.b.roads[dir])
     tx.unshift(v);d+=v.l
     part=part.b.roads[e.dir]
   }
   let at=0
   for(const v of tx){v.d=at;at+=v.l}
   near.push({approach:true,tx,w:e.w,d,junctions:[{...j,at:d}]})
 }
 return near
}
export function blockRoads(s,g){
 const routes=[],signals=[]
 let count=0
 for(const node of crossingGraph(g.roads)){
   if(node.degree>=3&&within(node.x,node.z,304)){
     signals.push(...approaches(node));count++
   }
   for(const edge of node.roads){
     if(!edge||edge.seen)continue
     const edges=face(edge)
     if(!edges||!edges.some(e=>within(e.a.x,e.a.z,304)))continue
     routes.push(circuit(s,edges))
   }
 }
 return {routes,signals,count}
}
