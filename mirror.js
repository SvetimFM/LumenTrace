// The ground and the nearest broad water share one reflected view.
// A canal or harbour can lie well below the pavement. Bring the
// reflected eye down to that level with it (optics/sight.py).
// The panes of a shop front share a plane too, and get such an eye when they
// fill a good part of the picture.
import {overPool} from './water.js?v=a24778a34563'
import {within} from './water-levels.js?v=a24778a34563'
import {frameOf} from './solids.js?v=a24778a34563'
const known=new WeakMap(),level=(offset,step=0)=>({normal:[0,1,0],offset,level:true,step}),ground=level(0)
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const about=(tree,find)=>{
  let found=known.get(tree)
  if(!found)known.set(tree,found={})
  return found[find.name]??=find(tree)
}
// The height of the widest water of a world. NaN: there is none.
function waterLevel(tree){
  const sizes=new Map(),local=new Map()
  for(let j=0;j<tree[0];j++){
    const k=tree[11+8*j]
    if(!k||tree[k+3]!==4)continue
    const u=tree[k+4]-tree[k],v=tree[k+5]-tree[k+2],w=tree[k+6]-tree[k],q=tree[k+8]-tree[k+2]
    const y=tree[k+1]
    sizes.set(y,(sizes.get(y)??0)+Math.abs(u*q-v*w))
    // Count the area inside the walkable district first. The huge
    // sheets on the horizon cannot drown a nearby canal's reflection.
    const ring=within([tree[k],tree[k+2],tree[k+4],tree[k+5],tree[k+6],tree[k+8]])
    let area=0
    for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2)area+=ring[i]*ring[j+1]-ring[j]*ring[i+1]
    if(area)local.set(y,(local.get(y)??0)+Math.abs(area))
  }
  let most=NaN
  const visible=local.size?local:sizes
  for(const [y,size] of visible)if(!(size<=visible.get(most)))most=y
  return most
}
const waterOf=world=>about(world.source||world,waterLevel)
export const hasBasin=world=>!!world&&!Number.isNaN(waterOf(world))
// Where that water lies: the outlines of its large triangles, and one
// rectangle for the small ones in each square of 64 m.
function waterPieces(tree){
  const level=about(tree,waterLevel),squares=new Map(),pieces=[]
  for(let j=0;j<tree[0];j++){
    const k=tree[11+8*j]
    if(!k||tree[k+3]!==4||Math.abs(tree[k+1]-level)>.3)continue
    const xs=[tree[k],tree[k+4],tree[k+6]],zs=[tree[k+2],tree[k+5],tree[k+8]]
    const [a,b,c,e]=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]
    if(Math.max(c-a,e-b)>64){pieces.push(xs.map((x,i)=>[x,level,zs[i]]));continue}
    const key=Math.floor(a/64)+','+Math.floor(b/64),r=squares.get(key)
    if(r){r[0]=Math.min(r[0],a);r[1]=Math.min(r[1],b);r[2]=Math.max(r[2],c);r[3]=Math.max(r[3],e)}
    else squares.set(key,[a,b,c,e])
  }
  for(const [a,b,c,e] of squares.values())pieces.push([[a,level,b],[c,level,b],[c,level,e],[a,level,e]])
  return pieces
}
// A low jet or melting snow can leave a reflective patch on an otherwise
// dry street. Slot 2214 is set only when that patch reached the packet.
export const wetStreets=p=>p[48]>.015||p[2214]>0
// The plane that mirrors the most.
export function mirrorPlane(world,p){
  if(p[63]===4)return ground
  const wet=wetStreets(p)
  // With the ground plane cut open for a canal, even a rainy
  // voyage needs the water mirror. Back on shore the street wins.
  if(wet&&!(p[1387]>1))return ground
  const y=waterOf(world)
  if(!(y<-.1))return ground
  if(wet){
    const [x,,z]=viewer(p)
    // The second surface can still see what is in the depth image.
    // Its signed height relative to the primary distinguishes the pair
    // from unrelated water higher up a hillside.
    const water=overPool(world.source||world,x,z)
    if(y<-.3)return water?level(y,-y):level(0,y)
    if(!water)return ground
  }
  return level(y)
}
export function mirrors(world,p){
  if(!world||p[54]<0)return false
  return wetStreets(p)||p[63]===4||!Number.isNaN(waterOf(world))
}
const vector=(p,i)=>[p[i],p[i+1],p[i+2]]
// The eye of the lens. Linked to a flower bed it has a place of its own.
export function viewer(p){
  if(p[1084]>0&&p[1324]!==1)return vector(p,552)
  return vector(p,30).map((v,i)=>v-p[29]*p[1040+i])
}
// The camera behind a mirror, from the slots that every kernel reads. top: the
// first row of the picture that can show level ground. lean: how far the near
// plane tilts towards the mirror and still keeps all of the picture behind it.
export function mirrorView(p,plane=ground){
  const [w,h,f]=[p[1036],p[1037],p[1061]],{normal,offset}=plane
  const turned=(v,by=0)=>{const s=2*(dot(normal,v)-by);return v.map((x,i)=>x-s*normal[i])}
  const front=turned(vector(p,1040)),right=turned(vector(p,1043)),up=turned(vector(p,1046))
  const rise=(x,y)=>dot(normal,front)+(dot(normal,right)*x-dot(normal,up)*y)/f
  const most=Math.max(...[-w/2,w/2].flatMap(x=>[-h/2,h/2].map(y=>rise(x,y))))
  if(most<=0)return null
  let top=0
  if(plane.level&&up[1]<-1e-3)top=Math.min(...[-w/2,w/2].map(x=>(front[1]*f+right[1]*x+.01*f)/up[1]))+h/2
  if(top>=h)return null
  top=Math.max(0,Math.floor(top))
  return {eye:turned(viewer(p),offset),axes:[front,right,up],planes:sides([front,right,up],w,h,f,[0,0,w,h]),lean:.9/Math.max(.05,most),top,part:[0,top,w,h],plane}
}
// The planes through the eye along the edges of a part of the picture.
function sides([front,right,up],w,h,f,[left,top,far,bottom]){
  const plane=(axis,s,at)=>front.map((v,i)=>s*axis[i]-s*at*v/f)
  return [plane(right,-1,far-w/2),plane(up,-1,h/2-top),plane(right,1,left-w/2),plane(up,1,h/2-bottom)]
}
// In dry weather only water mirrors. Often little of it is in the picture, and
// the other eye need not draw more than it can show there. Waves turn that by
// a few degrees. Nothing is returned when there is no water in sight.
export function mirrorPart(p,world,view){
  if(!view||wetStreets(p)||p[63]===4)return view
  const [w,h,f]=[p[1036],p[1037],p[1061]],eye=viewer(p),front=vector(p,1040),right=vector(p,1043),up=vector(p,1046)
  const shake=.09*f;let [left,top,far,bottom]=[w,h,0,0]
  for(const piece of about(world.source||world,waterPieces)){
    let points=piece.map(q=>{const v=[q[0]-eye[0],q[1]-eye[1],q[2]-eye[2]];return [f*dot(v,right),-f*dot(v,up),dot(v,front)]})
    if(points.some(v=>v[2]<.03))points=inside(points,w,h)
    if(!points.length)continue
    let [a,b,c,e]=[w,h,0,0]
    for(const [x,y,z] of points){const X=x/z+w/2,Y=y/z+h/2;a=Math.min(a,X);b=Math.min(b,Y);c=Math.max(c,X);e=Math.max(e,Y)}
    if(c<=0||e<=0||a>=w||b>=h)continue
    left=Math.min(left,a);top=Math.min(top,b);far=Math.max(far,c);bottom=Math.max(bottom,e)
    if(left<=shake&&top<=view.top+shake&&far>=w-shake&&bottom>=h-shake)return view
  }
  if(far<=left||bottom<=top)return null
  const part=[Math.max(0,left-shake),Math.max(view.top,top-shake),Math.min(w,far+shake),Math.min(h,bottom+shake)]
  if(part[3]<=part[1])return null
  return {...view,part,planes:sides(view.axes,w,h,f,part)}
}
// The solids that the mirrored eye can see, by their node in the full tree.
// The ground itself is a mirror, and roofs face away from it.
export function mirroredSolids(tree,{eye:[x,y,z],planes,plane},out){
  const {level}=plane,[a0,b0,c0]=plane.normal,near=plane.offset+(level?.1:.02)
  // Each subtree is a contiguous interval. The far corner rejects
  // the interval. If its near corner also clears a plane, no child
  // needs that plane. Keep the first index that has to ask again.
  const sides=planes.flat(),until=[0,0,0,0],far=[]
  for(let i=0;i<12;i++)far.push(i%3+(sides[i]>0?4:0))
  const X=a0>0?4:0,Y=b0>0?5:1,Z=c0>0?6:2
  let floor=0,n=0
  nodes:for(let j=0;j<tree[0];){
    const k=4+8*j,end=tree[k+3]
    if(j>=floor){
      if(a0*tree[k+X]+b0*tree[k+Y]+c0*tree[k+Z]<near){j=end;continue}
      if(end>j+1&&a0*tree[k+(X^4)]+b0*tree[k+(Y^4)]+c0*tree[k+(Z^4)]>=near)floor=end
    }
    let inside=floor>=end
    for(let i=0;i<4;i++){
      if(j<until[i])continue
      const m=i*3,a=sides[m],b=sides[m+1],c=sides[m+2],u=far[m],v=far[m+1],w=far[m+2]
      if(a*(tree[k+u]-x)+b*(tree[k+v]-y)+c*(tree[k+w]-z)<0){j=end;continue nodes}
      if(end>j+1&&a*(tree[k+(u^4)]-x)+b*(tree[k+(v^4)]-y)+c*(tree[k+(w^4)]-z)>=0)until[i]=end
      else inside=false
    }
    const to=inside?end:j+1
    for(;j<to;j++){
      const leaf=tree[11+8*j]
      if(leaf&&!(level&&tree[leaf+3]===2))out[n++]=j
    }
  }
  return n
}
// Every pane that stands still, with the axes of its box and their half sizes.
function panes(tree){
  const found=[]
  for(let j=0;j<tree[0];j++){
    const q=tree[11+8*j]
    if(!q||tree[q+3]!==7||tree[q+10]!==96)continue
    const m=frameOf(tree,q),axes=[0,3,6].map(k=>[m[k],m[k+1],m[k+2]]),half=[...vector(tree,q+4)]
    const thin=half.indexOf(Math.min(...half))
    found.push({node:j,centre:vector(tree,q),normal:axes[thin],half:half[thin],reach:Math.hypot(...half),
      sides:[0,1,2].filter(i=>i!==thin).map(i=>axes[i].map(v=>v*half[i]))})
  }
  return found
}
export const holdsPanes=world=>!!world&&about(world.source||world,panes).length>0

// Cabins and spectacles share the street's transmission pass when the whole frame
// is painted. The high bit selects the current actor tree in the GPU.
export function movingPanes(tree,nodes=[],films){
  const n=tree?.[0]||0
  for(let j=0;j<n;j++){
    const q=tree[11+8*j]
    if(!q||tree[q+10]!==96)continue
    if(tree[q+3]===25||tree[q+3]===7||tree[q+3]===9)nodes.push(0x1000000+j)
    else if(tree[q+3]===26)films?.push(0x1000000+j)
  }
  return nodes
}
// The part of a polygon in front of the camera and inside of the picture.
function inside(points,w,h){
  for(const side of [v=>v[2]-.03,v=>v[0]+.5*w*v[2],v=>.5*w*v[2]-v[0],v=>v[1]+.5*h*v[2],v=>.5*h*v[2]-v[1]]){
    const kept=[]
    points.forEach((a,i)=>{
      const b=points[(i+1)%points.length],s=side(a),t=side(b)
      if(s>=0)kept.push(a)
      if(s>=0!==t>=0)kept.push(a.map((v,k)=>v+(b[k]-v)*s/(s-t)))
    })
    points=kept
    if(!points.length)break
  }
  return points
}
// The panes in the picture, and the plane whose panes fill most of it: with
// the rectangle around them, if that is worth a view of its own.
export function panesInView(p,world,last){
  const all=about(world.source||world,panes),nodes=[],planes=[]
  if(!all.length)return {nodes,plane:null}
  const [w,h,f]=[p[1036],p[1037],p[1061]],eye=viewer(p),front=vector(p,1040),right=vector(p,1043),up=vector(p,1046)
  for(const pane of all){
    const to=pane.centre.map((v,i)=>v-eye[i]),z=dot(to,front)
    if(z<-pane.reach||pane.reach*f<2*z)continue
    const side=dot(pane.normal,to)>0?-1:1,normal=pane.normal.map(v=>side*v),gap=-dot(normal,to)-pane.half
    if(gap<.001)continue
    const [a,b]=pane.sides
    const face=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>{
      const v=to.map((x,k)=>x+pane.half*normal[k]+i*a[k]+j*b[k]);return [f*dot(v,right),-f*dot(v,up),dot(v,front)]})
    const seen=inside(face,w,h).map(v=>[v[0]/v[2]+w/2,v[1]/v[2]+h/2])
    if(seen.length<3)continue
    nodes.push(pane.node)
    const area=Math.abs(seen.reduce((sum,[x,y],i)=>{const [s,t]=seen[(i+1)%seen.length];return sum+x*t-s*y},0))/2
    const offset=dot(normal,pane.centre)+pane.half
    let plane=planes.find(o=>dot(o.normal,normal)>.99999&&Math.abs(o.offset-offset)<.02)
    if(!plane)planes.push(plane={normal,offset,area:0,rect:[w,h,0,0]})
    plane.area+=area
    for(const [x,y] of seen)plane.rect=[Math.min(plane.rect[0],x),Math.min(plane.rect[1],y),Math.max(plane.rect[2],x),Math.max(plane.rect[3],y)]
  }
  // The choice must not flicker between two that are equally large.
  const weight=o=>o.area*(last&&dot(o.normal,last.normal)>.999&&Math.abs(o.offset-last.offset)<.05?1.4:1)
  const plane=planes.reduce((a,b)=>!a||weight(b)>weight(a)?b:a,null)
  return {nodes,plane:plane&&weight(plane)>.015*w*h?plane:null}
}
