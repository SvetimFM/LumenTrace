// Where the layers of the sun's map lie (optics/sight.wgsl). Three hold what
// stands still, each wider and coarser than the one before, the fourth what
// moves, the fifth high boxes in the place of the second, and the last what
// stands still within a few steps, for cups and railings.
import {viewer} from './mirror.js?v=a24778a34563'
import {edition} from './hidden.js?v=a24778a34563'
import {within} from './draw-lists.js?v=a24778a34563'
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
// A close receiver can be centimetres across. A one-texel-wide
// branch ten metres above it can shade the whole frame. Find all
// nearby shafts whose projections overlap each patch of the view,
// including the angular radius of the sun. Only addresses cross the
// bus. The receiver depth, taper and solar coverage stay on the GPU.
// Layout matches Cast in optics/sight.wgsl. One vec4u per square
// holds a count and fifteen byte-sized indices into a shared table.
const across=16,step=.125,slots=4,reach=across*step/2
export const castWords=36+slots*across*across+256
export function branchTable(data,tree,nodes,n,[right,up],sun,[x,y,z]){
 const ids=new Uint32Array(data.buffer,data.byteOffset+36*4,across*across*slots)
 ids.fill(0)
 const address=new Uint32Array(data.buffer,data.byteOffset+(castWords-256)*4,256)
 let occupied=0,used=0
 for(let j=0;j<n;j++){
   const k=tree[11+8*nodes[j]]
   if(!k||tree[k+3]!==9||tree[k+10]<126||tree[k+10]>128)continue
   const m=tree.subarray(k,k+3)
   const along=dot(m,sun)-z,L=tree[k+5],r=tree[k+4]
   if(along+L+r< -2)continue
   // Conservative circle around the projection of each cell. Test
   // its distance to the projected finite axis, not the whole box.
   const soft=Math.min(2,.00465*Math.max(0,along+L+r+2))
   const margin=r+soft+step*Math.SQRT1_2
   const sin=tree[k+14],cos=sin?tree[k+15]:1
   const v=[sin*tree[k+8],cos,sin*tree[k+7]]
   const a=dot(m,right)-x,b=dot(m,up)-y
   const u=dot(v,right)*L,w=dot(v,up)*L
   const sx=Math.abs(u)+margin,sy=Math.abs(w)+margin
   if(Math.abs(a)>reach+sx||Math.abs(b)>reach+sy)continue
   const den=Math.max(1e-16,u*u+w*w)
   let index=-1
   const low=d=>Math.max(0,Math.floor((d+reach)/step))
   const high=d=>Math.min(across-1,Math.floor((d+reach)/step))
   for(let j=low(b-sy),end=high(b+sy);j<=end;j++){
     const dy=(j+.5)*step-reach-b
     for(let i=low(a-sx),last=high(a+sx);i<=last;i++){
       const dx=(i+.5)*step-reach-a
       const t=Math.max(-1,Math.min(1,(dx*u+dy*w)/den))
       if((dx-t*u)**2+(dy-t*w)**2>margin*margin)continue
       const cell=slots*(j*across+i),count=ids[cell]&255
       // The sharp map is always consulted, even in dense crowns.
       if(count>=15)continue
       if(index<0){
         if(used>=address.length)continue
         index=used++
         address[index]=k/4
       }
       if(!count)occupied++
       const pos=count+1
       ids[cell+(pos>>2)]|=index<<(8*(pos&3))
       ids[cell]++
     }
   }
 }
 data.set([x-reach,y-reach,occupied?1/step:0,0],32)
 return occupied
}
// The slots of the uniform and the layers that have to be drawn again. What
// stands still is only drawn when the sun, the city or its own middle moves.
export function placeCasters({data,keys,size},p,tree,moving,store,scratch){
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
  // On the ground the tallest feature of a landscape may be a pine
  // just beyond the far bank. Keep the lip of the basin in the middle
  // layer and the main divide in the last. At thirty kilometres a shadow
  // texel across the whole map can swallow an entire stand.
  const range=tree[3]>9000&&all>26000&&eye[1]<2000
  place(1,Math.min(Math.max(260*k,range?520:0),all),middle,tree)
  place(2,range?6600:all,at(box.map(v=>v[0])),tree)
  // From high above nothing is that close.
  if(focus>60){data.fill(0,28);keys[5]=null}
  else place(5,Math.min(8,all),ahead(5),tree)
  if(moving?.[0])place(3,64*k,middle,moving)
  else data.fill(0,20,24)
  if(data.length>=castWords){
    if(focus>2||focus<=0){keys[6]=null;data[34]=0}
    else{
      const snap=(q,s)=>Math.round(q/s)*s
      const point=[...ahead(focus).map(v=>snap(v,.25)),snap(dot(eye,sun)+focus*dot(p.subarray(1040,1043),sun),.5)]
      const key=[...point,a,h,tree,edition(tree.source??tree)]
      if(!keys[6]?.every((v,i)=>v===key[i])){
        keys[6]=key
        const nodes=scratch?scratch(tree[0]):new Uint32Array(tree[0])
        const axes=[right,up],n=within(tree,axes,point,reach+2.1,nodes)
        branchTable(data,tree,nodes,n,axes,sun,point)
      }
    }
  }
  return redrawn
}
