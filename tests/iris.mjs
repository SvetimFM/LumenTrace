// The blur of a moving view: the points of the iris that it asks, and when it
// is needed at all. The iris is the one that a still exposure samples.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity} from '../dist/streets.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {History} from '../dist/temporal.js'
import {defocused,irisTaps} from '../dist/iris.js'
// blade() in rays.wgsl: how far the opening reaches in a direction.
const turn=2*Math.PI,rim=(blades,a)=>blades<3?1:Math.cos(Math.PI/blades)/Math.cos(((a/turn*blades-Math.floor(a/turn*blades))-.5)*turn/blades)
for(const blades of [0,5,6,9]){
  const taps=irisTaps(blades),n=taps.length/4;assert.equal(n,64)
  let x=0,y=0,rows=[0,0,0,0]
  for(let i=0;i<n;i++){
    const [px,py,front,back]=taps.subarray(4*i,4*i+4),a=(Math.atan2(-py,px)+turn)%turn,r=Math.hypot(px,py);x+=px;y+=py
    // A point is open once the iris is as wide as its need says.
    assert(Math.abs(front-r/rim(blades,a))<1e-5,`${blades} blades: ${front}`)
    assert(Math.abs(back-r/rim(blades,(a+Math.PI)%turn))<1e-5,`${blades} blades behind: ${back}`)
    rows[Math.min(3,Math.floor(4*r*r))]++
  }
  assert(Math.hypot(x,y)/n<.02,'The points lean to one side');assert.deepEqual(rows,[16,16,16,16],'The points crowd')
}
// Does anything in the picture blur over more than 2.4 pixels? Ask every
// solid, the ground and the horizon, and compare.
const W=960,H=640;let state=99,yes=0,no=0,spare=0;const random=()=>(state=Math.imul(state,1664525)+1013904223>>>0)/2**32
attach('tokyo',JSON.parse(read('dist/locations/tokyo.json')))
const home=street('tokyo','Shibuya','2026-06-14',20.5),city=buildCity(home)
const {geometry,params}=sceneFrame(home,{city,aspect:W/H,quick:true}),tree=geometry.source||geometry
for(let i=0;i<400;i++){
  const lens=[14,20,28,50,85][i%5],stop=1.4*2**(random()*4.6),focus=1.5*2**(random()*6)
  const s={...home,yaw:random()*6.283,pitch:-.4+random()*.6,lens,stop,focus},p=params.slice(),memory=new History()
  p.set([172,115],1020);p[27]=s.yaw;p[28]=s.pitch;p[33]=lens;p[34]=stop;p[35]=focus;p[29]=0;p[1084]=0
  memory.write(p,s,W,H,{},0);p.set([W,H],1036);p[1106]=1
  const f=p[1061],[front,right,up]=[0,1,2].map(k=>[p[1040+3*k],p[1041+3*k],p[1042+3*k]]),eye=[p[30],p[31],p[32]]
  // Diameter over which the iris spreads a point at depth z, in pixels.
  const disc=z=>.0005*Math.min(lens,950*focus)*f/stop*Math.abs(1/z-1/focus)
  let widest=disc(1e9)
  for(let k=0;k<900;k++){
    const x=(k%30+.5)/30*W-W/2,y=(Math.floor(k/30)+.5)/30*H-H/2,d=front.map((v,j)=>v+(right[j]*x-up[j]*y)/f)
    let t=d[1]<0?-eye[1]/d[1]:1e9
    for(let j=0;j<tree[0];){
      const n=4+8*j;let a=.02,b=Math.min(t,focus)
      for(let c=0;c<3;c++){const u=(tree[n+c]-eye[c])/d[c],v=(tree[n+4+c]-eye[c])/d[c];a=Math.max(a,Math.min(u,v));b=Math.min(b,Math.max(u,v))}
      if(a>b){j=tree[n+3];continue}
      const q=tree[n+7]
      if(q&&(tree[q+3]===1||tree[q+3]===7&&!tree[q+14])){
        // Walls and boxes stand at any angle.
        const cs=tree[q+7],sn=tree[q+8],o=eye.map((v,c)=>v-tree[q+c]),to=v=>[v[0]*cs-v[2]*sn,v[1],v[0]*sn+v[2]*cs],lo=to(o),ld=to(d);let a=.02,b=Math.min(t,focus)
        for(let c=0;c<3;c++){const u=(-tree[q+4+c]-lo[c])/ld[c],v=(tree[q+4+c]-lo[c])/ld[c];a=Math.max(a,Math.min(u,v));b=Math.min(b,Math.max(u,v))}
        if(a<b)t=Math.min(t,a)
      }else if(q)t=Math.min(t,Math.max(a,.02))
      j++
    }
    widest=Math.max(widest,disc(t))
  }
  const needed=widest>2.4,given=defocused(p,geometry,null)
  if(needed)assert(given,`f/${stop.toFixed(1)} ${lens} mm at ${focus.toFixed(1)} m spreads ${widest.toFixed(1)} pixels`)
  given?yes++:no++;spare+=given&&!needed
}
assert(yes>60&&no>40,`${yes} views take the iris, ${no} do not`)
assert(spare<.35*yes,`${spare} of ${yes} views blur nothing with it`)
console.log('Iris:',yes,'views take it,',no,'do not, none is missed and',spare,'would not have needed it.')
