import {flightLots,buildingPass} from './earth-buildings.js?v=0528f819f64b'
import {sunlight,rad} from './mapdata.js?v=0528f819f64b'
import {instant,localClock,sunlightVector,pins,chartAt,chartRadius,pinAt} from './earth-navigation.js?v=0528f819f64b'
export {orbitView,sunlightVector} from './earth-navigation.js?v=0528f819f64b'
export {pier as surface} from './continuum.js?v=0528f819f64b'
import {coasts,make,path} from './earth-coast.js?v=0528f819f64b'
import {universe} from './continuum.js?v=0528f819f64b'
import {locationFrame} from './roam.js?v=0528f819f64b'
import {fragment} from './earth-shader.js?v=0528f819f64b'

const {abs,sin,cos,asin,atan2,hypot,exp,max,min,sqrt}=Math
const R=6371
const clamp=(x,a=0,b=1)=>min(b,max(a,x))
const mix=(a,b,t)=>a+(b-a)*t
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const axis=(m,x,y,z)=>[0,1,2].map(i=>m[i]*x+m[3+i]*y+m[6+i]*z)
const dot=(m,v,i)=>m[i]*v[0]+m[i+1]*v[1]+m[i+2]*v[2]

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
const flightCharts=new WeakMap()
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
 flightCharts.set(c.canvas,{lots:buildings,shift})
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
 for(const [,p] of buildings){
   const n=85+Math.floor(next()*91)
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
 // orbit pass small enough for integrated GPUs and browser software GL.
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
function shader(gl,type,src){
 const s=gl.createShader(type)
 gl.shaderSource(s,src);gl.compileShader(s)
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s))
 return s
}
export function clouds(s){
 const drift=((s.time||0)*(.05+(s.wind||0))*.0008)%512
 return {time:s.time,wind:s.wind,weather:s.weather,phase:rng(s.seed)()*300+(instant(s)/864e5%32)*.7+drift,amount:clamp(s.weather+.12*(s.rain||0))}
}
function hardware(gl,assets,s){
 const program=gl.createProgram()
 const vs=shader(gl,gl.VERTEX_SHADER,`#version 300 es
 void main(){gl_Position=vec4(vec2(gl_VertexID<<1&2,gl_VertexID&2)*2.-1.,0.,1.);}`)
 const fs=shader(gl,gl.FRAGMENT_SHADER,fragment)
 gl.attachShader(program,vs);gl.attachShader(program,fs)
 gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const loc=name=>gl.getUniformLocation(program,name)
 const maps=Object.entries(assets).map(([name,img],i)=>{
   const tex=gl.createTexture()
   gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
   const mode=name==='noiseMap'?gl.REPEAT:gl.CLAMP_TO_EDGE
   for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,mode)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
   gl.generateMipmap(gl.TEXTURE_2D)
   gl.uniform1i(loc(name),i)
   return tex
 })
 if(gl.getError()!==gl.NO_ERROR)throw Error('Orbital texture allocation failed')
 gl.uniform3fv(loc('sun'),sunlightVector(s))
 const {phase,amount}=clouds(s)
 gl.uniform1f(loc('weather'),amount)
 gl.uniform1f(loc('phase'),phase)
 const ext=gl.getExtension('WEBGL_debug_renderer_info')
 const slow=ext&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
 const cam=loc('camera'),basis=loc('basis'),centre=loc('centre'),heading=loc('heading')
 const chartState=loc('chartState'),phaseKey=loc('phaseKey'),groundSeed=loc('groundSeed')
 gl.uniform2f(loc('deck'),(s.time||0)*(1.8+4.2*(s.wind||0)),s.weather||0)
 gl.uniform1f(phaseKey,rng(s.seed)()*119.)
 const chartIndex=Object.keys(assets).indexOf('chart')
 const walls=buildingPass(gl,shader,chartIndex,sunlightVector(s),[(s.time||0)*(1.8+4.2*(s.wind||0)),s.weather||0])
 let active=null
 return {
   limit:slow?1080000:3100000,live:slow?89000:900000,
   loadChart(city,canvas){
     gl.activeTexture(gl.TEXTURE0+chartIndex)
     gl.bindTexture(gl.TEXTURE_2D,maps[chartIndex])
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas)
     gl.generateMipmap(gl.TEXTURE_2D);active=city
     walls.load(flightCharts.get(canvas))
   },
   paint(view){
     gl.useProgram(program)
     gl.uniform1f(chartState,view.chart===null?0:view.synthetic?(active===view.chart?3:0):active===view.chart?2:1)
     gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight)
     gl.uniform1ui(groundSeed,view.groundSeed||0)
     gl.uniform2f(heading,sin(view.yaw),cos(view.yaw))
     gl.uniform4fv(cam,view.camera);gl.uniform2fv(centre,view.centre);gl.uniformMatrix3fv(basis,false,view.basis)
     gl.drawArrays(gl.TRIANGLES,0,3)
     if(active&&active===view.chart)walls.paint(view)
   },
   dispose(){
     gl.useProgram(null);walls.dispose()
     for(const tex of maps)gl.deleteTexture(tex)
     gl.deleteProgram(program)
     gl.getExtension('WEBGL_lose_context')?.loseContext()
   }
 }
}
function pixels(img){
 const c=make(img.width,img.height)
 c.drawImage(img,0,0)
 return c.getImageData(0,0,img.width,img.height)
}
// The CPU view uses the same perspective, daylight and three land masks.
function software(canvas,assets,s){
 const c=canvas.getContext('2d'),sun=sunlightVector(s)
 const [world,nw,sound]=['globe','region','sound'].map(key=>pixels(assets[key]))
 let active=null,chart
 const phaseKey=rng(s.seed)()*119
 const noiseField=pixels(assets.noiseMap).data
 const {phase,amount}=clouds(s)
 const fbm=(x,y)=>noiseField[2+4*((Math.floor(x)&511)+512*(Math.floor(y)&511))]/255
 const sample=(tex,u,v)=>tex.data[4*(Math.floor(v*tex.height)*tex.width+Math.floor(u*tex.width))]
 return {limit:410000,live:60000,dispose(){},
   loadChart(city,canvas){chart=pixels(canvas);active=city},
   paint({chart:key,basis,camera:[cx,cy,f,h],centre,yaw=0}){
   const D=cos(yaw),S=sin(yaw)
   const {width:w,height:b}=canvas,frame=c.createImageData(w,b),data=frame.data
   for(let i=0,j=0;j<b;j++)for(let k=0;k<w;k++,i+=4){
     const dx=(k-cx)/f,dy=(b-j-cy)/f,u=dx*D+dy*S,v=dy*D-dx*S,q=1/sqrt(1+u*u+v*v),r=R+h
     const d=R*R-r*r*(1-q*q)
     data[i+3]=255
     if(d<0){
       const e=exp(d/820000),star=fbm(k*37,j*41)>.92?149:0
       data[i]=3+30*e+star;data[i+1]=4+77*e+star;data[i+2]=8+141*e+star
       continue
     }
     const z=h*(2*R+h)*q/(r*q+sqrt(d)),localX=centre[0]+u*z,localY=centre[1]+v*z
     const n=axis(basis,u*z/R,v*z/R,(r-z)/R)
     const x=atan2(n[2],n[0])/rad,y=asin(n[1])/rad
     const angle=dot(n,sun,0),l=clamp(angle*1.85+.32,.12,1.17)
     if(key&&key===active&&h<1.2&&max(abs(localX),abs(localY))<.48){
       const a=4*((chart.height*(.5-localY/.96)|0)*chart.width+(chart.width*(.5+localX/.96)|0))
       for(let k=0;k<3;k++)data[i+k]=chart.data[a+k]*l
       continue
     }
     const land=x>-123&&x<-122&&y>47&&y<48?sample(sound,x+123,48-y):x>-132&&x<-116&&y>42&&y<54?sample(nw,(x+132)/16,(54-y)/12):sample(world,(180+x)/360,(90-y)/180)
     const u0=x*8+phase*40,v0=y*8
     const system=fbm(u0*.41,v0*.41),fx=u0+47*system,fy=v0-23*system
     const cover=fbm(fx,fy)*.28+system*.35+.24*fbm(fx*4,fy*4)+.13*fbm(fx*15,fy*15)
     const cloud=smooth((cover-.53+amount*.10)*5.9)*smooth(h/11)
     const rim=(1-sqrt(d)/R)**3*smooth(h/10)
     const rock=fbm(x*14,y*14)*.52+fbm(x*4.2,y*3.2)*.48
     const dry=clamp((17-abs(abs(y)-28))*.051+rock-.49)
     const snow=smooth((abs(y)+rock*9-68)/5)
     const fine=smooth((220-h)/200)
     const detail=fbm(x*510+phaseKey,y*560)+.46*fbm(x*3120,y*3980)+.26*fbm(x*54200,y*51200)
     const tint=exp(-((angle/.11)**2)),gain=l*(.51+rock*.84)*(1+fine*(detail-.92)*.63)
     const glint=land?0:170*clamp(angle)**26+fine*(detail-.65)*22
     const red=land?mix(34+125*dry,214,snow)*gain:6*l+glint
     const green=land?mix(73+39*dry,222,snow)*gain:40*l+glint
     const blue=land?mix(49+29*dry,236,snow)*gain:81*l+glint
     data[i]=mix(red,242*l+138*tint,cloud)+rim*41
     data[i+1]=mix(green,245*l+40*tint,cloud)+rim*110
     data[i+2]=mix(blue,252*l,cloud)+rim*220
   }
   c.putImageData(frame,0,0)
 }}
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
export async function earthRenderer(canvas,s,signal,redraw=()=>{}){
 const atlas=await coasts()
 signal.throwIfAborted()
 const assets={...atlas,chart:make(1).canvas,noiseMap:noise(),cities:lights()}
 const gl=canvas.getContext('webgl2',{alpha:false,depth:true,antialias:false,preserveDrawingBuffer:true})
 let renderer
 if(gl)try{renderer=hardware(gl,assets,s)}
 catch(e){
   console.warn('Orbital view switching to software',e)
   gl.getExtension('WEBGL_lose_context')?.loseContext()
   const substitute=canvas.cloneNode()
   canvas.replaceWith(substitute)
   canvas=substitute
 }
 renderer??=software(canvas,assets,s)
 const cache=new Map()
 const utc=instant(s)
 let loading=null,active=null,failed=null,lastView,sourceMap,home
 async function load(city,point){
   loading=city
   try{
     if(point){
       const {biomeAt,syntheticTile}=await import('./pin-terrain.js?v=0528f819f64b')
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
     renderer.loadChart(city,assets.chart)
     active=city
   }catch(e){
     if(signal.aborted||loading!==city)return
     console.warn('Local chart unavailable',city,e);failed=city
   }
   loading=null;redraw()
 }
 return {...renderer,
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
 paint(view){
   const {camera:[,,f,h],width,height,pin,eye}=view
   if(h<2&&!pinAt(pin.lat,pin.lon)?.city&&chartAt(pin.lat,pin.lon).distance>=chartRadius){
     const dx=((eye.lon-pin.lon+540)%360-180)*111.31949*cos(rad*pin.lat),dy=(eye.lat-pin.lat)*111.31949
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
   renderer.paint(view)
   return !synthetic&&active&&chart===active&&near?active:null
 }}
}
