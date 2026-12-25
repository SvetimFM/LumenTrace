// The convex hull of two boxes contains every straight shadow segment
// with its endpoints inside them. Clip that hull against the immutable
// district tree once. Store only original leaf indices in traversal order.
// This changes no blocker, material, interface, or sampling decision.
import {maxPacket,plantingRig,lampOffset} from './practical.js?v=e4181a4310c5'

const {abs,max,min,floor,fround}=Math
const cache=new WeakMap(),maxLeaves=48,maxLights=16
// Each emitter has an endpoint box and a pointer to count + leaf indices.
// The common receiver cube is centred on the first planting (1085..1087).
function candidates(tree,origin,row){
 const [x,y,z,radius]=row
 const pad=.004+.000004*max(abs(x),abs(y),abs(z),...origin.map(abs))
 const plus=[],minus=[]
 for(let i=0;i<3;i++){
   const delta=row[i]-origin[i]
   plus.push(delta+radius-.25)
   minus.push(delta-radius+.25)
 }
 const leaves=[]
 for(let j=0;j<tree[0];){
   const k=4+j*8
   let low=0,high=1
   // At t, the upper edge must be above the node's minimum and
   // the lower edge below its maximum. Include both endpoints.
   for(let i=0;i<3;i++){
     const a=tree[k+i]-origin[i]-.25-pad,b=tree[k+4+i]-origin[i]+.25+pad
     if(plus[i]>0)low=max(low,a/plus[i])
     else if(plus[i]<0)high=min(high,a/plus[i])
     else if(a>0){low=2;break}
     if(minus[i]>0)high=min(high,b/minus[i])
     else if(minus[i]<0)low=max(low,b/minus[i])
     else if(b<0){low=2;break}
     if(low>high)break
   }
   if(low>high){j=tree[k+3];continue}
   if(tree[k+7]){
     leaves.push(j)
     if(leaves.length>maxLeaves)return null
   }
   j++
 }
 return leaves
}
function targets(u,origin){
 const c=u[1088],s=u[1089],rows=[]
 for(let i=0;i<3;i++){
   const k=plantingRig+i*8
   // The first source is directional. A turned or edited light can
   // always fall outside its proposal, taking the regular tree instead.
   const l=i?1:270,X=u[k]*l+(i?.026:0),Y=u[k+1]*l-(i?.008:0),z=u[k+2]*l
   rows.push([fround(origin[0]+X*c+z*s),fround(origin[1]+Y),
              fround(origin[2]+z*c-X*s),fround(u[k+3]*l+(i?.003:.26))])
 }
 // Same first cell as lightsAt. The shader checks the sampled endpoint,
 // so a neighbouring receiver can safely have a different emitter order.
 let count=u[53],direct=count,at=0
 if(u[1395]&&u[1401]===count){
   const x=floor(origin[0]/50)-u[1396],z=floor(origin[2]/50)-u[1397]
   count=direct=u[1400]
   if(x>=0&&x<u[1398]&&z>=0&&z<u[1399]){
     const k=u[1395]+x+z*u[1398]
     at=u[k];count+=u[k+1]-at
   }
 }
 for(let i=0;i<min(count,maxLights);i++){
   const j=i<direct?lampOffset(i):u[at+i-direct]
   rows.push([u[j],u[j+1],u[j+2],fround(u[j+3]+.005)])
 }
 return rows
}
export function lightBounds(u,tree){
 if(!u[1084]||!tree?.[0]||u[558])return u
 const origin=[u[1085],u[1086],u[1087]]
 const rows=targets(u,origin)
 const key=JSON.stringify([origin,rows])
 let saved=cache.get(tree)
 if(saved?.key!==key){
   const list=new Array(5*rows.length).fill(0)
   for(const [j,row] of rows.entries()){
     if(!row.every(Number.isFinite)||row[3]<0)continue
     const visits=candidates(tree,origin,row)
     if(!visits)continue
     for(let i=0;i<4;i++)list[5*j+i]=row[i]
     list[5*j+4]=list.length
     list.push(visits.length,...visits)
   }
   saved={key,data:Float32Array.from(list)}
   cache.set(tree,saved)
 }
 if(u.length+saved.data.length>maxPacket)return u
 const packed=new Float32Array(u.length+saved.data.length)
 packed.set(u)
 packed.set([u.length,rows.length],558)
 packed.set(saved.data,u.length)
 return packed
}
