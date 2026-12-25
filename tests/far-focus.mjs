// A peak five kilometres away is not at infinity for a long lens. Its
// distance goes through stacks, films, tools and links as it is, and 1000 m
// stands for infinity as it always has.
import assert from 'node:assert/strict'
import {generate,glass,pack} from '../dist/world.js'
import {dioptres,metres,infinity,farthest} from '../dist/zoom.js'
import {blur,confusion} from '../dist/autofocus.js'
import {focusAt,sequence} from '../dist/bracket.js'
import {cameraPatch,describeCamera,pathFor} from '../dist/agent-camera.js'
import {linkTo,restoreLink} from '../dist/share.js'

const near=(a,b,tol,note='')=>assert(Math.abs(a-b)<=tol*Math.abs(b),`${note} ${a} != ${b}`)
const peak=5536,tele=Object.assign(generate(0),{lens:2400,stop:8,focus:peak})
assert(blur(tele,peak,infinity)>4*confusion(tele),'the test needs a lens for which the peak is not at infinity')
for(const s of [{optic:0},{optic:3,lens:glass[3][1]}])for(const d of [.2,8,998,1001,peak,9e4])near(metres(s,dioptres(s,d)),d,1e-12,'there and back')
assert.equal(metres({},0),infinity);assert.equal(metres({},.5/farthest),infinity)
assert.equal(dioptres({optic:0},999.5),0);assert.equal(dioptres({optic:3},999.5),1/999.5)

// A stack that ends behind a kilometre has equal steps, and one that ends at
// infinity still does.
const plan={count:5,n:1,side:48,near:800,far:8000,duration:1,mode:'stack',ease:false}
for(const far of [8000,999]){
 const power=sequence(tele,{...plan,far}).map(f=>dioptres({},f.focus))
 near(power[0],1/800,1e-12);assert.equal(power[4],far===999?0:1/8000)
 for(let k=0;k<4;k++)near(power[k]-power[k+1],(power[0]-power[4])/4,1e-9,'step '+k)
}
assert.throws(()=>sequence(tele,{...plan,far:2*farthest}),RangeError)
assert.equal(focusAt(2,999,.5),4);near(focusAt(peak,1000,.5),2*peak,1e-12)

// A focus pull from the grass to the peak passes every distance once. What is
// farther than 100 km is infinity, which no lens here can tell apart.
const pull=(from,to,n=41)=>{
 const sample=pathFor({...tele,focus:from},false,{duration:2,easing:'linear',keyframes:[{at:2,focus:to}]},n)
 return Array.from({length:n},(_,i)=>sample(i).focus)
}
for(const [from,to] of [[2,peak],[peak,2],[1000,peak],[300,1e5]]){
 const way=pull(from,to),power=way.map(d=>dioptres({},d)),step=(power[40]-power[0])/40
 assert.equal(way[40],to);near(power[0],dioptres({},from),1e-12+1e-30)
 const slack=Math.min(...power)?1e-9:1/farthest
 for(let k=0;k<40;k++)assert(Math.abs(power[k+1]-power[k]-step)<=slack,'the pull from '+from+' to '+to+' m jumps')
}
// Films within a kilometre keep the frames that they always had.
pull(3,1000).forEach((d,i)=>near(d,1/((1-i/40)/3+i/40/1000),1e-15))

// A tool that looks at the peak focuses on it, and a link opens on it.
const looking=cameraPatch(tele,{lookAt:[0,900,peak]})
near(looking.focus,Math.hypot(...[0,900,peak].map((v,i)=>v-describeCamera(tele).position[i])),1e-6,'lookAt')
for(const focus of [peak,infinity,2.278]){
 const s={...tele,focus},open=restoreLink(generate(0),new URL(linkTo(s,'https://example.org/')).hash)
 assert.equal(open.focus,focus);assert.equal(pack(open)[35],pack(s)[35])
 assert.equal(pack(s)[35],focus===infinity?1e7:Math.fround(focus))
}
console.log('Distances of up to '+farthest/1000+' km go through stacks, films, tools and links')
