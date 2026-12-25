// The dials do what their numbers say. Everything here is measured on
// rendered pictures of lights and of a grey card, and compared with the
// optics of a textbook, so that a wrong kernel shows as well as a wrong
// formula. The numbers of the bodies are written down here once more.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,pack,object,formats} from '../dist/world.js'
import {attach,street,tree} from '../dist/streets.js'
import {frameSize} from '../dist/gate.js'
import {negative,blackLevel} from '../dist/negative.js'

const bodies=[['Full frame',36,24,6000],['APS-C',23.5,15.6,6240],['Micro 4/3',17.3,13,5184],
 ['1-inch',13.2,8.8,5472],['Medium format',43.8,32.9,8256],['Monochrome',36,24,7728]]
assert.equal(bodies.length,formats.length)
attach('test',{lat:47,lon:-122,water:[],buildings:[],roads:[],green:[]})
const lens=engine(new WebAssembly.Module(read('dist/'+(process.env.KERNEL||'lens')+'.wasm'))),atlas=read('dist/type.bin')
// An empty district at night, sixty metres above the ground.
const stage=(o,hour=1)=>Object.assign(street('test','Stage','2026-06-12',hour),{target:[0,60,0],yaw:0,pitch:0,distance:0,optic:0,wind:0,
 rain:0,weather:0,neon:0,blades:0,sensor:0,auto:false,ev:0,iso:100,film:0,stop:4,focus:10,lens:50,shutter:1/1000},o)
// The mean of n samples, for the rows that matter.
function render(s,lights,[w,h],[top,bottom]=[0,h],n=32,walls=[]){
 s.objects=lights.map(l=>Object.assign(object(...l.at,l.r),{form:0,material:'Light',gel:0,energy:4}))
 const items=lights.map(({at,r,v=[0,0]},i)=>[...at,18,r,r,r,1,0,i,0,0,...v,0,1])
 lens.upload(tree([[0,-400,0,7,1,1,1,1,0,0,0,0,0,0,0,1],...walls]),tree(items,s.shutter),atlas);lens.set(pack(s))
 top=Math.max(0,Math.floor(top));bottom=Math.min(h,Math.ceil(bottom))
 const rgb=new Float32Array(w*(bottom-top)*3)
 for(let y=top;y<bottom;y+=16)rgb.set(lens.batch(w,h,y,Math.min(16,bottom-y),0,n),w*(y-top)*3)
 return rgb.map(v=>v/n)
}
// Centre and spread of one light, in pixels, from the rows around it. So
// many rays meet the light that its spread is known to a percent. What the
// same picture shows without it is the sky.
function measure(s,light,size,[y0,reach],r,hits=6000){
 const [w]=size,rows=[y0-reach,y0+reach],top=Math.max(0,Math.floor(rows[0])),n=Math.max(16,Math.ceil(hits/(Math.PI*r*r)))
 const lit=render(s,[light],size,rows,n),dark=render(s,[],size,rows,Math.ceil(n/8))
 let m=0,x=0,y=0,xx=0,yy=0
 for(let k=0;k<lit.length;k+=3){
   const v=lit[k]+lit[k+1]+lit[k+2]-dark[k]-dark[k+1]-dark[k+2],i=k/3%w+.5,j=top+Math.floor(k/3/w)+.5
   // The noise of the sky is a thousandth of the light.
   if(Math.abs(v)<.02)continue
   m+=v;x+=v*i;y+=v*j;xx+=v*i*i;yy+=v*j*j
 }
 assert(m>0,'the light is not in the picture')
 x/=m;y/=m
 return {x,y,sx:Math.sqrt(xx/m-x*x),sy:Math.sqrt(yy/m-y*y)}
}
const near=(a,b,share,note)=>assert(Math.abs(a/b-1)<=share,note+': '+a.toPrecision(5)+' instead of '+b.toPrecision(5))

// What the sensor records of a grey card that fills the frame.
const card=[0,60,9,7,30,30,.5,1,0,0,0,0,0,0,0,1]
const mean=a=>a.reduce((t,v)=>t+v,0)/a.length
const signal=(s,size=[96,64])=>{
 const {codes,rgb}=negative(render(s,[],size,undefined,16,[card]),...size,s)
 return {raw:mean(codes)-blackLevel,picture:mean(rgb),rgb}
}

// R1. The angle of view is 2 atan(sensor / 2 f), on every body and at every
// focal length.
{
 let worst=0
 for(const [sensor,[name,width,height]] of bodies.entries())for(const f of [6,14,24,50,135,400,2400]){
   const s=stage({sensor,lens:f,stop:22,focus:60}),[w,h]=frameSize(s,1.5,360)
   assert(Math.abs(w-360)<=6,name)
   const found=[[width,w],[height,h]].map(([mm,px],axis)=>{
     // A light at four fifths of the way to the edge of the frame.
     const share=.8,D=60,slope=share*mm/2/f,at=[0,60,D],r=2,own=r*mm/px/f
     at[axis]+=slope*D
     const c=measure(s,{at,r:own*D},[w,h],[axis?h/2*(1-share):h/2,6],r,1500)
     assert(Math.abs(axis?c.x-w/2:c.y-h/2)<.1)
     // A sphere beside the axis is drawn as an ellipse, a little farther out.
     // The slope that the picture shows at its very edge.
     const edge=Math.abs(axis?h/2-c.y:c.x-w/2)*(1-own*own),angle=2*Math.atan(slope*px/2/edge)
     return Math.abs(angle/(2*Math.atan(mm/2/f))-1)
   })
   // The grid of a body is not exactly as wide as its sensor. The side that
   // fits decides, and the other one shows up to half a percent less.
   const fits=w/width>h/height?0:1
   assert(found[fits]<.001&&found[1-fits]<.006,name+' at '+f+' mm is off by '+found)
   worst=Math.max(worst,found[fits])
 }
 console.log('R1 The angle of view of 6 bodies at 7 focal lengths, within '+(100*worst).toFixed(2)+' %')
}
// A frame whose picture has k pixels per millimetre, on the smallest body
// that holds so much of it. A disc in millimetres is the same on all.
const frame=(k,mm)=>{
 const sensor=mm<4?3:0,[,w,h]=bodies[sensor]
 return {sensor,size:[Math.ceil(h*k),Math.ceil(w*k)]}
}
// R2. A point makes the disc of a thin lens: the iris f/N, seen from the
// point through the plane of focus, at the magnification f/D of R1. The lens
// keeps its angle of view when it focuses. One that moves out instead shows
// disc and picture larger by F/(F-f), which is 7 % here.
{
 let worst=0
 const f=200,F=3
 for(const N of [1.4,2.8,5.6,11])for(const D of [1.5,2.2,3,5,20]){
   const mm=f*f/N*Math.abs(1/F-1/D)/1000,k=mm?24/mm:50,{sensor,size}=frame(k,mm),scale=size[0]/bodies[sensor][2]
   const s=stage({lens:f,stop:N,focus:F,sensor}),disc=mm*scale,r=mm?5:2
   const c=measure(s,{at:[0,60,D],r:r/scale/f*D},size,[size[1]/2,disc/2+r+2],r)
   // Independent spreads add: the light itself, the disc and the pixel.
   const own=r*r/4+1/12
   for(const sigma of [c.sx,c.sy]){
     const found=4*Math.sqrt(Math.max(0,sigma*sigma-own)),note='f/'+N+' at '+D+' m'
     if(!mm){assert(found<.8,note+' is not sharp: '+found);continue}
     near(found,disc,.025,note)
     worst=Math.max(worst,Math.abs(found/disc-1))
   }
 }
 console.log('R2 The disc of a point at 5 distances and 4 stops, within '+(100*worst).toFixed(1)+' %')
}
// R3. One stop is a factor of two in the recorded signal, whichever dial it
// comes from. In automatic exposure the picture keeps its brightness.
{
 let worst=0
 const day=o=>stage({lens:85,focus:8.5,stop:4,shutter:1/250,...o},13)
 const {raw}=signal(day()),auto=signal(day({auto:true})).picture
 assert(raw>200&&raw<6000,'the card is not exposed: '+raw)
 for(const [dial,values] of [['stop',[4/Math.SQRT2,4,4*Math.SQRT2,8]],['shutter',[1/125,1/250,1/500,1/1000]],['iso',[800,400,200,100,50]]]){
   const found=values.map(v=>signal(day({[dial]:v})))
   for(let i=1;i<found.length;i++){
     const note='one stop of '+dial+' to '+values[i],step=k=>found[i-1][k]/found[i][k]
     // The amplifier has no gain below the base sensitivity of a sensor.
     // ISO 50 records what ISO 100 does and develops it a stop darker.
     near(step('raw'),dial==='iso'&&values[i]<100?1:2,.01,note+', recorded')
     near(step('picture'),2,.01,note+', developed')
     worst=Math.max(worst,Math.abs(step('picture')/2-1))
   }
   for(const v of values)near(signal(day({[dial]:v,auto:true})).picture,auto,.01,'automatic exposure at '+dial+' '+v)
 }
 console.log('R3 One stop of aperture, time or ISO doubles the signal, within '+(100*worst).toFixed(2)+' %')
}
// R4. What moves while the shutter is open is drawn out by speed x time x
// magnification, evenly, and in no other direction.
{
 let worst=0
 const f=50,D=12
 for(const [v,t] of [[5,1/30],[5,1/15],[-12,1/60],[1.4,1/8],[30,1/250]]){
   const mm=Math.abs(v)*t*f/D,{sensor,size}=frame(28/mm,mm),scale=size[0]/bodies[sensor][2],length=mm*scale,r=2.5
   const s=stage({lens:f,focus:D,stop:16,shutter:t,sensor}),note=v+' m/s for 1/'+Math.round(1/t)+' s'
   const c=measure(s,{at:[0,60,D],r:r/scale/f*D,v:[v,0]},size,[size[1]/2,6],r),found=Math.sqrt(12*(c.sx**2-c.sy**2))
   near(found,length,.02,note)
   assert(Math.abs(c.sy-Math.sqrt(r*r/4+1/12))<.1,note+': blur across the motion '+c.sy)
   assert(Math.abs(c.x-size[0]/2)<.02*length,note+': the middle of the exposure is the time of the picture')
   worst=Math.max(worst,Math.abs(found/length-1))
 }
 console.log('R4 The streak of a moving light at 5 speeds and times, within '+(100*worst).toFixed(1)+' %')
}
// R5. Another body cuts another piece out of the same picture, with another
// pixel pitch and other noise, and changes nothing else.
{
 // Three lights by their place on the sensor in mm and their distance. Only
 // the first is in focus.
 const f=50,lights=[[-2.5,1.5,3],[3,-2,12],[-9,5,1.6]]
 const spots=(sensor,k=12)=>{
   const [,width,height]=bodies[sensor],size=[width,height].map(mm=>2*Math.round(mm*k/2)),[w,h]=size
   const s=stage({sensor,lens:f,focus:3,stop:2}),scale=Math.max(w/width,h/height)
   const place=([u,v,D])=>[u*D/f,60+v*D/f,D]
   const all=lights.map(l=>({at:place(l),r:.2*l[2]/f}))
   return lights.map(([u,v])=>{
     const x=w/2+u*scale,y=h/2-v*scale,reach=.7*scale,top=Math.floor(y-reach)
     if(x<reach||y<reach||x>w-reach||y>h-reach)return null
     const lit=render(s,all,size,[top,y+reach],512),dark=render(s,[],size,[top,y+reach],16)
     let m=0,X=0,Y=0,R=0
     for(let j=top;j<y+reach;j++)for(let i=Math.floor(x-reach);i<x+reach;i++){
       const p=3*((j-top)*w+i),q=lit[p+1]-dark[p+1],a=i+.5-x,b=j+.5-y
       if(Math.abs(q)<.02)continue
       m+=q;X+=q*a;Y+=q*b;R+=q*(a*a+b*b)
     }
     // Light, place and size of the spot, all per millimetre of sensor.
     return {light:m/scale**2,x:X/m/scale,y:Y/m/scale,size:Math.sqrt(Math.max(0,R/m-1/6))/scale}
   })
 }
 const whole=spots(0),seen=[]
 for(const [sensor,[name]] of bodies.entries())for(const [i,spot] of spots(sensor).entries()){
   if(!sensor||!spot)continue
   const same=whole[i],note=name+', light '+(i+1)
   near(spot.light,same.light,.04,note)
   near(spot.size,same.size,.04,note+', size of the spot')
   assert(Math.hypot(spot.x-same.x,spot.y-same.y)<.01,note+' is somewhere else')
   seen.push(name)
 }
 // The smallest sensors see less of the scene.
 const count=name=>seen.filter(n=>n===name).length
 assert.deepEqual(bodies.slice(1).map(([name])=>count(name)),[3,2,2,3,3])
 // Light comes in whole electrons, so the noise tells how many there were:
 // mean² / variance. Neighbours are compared, for the corners are darker.
 const sites=bodies.map(([name,width,,across],sensor)=>{
   const s=stage({sensor,lens:85,focus:8.5,stop:2,shutter:1/250},13),[w,h]=frameSize(s,1.5,480)
   const grey=render(s,[],[96,64],undefined,16,[card]),level=[0,1,2].map(c=>mean(grey.filter((_,i)=>i%3===c)))
   const {codes,rgb}=negative(Float32Array.from({length:w*h*3},(_,i)=>level[i%3]),w,h,s)
   let m=0,v=0,n=0
   for(let y=h/4|0;y<h*3/4;y++)for(let x=w/4|0;x<w*3/4;x++){
     // The green photosites of the colour filters.
     if(sensor<5&&!((x+y)%2))continue
     const a=codes[y*w+x]-blackLevel,b=codes[y*w+x+2]-blackLevel
     m+=a;v+=(a-b)**2/2;n++
   }
   const seen=sensor<5?level[1]:.24*level[0]+.68*level[1]+.08*level[2]
   return {name,light:level[1],pitch:1000*width/across,electrons:m*m/n/v/seen,picture:mean(rgb.filter((_,i)=>i%3===1))/seen}
 })
 for(const {name,light,pitch,electrons,picture} of sites){
   near(light,sites[0].light,.01,name+' gets other light')
   near(picture,sites[0].picture,.01,name+' records another brightness')
   // The monochrome body has no colour filters in the way of the light.
   near(electrons/sites[0].electrons,(pitch/sites[0].pitch)**2*(name==='Monochrome'?1.55:1),.04,name+', electrons in a photosite')
 }
 console.log('R5 Bodies differ in crop, pitch and noise only: '+sites.map(n=>n.name+' '+n.pitch.toFixed(2)+' µm '+Math.round(n.electrons)+' e⁻').join(', '))
}
