// What the ground mirrors is seen by a second eye below it. Compare its list
// of solids and its rows with every ray that the ground could reflect.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity} from '../dist/streets.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {History} from '../dist/temporal.js'
import {mirrorView,mirrorPart,mirrorPlane,mirroredSolids,mirrors} from '../dist/mirror.js'
const W=960,H=640
let state=4711;const random=()=>(state=Math.imul(state,1664525)+1013904223>>>0)/2**32
let rays=0,seen=0,listed=0,all=0,parts=0,drawn=0,none=0,wet=0,kept=0,whole=0
// One solid of a type, in dry and in wet weather.
const single=type=>{const t=new Float32Array(28);t[0]=1;t[11]=12;t[15]=type;return t}
const weather=wet=>{const p=new Float32Array(1920);p[48]=wet;return p}
assert(!mirrors(single(1),weather(0)),'Dry stone mirrors')
assert(mirrors(single(4),weather(0))&&mirrors(single(1),weather(.3)),'Water and wet stone do not')
// Two ponds of small triangles 40 m ahead and 90 m to the right, and an eye 12 m up.
{
  const pond=(x,z,r)=>[...Array(12)].map((_,i)=>{const at=k=>[x+r*Math.cos(k*Math.PI/6),z+r*Math.sin(k*Math.PI/6)];return [[x,z],at(i),at(i+1)]})
  const world=ponds=>{
    const list=ponds.flat(),t=new Float32Array(4+24*list.length);t[0]=list.length
    list.forEach(([a,b,c],j)=>{const q=4+8*list.length+16*j;t[11+8*j]=q;t.set([a[0],-.4,a[1],4,...b,c[0],0,c[1]],q)});return t
  }
  const look=(yaw,ponds)=>{
    const p=new Float32Array(1920),c=Math.cos(yaw),b=Math.sin(yaw),k=Math.cos(.25),l=Math.sin(.25),f=900
    p.set([W,H],1036);p[1061]=f;p.set([0,12,0],30);p.set([b*k,-l,c*k,c,0,-b,b*l,k,c*l],1040)
    const tree=world(ponds),part=mirrorPart(p,tree,mirrorView(p,mirrorPlane(tree,p)))
    const film=ponds.flat(2).map(([x,z])=>{const v=[x,-12.4,z],d=i=>v[0]*p[i]+v[1]*p[i+1]+v[2]*p[i+2];return [W/2+f*d(1043)/d(1040),H/2-f*d(1046)/d(1040)]})
    return {part:part?.part,x:[Math.min(...film.map(v=>v[0])),Math.max(...film.map(v=>v[0]))],y:[Math.min(...film.map(v=>v[1])),Math.max(...film.map(v=>v[1]))]}
  }
  const near=pond(0,40,6),side=pond(90,20,5),holds=({part,x,y})=>part&&part[0]<=Math.max(0,x[0])&&part[2]>=Math.min(W,x[1])&&part[1]<=Math.max(0,y[0])&&part[3]>=Math.min(H,y[1])
  const one=look(0,[near]),two=look(0,[near,side])
  assert(holds(one)&&one.part[2]-one.part[0]<.6*W,'A pond is mirrored in '+one.part)
  assert.deepEqual(two.part,one.part,'A pond beside the picture makes its mirror wider')
  assert(!look(3.1,[near,side]).part,'A pond behind the camera is mirrored')
  assert(holds(look(1.35,[side])),'The other pond is not mirrored')
}
for(const [key,name,hour] of [['paris','Étoile',15],['tokyo','Shibuya',20.5],['venice','San Marco',18]]){
  attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
  const home=street(key,name,'2026-06-14',hour),city=buildCity(home)
  const {geometry,params}=sceneFrame(home,{city,aspect:W/H,quick:true})
  const tree=geometry.source||geometry,out=new Uint32Array(tree[0]),leaves=[],water=[]
  const within=([a,b,c,d,e,f],x,z)=>{const s=(c-a)*(z-b)-(d-b)*(x-a),t=(e-c)*(z-d)-(f-d)*(x-c),u=(a-e)*(z-f)-(b-f)*(x-e);return s>=0&&t>=0&&u>=0||s<=0&&t<=0&&u<=0}
  for(let j=0;j<tree[0];j++){const k=4+8*j;const q=tree[k+7];if(q)leaves.push(j);if(q&&tree[q+3]===4)water.push([tree[q],tree[q+2],tree[q+4],tree[q+5],tree[q+6],tree[q+8],tree[q+1]])}
  assert(mirrors(geometry,params),key+' has nothing that mirrors')
  for(let turn=0;turn<14;turn++){
    const s={...home,yaw:random()*6.283,pitch:-.75+random()*1.05,lens:16+random()*70,target:[home.target[0],home.target[1]+random()*(turn%3?2:30),home.target[2]]}
    const p=params.slice(),memory=new History();p.set([172,115],1020)
    p[27]=s.yaw;p[28]=s.pitch;p.set(s.target,30);p[33]=s.lens;p[29]=0;p[1084]=0
    memory.write(p,s,W,H,{},0);p.set([W,H],1036)
    const f=p[1061],axis=i=>[p[1040+3*i],p[1041+3*i],p[1042+3*i]],front=axis(0),right=axis(1),up=axis(2)
    const eye=[0,1,2].map(i=>p[30+i]-p[29]*front[i]),view=mirrorView(p)
    const ray=(x,y)=>front.map((v,i)=>v*f+right[i]*(x-W/2)-up[i]*(y-H/2))
    // Rows above the first one that can show ground never look down.
    let lowest=Infinity
    for(let k=0;k<W;k+=16)for(let y=0;y<H;y+=4)if(ray(k+.5,y+.5)[1]<0)lowest=Math.min(lowest,y)
    if(!view){assert(lowest>=H-4,`${key}: ground at row ${lowest} without a mirrored view`);continue}
    assert(view.top<=lowest+4,`${key}: rows ${lowest} to ${view.top} are not painted`)
    assert(Math.abs(view.eye[1]+eye[1])<1e-9&&view.eye[0]===eye[0]&&view.eye[2]===eye[2])
    const n=mirroredSolids(tree,view,out),list=new Set(out.subarray(0,n))
    listed+=n;all+=leaves.length
    for(let i=0;i<60;i++){
      const y=view.top+random()*(H-view.top),d=ray(random()*W,y)
      if(d[1]>-1e-3*f)continue
      // The ray that the level ground sends on, from the mirrored eye.
      const [ox,oy,oz]=view.eye,dir=[d[0],-d[1],d[2]],from=-oy/dir[1];rays++
      for(const j of leaves){
        const k=4+8*j;if(tree[tree[k+7]+3]===2)continue
        let a=from,b=Infinity
        for(const [lo,hi,o,v] of [[tree[k],tree[k+4],ox,dir[0]],[tree[k+1],tree[k+5],oy,dir[1]],[tree[k+2],tree[k+6],oz,dir[2]]]){
          const t=(lo-o)/v,u=(hi-o)/v;a=Math.max(a,Math.min(t,u));b=Math.min(b,Math.max(t,u))
        }
        if(a<b&&tree[k+5]>=.1){seen++;assert(list.has(j),`${key}: solid ${j} is mirrored but not drawn`)}
      }
    }
    // In dry weather only water mirrors. The other eye draws just the part
    // of the picture where some of it is, with all that this part can show.
    const dry=p.slice();dry[48]=0
    const plane=mirrorPlane(geometry,dry),level=mirrorView(dry,plane),part=mirrorPart(dry,geometry,level)
    assert.equal(mirrorPart(p,geometry,view),view,'A wet street mirrors everywhere')
    if(!level)continue
    const m=part?mirroredSolids(tree,part,out):0,some=new Set(out.subarray(0,m)),box=part?.part||[0,0,0,0]
    if(part){parts++;drawn+=(box[2]-box[0])*(box[3]-box[1])/(W*H);kept+=m;whole+=mirroredSolids(tree,level,new Uint32Array(tree[0]))}
    else none++
    for(let i=0;i<1500;i++){
      const x=random()*W,y=random()*H,d=ray(x,y),t=(plane.offset-eye[1])/d[1]
      if(!(t>0))continue
      const X=eye[0]+t*d[0],Z=eye[2]+t*d[2]
      if(!water.some(q=>within(q,X,Z)&&Math.abs(q[6]-plane.offset)<=.3))continue
      wet++;assert(x>=box[0]&&x<=box[2]&&y>=box[1]&&y<=box[3],`${key}: water at ${x.toFixed()}, ${y.toFixed()} lies outside of ${box.map(Math.round)}`)
      const [ox,oy,oz]=level.eye,dir=[d[0],-d[1],d[2]]
      for(const j of leaves){
        const k=4+8*j;if(tree[tree[k+7]+3]===2||tree[k+5]<plane.offset+.1)continue
        let a=(plane.offset-oy)/dir[1],b=Infinity
        for(const [lo,hi,o,v] of [[tree[k],tree[k+4],ox,dir[0]],[tree[k+1],tree[k+5],oy,dir[1]],[tree[k+2],tree[k+6],oz,dir[2]]]){const t=(lo-o)/v,u=(hi-o)/v;a=Math.max(a,Math.min(t,u));b=Math.min(b,Math.max(t,u))}
        if(a<b)assert(some.has(j)||tree[k+5]<plane.offset+.11,`${key}: solid ${j} shows in the water but is not drawn`)
      }
    }
  }
}
assert(wet>300&&parts>8&&none>3,`${wet} points of water in ${parts} pictures, ${none} without any`)
assert(drawn<.8*parts&&kept<.8*whole,`The part takes ${(100*drawn/parts).toFixed(0)} % of the picture and ${(100*kept/whole).toFixed(0)} % of the solids`)
assert(rays>800&&seen>2000,`${rays} rays met ${seen} solids`)
assert(listed<.75*all,'The list leaves nothing out')
console.log('Mirrored view:',rays,'reflected rays met',seen,'boxes, all listed; the list holds',(100*listed/all).toFixed(0)+' % of the solids.')
console.log('Dry weather:',none,'pictures without water,',parts,'with',(100*drawn/parts).toFixed(0)+' % of the picture and',(100*kept/whole).toFixed(0)+' % of the solids in the other view;',wet,'points of water checked.')
