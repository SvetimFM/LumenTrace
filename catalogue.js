// The one table of things (dist/things.js) for the hand. An object of the shape
// Thing is a row of it at its real size, in the colour and the substance that
// somebody chose. It is drawn by the program that furnishes streets and rooms.
// Links keep the row's number, the colour and the substance.
import {kinds,parse} from './things.js?v=e4181a4310c5'
import {drawnAt,setPart} from './parts.js?v=e4181a4310c5'
import {support} from './solid-outline.js?v=e4181a4310c5'
import {substances,substanceId} from './substance.js?v=e4181a4310c5'
import {lampLight} from './practical.js?v=e4181a4310c5'
import {frameBasis} from './spatial.js?v=e4181a4310c5'
import {filmScale} from './world.js?v=e4181a4310c5'
import {heightAt} from './ground.js?v=e4181a4310c5'
const {abs,max,min,sin,cos,tan,atan2,hypot,round}=Math
export const THING_FORM=15
export const isThing=o=>o?.form===THING_FORM

// The rows that a hand can place, in the order of their groups.
export const groups=['Seats','Tables','Beds','Shelves','Lamps','Table','Food','Market','Shop','Music','Study','Games','Toys','Tools','Home','Art','Plants','Transport','Street','Samples']
export const catalogue=()=>Object.entries(kinds).filter(([,row])=>row.id).map(([name,row])=>({name,...row})).sort((a,b)=>groups.indexOf(a.group)-groups.indexOf(b.group)||a.id-b.id)
const fallback='chair'
export const nameOf=o=>kinds[o?.thing]?.id?o.thing:fallback
export const rowOfThing=o=>parse(kinds[nameOf(o)])
export function search(text){
 const wanted=text.toLowerCase().split(/[\s,.]+/).filter(Boolean)
 return catalogue().filter(row=>{const all=[row.name,row.title,row.group,row.source,row.also].join(' ').toLowerCase();return wanted.every(word=>all.includes(word))})
}
// What a link says of it. -1: as the row has it.
export const thingRecipe=o=>[kinds[nameOf(o)].id,o.colour??-1,o.substance??-1]
const whole=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
export function restoreThing(o,recipe){
 const [id,colour,substance]=Array.isArray(recipe)?recipe:[]
 const name=Object.keys(kinds).find(k=>kinds[k].id===id)
 if(!name)throw Error('No such thing')
 o.thing=name
 if(whole(colour,0,0xffffff))o.colour=colour;else delete o.colour
 if(whole(substance,0,substances.length-1))o.substance=substance;else delete o.substance
 return o
}

// The box about a list of solids, along the axes of the world.
const axes=[[1,0,0],[0,1,0],[0,0,1]]
export function boundsOf(solids){
 const lo=[Infinity,Infinity,Infinity],hi=lo.map(v=>-v)
 for(const q of solids)axes.forEach((n,i)=>{lo[i]=min(lo[i],q[i]-support(q,n.map(v=>-v)));hi[i]=max(hi[i],q[i]+support(q,n))})
 return {lo,hi}
}
// Neighbours first: the tree of what moves halves its list and never sorts it.
function orderly(list){
 if(list.length<3)return list
 const {lo,hi}=boundsOf(list),axis=[0,1,2].reduce((a,b)=>hi[b]-lo[b]>hi[a]-lo[a]?b:a),mid=list.length>>1
 list.sort((a,b)=>a[axis]-b[axis])
 return [...orderly(list.slice(0,mid)),...orderly(list.slice(mid))]
}
const put=(A,x,y,z,type,w,h,l,yaw=0,k=0,theme=0,code=0)=>A.push([x,y,z,type,w,h,l,cos(yaw),sin(yaw),k,theme,code,0,0,0,1])
const glows=p=>p.type===8||p.type===13,off=substanceId('porcelain'),cable=substanceId('rubber'),cache=new Map()
// The solids of a row about the middle of its foot, and the box that holds them
// when it turns about its upright axis. A lamp that is off is only its glass.
function shapeOf(name,colour,substance,lit,level){
 const key=[name,colour,substance,lit,level].join()
 let shape=cache.get(key)
 if(shape)return shape
 const row=parse(kinds[name]),A=[],lamps=[],f={colour,material:substance}
 for(const p of row.solids)if(drawnAt(p,level))setPart(A,put,!lit&&glows(p)?{...p,type:7,shape:'box',id:off}:p,{x:0,y:0,z:0,yaw:0,seed:row.id},f,lamps)
 const look=[...A]
 if(row.cord){
   const top=boundsOf(A).hi[1]
   put(A,0,top+row.cord/2,0,22,.004,row.cord/2,.004,0,.2,200+cable)
 }
 const {lo,hi}=boundsOf(A),half=[max(-lo[0],hi[0]),(hi[1]-lo[1])/2,max(-lo[2],hi[2])],middle=(lo[1]+hi[1])/2,radius=max(...half)
 shape={row,middle,radius,look,size:hi.map((v,i)=>v-lo[i]),solids:orderly(A),
   lights:row.light?[row.light]:lamps.map(([x,y,z])=>[x,y,z,.31]),
   // For the frame of the picture, for people who walk round it, and for the
   // little drawing: boxes about its middle, as large as its radius is long.
   plan:{half:half.map(v=>v/radius),parts:A.map(q=>{const {lo,hi}=boundsOf([q]);return [...[...lo.map((v,i)=>(v+hi[i])/2-(i===1?middle:0)),...lo.map((v,i)=>(hi[i]-v)/2)].map(v=>v/radius),0]})}}
 if(cache.size>240)cache.delete(cache.keys().next().value)
 cache.set(key,shape)
 return shape
}
// A lamp can be off. A screen that belongs to a thing stays on.
const lit=o=>o.energy!==0||!isLamp(nameOf(o))
const shape=(o,level=2)=>shapeOf(nameOf(o),o.colour,o.substance,lit(o),level)
export const thingPlan=o=>shape(o).plan
// Half the longest side at its real size: the radius of an object like others.
export const realRadius=name=>shapeOf(name,undefined,undefined,true,2).radius
// Near its real size it has its real size, also when a row has become finer.
const scaleOf=(o,{radius}=shape(o))=>{const k=o.r/realRadius(nameOf(o));return abs(k-1)<.02?1:o.r/radius}
// Without the cord that a hanging lamp only gets for the hand.
export const sizeOf=(name,scale=1)=>shapeOf(name,undefined,undefined,true,2).size.map((v,i)=>scale*(v-(i===1?kinds[name].cord??0:0)))
// Width, height and depth in one unit, as a catalogue prints them.
export function sizeText(name,scale){
 const size=sizeOf(name,scale)
 return max(...size)>=2?size.map(v=>v.toFixed(2)).join(' × ')+' m':size.map(v=>v>=.1?round(v*100):round(v*1000)/10).join(' × ')+' cm'
}
// What the list draws of it.
export const thingLook=(o,level)=>shape(o,level).look

// The number of a lamp that a hand has placed, on its glass and in the list of
// lights. The café has the whole numbers from -1 to -4, a street those from -9.
export const handLamp=i=>-5-i/1024
// Its solids in the world, for the tree of what moves. The leaves of a door
// come ready, as they stand at this moment (dist/chambers.js).
export function thingSolids(o,i,level,emit){
 if(o.solids){for(const q of o.solids)emit(q);return}
 const {solids,middle}=shape(o,level),r=scaleOf(o),c=cos(o.angle),s=sin(o.angle),up=shape(o).middle
 for(const q of solids){
   const [u,y,v]=q
   emit([o.x+r*(c*u+s*v),o.y+r*(y-up),o.z+r*(c*v-s*u),q[3],r*q[4],r*q[5],r*q[6],c*q[7]-s*q[8],s*q[7]+c*q[8],q[9],q[10],q[3]===8&&q[9]<.5?handLamp(i):q[11],0,0,q[14],q[15]])
 }
}
// What it adds to the list of lights: place, radius, colour, number.
export function thingLights(o,i,emit){
 const power=min(12,max(0,o.energy??1))
 if(!power)return
 const {lights,middle}=shape(o),r=scaleOf(o),c=cos(o.angle),s=sin(o.angle)
 for(const [u,y,v,radius,lumens,kelvin] of lights){
   const tint=lumens?lampLight(lumens,kelvin,radius):[14,7.7,3.52]
   emit([o.x+r*(c*u+s*v),o.y+r*(y-middle),o.z+r*(c*v-s*u),r*radius,...tint.map(t=>t*power),handLamp(i)])
 }
}
export const isLamp=name=>!!kinds[name].light||parse(kinds[name]).solids.some(p=>p.shape==='street')
// What somebody can choose of it.
export const takes=name=>{const list=parse(kinds[name]).solids;return {colour:list.some(p=>p.own),substance:list.some(p=>p.mapped)}}

// Make an object this thing at its real size.
export function become(o,name,{colour,substance}={}){
 Object.assign(o,{form:THING_FORM,thing:name,glowPower:0,energy:isLamp(name)?1:0})
 for(const [key,v] of [['colour',colour],['substance',substance]])if(v!=null)o[key]=v;else delete o[key]
 o.r=realRadius(name)
 return o
}
// Where a hand puts it: on top of what the picture shows there, on the wall it
// was held against, or else on the ground, as far away as its size asks for.
export function stand(s,o,w,h,hit){
 const row=rowOfThing(o),{half}=thingPlan(o),[a,b,d]=half.map(v=>v*o.r),f=filmScale(s,w,h),point=hit&&hit[0]!==-2?hit.slice(2,5):null
 const near=point&&hit[1]<max(6,28*o.r),up=hit?.[7]??0
 o.angle=s.yaw+Math.PI
 if(near&&row.wall&&abs(up)<.3){
   const [nx,,nz]=hit.slice(6,9),n=hypot(nx,nz)
   o.angle=atan2(nx,nz);o.x=point[0]+nx/n*(d+.002);o.y=point[1];o.z=point[2]+nz/n*(d+.002)
   return o
 }
 if(near&&up>.7){[o.x,o.y,o.z]=point;o.y+=b;return o}
 // It has to fit the frame, and its foot has to show.
 const [x,y,z]=s.target,ground=heightAt(s.ground,x,z),low=(s.pitch??0)+Math.atan(.3*h/f)
 const fits=d+max(a*f/(.32*w),b*f/(.28*h),.5),away=max(fits,low>.02?min(30,(y-ground)/tan(low)):0),[forward,,above]=frameBasis(s),flat=hypot(forward[0],forward[2])||1
 o.x=x+forward[0]/flat*away;o.z=z+forward[2]/flat*away
 o.y=heightAt(s.ground,o.x,o.z)+b+(row.cord?1.9:0)
 // A frame that shows no ground there has it in the air, like the shapes.
 const v=[o.x-x,o.y-y,o.z-z],dot=n=>v.reduce((q,k,i)=>q+k*n[i],0),depth=dot(forward)
 if(depth<.1||abs(dot(above))*f/depth>.45*h)[o.x,o.y,o.z]=s.target.map((k,i)=>k+forward[i]*fits)
 return o
}
