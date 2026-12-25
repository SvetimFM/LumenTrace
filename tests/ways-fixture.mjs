// The net of everything that people climb: mapped steps, foot bridges and decks,
// joined where one ends on another at the same height.
import {raisedWays} from '../dist/pavement.js'
import {survey} from '../dist/fabric.js'
const {abs,hypot,max,min}=Math
const NEAR=1,LEVEL=.45,GROUND=.3
// nodes: {x,z,y,n: number of the way,to: Map from node to metres}.
export function climbs(g,map=survey(g)){
 const {ways,spans}=raisedWays(g,map),nodes=[],lines=ways.map(()=>[])
 const add=(n,x,z,y)=>{const node={x,z,y,n,to:new Map()};nodes.push(node);return node}
 const join=(a,b)=>{const l=hypot(a.x-b.x,a.z-b.z);a.to.set(b,l);b.to.set(a,l)}
 for(const s of spans){
   if(!ways[s.n].walked)continue
   const line=lines[s.n]
   if(!line.length)line.push(add(s.n,s.x,s.z,s.y0))
   line.push(add(s.n,s.x+s.dx*s.l,s.z+s.dz*s.l,s.y1))
 }
 for(const line of lines)for(let i=1;i<line.length;i++)join(line[i-1],line[i])
 // Where a way ends: at another node, or beside the middle of a piece.
 for(const line of lines)for(const end of line.length?[line[0],line.at(-1)]:[]){
   for(const s of spans){
     if(s.n===end.n||!ways[s.n].walked)continue
     const v=max(0,min(s.l,(end.x-s.x)*s.dx+(end.z-s.z)*s.dz)),x=s.x+s.dx*v,z=s.z+s.dz*v,y=s.y0+(s.y1-s.y0)*v/s.l
     if(hypot(x-end.x,z-end.z)>max(NEAR,s.half+.6)||abs(y-end.y)>LEVEL)continue
     const other=lines[s.n],from=other.find(p=>hypot(p.x-s.x,p.z-s.z)<.01&&abs(p.y-s.y0)<.01),to=other.find(p=>hypot(p.x-s.x-s.dx*s.l,p.z-s.z-s.dz*s.l)<.01&&abs(p.y-s.y1)<.01)
     if(v<.3&&from)join(end,from)
     else if(v>s.l-.3&&to)join(end,to)
     else if(from&&to){const mid=add(s.n,x,z,y);join(mid,from);join(mid,to);join(end,mid)}
   }
 }
 return {ways,spans,nodes,lines}
}
// The shortest way from a node to the street, without the ways in `not`: a list
// of nodes from there down, or null.
export function down(start,not=new Set()){
 const cost=new Map([[start,0]]),before=new Map(),open=new Set([start])
 while(open.size){
   let node=null
   for(const p of open)if(!node||cost.get(p)<cost.get(node))node=p
   open.delete(node)
   if(node.y<GROUND){const out=[];for(let p=node;p;p=before.get(p))out.unshift(p);return out}
   for(const [p,l] of node.to)if(!not.has(p.n)&&cost.get(node)+l<(cost.get(p)??Infinity)){cost.set(p,cost.get(node)+l);before.set(p,node);open.add(p)}
 }
 return null
}
