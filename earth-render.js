import {flightLots} from './earth-buildings.js?v=1b325994520c'
import {sunlight} from './mapdata.js?v=1b325994520c'
import {instant,localClock,sunlightVector,pins,chartAt,chartRadius,pinAt,chartOffset} from './earth-navigation.js?v=1b325994520c'
export {orbitView,sunlightVector} from './earth-navigation.js?v=1b325994520c'
export {pier as surface} from './continuum.js?v=1b325994520c'
import {coasts,make,path} from './earth-coast.js?v=1b325994520c'
import {universe} from './continuum.js?v=1b325994520c'
import {locationFrame} from './roam.js?v=1b325994520c'

const {sin,cos,atan2,hypot,max,min}=Math
const clamp=(x,a=0,b=1)=>min(b,max(a,x))
const mix=(a,b,t)=>a+(b-a)*t
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
function rng(s){
 return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
}
function lights(){
 const c=make(2048,1024),next=rng(13795)
 c.fillStyle='black';c.fillRect(0,0,2048,1024)
 c.globalCompositeOperation='lighter'
 // Coarse light pollution centres, illustrative and independent of map requests.
 const points=[[-122,48],[-122,45],[-123,49],[-122,38],[-118,34],[-117,33],[-115,36],[-112,33],[-112,41],[-105,40],[-97,33],[-96,30],[-94,39],[-99,20],[-104,21],[-97,26],[-93,45],[-84,34],[-88,42],[-84,42],[-81,41],[-80,26],[-82,28],[-86,36],[-90,38],[-79,44],[-74,45],[-74,41],[-71,42],[-75,40],[-77,39],[-71,-33],[-43,-23],[-46,-24],[-58,-35],[-74,4],[-77,-12],[-3,40],[0,51],[2,49],[13,53],[16,48],[12,42],[7,51],[5,52],[13,46],[37,56],[29,41],[31,30],[55,25],[77,29],[73,19],[90,24],[103,1],[116,40],[121,31],[114,23],[127,38],[140,36],[135,35],[151,-34],[145,-38],[18,-34],[-123,44],[-121,37],[-112,47],[-117,47],[-119,39],[-106,35],[-100,49],[-111,51],[-113,54],[-100,26],[-98,30],[-101,22],[-96,32],[-83,42],[-83,38],[-82,40],[-79,39],[-80,38],[-82,36],[-85,32],[-86,39],[-88,36],[-97,37],[-97,35],[-95,42],[-91,39],[-90,36],[-90,30],[-84,28],[-76,35],[-76,40],[-67,45],[-71,46],[-60,45],[-60,-34],[-51,-30],[37,-1],[77,13],[88,23],[115,37],[109,34],[118,34],[121,25],[140,42],[23,38],[24,58],[10,60],[8,47],[-6,54],[20,52],[19,47],[22,44],[30,50],[38,48]]
 for(const [x,y] of points){
   const u=(x+180)*2048/360,v=(90-y)*1024/180,r=4+4*next()
   const g=c.createRadialGradient(u,v,0,u,v,r)
   g.addColorStop(0,'#ccc');g.addColorStop(.16,'#777');g.addColorStop(.64,'#121212');g.addColorStop(1,'#000')
   c.fillStyle=g;c.fillRect(u-r,v-r,2*r,2*r)
   for(let k=0;k<4;k++){
     const angle=next()*Math.PI*2
     let a=u,b=v
     for(let j=0;j<19;j++){
       c.fillStyle=next()<.26?'#777':'#181818'
       c.fillRect(a,b,1.05,1.05)
       a+=cos(angle)+next()-.5;b+=sin(angle)+next()-.5
     }
   }
 }
 return c.canvas
}
function district(g,s){
 const c=make(2048),next=rng(s.seed)
 c.setTransform(2048/960,0,0,-2048/960,1024,1024)
 c.fillStyle='#525953';c.fillRect(-480,-480,960,960)
 for(const [,p] of g.water)path(c,p,'#09304a')
 for(const [,p] of g.green)path(c,p,'#233f2c')
 for(const [w,p] of g.roads){
   path(c,p,'#888880',w+2)
   path(c,p,'#353941',w)
   if(w>=5.5)path(c,p,'#a08862',.23)
 }
 for(const [,p] of g.green){
   const xs=p.filter((_,i)=>!(i%2)),ys=p.filter((_,i)=>i%2)
   const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y
   c.save();path(c,p,'#31523f');c.clip()
   for(let i=0;i<min(w*h*.03,350);i++){
     const xx=x+next()*w,yy=y+next()*h,r=next()*1.8+.5
     c.beginPath();c.arc(xx+1,yy-.8,r,0,Math.PI*2);c.fillStyle='#102420';c.fill()
     c.beginPath();c.arc(xx,yy,r,0,Math.PI*2);c.fillStyle=next()>.3?'#4e7144':'#345635';c.fill()
   }
   c.restore()
 }
 const t={...s}
 sunlight(t)
 const shadow=t.alt>0?min(4,1/Math.tan(t.alt)):0
 const city=chartAt(s.lat,s.lon).chart
 const seed=locationFrame(universe(s.seed,s),city,s.lat,s.lon).seed
 const buildings=flightLots(g.buildings,seed,city)
 const shift=[-shadow*sin(t.az),-shadow*cos(t.az)]
 // Union projected silhouettes before attenuating the streets. A dozen
 // overlapping roofs block the same sun once, including elevated sections.
 if(shadow>0){
   const mask=make(1024)
   mask.setTransform(1024/960,0,0,-1024/960,512,512)
   for(const [h,p,base] of buildings){
     const [x,y]=shift.map(n=>h*n),[u,v]=shift.map(n=>base*n)
     mask.save();mask.translate(x,y);path(mask,p,'#0b1224');mask.restore()
     for(let i=0;i<p.length;i+=2){
       const j=(i+2)%p.length
       path(mask,[p[i]+u,p[i+1]+v,p[j]+u,p[j+1]+v,p[j]+x,p[j+1]+y,p[i]+x,p[i+1]+y],'#0b1224')
     }
   }
   c.save();c.resetTransform();c.globalAlpha=.56
   c.drawImage(mask.canvas,0,0,2048,2048);c.restore()
   mask.canvas.width=mask.canvas.height=1
 }
 for(const [,p,,tone] of buildings){
   const n=85+Math.floor(tone*91)
   path(c,p,'rgb('+n+','+(n-5)+','+(n-10)+')')
   path(c,p.concat(p.slice(0,2)),'#272935',.64)
   c.save();c.clip()
   const x=p[0],y=p[1]
   c.translate(x,y);c.rotate(atan2(p[3]-y,p[2]-x))
   for(let i=0;i<28;i++){
     const u=next()*72-36,v=next()*72-36
     c.fillStyle='#222633';c.fillRect(u+.5,v-.5,2.3,3)
     c.fillStyle=next()<.3?'#6d7374':'#bebcb7';c.fillRect(u,v,2.3,3)
   }
   c.restore()
 }
 return c.canvas
}
function noise(){
 const c=make(512),r=rng(3543),i=c.createImageData(512,512)
 for(let j=0;j<i.data.length;j+=4){i.data[j]=r()*256;i.data[j+1]=r()*256;i.data[j+3]=255}
 // Pre-filter the octave stack once in a spare channel. This keeps the
 // same noise table resident for all exposures and motion frames.
 const raw=(x,y)=>i.data[4*((x&511)+512*(y&511))]
 for(let y=0,j=2;y<512;y++)for(let x=0;x<512;x++,j+=4){
   let f=0,a=.5
   for(let k=32;k>=1;k/=2){
     const u=Math.floor(x/k),v=Math.floor(y/k),dx=smooth(x/k-u),dy=smooth(y/k-v)
     f+=a*mix(mix(raw(u*k,v*k),raw((u+1)*k,v*k),dx),mix(raw(u*k,(v+1)*k),raw((u+1)*k,(v+1)*k),dx),dy)
     a*=.55
   }
   i.data[j]=f
 }
 c.putImageData(i,0,0)
 return c.canvas
}
export function clouds(s){
 const drift=((s.time||0)*(.05+(s.wind||0))*.0008)%512
 return {time:s.time,wind:s.wind,weather:s.weather,phase:rng(s.seed)()*300+(instant(s)/864e5%32)*.7+drift,amount:clamp(s.weather+.12*(s.rain||0))}
}
function wilderness(g,s){
 const c=make(1024),next=rng(s.seed)
 c.setTransform(1024/960,0,0,-1024/960,512,512)
 const sea=g.biome==='sea',arid=g.biome==='arid',snow=g.biome==='tundra'
 c.fillStyle=sea?'#0a3456':arid?'#bb8350':snow?'#bfcdd6':'#445b3c'
 c.fillRect(-480,-480,960,960)
 if(sea)return c.canvas
 sunlight(s)
 const dx=-sin(s.az),dy=-cos(s.az)
 const shadow=s.alt>0?Math.min(4,1/Math.tan(s.alt)):.4
 // Same stems and heights as the offline patch, with overhead canopy shading.
 for(const [x,z,h] of g.trees){
   const r=Math.max(.5,h*.25)
   const length=h*shadow
   c.fillStyle='#07151b57'
   c.beginPath()
   c.ellipse(x+dx*length*.46,z+dy*length*.46,length*.54+r*.6,r*.8,atan2(dy,dx),0,Math.PI*2)
   c.fill()
 }
 for(const [x,z,h] of g.trees){
   const r=Math.max(.5,h*.25)
   c.fillStyle=snow?'#5f6d70':arid?'#8c7840':next()<.5?'#1b3e31':'#27472e'
   c.beginPath();c.arc(x,z,r,0,Math.PI*2);c.fill()
   c.fillStyle=snow?'#d7e5ea':arid?'#bda569':'#607a44'
   for(let k=0;k<4;k++){
     const a=k*1.57+next()
     c.beginPath()
     c.arc(x+r*(cos(a)*.32-dx*.27),z+r*(sin(a)*.32-dy*.27),r*(.15+.3*next()),0,Math.PI*2)
     c.fill()
   }
 }
 return c.canvas
}
// Only request a local OSM patch when it is in view. Obsolete loads can
// finish in any order but only the latest active district may update the map.
export async function earthScene(s,signal,redraw=()=>{}){
 const atlas=await coasts()
 signal.throwIfAborted()
 const assets={...atlas,chart:make(1).canvas,noiseMap:noise(),cities:lights()}
 const cache=new Map()
 const utc=instant(s)
 let loading=null,active=null,failed=null,lastView,sourceMap,home
 async function load(city,point){
   loading=city
   try{
     if(point){
       const {biomeAt,syntheticTile}=await import('./pin-terrain.js?v=1b325994520c')
       const {lat,lon}=point
       const biome=await biomeAt(lat,lon)
       if(signal.aborted||loading!==city)return
       const seed=locationFrame(universe(s.seed,s),null,lat,lon).seed
       const g=syntheticTile({home:{...point,biome},seed})
       sourceMap=g;home={...point,biome}
       assets.chart=wilderness(g,{...point,...localClock(utc,point),seed})
     }else{
       if(!cache.has(city)){
         const asset=new URL('./locations/'+city+'.json',import.meta.url)
         cache.set(city,fetch(asset,{signal}).then(r=>r.json()))
       }
       const g=await cache.get(city)
       if(signal.aborted||loading!==city)return
       const pin=pins.find(p=>p.city===city)
       sourceMap=g;home=null
       assets.chart=district(g,{...s,lat:pin.lat,lon:pin.lon,...localClock(utc,pin)})
     }
     active=city
   }catch(e){
     if(signal.aborted||loading!==city)return
     console.warn('Local chart unavailable',city,e);failed=city
   }
   loading=null;redraw()
 }
 return {
 get loadingChart(){return !!loading},
 film(){
   const {chart,synthetic}=lastView
   const chartState=!chart?0:chart===active?(synthetic?3:2):synthetic?0:1
   let district=null
   const [, ,f,h]=lastView.camera
   if(chartState>=2&&h<4&&lastView.distance<.68+h*Math.hypot(lastView.width,lastView.height)/(2*f)){
     const point=home||pins.find(p=>p.city===chart)
     const props={...s,...localClock(utc,point)}
     const world=locationFrame(universe(s.seed,props),home?null:chart,point.lat,point.lon)
     const key=home?'terrain':chart
     district={key,map:sourceMap,home,world,edits:home?null:s.districts?.[key]}
   }
   return {view:lastView,chartState,district,assets,sun:sunlightVector(s),clouds:clouds(s),key:rng(s.seed)()*119}
 },
 prepare(view){
   const {camera:[,,f,h],width,height,pin,eye}=view
   if(h<2&&!pinAt(pin.lat,pin.lon)?.city&&chartAt(pin.lat,pin.lon).distance>=chartRadius){
     const [dx,dy]=chartOffset(pin.lat,pin.lon,eye.lat,eye.lon)
     const distance=hypot(dx,dy)
     if(distance<.62+h*Math.max(width,height)/f){
       view={...view,synthetic:true,chart:'terrain-'+pin.lat+','+pin.lon,centre:[dx,dy],distance}
     }
   }
   const {chart,distance,synthetic}=view
   if(chart&&distance<8&&h<18){
     view.groundSeed=locationFrame(universe(s.seed,s),synthetic?null:chart,pin.lat,pin.lon).seed
   }
   const near=h<4&&distance<1+h*Math.max(width,height)/f
   if(chart&&near&&active!==chart&&failed!==chart){if(loading!==chart)load(chart,synthetic?pin:null)}
   else loading=null
   lastView=view
   return !synthetic&&active&&chart===active&&near?active:null
 }}
}
