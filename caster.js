// Where the layers of the sun's map lie (optics/sight.wgsl). Three hold what
// stands still, each wider and coarser than the one before, the fourth what
// moves, the fifth high boxes in the place of the second, and the last what
// stands still within a few steps, for cups and railings.
import {viewer} from './mirror.js?v=0e2865b371bb'
import {edition} from './hidden.js?v=0e2865b371bb'
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
// The slots of the uniform and the layers that have to be drawn again. What
// stands still is only drawn when the sun, the city or its own middle moves.
export function placeCasters({data,keys,size},p,tree,moving,store){
  // A flash (dist/lightning.js) throws the shadows while it lasts.
  const flash=p[2206]>0,[a,h]=flash?[p[2207],Math.atan(.5*p[2208])]:[p[3],p[4]]
  if(!(h>0)){data.fill(0);return []}
  const redrawn=[],sun=[Math.sin(a)*Math.cos(h),Math.sin(h),Math.cos(a)*Math.cos(h)]
  const flat=Math.hypot(sun[2],sun[0]),right=flat>1e-3?[sun[2]/flat,0,-sun[0]/flat]:[1,0,0]
  const up=[sun[1]*right[2]-sun[2]*right[1],sun[2]*right[0]-sun[0]*right[2],sun[0]*right[1]-sun[1]*right[0]]
  data.set([...right,size,...up,0])
  // Close layers lie around the part of the view that is in focus.
  // They grow in octaves. The motor of the focus moves in every frame, and to
  // draw the city again for each of its steps would cost more than the picture.
  // From the air that is the ground in the middle of the picture.
  const focus=p[1]===12&&p[1041]<-.1?viewer(p)[1]/-p[1041]:p[35],k=2**Math.max(0,Math.ceil(Math.log2(focus/60)-1e-6)),reach=focus>60?focus:24
  const at=v=>[dot(right,v),dot(up,v)],eye=viewer(p),ahead=far=>at(eye.map((v,i)=>v+far*p[1040+i])),middle=ahead(reach)
  const box=[0,1,2].map(i=>[(tree[4+i]+tree[8+i])/2,(tree[8+i]-tree[4+i])/2])
  const all=Math.max(...[right,up].map(e=>box.reduce((v,[,half],i)=>v+Math.abs(e[i])*half,0)))*1.05
  const place=(layer,half,at,key)=>{
    const step=half/4,[x,y]=layer===2?at:at.map(v=>Math.round(v/step)*step)
    const now=[a,h,x,y,half,key,store,edition(key.source??key)]
    if(layer!==3&&keys[layer]?.every((v,i)=>v===now[i]))return
    keys[layer]=now;data.set([x,y,1/half,0],8+4*layer);redrawn.push(layer)
    if(layer===1){data.copyWithin(24,12,16);redrawn.push(4)}
  }
  place(0,Math.min(40*k,all),middle,tree)
  place(1,Math.min(260*k,all),middle,tree)
  place(2,all,at(box.map(v=>v[0])),tree)
  // From high above nothing is that close.
  if(focus>60){data.fill(0,28);keys[5]=null}
  else place(5,Math.min(8,all),ahead(5),tree)
  if(moving?.[0])place(3,64*k,middle,moving)
  else data.fill(0,20,24)
  return redrawn
}
