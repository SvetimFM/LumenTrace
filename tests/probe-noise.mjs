// Noise is counting noise. Expose a flat field at every probe through the
// film stage that the app uses, for the raw file and for the screen: the
// variance of the counts equals their mean at the dose that the readout
// states, and no pixel knows about its neighbour.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {develop,counted} from '../dist/world.js'
import {exposeSensor,blackLevel} from '../dist/negative.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {counts,facts,probeFacts,signalGain,lightShare} from '../dist/probe.js'
import {slideAt} from './probe-fixture.mjs'

const w=240,h=160,n=w*h,rows=[]
const flat=x=>new Float32Array(3*n).fill(x)
const statistics=a=>{
 let mean=0,square=0,side=0
 for(const v of a)mean+=v/a.length
 for(let i=0;i<a.length;i++){square+=(a[i]-mean)**2/a.length;if(i%w)side+=(a[i]-mean)*(a[i-1]-mean)/a.length}
 return {mean,ratio:square/mean,neighbour:side/square}
}
// The film value of one unit of signal, from the packet that the kernels get.
const unit=s=>sceneFrame(s,{aspect:w/h}).params[1311]*.56
for(const [W,material] of [[20e-6,0],[1e-6,5],[1e-7,5],[2.4e-9,0],[3.1e-10,0],[1.3e-14,5],[2.6e-15,0],[6.5e-16,0],[5e-19,0]]){
 const {scene:s}=slideAt(2,W,{w,h,material}),f=probeFacts(W,{material}),one=unit(s)
 assert.equal(lightShare(W),0)
 // The dose of the readout belongs to a white pixel: a signal of one on an
 // electron detector, the top of the display where charge is scattered.
 const peak=facts[f.key].peak??1,white=f.white??f.count
 assert(Math.abs(counts(W)*peak/white-1)<1e-12,'the film does not use the stated dose at '+W)
 for(const signal of [1,.3,.02,.002]){
   const {codes,rgb}=exposeSensor(flat(signal*peak*one),w,h,s,true)
   const q=statistics(Float64Array.from(codes,v=>v-blackLevel))
   rows.push({probe:f.probe,W,expected:+(signal*white).toPrecision(4),mean:+q.mean.toPrecision(4),'variance / mean':+q.ratio.toFixed(3)})
   // Four standard errors of a sample of this size, wider for few counts.
   const tolerance=4*Math.sqrt((2+1/(signal*white))/n)
   assert(Math.abs(q.mean/(signal*white)-1)<4/Math.sqrt(n*signal*white)+1e-6,'mean at '+W)
   assert(Math.abs(q.ratio-1)<tolerance,'variance over mean at '+W+': '+q.ratio)
   assert(Math.abs(q.neighbour)<.025,'neighbours are correlated at '+W)
   for(let i=0;i<n;i+=97)assert(rgb[3*i]===rgb[3*i+1]&&rgb[3*i]===rgb[3*i+2],'colour in counted noise')
 }
 // One link, one grain. A second place has another one.
 const again=slideAt(2,W,{w,h,material}).scene,other=structuredClone(s)
 other.seed=other.specimen.seed=8323
 const film=()=>flat(.3*peak*one),first=exposeSensor(film(),w,h,s,true).codes
 assert.deepEqual(exposeSensor(film(),w,h,again,true).codes,first)
 assert.notDeepEqual(exposeSensor(film(),w,h,other,true).codes,first)
}
console.table(rows)

// The screen draws the same counts as the raw file. Take the slope of its
// tone curve from a film with an endless dose, then compare the spread.
for(const [W,material] of [[4e-6,0],[5e-8,5],[1.3e-14,5],[6.5e-16,0]]){
 const {scene:s}=slideAt(2,W,{w,h,material}),one=unit(s),level=.3*(facts[probeFacts(W).key].peak??1)
 const shown=(film,s)=>{const img=new Uint8ClampedArray(4*n);develop(img,film,w,h,1,s);return Float64Array.from({length:n},(_,i)=>img[4*i])}
 const seen=shown(flat(level*one),s),still={...s,counted:{...counted(s,w/h),counts:1e14}}
 const slope=(shown(flat(level*one*1.1),still)[0]-shown(flat(level*one*.9),still)[0])/(.2*level*counts(W))
 const {mean}=statistics(seen),spread=Math.sqrt(seen.reduce((a,v)=>a+(v-mean)**2,0)/n)
 const wanted=slope*Math.sqrt(level*counts(W))
 console.log('screen at',W,'spread',spread.toFixed(2),'grey levels, counting asks for',wanted.toFixed(2))
 assert(Math.abs(spread/wanted-1)<.12,'the screen does not show counting noise at '+W)
}
// Light keeps the sensor's own noise, and a mixed picture lies between.
{
 const at=W=>{
   const {scene:s}=slideAt(2,W,{w,h,material:0}),q=counted(s,w/h)
   return [q?.share??0,W]
 }
 assert.equal(at(100e-6)[0],0);assert.equal(at(20e-6)[0],1)
 const [share]=at(40e-6);assert(share>.4&&share<.5,'mixed share '+share)
}
// A drawing has no dose. Nothing may add grain to it.
for(const W of [1e-6,1e-8,1e-15])assert.equal(counted(slideAt(2,W,{w,h,view:'model'}).scene,w/h),null)
// The still view and the moving view develop with one and the same film.
{
 const film=file=>{const text=read('dist/'+file+'.wgsl','utf8');return text.slice(text.indexOf('// The film. '),text.indexOf('\n}\n',text.indexOf('fn grade('))+3)}
 assert(film('present').includes('fn countRatio')&&film('present').includes('fn grade('))
 assert.equal(film('motion'),film('present'),'the two display shaders have drifted apart')
}
console.log('Counting noise at '+signalGain+' film units per signal, from the scan to the limit.')
