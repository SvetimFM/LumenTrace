// A body as one skin. Its flesh is a few round cones on bones. Where they come close
// they melt into each other, and a small mesh is cast once onto the surface of that:
// rings of rays from a line within the body outwards. The way to every cone says which
// bones carry a corner. A picture only moves the bones.
//   bones  [name, parent, [u,y,v]]: a joint and where it is in the drawn posture, in
//          metres. u to the right, y up, v ahead
//   flesh  {of, bone, a, b, r:[from,to], wide}: a cone from a to b. of: the name of the
//          part that it belongs to. wide: how many times as wide as it is high
//   tubes  {sees, along:[[u,y,v],...], rings, around, melt, matter, tone}: a piece of the
//          mesh. sees: the parts whose flesh it is cast onto, along: the line that its
//          rays come from, melt: over how many metres cones flow together, tone(u,y,v,n):
//          the linear colour of a corner
// A tube can also give an explicit surface and its cuts at each
// resolution. Such a surface can keep a thin eye or band visible even
// when its width is smaller than the distance between uniform rings.
// mirror: the same once more on the other side, with the bones whose names end in R.
import {packNormal,packColour,skinMesh} from './skin-words.js?v=a24778a34563'
const {cos,exp,floor,hypot,log,max,min,PI,round,sin,sqrt}=Math
const other=name=>name.replace(/L$/,'R')
const flipped=([u,y,v])=>[-u,y,v]
export const bonesOf=spec=>Object.fromEntries(spec.bones.map(([name],i)=>[name,i]))

// The distance from a point to a cone, less than zero within it. Math.hypot takes ten times
// as long as a root, and this is asked a million times.
function reach(q,u,y,v){
 const {a0,a1,a2,bu,by,bv,l,r0,dr,wide}=q,U=(u-a0)/wide,Y=y-a1,V=v-a2
 let t=l?(U*bu+Y*by+V*bv)/l:0;t=t<0?0:t>1?1:t
 const p=U-t*bu,s=Y-t*by,w=V-t*bv
 return sqrt(p*p+s*s+w*w)-r0-t*dr
}
const ready=q=>{
 const {a,b,r,wide}=q,bu=(b[0]-a[0])/wide,by=b[1]-a[1],bv=b[2]-a[2]
 return Object.assign(q,{a0:a[0],a1:a[1],a2:a[2],bu,by,bv,l:bu*bu+by*by+bv*bv,r0:r[0],dr:r[1]-r[0]})
}
function field(list,melt,u,y,v){
 let n=0
 for(let i=0;i<list.length;i++)n+=exp(-reach(list[i],u,y,v)/melt)
 return -melt*log(max(1e-300,n))
}
// Which way the surface looks at a place: the slope of the field, all cones weighed.
function slope(list,melt,u,y,v,out){
 let A=0,B=0,C=0
 for(let i=0;i<list.length;i++){
   const {a0,a1,a2,bu,by,bv,l,r0,dr,wide}=list[i],U=(u-a0)/wide,Y=y-a1,V=v-a2
   let t=l?(U*bu+Y*by+V*bv)/l:0;t=t<0?0:t>1?1:t
   const p=U-t*bu,s=Y-t*by,w=V-t*bv,d=sqrt(p*p+s*s+w*w)||1e-9,k=exp(-(d-r0-t*dr)/melt)/d
   A+=k*p/wide;B+=k*s;C+=k*w
 }
 const n=sqrt(A*A+B*B+C*C)
 if(!(n>1e-200))return null
 out[0]=A/n;out[1]=B/n;out[2]=C/n;return out
}
// The first place on a ray at which it leaves the flesh, or null. Within it, the surface is
// at least about as far away as the field says, so few steps lead there.
function leaves(list,melt,c,d,far){
 const at=t=>field(list,melt,c[0]+t*d[0],c[1]+t*d[1],c[2]+t*d[2])
 let lo=0,f=at(0),hi=0,g=0
 if(f>=0)return null
 for(let i=0;i<60;i++){
   hi=lo+max(-.8*f,.012*far)
   if(hi>far)return null
   g=at(hi)
   if(g>=0)break
   lo=hi;f=g
 }
 if(g<0)return null
 for(let k=0;k<4;k++){
   const m=lo+(hi-lo)*max(.08,min(.92,f/(f-g))),h=at(m)
   if(h<0){lo=m;f=h}else{hi=m;g=h}
   if(hi-lo<2e-4*far)break
 }
 return lo+(hi-lo)*f/(f-g)
}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const n=hypot(...a)||1;return a.map(v=>v/n)}
// n points along a line of corners, evenly spread, with a smooth way through them.
function smoothly(line,n){
 const m=line.length-1,at=t=>{
   const i=min(m-1,floor(t)),f=t-i,p=k=>line[max(0,min(m,k))]
   return [0,1,2].map(c=>{const [a,b,q,d]=[p(i-1)[c],p(i)[c],p(i+1)[c],p(i+2)[c]];return b+.5*f*(q-a+f*(2*a-5*b+4*q-d+f*(3*(b-q)+d-a)))})
 }
 const fine=Array.from({length:16*m+1},(_,i)=>at(i/16)),way=[0]
 for(let i=1;i<fine.length;i++)way.push(way[i-1]+hypot(...fine[i].map((v,c)=>v-fine[i-1][c])))
 return Array.from({length:n},(_,k)=>{
   const w=way.at(-1)*k/(n-1);let i=1
   while(i<fine.length-1&&way[i]<w)i++
   const f=(w-way[i-1])/(way[i]-way[i-1]||1)
   return fine[i].map((v,c)=>fine[i-1][c]+f*(v-fine[i-1][c]))
 })
}
// How finely each of the five sizes is cut, compared with what the drawing asks for.
export const fineness=[.14,.3,.52,.85,1.3]
// So many facets a body has at a level, known before it is cast.
const cutsOf=(t,level)=>t.cuts?.[level]??[max(3,round(t.rings*fineness[level])),max(level?t.least??4:3,round(t.around*fineness[level]))]
export const facetsOf=(spec,level)=>spec.tubes.reduce((n,t)=>{
 if(level<(t.from??0)||level>(t.to??9))return n
 const [rings,around]=cutsOf(t,level)
 return n+2*rings*around*(t.mirror?2:1)
},0)
export function castSkin(spec,level=3){
 const names=bonesOf(spec),pos=[],nor=[],ink=[],bone=[],weight=[],tris=[],mats=[]
 // A parametric surface can supply exact rest coordinates instead
 // of reconstructing them from its posed position or a planar chart.
 const wrap=spec.chartStep?[]:null
 const flesh=[]
 for(const q of spec.flesh){
   const full={wide:1,b:q.a,...q,r:Array.isArray(q.r)?q.r:[q.r,q.r]}
   if(names[full.bone]===undefined)throw Error('No such bone: '+full.bone)
   flesh.push(full)
   if(q.mirror)flesh.push({...full,a:flipped(full.a),b:flipped(full.b),bone:other(full.bone),right:true})
 }
 flesh.forEach(ready)
 const cast=(t,right)=>{
   if(level<(t.from??0)||level>(t.to??9))return
   if(t.surface){
     const [rings,around]=cutsOf(t,level)
     const point=(p,n,c,links,uv)=>{
       if(wrap)wrap.push(uv?.[0]??0,uv?.[1]??0)
       pos.push(right?-p[0]:p[0],p[1],p[2])
       nor.push(right?-n[0]:n[0],n[1],n[2])
       ink.push(...c)
       // The pose loop stops at the first zero. Omit vanished shares
       // before padding, even at the exact transition between two bones.
       let used=0
       for(const [name,w] of links)if(w>0){
         const index=names[right?other(name):name]
         if(index==null||used===3)throw Error('Invalid skin weights for '+name)
         bone.push(index);weight.push(w);used++
       }
       if(!used)throw Error('Missing skin weights')
       for(;used<3;used++){bone.push(0);weight.push(0)}
       return pos.length/3-1
     }
     t.surface(level,rings,around,point,(a,b,c)=>{
       tris.push(a,right?c:b,right?b:c);mats.push(t.matter)
     })
     return
   }
   const list=flesh.filter(q=>t.sees.includes(q.of)&&(!q.mirror||!t.mirror||!!q.right===right)),melt=t.melt??.02
   const line=right?t.along.map(flipped):t.along,[rings,around]=cutsOf(t,level),path=smoothly(line,rings)
   const far=t.far??2.2*max(...list.map(q=>max(...q.r)*max(1,q.wide))),first=pos.length/3
   const put=(c,d,thin)=>{
     const s=leaves(list,melt,c,d,far)??thin,p=c.map((v,i)=>v+s*d[i])
     const n=slope(list,melt,p[0],p[1],p[2],[0,0,0])??d
     const w=new Map()
     let sum=0
     for(const q of list){const k=exp(-max(0,reach(q,...p))/melt);w.set(q.bone,(w.get(q.bone)??0)+k);sum+=k}
     const best=[...w].sort((a,b)=>b[1]-a[1]).slice(0,3)
     while(best.length<3)best.push([best[0][0],0])
     // A bone that hardly counts is left out here, before the shares are made to add up to one.
     // Each bone says where in the world it is: a hundredth that is missing in the middle of
     // a town pulls the corner metres towards its origin.
     for(let k=1;k<3;k++)if(best[k][1]<.02*best[0][1])best[k]=[best[0][0],0]
     const all=best.reduce((n,b)=>n+b[1],0)||1
     pos.push(...p);nor.push(...n);bone.push(...best.map(b=>names[b[0]]));weight.push(...best.map(b=>b[1]/all))
     ink.push(...t.tone(...p,n));return pos.length/3-1
   }
   const way=i=>unit(path[min(rings-1,i+1)].map((v,c)=>v-path[max(0,i-1)][c]))
   const grid=path.map((c,i)=>{
     const d=way(i),side=unit(cross(cross(d,[1,0,0]),d)),up=cross(d,side)
     return Array.from({length:around},(_,k)=>{const a=2*PI*(k+.5*(t.twist??0))/around;return put(c,side.map((v,j)=>v*cos(a)+up[j]*sin(a)),.002)})
   })
   const face=(a,b,c)=>{tris.push(a,b,c);mats.push(t.matter)}
   for(let i=0;i<rings-1;i++)for(let k=0;k<around;k++){
     const [a,b,c,d]=[grid[i][k],grid[i][(k+1)%around],grid[i+1][(k+1)%around],grid[i+1][k]],D=(p,q)=>hypot(pos[3*p]-pos[3*q],pos[3*p+1]-pos[3*q+1],pos[3*p+2]-pos[3*q+2])
     if(D(a,c)<D(b,d)){face(a,b,c);face(a,c,d)}else{face(a,b,d);face(b,c,d)}
   }
   // Both ends are closed where the line goes out of the flesh.
   for(const [i,s] of [[0,-1],[rings-1,1]]){
     const tip=put(path[i],way(i).map(v=>s*v),.002)
     for(let k=0;k<around;k++){
       const a=grid[i][k],b=grid[i][(k+1)%around]
       if(s<0)face(b,a,tip)
       else face(a,b,tip)
     }
   }
   return first
 }
 for(const t of spec.tubes){cast(t,false);if(t.mirror)cast(t,true)}
 // What lies together stands together: the tree above them halves this list.
 const middle=i=>[0,1,2].map(c=>(pos[3*tris[3*i]+c]+pos[3*tris[3*i+1]+c]+pos[3*tris[3*i+2]+c])/3)
 const mids=mats.map((_,i)=>middle(i)),order=halved(mids)
 const n=mats.length,tri=new Uint16Array(3*n),matter=new Uint8Array(n),code=new Uint16Array(pos.length/3)
 order.forEach((o,i)=>{for(let k=0;k<3;k++)tri[3*i+k]=tris[3*o+k];matter[i]=mats[o]})
 for(let i=0;i<code.length;i++)code[i]=packColour(ink[3*i],ink[3*i+1],ink[3*i+2])
 return {n,chart:spec.chart,marked:spec.marked,wrap,chartStep:spec.chartStep,corners:pos.length/3,pos:Float32Array.from(pos),nor:Float32Array.from(nor),bone:Uint8Array.from(bone),weight:Float32Array.from(weight),tri,code,matter}
}
// No moving picture waits for a skin: one is cast in each, and until its turn comes the
// animal wears a simpler one. late says that somebody still waits (see actors.js).
export const tailor={left:Infinity,late:false}
export function skinOf(kept,spec,level){
 if(kept[level])return kept[level]
 if(tailor.left>0||level===0){if(level>1)tailor.left--;return kept[level]=castSkin(spec,level)}
 tailor.late=true
 let l=level-1
 while(l>0&&!kept[l])l--
 return kept[l]??=castSkin(spec,l)
}
// Puts places in an order in which every half of the list, and of the half, is compact.
export function halved(mids){
 const sort=list=>{
   if(list.length<3)return list
   const span=[0,1,2].map(c=>max(...list.map(i=>mids[i][c]))-min(...list.map(i=>mids[i][c]))),axis=span.indexOf(max(...span))
   list.sort((a,b)=>mids[a][axis]-mids[b][axis])
   const mid=list.length>>1
   return [...sort(list.slice(0,mid)),...sort(list.slice(mid))]
 }
 return sort(mids.map((_,i)=>i))
}

// --- bones in a picture -----------------------------------------------------
// Twelve numbers for each bone: three rows of a turn and the way, from the drawn posture
// to where it is now.
export const newPose=n=>new Float64Array(12*n)
export function still(M,i=0){for(let k=0;k<12;k++)M[12*i+k]=k===0||k===5||k===10?1:0}
// The turn about the point at by the rows R, then from there to `to`, then as the bone
// `parent` goes (-1: none).
export function turnBone(M,i,parent,R,at,to=at){
 const o=12*i
 const tx=to[0]-R[0]*at[0]-R[1]*at[1]-R[2]*at[2],ty=to[1]-R[3]*at[0]-R[4]*at[1]-R[5]*at[2],tz=to[2]-R[6]*at[0]-R[7]*at[1]-R[8]*at[2]
 if(parent<0){
   M[o]=R[0];M[o+1]=R[1];M[o+2]=R[2];M[o+3]=tx;M[o+4]=R[3];M[o+5]=R[4];M[o+6]=R[5];M[o+7]=ty;M[o+8]=R[6];M[o+9]=R[7];M[o+10]=R[8];M[o+11]=tz
   return
 }
 const p=12*parent
 for(let r=0;r<12;r+=4){
   const a=M[p+r],b=M[p+r+1],c=M[p+r+2]
   M[o+r]=a*R[0]+b*R[3]+c*R[6];M[o+r+1]=a*R[1]+b*R[4]+c*R[7];M[o+r+2]=a*R[2]+b*R[5]+c*R[8]
   M[o+r+3]=a*tx+b*ty+c*tz+M[p+r+3]
 }
}
// A turn: heading to the right, then nose up, then right side down. Radians.
export function turnOf(R,yaw,pitch=0,roll=0){
 const c=cos(yaw),s=sin(yaw),e=cos(pitch),f=sin(pitch),g=cos(roll),h=sin(roll)
 // Its columns say where what is right, up and ahead goes.
 R[0]=c*g+s*f*h;R[1]=c*h-s*f*g;R[2]=s*e
 R[3]=-h*e;R[4]=g*e;R[5]=f
 R[6]=c*f*h-s*g;R[7]=-s*h-c*f*g;R[8]=c*e
 return R
}
// The smallest turn that takes the direction a to b (both of length 1).
export function aim(R,a,b){
 const x=a[1]*b[2]-a[2]*b[1],y=a[2]*b[0]-a[0]*b[2],z=a[0]*b[1]-a[1]*b[0],c=a[0]*b[0]+a[1]*b[1]+a[2]*b[2],k=1/max(1e-6,1+c)
 R[0]=c+k*x*x;R[1]=k*x*y-z;R[2]=k*x*z+y;R[3]=k*x*y+z;R[4]=c+k*y*y;R[5]=k*y*z-x;R[6]=k*x*z-y;R[7]=k*y*z+x;R[8]=c+k*z*z
 return R
}
export function carry(out,M,i,p){
 const o=12*i,[u,y,v]=p
 out[0]=M[o]*u+M[o+1]*y+M[o+2]*v+M[o+3];out[1]=M[o+4]*u+M[o+5]*y+M[o+6]*v+M[o+7];out[2]=M[o+8]*u+M[o+9]*y+M[o+10]*v+M[o+11]
 return out
}

// A moving mesh may travel with a chart in the packet's existing four
// rest words per solid. Pack one (u,v) in each of three exact float
// integers, then the number of metres per step. The colours and normals
// of a seam remain independent of its (shared) material coordinates.
const chartStreams=new WeakMap(),patterns=new WeakMap()
export function attachSkinCharts(parts,charts){chartStreams.set(parts,charts)}
function chartOf(mesh){
 const saved=patterns.get(mesh)
 if(saved)return saved
 const {pos,tri,corners,n}=mesh
 const uv=mesh.wrap??new Float64Array(2*corners),code=new Uint32Array(corners)
 let span=0
 // The nap runs aft along the sides and bends toward the spine. The
 // same rest point always has the same address, even at a bent joint.
 if(!mesh.wrap)for(let i=0,j=0;i<corners;i++,j+=3){
   const x=pos[j],y=pos[j+1],z=pos[j+2]
   const [u,v]=mesh.chart?mesh.chart(x,y,z):[y-.18*z-.47*Math.abs(x),z+.12*y+.42*Math.abs(x)]
   uv[2*i]=u;uv[2*i+1]=v
   span=max(span,Math.abs(u),Math.abs(v))
 }
 const step=mesh.chartStep??2**Math.ceil(Math.log2(max(.000001,span/2047)))
 for(let i=0;i<corners;i++)code[i]=2048+round(uv[2*i]/step)+4096*(2048+round(uv[2*i+1]/step))
 const chart=new Float32Array(4*n)
 for(let i=0,k=0,t=0;i<n;i++,k+=4,t+=3){
   chart[k]=code[tri[t]];chart[k+1]=code[tri[t+1]];chart[k+2]=code[tri[t+2]]
   // The sign selects a marked skin. Zero means no chart, including
   // a fin or an eye attached to a marked flank.
   chart[k+3]=mesh.wrap&&!uv[2*tri[t]]?0:mesh.marked?-step:step
 }
 patterns.set(mesh,chart)
 return chart
}
// --- the solids of a picture --------------------------------------------------
let P=new Float64Array(3*4096),N=new Uint32Array(4096)
// Writes the triangles of a mesh whose bones are at M into out from solid number at on.
export function drawSkin(out,at,mesh,M){
 const {corners,pos,nor,bone,weight,n}=mesh
 const charts=chartStreams.get(out)
 if(charts)charts.set(chartOf(mesh),4*at)
 if(N.length<corners){N=new Uint32Array(corners);P=new Float64Array(3*corners)}
 for(let i=0,j=0;i<corners;i++,j+=3){
   const u=pos[j],y=pos[j+1],v=pos[j+2],a=nor[j],b=nor[j+1],c=nor[j+2]
   let X=0,Y=0,Z=0,A=0,B=0,C=0
   for(let k=0;k<3;k++){
     const w=weight[j+k];if(!w)break
     const o=12*bone[j+k]
     X+=w*(M[o]*u+M[o+1]*y+M[o+2]*v+M[o+3]);Y+=w*(M[o+4]*u+M[o+5]*y+M[o+6]*v+M[o+7]);Z+=w*(M[o+8]*u+M[o+9]*y+M[o+10]*v+M[o+11])
     A+=w*(M[o]*a+M[o+1]*b+M[o+2]*c);B+=w*(M[o+4]*a+M[o+5]*b+M[o+6]*c);C+=w*(M[o+8]*a+M[o+9]*b+M[o+10]*c)
   }
   P[j]=X;P[j+1]=Y;P[j+2]=Z
   N[i]=packNormal(A,B,C)
 }
 skinMesh(out,at,P,N,mesh.code,mesh.tri,0,mesh.matter)
 return at+n
}
