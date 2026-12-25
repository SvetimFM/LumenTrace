// Compare physical crops and detector footprints on the registered
// science models. Optional RGBA contact sheet with the normal film.
// Particles show more contrast at the size of a pixel than light does. A
// second exposure of the same film measures that sampling error, and two
// films may differ by no more than two exposures of one film do. Rows of
// atoms under two pixels cannot be drawn. The small film shows their mean,
// where a plain average of the large one beats against the pixels. So films
// of atoms pass through one soft filter first. It takes the beats out of the
// large film, and leaves fringes in the small one for all to see.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {engine,develop} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {readSlide} from '../dist/matter.js'
import {specimenScene} from '../dist/specimen.js'
const w=process.argv[2]?240:80,h=w*9/16
const e=engine(new WebAssembly.Module(read('dist/'+(process.env.KERNEL||'lens')+'.wasm')))
const fields=process.env.SWEEP?Array.from({length:33},(_,i)=>180*2**(-i/4)):[180,41,27,18,9,4.2,2.4,1.2,.6,.31,.16,.046,.014,.005,.002,.00062,.00031,.000088,.000042,.000013,.0000071,.000004,.0000026,.0000013,.00000065]
const columns=4,rows=Math.ceil(fields.length/columns)
const pixels=process.argv[2]&&new Uint8ClampedArray(w*h*columns*rows*4)
const failures=[]
// A tent of two pixels to each side. On the large film it is exact. The small
// one has only whole pixels, and seven of them have the same response.
const tents=[[-.0065,.01825,.2565,.4635,.2565,.01825,-.0065],[1,3,5,7,7,5,3,1].map(v=>v/32)]
function soften(a,q){
 const pass=(a,W,H,across)=>{
   const X=across?W/q:W,Y=across?H:H/q,last=(across?W:H)-1,b=new Float32Array(3*X*Y)
   for(let y=0;y<Y;y++)for(let x=0;x<X;x++)for(const [k,v] of tents[q-1].entries()){
     const at=Math.min(last,Math.max(0,(across?x:y)*q+k-3)),p=3*(across?y*W+at:at*W+x)
     for(let c=0;c<3;c++)b[3*(y*X+x)+c]+=v*a[p+c]
   }
   return b
 }
 return pass(pass(a,w*q,h*q,true),w,h*q,false)
}
// A chain, a metal, a mineral and a plastic, or the material that is asked for.
const materials=process.env.MATERIAL||process.argv[2]?[+(process.env.MATERIAL||4)]:[4,5,15,17]
for(const material of materials)for(const [i,nm] of fields.entries()){
 const m=readSlide('https://example.test/?slide=2&seed=8322&material='+material+'&scale=atom')
 m.deep.nm=nm
 const s=specimenScene(m)
 const {params,geometry,dynamic}=sceneFrame(s,{aspect:w/h})
 e.upload(geometry,dynamic);e.set(params)
 // 16 samples leave an error of .01 in a film of atoms, as much as the
 // difference that is looked for. 64 leave .002.
 const n=process.argv[2]?8:params[1375]>0?64:16
 const sum=e.batch(w,h,0,h,0,n).slice()
 const mean=sum.reduce((x,y)=>x+y,0)/sum.length/n
 const contrast=Math.sqrt(sum.reduce((x,y,j)=>x+(y-(sum[j-3]??y))**2,0)/sum.length)/n
 if(process.argv[2]){
   console.log(nm,mean.toPrecision(4),contrast.toPrecision(4))
   const image=new Uint8ClampedArray(w*h*4)
   develop(image,sum,w,h,n,s)
   for(let y=0;y<h;y++)pixels.set(image.subarray(y*w*4,(y+1)*w*4),((Math.floor(i/columns)*h+y)*columns+i%columns)*w*4)
 }else{
   const again=params[1372]&&params[1373]<1?e.batch(w,h,0,h,n,n):sum
   const fine=e.batch(w*2,h*2,0,h*2,0,n/4)
   const large=sum.map((_,k)=>{
     const pixel=Math.floor(k/3),p=(Math.floor(pixel/w)*4*w+pixel%w*2)*3+k%3
     return fine[p]+fine[p+3]+fine[p+6*w]+fine[p+6*w+3]
   })
   const atoms=params[1375]>0,films=atoms?[soften(sum,1),soften(fine,2).map(v=>4*v),soften(again,1)]:[sum,large,again]
   const inside=k=>{const p=Math.floor(k/3),x=p%w,y=Math.floor(p/w);return !atoms||x>2&&y>2&&x<w-3&&y<h-3}
   const far=a=>{let s=0,c=0;a.forEach((v,k)=>{if(inside(k)){s+=Math.abs(v-films[0][k]);c++}});return s/c/n}
   const abs=far(films[1]),noise=far(films[2]),bias=Math.abs(large.reduce((x,v,k)=>x+v-sum[k],0)/sum.length/n)/mean
   console.log(material,nm,mean.toPrecision(3),abs.toPrecision(3),bias.toPrecision(3),contrast.toPrecision(3),noise.toPrecision(3))
   if(!(mean>.001&&contrast>.0004&&abs<Math.max(.015,1.1*noise)&&bias<.04))failures.push([material,nm])
 }
}
if(process.argv[2])write(process.argv[2],pixels)
assert.deepEqual(failures,[])
