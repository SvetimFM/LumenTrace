// The globe is measured data, not an illustration. Each check names a
// place whose appearance from orbit is known and renders it through the
// shipping kernels. Remove the survey and most of these fail.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {installSurvey,packSurvey,surveyed,surveyDay,weatherTurn} from '../dist/earth-survey.js'
import {shores} from '../dist/earth-coast.js'
import {tileAt,rim,wide} from '../dist/country.js'
import {mountSurvey,readSurvey,landCover,globe} from './survey-fixture.mjs'

const w=48,h=48
const kernel=process.env.LENS
const names=kernel?[kernel]:['dist/lens.wasm','dist/lens-scalar.wasm']
const clear={weather:0}
const failures=[]
const check=(name,ok,detail)=>{if(!ok)failures.push(name+' '+JSON.stringify(detail))}
function film(lens,site,extra=clear,samples=3,size=[w,h]){
 const {scene,projection}=globe(...site,...size,extra)
 const {geometry,params}=sceneFrame(scene,{aspect:size[0]/size[1],projection})
 assert(params.every(Number.isFinite))
 lens.upload(geometry);lens.set(params)
 return lens.batch(...size,0,size[1],0,samples).slice().map(v=>v/samples)
}
function mean(pixels){
 const sum=[0,0,0]
 pixels.forEach((v,i)=>sum[i%3]+=v)
 return sum.map(v=>v*3/pixels.length)
}
const light=([r,g,b])=>.2126*r+.7152*g+.0722*b

// Without the atlas the previous planet remains, finite and lit.
installSurvey(null)
const lens=names.map(n=>engine(new WebAssembly.Module(readFileSync(n))))
const plain=film(lens[0],[23,12,500000,12])
assert(plain.every(Number.isFinite)&&light(mean(plain))>.02)
await mountSurvey()
assert.equal(surveyed().base[0],2048)
// Withdrawing it restores that planet to the bit, although the kernel
// still holds the words of the last scene.
{
 const real=surveyed().base,measured=film(lens[0],[23,12,500000,12])
 installSurvey(null)
 assert.equal(surveyed(),null)
 assert.deepEqual(film(lens[0],[23,12,500000,12]),plain)
 installSurvey(real)
 assert.deepEqual(film(lens[0],[23,12,500000,12]),measured)
 assert.notDeepEqual(measured,plain)
}

// The satellites end their day where they began it, 24 hours later. The weather there
// must not break off along a meridian.
for(const n of [2048,4096]){
 const words=await readSurvey(n),depth=(x,y)=>words[1+x+y*n]>>>24
 const change=x=>{let sum=0;for(let y=n*.18|0;y<n*.32;y++)sum+=Math.abs(depth((x+1)%n,y)-depth(x,y));return sum/(n*.14)}
 const usual=Array.from({length:n>>3},(_,i)=>change(8*i)).sort((a,b)=>a-b),seam=change(n-1)
 check(n+' cells: the clouds go on across the date line',seam<1.35*usual[usual.length*.9|0],{seam,median:usual[usual.length>>1],most:usual.at(-1)})
}

for(const [i,lab] of lens.entries()){
 const id=names[i]+': '
 const look=(lat,lon,height=500000,hour=12,extra)=>mean(film(lab,[lat,lon,height,hour],extra))
 // Colour, at local noon through a cloudless atmosphere.
 const sahara=look(23,12),amazon=look(-5,-63),greenland=look(72,-40),pacific=look(8,-150),congo=look(-1,22)
 check(id+'the Sahara is bright and warm',light(sahara)>.28&&sahara[0]>sahara[2]*1.15,sahara)
 for(const [name,c] of [['Amazon',amazon],['Congo',congo]])
   check(id+name+' is dark forest',light(c)<.5*light(sahara)&&c[1]>c[0],c)
 check(id+'Greenland is white',light(greenland)>1.15*light(sahara)&&greenland[2]>.85*greenland[0],greenland)
 check(id+'the open Pacific is dark and blue',light(pacific)<.45*light(sahara)&&pacific[2]>1.5*pacific[0],pacific)
 // Two deserts at one latitude used to be two shades of the same band.
 const plains=look(39,-99),taklamakan=look(39,83)
 check(id+'colour follows the ground, not the latitude',light(taklamakan)>1.2*light(plains),{plains,taklamakan})

 // Light at local midnight. Land without people is as dark as the sea.
 const night=(lat,lon)=>light(look(lat,lon,300000,0))
 const cities=[['Tokyo',35.7,139.7],['the Nile delta',30.7,31.1],['New York',40.75,-73.9]].map(([n,...p])=>[n,night(...p)])
 const dark=[['Sahara',23,12],['Amazon',-5,-63],['Pacific',8,-150]].map(([n,...p])=>[n,night(...p)])
 for(const [name,v] of cities)check(id+name+' is lit',v>8*Math.max(...dark.map(d=>d[1])),{v,dark})

 // The Himalaya stands up in a low sun. Kansas does not.
 const rough=(lat,lon)=>{
   const p=film(lab,[lat,lon,260000,7],clear),y=[]
   for(let j=0;j<p.length;j+=3)y.push(light(p.slice(j,j+3)))
   const m=y.reduce((a,b)=>a+b)/y.length
   return Math.sqrt(y.reduce((a,b)=>a+(b-m)**2,0)/y.length)/m
 }
 const himalaya=rough(28.3,85.5),kansas=rough(38.5,-99)
 check(id+'mountains cast relief',himalaya>1.6*kansas,{himalaya,kansas})

 // The reflected sun is a glitter patch with a soft shoulder, not a disc.
 const sun=film(lab,[14,-140,3000000,12.1],clear,4,[96,96]),y=[]
 for(let j=0;j<sun.length;j+=3)y.push(light(sun.slice(j,j+3)))
 y.sort((p,q)=>q-p)
 check(id+'the glint is a glitter patch, not a disc',y[4]<.8&&y[4]>3*y[4600]&&y[200]<.6*y[4],{peak:y[4],shoulder:y[200],median:y[4600]})
}

// Small islands and capes are land with a colour of its own, and lakes are water. The
// line between land and the sea is that of the vector coast (dist/earth-coast.js).
{
 const land=await shores(),{base}=surveyed(),fine=await readSurvey(4096)
 const at=(words,lat,lon)=>{
   const W=words[0],H=W/2
   const u=(lon+180)/360*W-.5,v=(90-lat)/180*H-.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;let land=0,lake=0
   for(const [part,x,y] of [[(1-a)*(1-b),i,j],[a*(1-b),i+1,j],[(1-a)*b,i,j+1],[a*b,i+1,j+1]]){
     const code=words[1+W*H+x+y*W]>>>24
     land+=code>127?0:part;lake+=part*(code&127)/127
   }
   return {land,lake}
 }
 for(const [name,lat,lon,r,least] of [['Malta',35.9,14.4,.15,.9],['Cornwall',50.2,-5.3,.35,.97],['Oahu',21.47,-157.98,.2,.97],['Reunion',-21.12,55.53,.25,.97]]){
   let known=0,drawn=0
   for(let i=-20;i<=20;i++)for(let j=-20;j<=20;j++){
     const la=lat+r*i/20,lo=lon+r*j/20/Math.cos(lat*Math.PI/180);if(!(land(la,lo)>.5))continue
     const q=at(base,la,lo);known++;drawn+=q.land>.05&&q.lake<.5
   }
   check(name+' is land',drawn>least*known,{known,drawn})
 }
 // A lake is water to the coast or to the layer of lakes, and is drawn if either has it.
 // The map of the country has cells of 1.2 km, which tell how much of a disc is water.
 const drawn=(words,la,lo)=>land(la,lo)<.5||at(words,la,lo).lake>.5
 const wet=async(la,lo)=>{
   const {y,x,u,v}=tileAt(0,la,lo),cover=await landCover(0,y,x)
   return !cover||cover[4*(rim+Math.floor(u)+(rim+Math.floor(v))*wide)]>127
 }
 const lakes=[[-1,33,1.6],[47.6,-87.9,1.2],[53.5,108.2,.5],[58.9,13.3,.5],[38.65,42.9,.4],[40.35,45.3,.3],[46.45,6.55,.12],[47.6,9.4,.1],[42.45,77.25,.35],[11.55,-85.4,.5],[60.8,31.5,.9],[37.6,45.5,.6],[-15.8,-69.4,.6],[12,37.3,.4],[36.9,100.2,.4],[26.93,-80.8,.35]]
 for(const [words,id] of [[base,'2k '],[fine,'4k ']]){
   // Lakes Geneva and Constance are narrower than the cells of the base.
   for(const [lat,lon] of lakes)check(id+'the lake at '+[lat,lon]+' is water',drawn(words,lat,lon),at(words,lat,lon))
   let off=0,wrong=0
   for(const [lat,lon,r] of lakes){
     let all=0,miss=0,more=0
     for(let i=-12;i<=12;i++)for(let j=-12;j<=12;j++){
       if(i*i+j*j>144)continue
       const la=lat+r*i/12,lo=lon+r*j/12/Math.cos(lat*Math.PI/180),a=drawn(words,la,lo),b=await wet(la,lo)
       all++;miss+=a!==b;more+=a-b
     }
     off+=Math.abs(more)/all/lakes.length;wrong+=miss/all/lakes.length
   }
   if(process.env.SHOW)console.log(id+'lakes: area off by',off.toFixed(4),'points wrong',wrong.toFixed(4))
   check(id+'lakes have their shores',off<.032&&wrong<.1,{off,wrong})
 }
}

// The two kernels and the real clouds.
{
 const [a,b]=[lens[0],lens.at(-1)].map(l=>film(l,[47.6,-122.3,13500000,17.25],undefined,2,[96,64]))
 const error=a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/a.length
 check('SIMD and scalar agree',error<2e-4,error)
 const later=film(lens[0],[47.6,-122.3,13500000,17.25],{date:'2026-06-16'},2,[96,64])
 const moved=a.reduce((s,v,i)=>s+Math.abs(v-later[i]),0)/a.length
 check('weather moves on another day',moved>.01,moved)
}
assert(weatherTurn(surveyDay,0,.46)===0)
assert(Math.abs(weatherTurn('2026-06-15')-(1-10.3/360))<1e-9)
// A truncated or mislabelled atlas must never reach a kernel.
assert.throws(()=>installSurvey(new Uint32Array(12)),RangeError)
const tiny=water=>packSurvey(4,Uint8ClampedArray.from({length:32},(_,i)=>i),k=>new Uint8ClampedArray(32).fill(k===4?water:16*(k+1)))
assert.deepEqual([0,1,2,9].map(i=>tiny(255)[i]),[4,0x10020100,0x10060504,0xb0403020])
assert.equal(tiny(60)[9],0x30403020,'a trace of white left by the compression is no water')
assert.deepEqual(failures,[])
console.log('Measured colour, night lights, relief, glint, clouds, both kernels and the fallback passed.')
