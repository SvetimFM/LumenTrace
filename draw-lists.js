// What the rasterizer draws of a street, sorted by the pass that draws it
// (optics/sight.wgsl): 0 boxes, 1 flat triangles, 2 any other solid, 3 what is
// finer than a pixel. Without these lists every pass would run its vertex stage
// for every node of a tree, and nearly all of them would draw nothing.
// In a camera view we can split the trees off the round solids into a
// fifth list. The sun still asks for the four general lists, sometimes
// for the very same tree and packet as a mirror.
const known=new WeakMap(),forests=new WeakMap()
// The twin of shapeOf in optics/sight.wgsl.
export function shapeOf(type,detail){
  if(type===2||type===4||type===5||type===20||type===21||type===26)return 1
  if(type===9)return detail===129?3:2
  return type>=10&&type<=12||type===14||type===15||type===18||type>=22||type===7&&(detail===93||detail===95)?2:0
}
// The shape at every node of a tree whose solids lie in the packet `solids`.
// A changing packet supplies scratch so no pose can reuse a previous
// classification, even if its caller refits the same typed array.
function shapes(tree,solids,grove,scratch){
  const cache=grove?forests:known
  let all=scratch?null:cache.get(tree)
  if(!all){
    all=scratch??new Uint8Array(tree[0])
    for(let j=0;j<tree[0];j++){
      const leaf=tree[11+8*j]
      if(!leaf){all[j]=5;continue}
      const t=solids[leaf+3],k=solids[leaf+10]
      all[j]=grove&&t===9&&k>=120&&k<=128?4:shapeOf(t,k)
    }
    if(!scratch)cache.set(tree,all)
  }
  return all
}
// Writes the first n of `nodes`, or the whole tree, into `out` from `at` on:
// one shape after the other, each in the order of the tree. Returns where every
// shape starts, and the end of the last one.
export function sorted(tree,out,{solids=tree,nodes=null,n=tree[0],at=0,grove=false,marks=true,scratch=null}={}){
  const shape=shapes(tree,solids,grove,scratch),count=[0,0,0,0,0,0],last=grove?5:4
  for(let i=0;i<n;i++)count[shape[nodes?nodes[i]:i]]++
  // A mirror has no subpixel mark pass. Leave those words out of
  // its upload and keep the grove contiguous with the other solids.
  if(!marks)count[3]=0
  const starts=[at];for(let k=0;k<last;k++)starts.push(starts[k]+count[k])
  const next=starts.slice()
  for(let i=0;i<n;i++){const j=nodes?nodes[i]:i,k=shape[j];if(k<last&&(marks||k!==3))out[next[k]++]=j}
  return starts
}
// The camera can use the free tail of each sorted list to submit
// very thin shapes at the display density. Keep the ordinary draws
// in place, including every shadow caster. If the tail fills up,
// fall back to normal temporal reconstruction for the whole pass.
export function reedList(tree,solids,{nodes,starts},eye,limit){
 const start=starts[5]
 let count=0
 for(let j=starts[2];j<starts[3];j++){
   const cell=nodes[j],k=tree[11+8*cell]
   if(solids[k+3]!==9||solids[k+10]!==83||solids[k+11]>=2&&solids[k+11]<4)continue
   if((eye[0]-solids[k])**2+(eye[1]-solids[k+1])**2+(eye[2]-solids[k+2])**2>64**2)continue
   if(count>=4096||start+count>=limit)return 0
   nodes[start+count++]=cell
 }
 return count
}
// Triangles use their original range. Only the painted ellipsoids
// attached to a body need another range of their own.
export function bodyList(tree,nodes,starts){
 let found=false
 for(let j=starts[1];j<starts[2];j++){
   const k=tree[11+8*nodes[j]]
   if(tree[k+3]===26&&tree[k+10]!==96){found=true;break}
 }
 if(!found)return -1
 const start=starts[4]
 let count=0
 for(let j=starts[2];j<starts[3];j++){
   const cell=nodes[j],k=tree[11+8*cell]
   if(tree[k+3]!==9||tree[k+10]<200||tree[k+9]<1)continue
   if(count>=512||start+count>=nodes.length)return -1
   nodes[start+count++]=cell
 }
 return count
}
// The fast actor packet can consist entirely of leaves. Each one
// needs one ordinary index and at most two more underwater indices.
// An ellipsoid can use one of those two slots for its silhouette.
export function submergedWords(tree){
 return 3*tree[0]
}
// The lake uses only painted triangles. Their offsets in vec4s
// go after the regular camera lists. The transparent pass needs
// just the triangles that may carry a fin. The shader resolves
// the actual membrane in its local chart and clips to each ripple.
export function submergedLists(tree,nodes,starts,from,level){
 const height=Math.fround(level+Math.fround(.08))
 let end=from
 for(let i=starts[1];i<starts[2];i++){
   const k=tree[11+8*nodes[i]]
   if(tree[k+3]===26&&Math.min(tree[k+1],tree[k+5],tree[k+12])<height)nodes[end++]=k/4
 }
 let fins=end
 for(let i=from;i<end;i++){
   const p=nodes[i]
   if(tree[4*p+10]===316)nodes[fins++]=p
 }
 return {from,count:end-from,thin:fins-end}
}
// Horizontal cover can continue under a pond. Draw that cover before
// the water and everything with independent relief after it. Preserve
// the original tree order within each group, including coplanar seams.
export function waterLists(tree,solids,nodes,starts,level){
 const from=starts[1],to=starts[2],faces=nodes.subarray(from,to)
 let land=0,lake=0
 const layer=j=>{
   const k=tree[11+8*j],t=solids[k+3],y=solids[k+1]
   if(t===4&&y===level)return 1
   return t===5&&y<level?0:2
 }
 for(let i=0;i<faces.length;i++){
   const group=layer(faces[i])
   if(group===0)land++
   if(group===1)lake++
 }
 if(!lake)return null
 const next=[from,from+land,from+land+lake]
 for(const j of faces.slice())nodes[next[layer(j)]++]=j
 return [from,land,lake]
}
// The nodes whose solids can touch a square, seen along the axis across `right`
// and `up`. x, y: its middle, half: half its width.
export function within(tree,[right,up],[x,y],half,out){
  const [a,b,c]=right,[d,e,f]=up,[A,B,C]=right.map(Math.abs),[D,E,F]=up.map(Math.abs)
  let n=0
  for(let j=0;j<tree[0];){
    const k=4+8*j,mx=(tree[k]+tree[k+4])/2,my=(tree[k+1]+tree[k+5])/2,mz=(tree[k+2]+tree[k+6])/2
    const hx=(tree[k+4]-tree[k])/2,hy=(tree[k+5]-tree[k+1])/2,hz=(tree[k+6]-tree[k+2])/2
    if(Math.abs(a*mx+b*my+c*mz-x)>half+A*hx+B*hy+C*hz||Math.abs(d*mx+e*my+f*mz-y)>half+D*hx+E*hy+F*hz){j=tree[k+3];continue}
    if(tree[k+7])out[n++]=j
    j++
  }
  return n
}
// The surface renderer can keep the original tree and send a smaller
// list of leaf indices. Its four side planes come from screenAt in
// sight.wgsl. An extra pixel on each side covers the subpixel shifts.
// Compare unit normals, including any changes in zoom or aspect ratio.
const travel=3,turn=.09
export function cameraCone(p,eye,last){
  const [x,y,z]=eye
  let same=last&&(x-last.eye[0])**2+(y-last.eye[1])**2+(z-last.eye[2])**2<=travel*travel
  const sides=[]
  for(let i=0;i<4;i++){
    const axis=i>>1,sign=i%2?1:-1,k=1043+3*axis,f=(.5*p[1036+axis]+1)/p[1061]
    const a=f*p[1040]+sign*p[k],b=f*p[1041]+sign*p[k+1],c=f*p[1042]+sign*p[k+2]
    const norm=Math.sqrt(a*a+b*b+c*c)
    const u=a/norm,v=b/norm,w=c/norm
    sides.push(u,v,w)
    if(same){
      const q=last.sides
      same=(u-q[3*i])**2+(v-q[3*i+1])**2+(w-q[3*i+2])**2<=turn*turn
    }
  }
  return same?last:{eye,sides}
}
// A point r from the starting eye can gain at most travel + turn*r
// in signed distance to any side plane during reuse. Keep the whole
// neighbourhood of nearGrass as well, including roots outside the view
// that cast shadows. No changes to tree order, offsets or the packet
// used by reflections, lighting, off-screen interactions and picks.
export function cameraSolids(tree,{eye:[x,y,z],sides},out){
  let n=0
  const abs=sides.map(Math.abs)
  nodes:for(let j=0;j<tree[0];){
    const k=4+8*j,end=tree[k+3]
    const dx=tree[k]-x,dy=tree[k+1]-y,dz=tree[k+2]-z
    const hx=.5*(tree[k+4]-tree[k]),hy=.5*(tree[k+5]-tree[k+1]),hz=.5*(tree[k+6]-tree[k+2])
    const X=dx+hx,Y=dy+hy,Z=dz+hz
    const r=Math.sqrt((Math.abs(X)+hx)**2+(Math.abs(Y)+hy)**2+(Math.abs(Z)+hz)**2)
    // nearGrass reaches 3.55 m plus .46 m of root and blade.
    const slack=travel+.05+Math.max(4.5,turn*r)
    let inside=true
    for(let i=0;i<12;i+=3){
      const d=X*sides[i]+Y*sides[i+1]+Z*sides[i+2]
      const h=hx*abs[i]+hy*abs[i+1]+hz*abs[i+2]
      if(d+h< -slack){j=end;continue nodes}
      if(d<h)inside=false
    }
    // Include small straddling branches wholesale. The fixed-function
    // clipper is cheaper than walking each leaf at the view boundary.
    if(!inside&&end>j+16){j++;continue}
    for(;j<end;j++)if(tree[11+8*j])out[n++]=j
  }
  return n
}
