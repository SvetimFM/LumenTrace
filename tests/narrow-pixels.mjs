import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine} from '../dist/world.js'
import {wide} from '../dist/country.js'
import {mountSurvey,mountCountry,globe,openCountry} from './survey-fixture.mjs'
// The map tells no street from the next and no wave from another. What a narrow pixel
// shows of them is made up, but its mean is what was measured: towns at night and the
// glitter of the sun have the same light in pixels of 250 m and in those of 2.6 km. A
// pin has the towns of the globe, and the sun on the sea is a smooth sheen.
await mountSurvey()
const {abs,log,PI}=Math,show=(...a)=>process.env.SHOW&&console.log(...a),look={weather:0,haze:0,rain:0,forecast:0,aperture:8,focus:1e6}
const lenses=['dist/lens.wasm','dist/lens-scalar.wasm'].map(f=>engine(new WebAssembly.Module(read(f)))),type=read('dist/type.bin')

const film=(lens,{geometry,dynamic,params},w,h,n)=>{params[1852]=-9;lens.upload(geometry,dynamic,type);lens.set(params);return lens.batch(w,h,0,h,0,n).slice().map(v=>v/n)}
const above=(lat,lon,height,hour,w,h,extra={})=>{const {scene,projection}=globe(lat,lon,height,hour,w,h,{...look,lens:35,pitch:PI/2,yaw:0,eye:{lat,lon},manualHeading:true,...extra});return sceneFrame(scene,{projection,aspect:w/h,instant:true})}
const sum=f=>f.reduce((s,v)=>s+v,0)/f.length*3
// even: every cell of the country has this much light, 15 is the middle of a city.
const even=k=>{const part=(...c)=>{const out=new Uint8ClampedArray(4*wide*wide);for(let i=0;i<out.length;i+=4)out.set(c,i);return out},ground=part(90,90,80,255),cover=part(0,17*k,0,255);return {read:async()=>({ground,cover})}}
const streets=[]
for(const [name,lat,lon,hour,limit,k] of [['Florida',26.2,-80.4,0,.05],['Milan',45.3,9.6,0,.065,3],['Lusaka',-15,28,0,.065,3],['Kansas',39,-98,0,.065,3],['villages of Kansas',39,-98,0,.065,1],['the Aegean',36.6,24.9,12,.02]]){
  await mountCountry(lat,lon,k?even(k):{})
  const lens=lenses[streets.length&1],coarse=film(lens,above(lat,lon,60000,hour,24,16),24,16,64),fine=film(lens,above(lat,lon,60000,hour,240,160),240,160,3),off=sum(fine)/sum(coarse)-1
  streets.push(off);show(name,'at',hour,'h: light of narrow pixels against wide ones',off.toFixed(4))
  if(!process.env.SHOW)assert(abs(off)<limit,`${name}: narrow pixels have ${off} more light`)
}
assert(abs(streets.reduce((s,v)=>s+v,0))/streets.length<.025,'streets add light: '+streets)
// A lone cell of light loses nothing between dark neighbours.
{
  const red=f=>f.reduce((s,v,i)=>i%3?s:s+v,0)*3/f.length,seen=async(k,lone)=>{
    const {read}=even(lone?0:k),image=await read();if(lone)for(let j=2;j<wide;j+=5)for(let i=2;i<wide;i+=5)image.cover[4*(i+j*wide)+1]=17*k
    const {words}=await mountCountry(39,-98,{read:async()=>image});let light=0
    for(let j=248;j<264;j++)for(let i=244;i<268;i++)light+=4*((words[8+i+(j+2*512)*512]>>>24&15)/15)**2/384
    return [red(film(lenses[0],above(39,-98,60000,0,24,16),24,16,64)),light]
  }
  const [dark]=await seen(0),[lit,all]=await seen(3),[some,part]=await seen(14,true),kept=(some-dark)/part/((lit-dark)/all)
  show('light of lone cells',kept.toFixed(4),'of',part.toFixed(4))
  if(!process.env.SHOW)assert(part>.01&&abs(kept-1)<.06,'lone cells keep '+kept+' of their light')
}
await mountCountry(26,-80.5)
for(const lens of lenses){
  const w=90,h=60,{s,city}=await openCountry(26,-80.5,{...look,above:60000,hour:0,pitch:PI/2,yaw:0,lens:35})
  const a=film(lens,sceneFrame(s,{city,aspect:w/h,instant:true}),w,h,6),b=film(lens,above(26,-80.5,60000,0,w,h),w,h,6)
  let near=0,all=0;for(let k=0;k<w*h;k++){near+=abs(a[3*k]-b[3*k]);all+=b[3*k]}
  const lit=[a,b].map(f=>{let n=0;for(let k=0;k<w*h;k++)n+=f[3*k]>.1;return n/(w*h)})
  show('towns of a pin against those of the globe',(near/all).toFixed(4),'lit',lit.map(v=>v.toFixed(3)).join(' '))
  if(!process.env.SHOW)assert(near<.06*all&&lit[1]>.2&&lit[1]<.8,`the towns of a pin are ${near/all} off, ${lit} is lit`)
}
await mountCountry(34.1,25.2)
const w=90,h=60,f=film(lenses[0],above(34.1,25.2,120000,12,w,h),w,h,24),steps=[]
for(let y=0;y<h;y++)for(let x=1;x<w;x++){const i=3*(x+w*y)+1;steps.push(abs(log(f[i]/f[i-3])))}
steps.sort((a,b)=>a-b);const [middle,high]=[.5,.98].map(q=>steps[steps.length*q|0]),range=[...f].filter((v,i)=>i%3===1).sort((a,b)=>a-b)
show('sun on the sea from 120 km: steps from pixel to pixel',middle.toFixed(4),high.toFixed(4),'light from',range[w*h*.02|0].toFixed(3),'to',range[w*h*.98|0].toFixed(3))
if(!process.env.SHOW)assert(range[w*h*.98|0]>1.6*range[w*h*.02|0]&&middle<.012&&high<.08,'the glitter of the sun is blotchy: '+high)
console.log('Streets at night and the glitter of the sun have the light that was measured.')
