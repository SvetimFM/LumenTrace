// The solver runs in a worker as well as beside the camera. Send only
// things a road user can encounter. A painted panel, a tree and a house
// contribute their collision shapes, never their meshes or materials.
// Edits keep individual slots so changing one thing does not duplicate
// a whole district at every tick.
import {madeKey,makerOf,wallsOf,makerRevision} from './made.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
import {thermal} from './street-heat.js?v=a24778a34563'

const cache=new WeakMap()
const slot=id=>'roadside '+id
function fixture(s,r){
 if(!r||r.does?.ghost||r.does?.fall||r.does?.path)return null
 const walls=[]
 // The hand can be holding something else with this number in a
 // different place. A replay must read the record at this edit.
 if(makerOf(r.what))wallsOf({...s,time:0,made:[r]},(...q)=>{
   q[6]-=heightAt(s.ground,q[0],q[1])
   walls.push(q)
 },false)
 const source=thermal(r)
 if(!walls.length&&!source)return null
 const out={id:r.id,walls}
 if(r.does?.spin)out.turn=[r.at[0],r.at[2],r.does.spin*Math.PI/30]
 if(source){
   out.source={id:r.id,what:r.what,at:r.at,size:r.size,turn:r.turn,
     does:{since:r.does?.since,light:r.does?.light,spout:r.does?.spout}}
 }
 return out
}
export function roadsideEdit(s,changes,out){
 let used=false
 for(const key in changes)if(key.startsWith('made ')){
   out[slot(+key.slice(5))]=fixture(s,changes[key])
   used=true
 }
 return used
}
export function roadside(s){
 const list=s.made,edited=s.journal?.initial
 if(!list?.length&&!edited)return
 const keys=edited?Object.keys(edited).filter(k=>k.startsWith('made ')).map(k=>+k.slice(5)):[]
 if(!list?.length&&!keys.length)return
 const stamp=[s.date,s.lat,makerRevision(),...keys].join('/'),last=cache.get(list)
 if(last&&last.stamp===stamp&&last.ground===s.ground)return last.field
 const dirty=new Set(keys)
 const rows=keys.map(id=>({id,slot:slot(id)}))
 for(const r of list??[])if(!dirty.has(r.id)){
   const q=fixture(s,r)
   if(q)rows.push(q)
 }
 rows.sort((a,b)=>a.id-b.id)
 const field=rows.length?{rows,keys:keys.map(slot),id:madeKey({made:rows})}:undefined
 if(field&&s.ground?.y){
   // The height grid belongs to this map, like the line of each road.
   const {y,n,step}=s.ground
   field.ground={y,n,step}
 }
 if(list)cache.set(list,{stamp,ground:s.ground,field})
 return field
}
export function roadsideKey(s){
 const f=s.roadside
 return f?[f.id,...f.keys.map(k=>s[k])]:null
}
export function roadsideWalls(s,emit){
 const sources=[]
 for(const row of s.roadside.rows){
   const q=row.slot?s[row.slot]:row
   if(!q)continue
   if(q.source)sources.push(q.source)
   if(!q.turn){for(const b of q.walls)emit(...b);continue}
   const [x,z,speed]=q.turn,c=Math.cos(speed*s.time),d=Math.sin(speed*s.time)
   for(const [a,b,w,l,u,v,h] of q.walls)emit(x+c*(a-x)+d*(b-z),z-d*(a-x)+c*(b-z),w,l,c*u-d*v,d*u+c*v,h)
 }
 s.made=sources.length?sources:undefined
}
