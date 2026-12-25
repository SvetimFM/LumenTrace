import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine} from '../dist/world.js'
import {mountSurvey,mountCountry,globe,openCountry} from './survey-fixture.mjs'
// A moving picture has one look at each point. From the air it holds no chance: what a
// still finds with many rays, the light of the sky on the land and what the waves of
// the sea mirror, is a formula there. It is the picture that the still ends with.
await mountSurvey()
const {abs,log,sqrt,PI}=Math,show=(...a)=>process.env.SHOW&&console.log(...a),down=PI/2
const lenses=['dist/lens.wasm','dist/lens-scalar.wasm'].map(f=>engine(new WebAssembly.Module(read(f)))),type=read('dist/type.bin')
const w=48,h=32,look={weather:.05,rain:0,lens:35,aperture:8,focus:1e6}
const above=(lat,lon,height,hour,extra={})=>{const {scene,projection}=globe(lat,lon,height,hour,w,h,{...look,yaw:0,eye:{lat,lon},manualHeading:true,...extra});return sceneFrame(scene,{projection,aspect:w/h,instant:true})}
const pinned=async(lat,lon,extra)=>{const {s,city}=await openCountry(lat,lon,{...look,yaw:0,...extra});return sceneFrame(s,{city,aspect:w/h,instant:true})}
const upload=(lens,{geometry,dynamic,params})=>{lens.upload(geometry,dynamic,type);lens.set(params)}
const moving=(lens,sample=0)=>{lens.render(w,h,0,h,sample,0);return lens.pixels.slice(0,3*w*h)}
const still=(lens,n)=>lens.batch(w,h,0,h,0,n).slice().map(v=>v/n)
const mean=f=>[0,1,2].map(c=>{let s=0;for(let i=c;i<f.length;i+=3)s+=f[i];return 3*s/f.length})
const only=process.env.ONLY?.split(','),n=+process.env.N||24
const views=[
 ['the Earth',0,1,()=>above(20,10,1.35e7,12,{pitch:down})],
 ['the Sahara',1,0,()=>above(23,10,4e5,12,{pitch:down})],
 ['Beauce',1,0,()=>above(48.1,1.8,1e5,9,{pitch:down})],
 ['the Amazon',1,0,()=>above(-4,-62,1e5,15,{pitch:1})],
 ['the Alps in the evening',1,0,()=>above(46.4,9.5,4e4,19,{pitch:.5,yaw:2})],
 ['Florida at night',1,0,()=>above(26.2,-80.4,6e4,0,{pitch:down})],
 ['the Aegean',1,1,()=>above(36.6,24.9,1.2e5,12,{pitch:down})],
 ['the Aegean, aslant',1,1,()=>above(36.6,24.9,6e4,15,{pitch:.5,yaw:4})],
 ['the Atlantic',0,1,()=>above(35,-40,2e4,10,{pitch:.3,yaw:1})],
 ['the Atlantic in the evening',0,1,()=>above(35,-40,8e3,19,{pitch:.15,yaw:5})],
 ['the Pacific at night',0,1,()=>above(10,-150,3e4,1,{pitch:.8})],
 // Thick clouds hang over both, and the eye is below them.
 ['Ukraine under clouds',0,0,()=>above(49.88,29.62,2500,17,{pitch:1})],
 ['the Pacific under clouds',0,1,()=>above(40.03,174.46,2500,17,{pitch:.5})],
 ['Beauce from a pin at 27 km',1,0,()=>pinned(48.1,1.8,{above:27000,pitch:1,hour:11})],
 ['Beauce from a pin at 22 km',1,0,()=>pinned(48.1,1.8,{above:22000,pitch:.6,hour:11})],
 ['Beauce from a pin at 15 km',1,0,()=>pinned(48.1,1.8,{above:15000,pitch:.45,hour:11})],
 ['Beauce from a pin at 5 km',1,0,()=>pinned(48.1,1.8,{above:5000,pitch:.7,hour:11})],
 ['the sea at a pin, 27 km',1,1,()=>pinned(36.6,24.9,{above:27000,pitch:1,hour:11})],
 ['the sea at a pin, 5 km',1,1,()=>pinned(36.6,24.9,{above:5000,pitch:.5,hour:11,yaw:3})],
 ['the sea at a pin, 1 km',1,1,()=>pinned(36.6,24.9,{above:1000,pitch:.3,hour:16,yaw:4})],
]
// The light of the moving picture and that of the still differ by so much, where the
// pixels of the whole Earth are as wide as its clouds.
const limit=name=>({'the Earth':.03,'the Pacific under clouds':.04,'the Atlantic in the evening':.015,'Ukraine under clouds':.015})[name]||(name.startsWith('Beauce')?.006:.01)
for(const [k,[name,country,sea,frame]] of views.entries()){
 if(only&&!only.some(o=>name.includes(o)))continue
 if(country){const [lat,lon]={'the Sahara':[23,10],'the Amazon':[-4,-62],'the Alps in the evening':[46.4,9.5],'Florida at night':[26.2,-80.4]}[name]||(sea?[36.6,24.9]:[48.1,1.8]);await mountCountry(lat,lon)}
 const lens=lenses[k&1],packet=await frame()
 upload(lens,packet)
 const one=moving(lens),two=moving(lens,77),end=still(lens,n)
 let chance=0,apart=0,light=0
 for(let i=0;i<one.length;i++){chance+=abs(one[i]-two[i]);apart+=(one[i]-end[i])**2;light+=end[i]}
 light/=one.length
 const a=mean(one),b=mean(end),off=a.map((v,i)=>log(v/b[i]))
 show(name.padEnd(28),'chance',(chance/one.length/light).toFixed(5),'| moving',a.map(v=>v.toFixed(4)).join(' '),'still',b.map(v=>v.toFixed(4)).join(' '),'off',off.map(v=>v.toFixed(3)).join(' '),'| a pixel is',(sqrt(apart/one.length)/light).toFixed(3),'off')
 if(process.env.SHOW)continue
 assert(chance/one.length/light<1e-6,name+': two moving pictures differ by '+chance/one.length/light)
 off.forEach((v,i)=>assert(abs(v)<limit(name),`${name}: the moving picture has ${v} more light than the still in channel ${i}`))
}
// Only what stands beside the water is left to chance: mountains hide the sky that the
// sea in front of them mirrors, and the sun. One ray looks for them and takes from the
// formula what they hide. Many such pictures give the still again.
if(!only)for(const [name,z,hour,yaw,height,pitch,lens] of [['mountains in the sea',-4000,12,0,600,.2,lenses[0]],['mountains before a low sun',-9000,19.6,-1.1,900,.15,lenses[1]]]){
 await mountCountry(40.634,14.602)
 const packet=await pinned(40.634,14.602,{above:height,pitch,hour,yaw,lens:50,target:[0,0,z]}),count=96
 upload(lens,packet)
 const sum=new Float64Array(3*w*h),square=new Float64Array(3*w*h)
 for(let k=0;k<count;k++){const one=moving(lens,k);for(let i=0;i<sum.length;i++){sum[i]+=one[i]/count;square[i]+=one[i]**2/count}}
 const end=still(lens,count),kinds=[[],[]]
 for(let i=0;i<w*h;i++)kinds[+(square[3*i+1]-sum[3*i+1]**2>1e-6*sum[3*i+1]**2)].push(i)
 assert(kinds[1].length>=60&&kinds[1].length<w*h/2,`${name}: ${kinds[1].length} points left to chance`)
 for(const [k,points] of kinds.entries()){
  const [a,b]=[sum,end].map(f=>[0,1,2].map(c=>points.reduce((s,i)=>s+f[3*i+c],0)/points.length)),off=a.map((v,i)=>log(v/b[i]))
  show(name.padEnd(28),['open ','mirrored'][k],points.length,'points, moving',a.map(v=>v.toFixed(4)).join(' '),'still',b.map(v=>v.toFixed(4)).join(' '),'off',off.map(v=>v.toFixed(3)).join(' '))
  if(!process.env.SHOW)off.forEach(v=>assert(abs(v)<[.01,.03][k],`${name}: ${['open points','points that mirror them'][k]} have ${v} more light than the still`))
 }
}
console.log('A moving picture from the air is the one that the still ends with.')
