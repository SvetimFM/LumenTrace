// The warmth of surfaces against what we did not write: the exact integral, a body that is
// cut into slices, the fourth power of the temperature, and the ground of four deserts.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {airAt,degrees,eyesAt,film,heatOf,heatSpan,packEyes,response,scaledErfc,skyLoss,stefan,sunpower,surfaceRise} from '../dist/heat.js'
import {beyondRed,filmWay,heatColour,iron,palettes,readEyes,writeEyes} from '../dist/eyes-film.js'
import {sunlight} from '../dist/mapdata.js'
import {eyesWords,lampOffset,packetSize} from '../dist/practical.js'
import {points} from '../dist/sampling.js'
const near=(a,b,far,what)=>assert(Math.abs(a-b)<=far,`${what}: ${a} instead of ${b}`)

// 1. exp(x^2) erfc(x) is 2/sqrt(pi) times the integral of exp(-t^2-2xt) over all t>0.
for(const x of [0,.1,.5,1,2,2.9,3.1,5,9,30]){
 const top=Math.min(7,30/(2*x+.01)),n=4000;let sum=0
 for(let i=0;i<n;i++){const t=(i+.5)*top/n;sum+=Math.exp(-t*t-2*x*t)}
 near(scaledErfc(x),2/Math.sqrt(Math.PI)*sum*top/n,3e-4,'erfc at '+x)
}
// 2. A thick wall in slices of a centimetre, heated for hours: conduction, step by step.
{
 const h=15,k=1.2,heat=1.9e6,e=Math.sqrt(k*heat),dx=.008,dt=.4*dx*dx*heat/k,T=new Float64Array(140)
 let t=0
 for(const until of [900,3600,4*3600]){
   for(;t<until;t+=dt){
     let before=T[0]
     const skin=(1+2*k/dx*T[0])/(2*k/dx+h)
     let into=2*k*(skin-T[0])/dx
     for(let i=0;i<T.length-1;i++){const on=k*(before-T[i+1])/dx;before=T[i+1];T[i]+=dt*(into-on)/(heat*dx);into=on}
   }
   const skin=(1+2*k/dx*T[0])/(2*k/dx+h)
   near(response(until,h,e)/skin,1,.03,`a wall after ${until} s`)
 }
}
// 3. A thin roof in the sun: what comes in goes out, with the real fourth power.
for(const [air,wind] of [[-5,1],[12,.5],[25,1],[36,2]])for(const share of [.2,.55,.9]){
 const s={type:6,lat:45,lon:0,date:'2026-06-21',hour:12,wind,rain:0,weather:0,temperature:air};sunlight(s)
 const w=heatOf(s),lit=Math.sin(s.alt),moving=w[4]-5.7*((air+273)/293)**3
 const given=share*(1000*w[11]*lit+1000*.73*w[12])+.94*(stefan*(air+273.15)**4-skyLoss(air,.35))
 let low=air-40,high=air+120
 for(let i=0;i<50;i++){const t=(low+high)/2;if(.94*stefan*(t+273.15)**4+moving*(t-air)>given)high=t;else low=t}
 // Straight instead of curved: at most a twelfth too warm where it is hottest.
 near(surfaceRise(w,{share,store:0,lit}),low-air,Math.max(3,.12*(low-air)),`thin roof, ${share} taken, air ${air}`)
}
// 4. The ground of four deserts on clear days, hour by hour: the means of the infrared
// thermometers and of the air of the U.S. Climate Reference Network (NOAA, public domain;
// Diamond et al. 2013), stations Tucson 11 W, Yuma 27 ENE, Stovepipe Wells 1 SW and
// Mercury 3 SSW. Gravel and sand with next to no plants. First the dew point
// of the day, by their hygrometers. Nothing here is fitted to a day.
const ground={share:.72,store:900,eps:.95},deserts=[
 ['Tucson',32.24,-111.17,'2023-01-29',-10,[7,5,7,8,8,8,9,8,7,11,13,15,17,18,19,20,20,19,18,16,14,13,10,9],[4,3,3,3,3,2,2,2,2,5,10,16,21,24,26,27,25,20,15,12,9,8,7,6]],
 ['Tucson',32.24,-111.17,'2023-04-29',-13,[26,26,26,25,23,20,22,23,24,26,29,31,32,33,34,35,35,35,34,33,30,29,28,28],[22,22,21,21,19,17,17,18,22,29,36,43,48,52,55,55,53,49,43,36,30,27,26,25]],
 ['Tucson',32.24,-111.17,'2023-07-01',-5,[27,25,24,24,22,23,23,27,30,33,34,36,38,39,39,40,40,40,39,38,37,35,34,33],[26,25,24,23,22,21,21,23,29,36,43,50,54,57,59,59,58,54,49,43,37,34,32,31]],
 ['Tucson',32.24,-111.17,'2023-10-03',3,[20,19,18,16,15,14,13,13,17,19,22,25,26,27,28,29,29,28,27,25,24,24,22,20],[19,18,18,16,16,15,14,14,16,22,29,36,42,45,46,46,43,38,32,26,24,22,21,19]],
 ['Yuma',32.84,-114.19,'2023-01-25',-9,[8,8,8,7,7,6,6,3,1,4,9,11,14,17,18,19,19,19,18,16,14,12,11,11],[1,0,0,-1,-1,-1,-2,-3,-4,0,8,16,24,26,28,26,23,19,15,10,7,6,4,4]],
 ['Yuma',32.84,-114.19,'2023-04-27',-14,[20,19,17,19,18,16,16,17,21,26,28,30,32,34,34,35,35,35,35,34,32,31,31,29],[15,14,12,12,11,10,9,11,19,29,40,49,54,57,56,56,53,47,41,34,28,25,23,21]],
 ['Yuma',32.84,-114.19,'2023-07-07',-15,[32,30,29,28,26,26,24,25,29,32,34,35,36,38,39,40,41,41,41,40,39,36,34,34],[26,25,23,23,21,20,18,21,29,39,48,54,59,62,64,62,60,55,48,42,36,32,29,28]],
 ['Yuma',32.84,-114.19,'2023-10-03',0,[20,19,18,18,18,18,17,16,19,22,24,27,29,30,30,31,31,31,30,29,27,26,24,22],[15,14,13,12,12,12,11,10,13,22,31,41,45,47,46,45,42,38,31,26,22,20,18,17]],
 ['Stovepipe',36.60,-117.14,'2023-01-31',-18,[11,10,10,9,9,9,9,8,8,8,11,13,14,14,15,16,17,17,16,15,14,14,12,12],[8,7,6,6,6,5,5,5,5,8,13,17,21,23,23,23,22,17,13,12,11,10,9,9]],
 ['Stovepipe',36.60,-117.14,'2023-04-26',-12,[28,27,27,26,26,25,24,26,27,28,29,31,31,32,33,34,34,34,34,33,31,30,29,26],[24,23,23,22,22,21,22,25,29,34,40,44,47,49,49,48,46,42,38,33,30,28,26,25]],
 ['Stovepipe',36.60,-117.14,'2023-07-10',-8,[34,33,32,31,32,32,30,32,34,35,36,39,40,41,42,43,44,44,44,43,42,41,40,38],[32,31,30,29,29,29,30,34,39,44,49,51,54,55,56,55,52,50,47,43,40,38,37,35]],
 ['Stovepipe',36.60,-117.14,'2023-10-03',3,[25,25,24,23,23,22,21,22,23,25,26,27,28,29,30,31,31,31,31,30,29,27,27,27],[23,22,22,21,21,20,20,21,23,29,33,37,40,41,41,40,38,35,31,28,27,26,25,25]],
 ['Mercury',36.62,-116.02,'2023-01-31',-18,[-1,-1,-2,-2,-2,-3,-3,-4,-3,-1,0,3,6,7,8,8,8,7,5,3,2,2,1,1],[-3,-3,-3,-4,-4,-4,-5,-5,-4,0,5,10,14,16,17,15,12,7,3,1,0,0,-1,-1]],
 ['Mercury',36.62,-116.02,'2023-04-25',-13,[19,17,15,15,16,15,14,14,16,18,19,20,21,22,23,24,24,24,23,21,19,17,16,16],[16,14,13,12,13,12,12,15,19,23,28,32,35,37,38,37,34,31,26,22,18,16,14,14]],
 ['Mercury',36.62,-116.02,'2023-07-04',-9,[26,26,27,28,26,25,26,28,30,31,33,34,36,36,37,37,36,36,35,34,31,29,27,26],[25,24,24,25,24,22,24,28,32,37,41,45,48,49,49,48,46,42,39,35,30,27,26,24]],
 ['Mercury',36.62,-116.02,'2023-10-01',2,[12,12,11,11,12,12,12,12,13,15,16,17,18,19,20,20,20,19,18,16,14,14,14,14],[13,12,11,11,12,12,12,12,15,20,25,28,31,33,32,30,27,23,19,16,14,14,14,13]]]
{
 let count=0,sum=0,square=0
 const worst=[]
 for(const [name,lat,lon,date,dew,air,skin] of deserts){
   let day=0
   for(let i=0;i<24;i++){
     // A number is the mean of the hour that ends at i. The clock of the stations knows no
     // summer time: in the west of California and Nevada ours is an hour ahead from March on.
     const s={type:6,lat,lon,date,hour:i-.5+(lat>36&&!date.includes('-01-')?1:0),wind:1,rain:0,weather:0,temperature:air[i],dew,cover:0};sunlight(s)
     const w=heatOf(s),off=air[i]+surfaceRise(w,{...ground,lit:Math.max(0,Math.sin(s.alt))})-skin[i]
     count++;sum+=off;square+=off*off;day+=off
   }
   worst.push([name,date,+(day/24).toFixed(1)])
 }
 const mean=sum/count,spread=Math.sqrt(square/count)
 if(process.argv.includes('--print'))console.log(worst.map(w=>w.join(' ')).join('\n'))
 console.log(`ground of four deserts, ${count} hours: ${mean.toFixed(1)} K off on the average, ${spread.toFixed(1)} K root mean square`)
 assert(Math.abs(mean)<1.5&&spread<4,'the ground of a desert')
 for(const [name,date,off] of worst)assert(Math.abs(off)<3,`${name} on ${date}: the mean of the day is ${off} K off`)
}
// 5. The packet: nothing at all in the ordinary picture, and the numbers of a kernel are those of the film.
{
 const s={type:6,lat:48.87,lon:2.3,date:'2026-07-14',hour:14,wind:1,rain:0,weather:0,target:[0,1.6,0],yaw:0,pitch:0,focus:8};sunlight(s)
 for(const eyes of [0,undefined])assert(packEyes(new Float32Array(2201),{...s,eyes}).every(v=>v===0))
 assert(packEyes(new Float32Array(2201),{...s,type:7,eyes:1}).every(v=>v===0),'only streets have other eyes')
 const p=packEyes(new Float32Array(2201).fill(7),{...s,eyes:1,eyesPalette:2,eyesSpan:[10,40]}),air=airAt(s)
 assert.equal(p[eyesAt],1);near(degrees(p[eyesAt+1],air),10,1e-3,'cold end');near(degrees(p[eyesAt+2],air),40,1e-3,'hot end');assert.equal(p[eyesAt+3],2)
 assert(p[eyesAt-1]===7&&p[2200]===7,'the words of others stay')
 near(degrees(film(37,air),air),37,1e-9,'there and back')
 const [a,b]=heatSpan(s);assert(a<film(air,air)&&b>film(air+20,air),'the scale holds the picture')
 // A flash is where light can be after that time.
 const f=packEyes(new Float32Array(2201),{...s,eyes:4,eyesTime:100,eyesFrom:[1,2,3]})
 assert.deepEqual([...f.slice(eyesAt+4,eyesAt+7)],[1,2,3]);near(f[eyesAt+7],29.9792458,1e-4,'a hundred nanoseconds')
 // The sampler and the lamps of a street write into the same packet. The way to see outlives both.
 for(const eyes of [1,4,9]){
   const all=packEyes(new Float32Array(packetSize(20)),{...s,eyes}),was=all.slice(eyesAt,eyesAt+eyesWords)
   points(all,0,64);for(let i=0;i<20;i++)all.fill(3,lampOffset(i),lampOffset(i)+8)
   assert.deepEqual(all.slice(eyesAt,eyesAt+eyesWords),was,'the words of way '+eyes+' stay')
 }
}
// 6. Colours: every temperature has one, and the hotter is the lighter (two of the films).
for(const palette of [0,1]){let last=-1;for(let i=0;i<=100;i++){const [r,g,b]=heatColour(i/100,palette),y=.2126*r+.7152*g+.0722*b;assert(y>last-.012,`${palettes[palette]} at ${i}`);last=Math.max(last,y)}}
// Whatever is grey stays, and blue air gets dark beyond red: its light falls with the fourth power.
near(beyondRed(.5,.5),.5,1e-9,'grey')
assert(beyondRed(.028,.35)===0&&beyondRed(.9,.7)>.9)
// The moving picture has the same film: the same numbers in the same order.
{
 const numbers=text=>text.replace(/\b(vec3f|u32|f32)\b/g,'').match(/(?<![\w.])\d*\.?\d+/g).map(Number)
 const wgsl=/fn heatColour[^]*?\n\}/.exec(readFileSync(new URL('../dist/present.wgsl',import.meta.url),'utf8'))[0]
 const js=heatColour.toString()
 assert.deepEqual(numbers(/array<vec3f,9>\((.*)\);/.exec(wgsl)[1]),iron.flat(),'the same iron')
 for(const n of [3.1,2.1,1.05,.16,.88,.25,.75])assert(numbers(wgsl).includes(n)&&numbers(js).includes(n),`${n} is in both films`)
}
// 7. What a link may say, and what it may not.
assert.deepEqual(readEyes([1,2]),{eyes:1,eyesPalette:2})
assert.deepEqual(readEyes([1,0,-5,40]),{eyes:1,eyesPalette:0,eyesSpan:[-5,40]})
assert.deepEqual(readEyes(writeEyes({eyes:4,eyesTime:12.5,eyesFrom:[1,2,3]})),{eyes:4,eyesPalette:0,eyesTime:12.5,eyesFrom:[1,2,3]})
for(const bad of [null,7,[],[99,0],[1,9],[1.5,0],[1,0,5],[1,0,40,-5],[1,0,NaN,4],[4,0,-1,0,0,0],[4,0,1,0,0,1e9],['1',0]])assert.equal(readEyes(bad),null,JSON.stringify(bad))
assert.equal(filmWay({type:7,eyes:1}),0)
console.log('heat: the balance, the memory of walls, the packet and the film agree')
