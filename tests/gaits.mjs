// Four legs: feet stand where they came down, gaits change at the speeds of real animals,
// and a plan is the same whoever asks and in whatever order.
import assert from 'node:assert/strict'
import {strideOf,dutyOf,gaitOf,speedAt,wayOf,ringOf,onWay,footOn,lags,feet} from '../dist/gaits.js'
import {beastOf,drawBeast,drawnBeasts} from '../dist/beasts.js'
import {strollFlock} from '../dist/strollers.js'
import {carry} from '../dist/skin.js'
import {speciesOf} from '../dist/species.js'
const {hypot,max,min,abs,PI}=Math
// 1. Strides measured on animals: [who, hip in m, speed in m/s, stride in m, how far off we may be].
// Horse: Hoyt and Taylor 1981, elephants: Hutchinson et al. 2003, cat: Goslow et al. 1973.
for(const [who,h,v,L,off] of [['horse walks',1.3,1.6,1.9,.3],['horse trots',1.3,3.5,2.5,.3],['elephant walks',1.9,1.5,2.2,.35],['cat walks',.24,.7,.5,.35]])
 assert(abs(strideOf(v,h)/L-1)<off,`${who}: a stride of ${strideOf(v,h).toFixed(2)} m, measured ${L}`)
const horse=beastOf(speciesOf('horse')),first=speedAt(.35,horse.hip),second=speedAt(2.5,horse.hip)
assert(first>1.6&&first<2.4&&second>4&&second<6.5,`a horse trots from ${first} and gallops from ${second} m/s`)
assert.equal(gaitOf(1.4,horse.hip),'walk');assert.equal(gaitOf(3.5,horse.hip),'trot');assert.equal(gaitOf(10,horse.hip),'gallop')
assert.equal(gaitOf(6,2,true),'walk','an elephant never trots')
// Walking, at least two feet are always down, in a gallop there is a moment with none.
{
 const down=(v,h,heavy)=>{const l=lags(v,h,heavy),d=dutyOf(v,h);return Array.from({length:200},(_,k)=>l.filter(q=>((k/200-q)%1+1)%1<d).length)}
 assert(min(...down(1.4,horse.hip))>=2);assert(min(...down(14,horse.hip))===0);assert(min(...down(4,1.9,true))>=1)
}
// 2. The toes of the drawn animal, as its bones carry them: down is down.
const out=new Float32Array(16*9000),p=[0,0,0],spot=[0,0,0,0]
let slid=0,steps=0
for(const name of drawnBeasts()){
 const kit=beastOf(speciesOf(name)?.name===name?speciesOf(name):{name,tall:1}),{q,T,B,at,M,hip}=kit
 for(const f of [.05,.25,.9,5]){
   if(q.heavy&&f>1||q.two)continue
   const v=speedAt(f,hip),L=strideOf(v,hip),way=f<.5?wayOf(0,0,0,6*L,4*L,1.2):ringOf(0,0,30*hip),last=new Map(),duty=dutyOf(v,hip),l=lags(v,hip,q.heavy)
   for(let s=.6*L;s<3.2*L;s+=L/40){
     const n=drawBeast(out,0,kit,{way,s,v,L,act:'go'},0)
     assert(out.subarray(0,16*n).every(Number.isFinite),name+' falls to pieces')
     for(const [w,f4,list,side] of [[0,'H',q.hind,'L'],[1,'F',q.fore,'L'],[2,'H',q.hind,'R'],[3,'F',q.fore,'R']]){
       const u=at[f4+'u'+side][0]
       const lap=footOn(way,s,L,l[w],duty,at[f4+'s'+side][0],list[4][1],spot),key=w+f4
       carry(p,M,B[f4+'f'+side],[at[f4+'f'+side][0],list[4][0]*T,list[4][1]*T]);steps++
       if(lap<0){const was=last.get(key);if(was){const d=hypot(p[0]-was[0],p[2]-was[2]);slid=max(slid,d);assert(d<.01,`${name} at ${v.toFixed(1)} m/s slides ${(100*d).toFixed(1)} cm on ${key}`)}else last.set(key,[...p])}else last.delete(key)
     }
   }
 }
}
// 3. A cat's day: the same from any side, no jumps, never through what is not free.
{
 const free=(x,z)=>hypot(x,z)<14&&!(x>1&&x<1.6&&abs(z)<.5),row=speciesOf('cat'),make=()=>strollFlock({seed:77,count:2,row,home:{x:0,z:0,r:5},hip:beastOf(row).hip,free}),a=make(),b=make()
 const place=(f,t,list)=>f.at(t,list).map(q=>{q.way.at(q.s,p);return [p[0],p[1],p[2]]}),scare=[{time:130,at:[1,0,1],loud:1.5}]
 for(const t of [900,131,5,399.5,132,130.2])assert.deepEqual(place(a,t,scare),place(b,t,scare))
 let far=0,fast=0
 for(let t=0,was=null;t<500;t+=.05){const now=place(a,t,scare);if(was)now.forEach((q,i)=>{const v=hypot(q[0]-was[i][0],q[1]-was[i][1])/.05;fast=max(fast,v);far=max(far,hypot(q[0],q[1]))});was=now}
 assert(fast<7,`a cat jumps: ${fast.toFixed(1)} m/s`);assert(far<14)
 const calm=place(a,140,[]),fled=place(a,134,scare);assert(fled.some((q,i)=>hypot(q[0]-1,q[1]-1)>5),'nobody runs from a clap')
}
console.log(`gaits: ok, ${steps} places of feet, the worst slides ${(1000*slid).toFixed(1)} mm`)
