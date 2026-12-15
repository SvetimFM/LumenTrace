// Ray tracing for streets on browsers with accelerated WebGL 2 but no WebGPU.
// The camera, materials and traversal come from the shared WGSL sources.
import {points} from './sampling.js?v=dc7a996938b5';
import {textureUploader} from './residency.js?v=dc7a996938b5';
import {exposure} from './world.js?v=dc7a996938b5';
const vert=`#version 300 es
void main(){gl_Position=vec4(gl_VertexID==2?3.:-1.,gl_VertexID==1?3.:-1.,0.,1.);}`;
const show=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D imageMap;
uniform vec4 grading;
uniform float samples;
uniform float night;
uniform float antiAlias;
out vec4 result;
vec3 pixel(ivec2 pos){return texelFetch(imageMap,clamp(pos,ivec2(0),textureSize(imageMap,0)-1),0).rgb/samples;}
vec3 edgePixel(ivec2 xy,ivec2 size){return pixel(xy);}
// Contour coverage. Classify in bounded display light, then mix in
// compressed HDR so that a small glint cannot flood a dark foreground.
float edgeLuma(vec3 rgb,float gain){
 float y=dot(rgb,vec3(.25,.5,.25))*gain;
 return y/(y+.24);
}
vec4 contour(vec3 c,vec3 l,vec3 r,vec3 a,vec3 b,ivec2 p,ivec2 size,float gain,float strength){
 float cc=edgeLuma(c,gain);
 float dl=edgeLuma(l,gain)-cc;
 float dr=edgeLuma(r,gain)-cc;
 float da=edgeLuma(a,gain)-cc;
 float db=edgeLuma(b,gain)-cc;
 float contrast=min(abs(abs(dl)-abs(dr)),abs(abs(da)-abs(db)));
 if(contrast<=.0784){return vec4(0.);}
 ivec2 x=ivec2(1,0);
 ivec2 y=ivec2(0,1);
 float dx=dr;
 float dy=db;
 vec3 acrossX=r;
 vec3 acrossY=b;
 if(abs(dl)>abs(dr)){x=-x;dx=dl;acrossX=l;}
 if(abs(da)>abs(db)){y=-y;dy=da;acrossY=a;}
 if(dx*dy<=0.){return vec4(0.);}
 float change=.5*(dx+dy);
 // The far quadrant and both shoulders distinguish a step in a diagonal
 // contour from an isolated stroke, checker pattern or square corner.
 float farSide=(edgeLuma(edgePixel(p+x+y,size),gain)-cc)/change;
 float s=(edgeLuma(edgePixel(p-x+y,size),gain)-cc)/change;
 float t=(edgeLuma(edgePixel(p+x-y,size),gain)-cc)/change;
 float line=clamp((farSide-.35)*2.,0.,1.)*clamp((.65-min(s,t))*2.,0.,1.);
 float conf=clamp((contrast-.0784)*7.08,0.,1.)*clamp((1.-abs(dx-dy)/abs(change))*1.5,0.,1.);
 float coverage=strength*line*conf*(.17+.135*clamp(max(s,t),0.,1.));
 float wx=sqrt(max(.001,1.-cc-dx));
 float wy=sqrt(max(.001,1.-cc-dy));
 float k=.5*(wx+wy)*coverage;
 float weight=k/(k+sqrt(max(.001,1.-cc))*(1.-coverage));
 return vec4((acrossX*wx+acrossY*wy)/(wx+wy),weight);
}
void main(){
 ivec2 size=textureSize(imageMap,0);
 ivec2 p=ivec2(gl_FragCoord.x,float(size.y)-gl_FragCoord.y);vec2 q=(vec2(p)+.5)/vec2(size)-.5;
 vec3 c=pixel(p);
 if(antiAlias>0.){
   ivec2 x=ivec2(1,0),y=ivec2(0,1);
   vec4 edge=contour(c,pixel(p-x),pixel(p+x),pixel(p-y),pixel(p+y),p,size,grading.x,antiAlias);
   c=mix(c,edge.rgb,edge.a);
 }
 if(night>.5){
   vec3 bloom=pixel(p+ivec2(2,0))+pixel(p-ivec2(2,0))+pixel(p+ivec2(0,2))+pixel(p-ivec2(0,2));
   c+=.019*max(bloom-1.7,vec3(0));
 }
 c*=.7793*grading.x*(1.-1.06*dot(q,q))*vec3(1.+.34*grading.y,1.,1.-.47*grading.y);
 if(grading.z==1.)c=c*vec3(1.1,.98,.9)+vec3(0.,0.,.006);
 if(grading.z==2.||grading.w==5.)c=vec3(dot(c,vec3(.24,.68,.08)));
 else if(grading.z==3.)c=c*vec3(1.1,.94,.79)+vec3(.004,0.,.023);
 result=vec4(pow(clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.),vec3(.455)),1.);
}`;
export async function cityGPU(canvas,atlas,fail,explicit=false){
 const gl=canvas.getContext('webgl2',{alpha:false,depth:false,antialias:false,powerPreference:'high-performance',failIfMajorPerformanceCaveat:true});
 if(!gl)throw Error('WebGL 2 acceleration unavailable.');
 // SwiftShader can report a fast context even when shader compilation
 // blocks input for seconds. Keep the worker pool in Auto on these devices.
 const info=gl.getExtension('WEBGL_debug_renderer_info');
 if(!explicit&&info&&/SwiftShader|llvmpipe|softpipe|Microsoft Basic Render/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))){
   throw Error('Software WebGL detected. Select WebGL 2 to force it.')
 }
 if(!gl.getExtension('EXT_color_buffer_float'))throw Error('WebGL float render targets unavailable.');
 const res=await fetch('./street.frag?v=dc7a996938b5');
 if(!res.ok)throw Error('Street shader missing');
 const parallel=gl.getExtension('KHR_parallel_shader_compile');
 function compile(type,src){
   const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
   return s
 }
 const vertex=compile(gl.VERTEX_SHADER,vert);
 async function link(src){
   const p=gl.createProgram(),shader=compile(gl.FRAGMENT_SHADER,src);
   gl.attachShader(p,vertex);gl.attachShader(p,shader);gl.linkProgram(p);
   // COMPILE_STATUS and LINK_STATUS are synchronization points. Let the
   // WASM preview continue while drivers with parallel compilation work.
   if(parallel)while(!gl.getProgramParameter(p,parallel.COMPLETION_STATUS_KHR)){
     if(gl.isContextLost())throw Error('WebGL context lost during compilation');
     await new Promise(resolve=>setTimeout(resolve,8))
   }
   if(!gl.getProgramParameter(p,gl.LINK_STATUS)){
     const message=[gl.getShaderInfoLog(vertex),gl.getShaderInfoLog(shader),gl.getProgramInfoLog(p)].filter(Boolean).join(' ');
     gl.deleteProgram(p);gl.deleteShader(shader);throw Error(message||'WebGL program unavailable')
   }
   gl.deleteShader(shader);return p
 }
 const [trace,screen]=await Promise.all([link(await res.text()),link(show)]);
 const loc=(p,k)=>gl.getUniformLocation(p,k);
 gl.useProgram(trace);
 ['geometryMap','actorMap','atlasMap','previous'].forEach((k,i)=>gl.uniform1i(loc(trace,k),i));
 const uniforms=gl.createBuffer();
 gl.bindBuffer(gl.UNIFORM_BUFFER,uniforms);gl.bufferData(gl.UNIFORM_BUFFER,1280*4,gl.DYNAMIC_DRAW);
 gl.uniformBlockBinding(trace,gl.getUniformBlockIndex(trace,'Settings'),0);
 gl.bindBufferBase(gl.UNIFORM_BUFFER,0,uniforms);
 gl.useProgram(screen);gl.uniform1i(loc(screen,'imageMap'),3);
 const grade=loc(screen,'grading'),samples=loc(screen,'samples'),night=loc(screen,'night'),aa=loc(screen,'antiAlias');
 function bind(i,tex){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex)}
 function make(unit,w,h,format=gl.RGBA32F){
   const t=gl.createTexture();bind(unit,t);
   gl.texStorage2D(gl.TEXTURE_2D,1,format,w,h);
   for(const f of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,f,gl.NEAREST);
   return t
 }
 const tex=[make(0,1024,352),make(1,1024,44)];
 const letters=make(2,1024,24+1013,gl.R32UI);
 function setPrints(bytes){
   if(bytes.byteLength!==18*320*180*4)throw Error('Print atlas has the wrong size')
   bind(2,letters)
   const aligned=new Uint32Array(1024*1013)
   aligned.set(new Uint32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4))
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,24,1024,1013,gl.RED_INTEGER,gl.UNSIGNED_INT,aligned)
 }
 gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,1024,24,gl.RED_INTEGER,gl.UNSIGNED_INT,new Uint32Array(atlas.buffer,atlas.byteOffset,atlas.byteLength/4));
 const upload=textureUploader(gl,bind,tex);
 let w0=0,h0=0,pair=[],front=0,guide;
 let filters,hist=[],index=0;
 async function loadFilters(){
   const [resolve,motion]=await Promise.all(['./resolve.frag?v=dc7a996938b5','./motion.frag?v=dc7a996938b5'].map(async url=>{
     const res=await fetch(url);if(!res.ok)throw Error('Missing motion filter');
     const p=await link(await res.text());
     gl.uniformBlockBinding(p,gl.getUniformBlockIndex(p,'Settings'),0);
     return p
   }));
   gl.useProgram(resolve);
   ['film','geom','oldFilm','oldGeom'].forEach((k,i)=>gl.uniform1i(loc(resolve,k),3+i));
   gl.useProgram(motion);
   gl.uniform1i(loc(motion,'imageMap'),5);gl.uniform1i(loc(motion,'depthMap'),6);
   return [resolve,motion]
 }
 function attach(f,a,b){
   gl.bindFramebuffer(gl.FRAMEBUFFER,f);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,a,0);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,gl.TEXTURE_2D,b,0);
   gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('WebGL frame allocation failed')
 }
 function resolveFrame(w,h,[resolve,motion]){
   if(hist[0]?.w!==w||hist[0].h!==h){
     for(const t of hist){gl.deleteFramebuffer(t.f);gl.deleteTexture(t.color);gl.deleteTexture(t.depth)}
     hist=[0,1].map(()=>{
       const f=gl.createFramebuffer(),color=make(5,w,h,gl.RGBA16F),depth=make(6,w,h,gl.RG16F);
       attach(f,color,depth);
       return {f,color,depth,w,h}
     })
   }
   const prev=hist[index],next=hist[index^=1];
   gl.viewport(0,0,w,h);gl.useProgram(resolve);
   gl.bindFramebuffer(gl.FRAMEBUFFER,next.f);bind(3,pair[front].tex);bind(4,guide);bind(5,prev.color);bind(6,prev.depth);
   gl.drawArrays(gl.TRIANGLES,0,3);
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(motion);bind(5,next.color);bind(6,next.depth);
   gl.drawArrays(gl.TRIANGLES,0,3);
   if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL reconstruction failed')
 }
 function targets(w,h){
   if(w===w0&&h===h0)return;
   for(const t of pair){gl.deleteFramebuffer(t.f);gl.deleteTexture(t.tex)}
   pair=[];w0=h0=0;
   if(guide)gl.deleteTexture(guide);
   guide=make(4,w,h,gl.RGBA16F);
   for(let i=0;i<2;i++){
     const t={tex:make(3,w,h),f:gl.createFramebuffer()};pair.push(t);
     attach(t.f,t.tex,guide)
   }
   w0=w;h0=h;front=0
 }
 let lost=false;
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();lost=true;fail('WebGL context lost')},{once:true});
 const check=()=>{if(lost||gl.isContextLost())throw Error('WebGL context lost')};
 function dispatch(params,w,h,rows,y,first,n,fast){
   check();targets(w,rows);points(params,first,n);
   params.set([w,h,y,rows,first,n,+fast],1020);params[1031]=+(Math.max(w,h)>=800);
   gl.bufferSubData(gl.UNIFORM_BUFFER,0,params);
   gl.viewport(0,0,w,rows);gl.useProgram(trace);bind(3,pair[front].tex);front^=1;
   gl.bindFramebuffer(gl.FRAMEBUFFER,pair[front].f);gl.drawArrays(gl.TRIANGLES,0,3);
   if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL dispatch failed')
 }
 // Bound queued frames without reading the framebuffer back during motion.
 async function complete(){
   const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
   if(!fence)throw Error('WebGL queue unavailable');
   try{
     const start=performance.now();let polls=0;
     for(;;){
       const status=gl.clientWaitSync(fence,0,0);
       if(status===gl.WAIT_FAILED||performance.now()-start>15000)throw Error('WebGL frame interrupted');
       if(status!==gl.TIMEOUT_EXPIRED)break;
       await new Promise(resolve=>setTimeout(resolve,polls++<3?0:4))
     }
   }finally{gl.deleteSync(fence)}
   check()
 }
 function read(w,h){
   gl.bindFramebuffer(gl.FRAMEBUFFER,pair[front].f);
   const buf=new Float32Array(w*h*4),rgb=new Float32Array(w*h*3);
   gl.readPixels(0,0,w,h,gl.RGBA,gl.FLOAT,buf);
   if(buf[3]!==1||buf.at(-1)!==1)throw Error('Incomplete WebGL readback');
   for(let i=0,j=0;i<buf.length;i+=4){rgb[j++]=buf[i];rgb[j++]=buf[i+1];rgb[j++]=buf[i+2]}
   return rgb
 }
 // Sample the displayed image once, immediately before the default
 // framebuffer is discarded. Reading a small, fenced, 8-bit target avoids
 // a synchronous full-screen RGBA32F download on integrated GPUs.
 let meterTarget,generation=0;
 function sampleDisplay(w,h){
   if(!meterTarget){
     const color=make(7,256,192,gl.RGBA8);
     meterTarget=gl.createFramebuffer();
     gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,meterTarget);
     gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,color,0);
   }else gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,meterTarget);
   gl.blitFramebuffer(0,0,w,h,0,0,256,192,gl.COLOR_BUFFER_BIT,gl.NEAREST);
   gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null)
 }
 function readMeter(){
   const bytes=new Uint8Array(256*192*4),bins=new Uint32Array(128);
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,meterTarget);
   gl.readPixels(0,0,256,192,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);
   for(let i=0;i<bytes.length;i+=4)bins[Math.floor((.21*bytes[i]+.72*bytes[i+1]+.07*bytes[i+2])/2)]++;
   return {bins}
 }
 async function live(world,items,params,w,h,s,first=-1,last=false){
   const turn=++generation;
   upload(world,items);
   const temporal=params[1033]===1&&first<0,ow=temporal?params[1036]:w,oh=temporal?params[1037]:h;
   if(canvas.width!==ow||canvas.height!==oh){canvas.width=ow;canvas.height=oh}
   const fx=temporal?await(filters??=loadFilters()):null;
   if(turn!==generation)return;
   params.set([2**exposure(s),(s.wb-5400)/3400,s.film,+(s.sensor===5)],1027);
   dispatch(params,w,h,h,0,Math.max(0,first),1,first<0);
   if(temporal){resolveFrame(ow,oh,fx);await complete();return}
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(screen);bind(3,pair[front].tex);
   gl.uniform4f(grade,2**exposure(s),(s.wb-5400)/3400,s.film,s.sensor||0);
   gl.uniform1f(aa,params[1083]*Math.max(0,(7-Math.max(0,first))/7));
   gl.uniform1f(samples,Math.max(0,first)+1);gl.uniform1f(night,+(s.alt<.16));
   gl.drawArrays(gl.TRIANGLES,0,3);
   if(last)sampleDisplay(w,h);
   await complete();
   return last&&turn===generation?readMeter():null
 }
 async function photo(data,world,items){
   generation++;
   upload(world,items);
   return {dispose(){},async band(w,h,y,rows,n,progress,checkCancel){
     let first=0;
     while(first<n){
       checkCancel();const count=Math.min(n-first,Math.max(1,Math.min(8,Math.floor(260000/(w*rows)))));
       dispatch(data.params,w,h,rows,y,first,count,false);await complete();first+=count;progress(count*rows*w)
     }
     return read(w,rows)
   }}
 }
 return {setPrints,rendererInfo:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):null,name:'WebGL 2 · street ray tracer',label:'WebGL 2',capacity:3840*2160,splitBVH:true,canPresent:true,live,photo,get lost(){return lost}}
}
