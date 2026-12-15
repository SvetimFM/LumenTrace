import assert from 'node:assert/strict'
import {generate} from '../dist/world.js'
import {subjectBase,buildSubject} from '../dist/subjects.js'
import {bladeRows,plants,stepGarden} from '../dist/garden.js'

// Prove separation of complete triangle strips, including their interiors.
// A strip belongs to the convex hull of two cross sections. Every vertex
// must lie in its section's bounding disk. The segment swept by the disk
// contains that hull and must clear the sphere enclosing the tilted petals.
let minGap=Infinity,total=0
for(const seed of [7707,851,202621,14032]){
  const s=generate(7,seed),base=subjectBase(s),b=plants(s,base)
  const {points:p}=b
  function check(g){
    const v=g.dynamic
    assert(v.every(Number.isFinite))
    for(const [i,f] of base.flowers.entries()){
      for(let j=f.start;j<f.tube;j+=8){
        const a=18*i
        assert(Math.hypot(v[j]-p[a],v[j+1]-p[a+1],v[j+2]-p[a+2])<=f.extent+.000001)
      }
    }
    for(const blade of base.grass){
      let last
      for(let row=0;row<=bladeRows;row++){
        const j=blade.start+row*24
        const [x,y,z]=[0,1,2].map(k=>(v[j+k]+v[j+k+16])*.5)
        for(const k of [j,j+8,j+16])assert(Math.hypot(v[k]-x,v[k+1]-y,v[k+2]-z)<blade.width+.000001)
        if(row){
          const dx=x-last[0],dy=y-last[1],dz=z-last[2]
          for(const [i,f] of base.flowers.entries()){
            const a=18*i,u=x-p[a],w=y-p[a+1],q=z-p[a+2]
            const t=Math.max(0,Math.min(1,(dx*u+dy*w+dz*q)/(dx*dx+dy*dy+dz*dz+1e-20)))
            const gap=Math.hypot(u-dx*t,w-dy*t,q-dz*t)-blade.width-f.extent
            assert(gap>.00299,'grass intersects a corolla')
            minGap=Math.min(minGap,gap)
            total++
          }
        }
        last=[x,y,z]
      }
    }
    const m=g.static
    for(const i of [4,5,6,8,9,10])assert(Math.abs(m[i])<4,'garden bounds escape the bed')
    let count=0
    for(let j=m[1];j<m.length;j+=16){
      if(m[j+15]!==-2)continue
      count++
      for(let i=8;i<=10;i++)for(let k=0;k<3;k++){
        const x=v[m[j+i]*8+k]
        assert(x>=m[j+k]&&x<=m[j+k+4])
      }
    }
    assert.equal(count,4*bladeRows*base.grass.length)
  }
  check(base)
  s.wind=2.5
  b.gust=1
  const hand={i:3,goal:[-.06,-.16,.36]}
  for(let i=0;i<40;i++){
    stepGarden(s,base,1/30,i<20?hand:null)
    if(i%5===0)check(buildSubject(s))
  }
}
console.log(total,'blade segment / bloom pairs, minimum clearance',minGap*1000,'mm')
