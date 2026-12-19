// The chart is an input texture for the same optical worker. Rasterize it
// there on demand, and discard the scratch surfaces before tracing.
import {flightLots} from './earth-buildings.js?v=404052f204e8'
import {sunlight} from './mapdata.js?v=404052f204e8'
import {chartAt} from './earth-navigation.js?v=404052f204e8'
import {make,path} from './earth-coast.js?v=404052f204e8'
import {universe} from './continuum.js?v=404052f204e8'
import {locationFrame} from './roam.js?v=404052f204e8'
import {rng} from './world.js?v=404052f204e8'

const {sin,cos,atan2,min}=Math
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

export function chartPixels({map,settings,synthetic}){
 const chart=synthetic?wilderness(map,settings):district(map,settings)
 const c=synthetic?chart.getContext('2d'):make(1024)
 if(!synthetic){
   c.drawImage(chart,0,0,1024,1024)
   chart.width=chart.height=1
 }
 const data=c.getImageData(0,0,1024,1024).data
 c.canvas.width=c.canvas.height=1
 return data
}
