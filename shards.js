// What is left of a thing that broke. A shard says of what it is a piece and how that was
// hit, so that a link carries a broken bowl in one line, and every reader finds the same
// pieces: 'shard:["thing:bowl.ramen",1,null,null,[x,y,z,energy,push x,y,z],7,0]'. The last
// number is 1 for a thing that only got a dent. does.i counts the pieces.
import {shapeOf,nameOf} from './made.js?v=21db25e10399'
import {shatter,dented} from './shatter.js?v=21db25e10399'
import {turned} from './solids.js?v=21db25e10399'
const mm=v=>Math.round(v*1e4)/1e4||0,three=v=>+v.toPrecision(3)
const known=new Map()
// What a blow makes of a record: the name that all pieces share, or null if it holds.
// hit: {at,push,energy} in the frame of the thing.
export function breakUp(r,hit,seed,dent=false){
 const name=JSON.stringify([r.what,r.size,r.colour??null,r.matter??null,[...hit.at.map(mm),three(hit.energy),...hit.push.map(three)],seed%1000,+dent])
 return piecesOf(name)?name:null
}
// [{solids, at, frame, volume}] about the foot point of the whole thing.
export function piecesOf(name){
 if(known.has(name))return known.get(name)
 const [what,size,colour,matter,[x,y,z,energy,...push],seed,dent]=JSON.parse(name),shape=shapeOf({id:seed,what,at:[0,0,0],turn:[0,0,0],size,colour:colour??undefined,matter:matter??undefined},2)
 // Its maker is still on the way: asked again, not remembered.
 if(!shape?.solids.length)return null
 const k=typeof size==='number'?size:1,solids=shape.solids.map(q=>q.map((v,i)=>i<3||i>3&&i<7?k*v:v)),hit={at:[x,y,z],energy,push}
 let out=null
 if(dent){const d=dented(solids,hit);if(d)out=[{solids:d.solids,at:[0,0,0],frame:[1,0,0,0,1,0,0,0,1],volume:0}]}
 else{
   const all=shatter(solids,hit,seed+1)
   if(all){
     out=[...all.shards,...all.dust.sort((a,b)=>b.volume-a.volume).slice(0,8)]
     out.spilt=puddle(all.spilt)
     if(all.kept.length)out.push({solids:all.kept,at:[0,0,0],frame:[1,0,0,0,1,0,0,0,1],volume:0})
   }
 }
 if(known.size>300)known.delete(known.keys().next().value)
 known.set(name,out)
 return out
}
// What was in it lies on the floor: does.i is -1. Water on stone or wood stands about 3 mm deep
// before it runs on. The broth is drawn as a disc at the brim: a bowl under it holds half
// of the round block of that height.
const DEEP=.003
function puddle(list){
 if(!list?.length)return null
 const q=list.reduce((a,b)=>b[4]*b[6]>a[4]*a[6]?b:a),drawn=list.reduce((v,s)=>v+Math.PI*s[4]*s[6]*2*s[5],0),volume=Math.max(drawn,.5*Math.PI*q[4]*q[6]*(q[1]+q[5]))
 if(!(volume>1e-6))return null
 const r=Math.sqrt(volume/Math.PI/DEEP),out=[...q]
 out[0]=0;out[1]=DEEP/2;out[2]=0;out[4]=r*1.12;out[5]=DEEP/2;out[6]=r/1.12;out[7]=1;out[8]=0;out[11]=turned(0);out[14]=0;out[15]=1
 return {solids:[out],volume,r}
}
export default [{kind:'shard',names:()=>[],build:r=>{const all=piecesOf(nameOf(r.what)),i=r.does?.i??0;return (i<0?all?.spilt:all?.[i])?.solids??[]}}]
