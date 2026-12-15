// WebGL 2 motion preview for devices without a high-performance WebGPU
// adapter. Same mesh and direct lighting as the photo, rasterized twice
// (camera and mirror camera). A photograph always follows the optical path.
import {skySource,fabricSource} from './weave-shader.js?v=dc7a996938b5';
import {COUNT,cloth,indices,fillVertices} from './drape.js?v=dc7a996938b5';
import {exposure,filmScale,pack} from './world.js?v=dc7a996938b5';

const shared=`#version 300 es
precision highp float;
precision highp int;
uniform mat3 axes;
uniform vec3 eye;
uniform vec2 canvasSize;
uniform float zoom;
uniform int layer;
`;
const vs=shared+`
layout(location=0) in vec4 vertex;
layout(location=1) in vec4 normal;
out vec3 point;
out vec3 surface;
out vec3 coords;
void main(){
 if(layer==0){
   gl_Position=vec4(gl_VertexID==2?3.:-1.,gl_VertexID==1?3.:-1.,.999999,1.);
   return;
 }
 point=vertex.xyz;surface=normal.xyz;coords=vec3(vertex.w,normal.w,0.);
 vec3 pos=point;
 if(layer==1)pos.y*=-1.;
 vec3 pp=(pos-eye)*axes;
 gl_Position=vec4(pp.xy*zoom*2./canvasSize,pp.z-.05,pp.z);
}`;
const fs=shared+`
in vec3 point;
in vec3 surface;
in vec3 coords;
out vec4 result;
uniform float param[136];
uniform vec4 grading;
uniform sampler2D art;
uniform sampler2D mirrorMap;
float sq(float a){return a*a;}
float sat(float x){return clamp(x,0.,1.);}
float wrap(float x){return fract(x+.5)-.5;}
float largest(vec3 a){return max(a.x,max(a.y,a.z));}
vec3 readColor(int i){return vec3(param[i],param[i+1],param[i+2]);}
vec3 texel(int i){return texelFetch(art,ivec2(i%1024,i/1024),0).xyz;}
vec3 mad(vec3 a,vec3 b,float x){return a+b*x;}
vec3 mul(vec3 a,float x){return a*x;}
vec3 prod(vec3 a,vec3 b){return a*b;}
vec3 sub(vec3 a,vec3 b){return a-b;}
float unitHash(uint a){
 a^=a>>16u;a*=0x7feb352du;a^=a>>15u;a*=0x846ca68bu;a^=a>>16u;
 return float(a>>8u)/16777216.;
}
float field(float x,float y,int count){
 vec2 p=vec2(x,y);ivec2 i=ivec2(floor(p));vec2 t=smoothstep(vec2(0.),vec2(1.),fract(p));
 uint k=uint(i.y)*83839u+uint(param[0]);
 uint a=k+(uint(i.x)&uint(count-1)),b=k+((uint(i.x)+1u)&uint(count-1));
 return mix(mix(unitHash(a),unitHash(b),t.x),mix(unitHash(a+83839u),unitHash(b+83839u),t.x),t.y);
}
`+skySource+fabricSource+`
vec3 skyWater(vec3 d){
 if(d.y>=-.00002||eye.y<=.0001)return horizonLight(d);
 float t=-eye.y/d.y;
 if(t>=80.)return horizonLight(d);
 vec3 p=eye+d*t,n=poolNormal(p,param[94]);
 float mu=sat(-dot(d,n));
 float f=.0204+.9796*power5(1.-mu);
 if(param[43]>=0.)f*=.23+1.31*sq(cos(param[43]));
 d+=2.*mu*n;d.y=abs(d.y);
 vec3 q=(vec3(d.x,-d.y,d.z)*axes);
 vec2 st=.5+zoom*q.xy/(q.z*canvasSize);
 vec4 mir=texture(mirrorMap,st);
 vec3 light=horizonLight(d)*.84;
 if(q.z>0.&&all(lessThan(abs(st-.5),vec2(.5))))light=mix(light,mir.rgb*mir.rgb*5.,mir.a);
 return min(f,1.)*.94*light+mix(vec3(.0018,.008,.018),vec3(.023,.035,.051),smoothstep(4.,35.,t));
}
void main(){
 vec2 p=gl_FragCoord.xy/canvasSize-.5;
 vec3 c;
 if(layer==0)c=skyWater(normalize(axes*vec3(p*canvasSize/zoom,1.)));
 else{
   vec3 cam=eye;
   if(layer==1)cam.y=-cam.y;
   c=lit(point,normalize(surface),coords,normalize(point-cam));
   if(layer==1){result=vec4(sqrt(c*.2),1.);return;}
 }
 c*=.7793*grading.x*(1.-1.06*dot(p,p))*vec3(1.+.34*grading.y,1.,1.-.47*grading.y);
 if(grading.z==1.)c=c*vec3(1.1,.98,.9)+vec3(0,0,.006);
 if(grading.z==2.||grading.w==5.)c=vec3(dot(c,vec3(.24,.68,.08)));
 else if(grading.z==3.)c=c*vec3(1.1,.94,.79)+vec3(.004,0,.023);
 vec3 y=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
 result=vec4(pow(clamp(y,0.,1.),vec3(.455)),1.);
}`;

export function motionDisplay(canvas){
 // The raster fallback has no accumulation target. Request hardware
 // multisampling for the moving fabric silhouette where available.
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true,powerPreference:'high-performance'});
 if(!gl)return null;
 function compile(type,code){
   const obj=gl.createShader(type);gl.shaderSource(obj,code);gl.compileShader(obj);
   if(!gl.getShaderParameter(obj,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(obj));
   return obj
 }
 const prog=gl.createProgram();
 gl.attachShader(prog,compile(gl.VERTEX_SHADER,vs));gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,fs));
 gl.linkProgram(prog);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 gl.useProgram(prog);
 const loc=Object.fromEntries(['layer','axes','zoom','eye','canvasSize','param','grading','art','mirrorMap'].map(k=>[k,gl.getUniformLocation(prog,k)]));
 const data=new Float32Array(COUNT*8),buf=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);
 gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
 for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,16*i)}
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
 const img=(w,h,pixels)=>gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
 function texture(unit){
   const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
   for(const p of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
   for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
   img(1,1,null);return t
 }
 const art=texture(0),reflection=texture(1);
 gl.uniform1i(loc.art,0);gl.uniform1i(loc.mirrorMap,1);
 const frame=gl.createFramebuffer(),depth=gl.createRenderbuffer();
 gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,reflection,0);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
 gl.enable(gl.DEPTH_TEST);
 let side=832,size='',lastImage=null,last=0,frames=0,elapsed=0;
 return (s,goal,detail,limit)=>{
   if(gl.isContextLost())throw Error('Playback context lost');
   const now=performance.now(),dt=now-last;last=now;
   if(dt>180){frames=elapsed=0}
   else if(dt>0){
     elapsed+=dt;frames++;
     if(frames>=10){
       const rate=1000*frames/elapsed;
       if(rate<.68*goal&&side>448)side-=96;
       if(rate>.9*goal&&side<1216)side+=96;
       frames=elapsed=0
     }
   }
   const n=detail==='native'?limit:Math.min(limit,Math.max(detail==='detail'?Math.max(1440,Math.ceil(.7*limit)):400,side));
   const ar=canvas.clientWidth/canvas.clientHeight,w=Math.max(3,Math.round(n*Math.min(1,ar))),h=Math.max(3,Math.round(n*Math.min(1,1/ar)));
   const sim=cloth(s),print=sim.texture;
   if(print&&lastImage!==print){
     gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,art);
     img(1024,1024,print);lastImage=print
   }
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,reflection);
   if(size!==w+'x'+h){
     size=w+'x'+h;canvas.width=w;canvas.height=h;
     gl.viewport(0,0,w,h);img(w,h,null);
     gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h)
   }
   gl.bufferSubData(gl.ARRAY_BUFFER,0,fillVertices(sim.at(s.rewind),data));
   const a=Math.cos(s.yaw),b=Math.sin(s.yaw),c=Math.cos(s.pitch),d=Math.sin(s.pitch);
   gl.uniformMatrix3fv(loc.axes,false,[a,0,-b,b*d,c,a*d,b*c,-d,a*c]);
   gl.uniform3fv(loc.eye,s.target.map((v,i)=>v-s.distance*[b*c,-d,a*c][i]));
   gl.uniform2f(loc.canvasSize,w,h);gl.uniform1f(loc.zoom,filmScale(s,w,h));
   gl.uniform4f(loc.grading,2**exposure(s),(s.wb-5400)/3400,s.film,s.sensor||0);
   gl.uniform1fv(loc.param,pack(s).subarray(0,136));
   gl.bindTexture(gl.TEXTURE_2D,art);gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
   gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform1i(loc.layer,1);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,reflection);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform1i(loc.layer,0);gl.drawArrays(gl.TRIANGLES,0,3);
   gl.uniform1i(loc.layer,2);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
   return h
 }
}
