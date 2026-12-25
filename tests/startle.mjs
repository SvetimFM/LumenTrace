// A crash in a street: whoever is near turns the head to it, whoever is far does not, and
// a little later everybody goes on as before.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street} from '../dist/streets.js'
import {actors} from '../dist/actors.js'
import {bang,unheard,startled,start,heardAt} from '../dist/startle.js'
import {newPose} from '../dist/people.js'

unheard(-Infinity)
bang(0,0,3,10,50)
const crowd=[...Array(400).keys()].map(i=>i/400),much=(d,t)=>crowd.reduce((n,k)=>n+startled(k,0,3-d,t).much,0)/400
assert.equal(much(2,9.9),0,'nobody turns before it happens')
assert.equal(much(2,10.1),0,'nor faster than people can')
assert(much(2,11)>.9,'whoever stands beside it looks: '+much(2,11))
const share=much(.8*heardAt(50),11);assert(share>.1&&share<.75,'of those far away only some do: '+share)
assert.equal(much(30,11),0,'and nobody a street away')
assert.equal(much(2,17),0,'then they go on')
// Sound goes 343 m in a second: at 20 m the same person turns 15 m of its way later than at 5 m,
// and nobody anywhere before it has come and a head can move.
unheard(-Infinity);bang(0,0,3,10,200)
const turns=(k,d)=>{let a=10,b=10.7;if(!startled(k,0,3-d,b).much)return null;while(b-a>1e-6){const m=(a+b)/2;if(startled(k,0,3-d,m).much>0)b=m;else a=m}return b-10}
const both=crowd.map(k=>[turns(k,5),turns(k,20)]).filter(([a,b])=>a&&b);assert(both.length>40,'enough of them turn at both places: '+both.length)
for(const [a,b] of both){
 assert(Math.abs(b-a-15/343)<.002,'at 20 m a head turns '+(1000*(b-a)).toFixed(0)+' ms later than at 5 m, sound needs 44')
 assert(a>5/343+.15&&a<5/343+.5&&b>20/343+.15&&b<20/343+.5,'heads turn a fifth to half a second after they hear it: '+[a,b])
}
// To the right of somebody who looks along z: the head turns there, and looks down at it.
const p=newPose();unheard(-Infinity);bang(3,0,.5,10,50);const who=crowd.find(k=>startled(k,0,0,11).much>.98)
start(p,1,who,0,0,1,0,0,11);assert(p.headYaw>.6&&p.headLean>.1,'the head turns to it and down: '+[p.headYaw,p.headLean])
unheard(9);assert.equal(startled(who,0,0,11).much,0,'what is played again is not heard twice')

// The same with the people as they are drawn: whoever is near by looks up, the others walk on.
attach('seattle',JSON.parse(read('dist/locations/seattle.json')))
const s=street('seattle','Seattle');s.time=20;s.rain=0
const draw=a=>{const p=actors(s,1440,false).build([{...a}]);return Float32Array.from(p.slice(p[1]))}
const [x,,z]=s.target,near={x:x+2,z:z+2,angle:.4,seed:who,speed:1.3,car:false},far={...near,x:x+60}
const calm=[draw(near),draw(far)];assert(calm[0].length>160,'somebody is drawn')
unheard(-Infinity);bang(near.x+1.5,0,near.z+1.5,19,80,true)
assert.notDeepEqual(draw(near),calm[0],'who is near is drawn looking')
assert.deepEqual(draw(far),calm[1],'who is far is drawn as before')
// Whoever stands at a stop or sits on a bench does not walk, and looks as well.
const idle=act=>({...near,speed:0,vx:0,vz:0,act:act==='sit'?'lap':'folded',person:true,c:Math.cos(near.angle),d:Math.sin(near.angle),ground:()=>s.target[1]-1.6,climate:'mild',role:'',
 spot:{act:act==='sit'?'sit':'stand',kind:'bench',x:near.x,z:near.z,yaw:near.angle,y:s.target[1]-1.15,floor:s.target[1]-1.6,room:false}})
for(const act of ['stand','sit']){
 unheard(-Infinity);const before=draw(idle(act));assert(before.length>160,'somebody is there: '+act)
 bang(near.x+1.5,0,near.z+1.5,19,80,true);assert.notDeepEqual(draw(idle(act)),before,'and looks up: '+act)
}
unheard(-Infinity)
console.log('startle: people look at a crash')
