import {sunlight,rad,wrap,spots} from './mapdata.js'
import {pier} from './continuum.js'
import {planet,region,sound} from './earth-atlas.js'
import {fragment} from './earth-shader.js'

const {abs,sin,cos,asin,atan2,hypot,exp,max,min,sqrt}=Math
const R=6371
const bundled=spots.find(([,id])=>id==='seattle').slice(2,4)
const clamp=(x,a=0,b=1)=>min(b,max(a,x))
const mix=(a,b,t)=>a+(b-a)*t
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
function frame(lat,lon){
 const s=sin(lon*rad),c=cos(lon*rad),a=sin(lat*rad),b=cos(lat*rad)
 return [-s,0,c,-a*c,b,-a*s,b*c,a,b*s]
}
const axis=(m,x,y,z)=>[0,1,2].map(i=>m[i]*x+m[3+i]*y+m[6+i]*z)
const dot=(m,v,i)=>m[i]*v[0]+m[i+1]*v[1]+m[i+2]*v[2]

export const surface=pier
export function sunlightVector(state){
 const s={...state}
 sunlight(s)
 return axis(frame(s.lat,s.lon),sin(s.az)*cos(s.alt),cos(s.az)*cos(s.alt),sin(s.alt))
}
export function orbitView(state,width,height){
 const {lat,lon,progress,dx=0,dy=0}=state
 const h=13500*(.04/13500)**progress
 const m=smooth((h-550)/12950)
 const basis=frame(clamp(lat-13*m+dy,-89.9,89.9),wrap(lon+12*m+dx))
 const centre=[(lon+12*m+dx-bundled[1])*111.31949*cos(rad*bundled[0]),(lat-13*m+dy-bundled[0])*111.31949]
 const screen=min(width,height),wide=width>height*1.08
 const f=screen*mix(.88,1.285,m),cx=width*(.5+.087*m*wide),cy=height*(.5+.064*m*(!wide))
 const target=frame(lat,lon).slice(6)
 const k=R*dot(basis,target,6)
 const factor=f*R/(h+R-k)
 const marker=k*(R+h)>R*R?[cx+factor*dot(basis,target,0),height-cy-factor*dot(basis,target,3)]:null
 return {basis,centre,camera:[cx,cy,f,h],marker}
}

function make(w,h=w){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 return canvas.getContext('2d',{willReadFrequently:true})
}
function image(src){
 const i=new Image()
 i.src=src
 return i.decode().then(()=>i)
}
function rng(s){
 return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
}
function path(c,p,fill,width=0){
 c.beginPath();c.moveTo(p[0],p[1])
 for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
 if(width){c.strokeStyle=fill;c.lineWidth=width;c.stroke()}
 else{c.fillStyle=fill;c.fill()}
}
function soundMask(img){
 const c=make(img.width,img.height)
 c.drawImage(img,0,0)
 // Approximate the two lakes absent from the small-scale land polygons.
 c.setTransform(1024,0,0,-1536,123*1024,48*1536)
 path(c,[-122.27,47.75,-122.26,47.72,-122.285,47.69,-122.26,47.68,-122.28,47.64,-122.29,47.63,-122.285,47.58,-122.265,47.56,-122.25,47.53,-122.25,47.51,-122.23,47.53,-122.20,47.57,-122.20,47.59,-122.23,47.59,-122.25,47.62,-122.215,47.665,-122.23,47.696,-122.245,47.73,-122.26,47.76],'black')
 path(c,[-122.225,47.59,-122.24,47.58,-122.25,47.54,-122.225,47.55,-122.219,47.58],'white')
 path(c,[-122.347,47.65,-122.342,47.635,-122.335,47.626,-122.33,47.627,-122.328,47.638,-122.32,47.647,-122.325,47.65],'black')
 return c.canvas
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
 const shadow=t.alt>0?min(4,1/Math.tan(t.alt)):.22
 const buildings=g.buildings.map(([h,p])=>[h||6+next()*16,p]).sort((a,b)=>a[0]-b[0])
 for(const [h,p] of buildings){
   const x=-shadow*h*sin(t.az),y=-shadow*h*cos(t.az)
   c.save();c.translate(x,y);path(c,p,'#02092077');c.restore()
   for(let i=0;i<p.length;i+=2){
     const j=(i+2)%p.length
     path(c,[p[i],p[i+1],p[j],p[j+1],p[j]+x,p[j+1]+y,p[i]+x,p[i+1]+y],'#040b1952')
   }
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
 return {phase:rng(s.seed)()*300+Date.parse(s.date)/864e5%32+s.hour*.028+drift,amount:clamp(s.weather+.12*(s.rain||0))}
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
 const maps=Object.entries({...assets,noiseMap:noise(),cities:lights()}).map(([name,img],i)=>{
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
 const cam=loc('camera'),basis=loc('basis'),centre=loc('centre')
 return {
   limit:slow?1080000:3100000,live:slow?89000:900000,
   paint(view){
     gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight)
     gl.uniform4fv(cam,view.camera);gl.uniform2fv(centre,view.centre);gl.uniformMatrix3fv(basis,false,view.basis)
     gl.drawArrays(gl.TRIANGLES,0,3)
   },
   dispose(){
     gl.useProgram(null)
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
 const [world,nw,sound,chart]=['globe','region','sound','chart'].map(key=>pixels(assets[key]))
 const noiseField=pixels(noise()).data
 const {phase,amount}=clouds(s)
 const fbm=(x,y)=>noiseField[2+4*((Math.floor(x)&511)+512*(Math.floor(y)&511))]/255
 const sample=(tex,u,v)=>tex.data[4*(Math.floor(v*tex.height)*tex.width+Math.floor(u*tex.width))]
 return {limit:410000,live:60000,dispose(){},paint({basis,camera:[cx,cy,f,h],centre}){
   const {width:w,height:b}=canvas,frame=c.createImageData(w,b),data=frame.data
   for(let i=0,j=0;j<b;j++)for(let k=0;k<w;k++,i+=4){
     const u=(k-cx)/f,v=(b-j-cy)/f,q=1/sqrt(1+u*u+v*v),r=R+h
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
     if(h<1.2&&max(abs(localX),abs(localY))<.48){
       const a=4*((chart.height*(.5-localY/.96)|0)*chart.width+(chart.width*(.5+localX/.96)|0))
       for(let k=0;k<3;k++)data[i+k]=chart.data[a+k]*l
       continue
     }
     const land=x>-123&&x<-122&&y>47&&y<48?sample(sound,x+123,48-y):x>-132&&x<-116&&y>42&&y<54?sample(nw,(x+132)/16,(54-y)/12):sample(world,(180+x)/360,(90-y)/180)
     const u0=n[0]*425+n[1]*213+phase*40,v0=n[2]*425+n[1]*280
     const system=fbm(u0*.41,v0*.41),fx=u0+47*system,fy=v0-23*system
     const cover=fbm(fx,fy)*.28+system*.35+.24*fbm(fx*4,fy*4)+.13*fbm(fx*15,fy*15)
     const cloud=smooth((cover-.53+amount*.10)*5.9)*smooth(h/11)
     const rim=(1-sqrt(d)/R)**3*smooth(h/10)
     const rock=fbm(x*14,y*14)*.52+fbm(x*4.2,y*3.2)*.48
     const dry=clamp((17-abs(abs(y)-28))*.051+rock-.49)
     const snow=smooth((abs(y)+rock*9-68)/5)
     const tint=exp(-((angle/.11)**2)),gain=l*(.51+rock*.84)
     const glint=land?0:170*clamp(angle)**26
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
export async function earthRenderer(canvas,s,signal){
 const [globe,nw,puget,city]=await Promise.all([
   image(planet),image(region),image(sound),
   fetch(new URL('./locations/seattle.json',import.meta.url),{signal}).then(r=>r.json())
 ])
 signal.throwIfAborted()
 const assets={globe,region:nw,sound:soundMask(puget),chart:district(city,s)}
 const gl=canvas.getContext('webgl2',{alpha:false,depth:false,antialias:false,preserveDrawingBuffer:true})
 if(gl)try{return hardware(gl,assets,s)}
 catch(e){
   console.warn('Orbital view switching to software',e)
   gl.getExtension('WEBGL_lose_context')?.loseContext()
   const substitute=canvas.cloneNode()
   canvas.replaceWith(substitute)
   canvas=substitute
 }
 return software(canvas,assets,s)
}
