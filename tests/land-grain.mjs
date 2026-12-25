import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {installSurvey,packSurvey} from '../dist/earth-survey.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine} from '../dist/world.js'
import {globe} from './survey-fixture.mjs'
// Real land is as varied at ten metres as at a kilometre. Between cells of 10 to
// 160 m the logarithm of its brightness differs by .06 to .15 within blocks of two
// by two, .11 on average (Sentinel-2 around nine places). The globe has to do the
// same on ground whose cells of 10 km are all alike, and it must not get brighter
// by that. Measured is the reflectance: what the air adds shows over black ground.
const {log,sqrt,abs,PI}=Math,lens=engine(new WebAssembly.Module(read('dist/lens.wasm'))),type=read('dist/type.bin')
const fill=v=>new Uint8ClampedArray(4*2048*1024).fill(v),albedo=.09,n=4,height=64000
const [soil,black]=[albedo,0].map(v=>packSurvey(2048,fill(Math.round(255*sqrt(v))),k=>fill(k===2||k===3?128:0)))
// All from the same height, so that they are seen through the same air.
function film(lat,lon,width){
 const {scene,projection}=globe(lat,lon,height,12,n,n,{weather:0,rain:0,haze:0,eye:{lat,lon},manualHeading:true,yaw:0,pitch:PI/2,lens:24*height/(n*width)})
 const {geometry,dynamic,params}=sceneFrame(scene,{projection,aspect:1,instant:true})
 lens.upload(geometry,dynamic,type);lens.set(params)
 return Float32Array.from(lens.batch(n,n,0,n,0,1))
}
// Many places in the Sahara: the widest patterns are larger than one picture.
const sites=[],many=300;for(let i=0;i<many;i++)sites.push([18+10*((i*.618034)%1),-8+32*((i+.5)/many)])
const veils=sites.map(([lat,lon])=>{installSurvey(black);return film(lat,lon,8000)})
installSurvey(soil)
let flat=null
for(const width of [8000,1280,640,320,160,80,40,20,10,5,2,1]){
 let blocks=0,sum=0,mean=0
 for(const [i,[lat,lon]] of sites.entries()){
   const veil=veils[i],q=film(lat,lon,width)
   const at=(x,y)=>q[3*(x+n*y)+1]-veil[3*(x+n*y)+1]
   for(let y=0;y<n;y+=2)for(let x=0;x<n;x+=2){
     const l=[at(x,y),at(x+1,y),at(x,y+1),at(x+1,y+1)].map(log),m=l.reduce((a,b)=>a+b)/4
     sum+=l.reduce((a,b)=>a+(b-m)**2,0)/4;blocks++
   }
   for(let y=0;y<n;y++)for(let x=0;x<n;x++)mean+=at(x,y)
 }
 const spread=sqrt(sum/blocks);mean/=sites.length*n*n;flat??=mean
 process.env.SHOW&&console.log(String(width).padStart(5)+' m','spread',spread.toFixed(3),'brightness',(mean/flat).toFixed(3))
 if(!process.env.SHOW&&width<=640)assert(spread>.06&&spread<.17,`cells of ${width} m differ by ${spread}`)
 if(!process.env.SHOW)assert(abs(mean/flat-1)<.05,`cells of ${width} m are ${mean/flat} as bright as from far away`)
}
console.log('land is as varied at every width as satellites see it')
