// The motion pass rasterizes measured footprints in east/north/up metres.
// Ground heights and material seeds follow the district builder. Building
// tops, including the tops of elevated parts, are absolute elevations.
import {earcut} from './geo.js?v=3f580377ebbd'
import {rng} from './world.js?v=3f580377ebbd'
import {outward} from './envelope.js?v=3f580377ebbd'
import {lowAir} from './earth-shader.js?v=3f580377ebbd'

export function flightLots(buildings,seed,city){
 return buildings.map(([height,p,base=0,tone])=>{
   let x=0,y=0
   for(let j=0;j<p.length;j+=2){x+=p[j];y+=p[j+1]}
   const u=Math.round(x*4/p.length),v=Math.round(y*4/p.length)
   const random=rng(seed^Math.imul(u,2246822519)^Math.imul(v,3266489917))
   random();random()
   const paint=tone??random(),theme=Math.floor(7*random())
   if(height<=0){
     if(city==='paris'||city==='venice')height=9+9*random()
     else height=7+random()*(city==='nyc'?47:city==='tokyo'?18:8)
   }
   return [Math.max(height,base+2),p,base,paint,theme]
 }).sort((a,b)=>a[0]-b[0])
}

export function flightMesh(lots){
 // One interleaved buffer per map. No geometry upload or polygon sort per
 // frame. Roofs have zero xy normal and sample the existing chart texture.
 const verts=new Float32Array(lots.reduce((n,[,p])=>n+9*p.length/2,0)*8)
 let n=0
 for(const [top,p,base,tone,theme] of lots){
   const sign=outward(p)
   function add(i,z,nx=0,ny=0,u=0){
     verts[n++]=p[i];verts[n++]=p[i+1];verts[n++]=z
     verts[n++]=nx;verts[n++]=ny;verts[n++]=u
     verts[n++]=tone;verts[n++]=theme
   }
   for(const idx of earcut(p))add(idx*2,top)
   for(let i=0;i<p.length;i+=2){
     const j=(i+2)%p.length,x=p[j]-p[i],y=p[j+1]-p[i+1],w=Math.hypot(x,y)
     if(w<.01)continue
     const nx=-sign*y/w,ny=sign*x/w
     add(i,base,nx,ny);add(j,base,nx,ny,w);add(j,top,nx,ny,w)
     add(i,base,nx,ny);add(j,top,nx,ny,w);add(i,top,nx,ny)
   }
 }
 return verts.subarray(0,n)
}

const vertex=`#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 facade;
layout(location=2) in vec2 style;
uniform vec3 eye;
uniform vec2 heading,offset,scale;
out vec3 pos;
out vec3 face;
flat out vec2 finish;
void main(){
  vec2 xy=position.xy-eye.xy;
  float d=eye.z-position.z;
  vec2 film=mat2(heading.y,heading.x,-heading.x,heading.y)*xy;
  // Infinite far projection, near plane adapting to the approach height.
  gl_Position=vec4(film*scale+d*offset,d-2.*max(1.,eye.z-380.),d);
  pos=position;face=facade;finish=style;
}`
const fragment=`#version 300 es
precision highp float;
in vec3 pos;
in vec3 face;
flat in vec2 finish;
uniform sampler2D chart;
uniform highp sampler2DShadow shade;
uniform vec2 shadowSlope;
uniform vec3 eye,sun;
uniform mat3 basis;
uniform highp uint groundSeed;
uniform vec2 deck;
out vec4 pixel;
${lowAir}
void main(){
  vec3 light=transpose(basis)*sun;
  vec3 ray=normalize(pos-eye);
  vec2 map=vec2(.5)+vec2(1.,-1.)*pos.xy/960.;
  float alpha=1.-smoothstep(354.,465.,max(abs(pos.x),abs(pos.y)));
  alpha*=1.-smoothstep(1450.,2900.,eye.z);
  if(alpha<=0.)discard;
  float day=smoothstep(-.14,.16,light.z);
  vec2 projected=pos.xy+face.xy*1.15+shadowSlope*pos.z;
  float visibility=texture(shade,vec3(.5+projected/1536.,1.-(pos.z+.65)/512.));
  visibility*=smoothstep(-.025,.05,light.z);
  vec3 tint=mix(vec3(1.20,.52,.26),vec3(1.,.97,.90),smoothstep(.01,.35,light.z));
  vec3 color;
  if(dot(face.xy,face.xy)<.5){
    vec3 material=texture(chart,map).rgb;
    vec3 incident=vec3(.41,.48,.58)+visibility*tint*sqrt(max(0.,light.z));
    color=material*mix(vec3(.21,.26,.35),incident,day);
  }else{
    float glass=step(3.5,finish.y);
    vec2 cell=vec2(face.z/(2.3+finish.x),pos.z/(3.1+glass*.72));
    vec2 size=max(fwidth(cell),vec2(.001));
    vec2 panel=vec2(.31,.32)+vec2(.12,.08)*glass;
    vec2 edge=abs(fract(cell)-.5);
    vec2 interior=clamp((panel-edge)/size+.5,0.,1.);
    interior=mix(interior,panel*2.,smoothstep(vec2(.4),vec2(1.2),size));
    float incidence=max(0.,dot(face.xy,light.xy));
    float b=.38+.37*finish.x;
    vec3 stone=mix(vec3(.96,.97,1.),vec3(1.,.70,.53),step(1.5,finish.y)*(1.-glass))*b;
    vec3 wall=stone*mix(vec3(.12,.17,.26),vec3(.29,.34,.40)+tint*incidence*visibility,day);
    float room=value(uint(floor(cell.x))*373u+uint(floor(cell.y))*191u+uint(finish.x*16777215.));
    float visible=1.-smoothstep(.39,1.5,max(size.x,size.y));
    vec3 window=mix(vec3(.04,.07,.11),vec3(.12,.22,.32),day);
    window+=vec3(1.,.63,.28)*(1.-day)*mix(.31,step(.69,room),visible);
    color=mix(wall,window,interior.x*interior.y);
    color*=.72+.28*smoothstep(0.,12.,pos.z);
  }
  float air=1.-exp(-.00017*length(pos-eye));
  color=mix(color,mix(vec3(.045,.068,.116),vec3(.61,.70,.79),day),air);
  vec2 ground=(pos.xy-ray.xy*(pos.z/ray.z))*.001;
  pixel=vec4(troposphere(color,ground,ray,eye.z*.001,light.z),alpha);
}`

function link(gl,shader,vs,fs){
 const program=gl.createProgram()
 for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const compiled=shader(gl,type,source)
   gl.attachShader(program,compiled);gl.deleteShader(compiled)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 return program
}

// The sun is stationary during a visit to the globe. Render its depth
// from the same triangles once per map, in metres along the height axis.
export function buildingPass(gl,shader,chartUnit,sky,deck){
 const program=link(gl,shader,vertex,fragment)
 const shadow=link(gl,shader,`#version 300 es
 layout(location=0) in vec3 position;
 uniform vec2 shadowSlope;
 void main(){
   gl_Position=vec4((position.xy+shadowSlope*position.z)/768.,1.-position.z/256.,1.);
 }`,`#version 300 es
 precision highp float;
 void main(){}`)
 const shadowSlope=gl.getUniformLocation(shadow,'shadowSlope')
 const sunMap=gl.createFramebuffer(),tex=gl.createTexture()
 gl.activeTexture(gl.TEXTURE0+7);gl.bindTexture(gl.TEXTURE_2D,tex)
 const loc=k=>gl.getUniformLocation(program,k)
 const axis=loc('shadowSlope')
 const eye=loc('eye'),heading=loc('heading'),basis=loc('basis'),seed=loc('groundSeed'),scale=loc('scale'),offset=loc('offset')
 gl.useProgram(program)
 gl.uniform1i(loc('chart'),chartUnit)
 gl.uniform1i(loc('shade'),7)
 gl.uniform3fv(loc('sun'),sky)
 gl.uniform2fv(loc('deck'),deck)
 const vao=gl.createVertexArray(),buffer=gl.createBuffer()
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 for(const [i,count,at] of [[0,3,0],[1,3,12],[2,2,24]]){
   gl.vertexAttribPointer(i,count,gl.FLOAT,false,32,at);gl.enableVertexAttribArray(i)
 }
 gl.bindVertexArray(null)
 let length=0,allocated=false
 return {
   load(data){
     length=0
     if(!data)return
     const {lots,shift}=data
     const mesh=flightMesh(lots)
     gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
     gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW)
     gl.bindFramebuffer(gl.FRAMEBUFFER,sunMap)
     if(!allocated){
       gl.activeTexture(gl.TEXTURE0+7);gl.bindTexture(gl.TEXTURE_2D,tex)
       gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT16,1536,1536)
       gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE)
       gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
       gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
       for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
       gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,tex,0)
       gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)
       allocated=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
       if(!allocated){gl.bindFramebuffer(gl.FRAMEBUFFER,null);return}
     }
     length=mesh.length/8
     gl.viewport(0,0,1536,1536)
     gl.useProgram(shadow);gl.uniform2fv(shadowSlope,shift)
     gl.bindVertexArray(vao)
     gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT)
     if(shift[0]||shift[1])gl.drawArrays(gl.TRIANGLES,0,length)
     gl.disable(gl.DEPTH_TEST)
     gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null)
     gl.useProgram(program);gl.uniform2fv(axis,shift)
   },
   paint(view){
     const {width:w,height:h,camera:[cx,cy,f,km],centre:[x,y],yaw}=view
     if(!length||km>=2.9||view.distance>.68+km*Math.hypot(w,h)/(2*f))return
     gl.useProgram(program)
     gl.uniform3f(eye,x*1000,y*1000,km*1000)
     gl.uniform2f(heading,Math.sin(yaw),Math.cos(yaw))
     gl.uniform2f(scale,2*f/w,2*f/h)
     gl.uniform2f(offset,2*cx/w-1,2*cy/h-1)
     gl.uniformMatrix3fv(basis,false,view.basis)
     gl.uniform1ui(seed,view.groundSeed||0)
     gl.bindVertexArray(vao)
     gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT)
     gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
     gl.drawArrays(gl.TRIANGLES,0,length)
     gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST)
     gl.bindVertexArray(null)
   },
   dispose(){
     gl.deleteProgram(shadow);gl.deleteFramebuffer(sunMap);gl.deleteTexture(tex)
     gl.deleteVertexArray(vao);gl.deleteBuffer(buffer);gl.deleteProgram(program)
   }
 }
}
