// The blur of the lens in a moving view.
//
// A still exposure samples the whole iris. A moving one sends its few rays
// through the middle, so its picture is sharp at every distance. But it knows
// the distance of every pixel, and with it the disc over which the iris would
// have spread that light. These passes spread it, at a quarter of the output
// scale: what lies in front of the plane of focus and what lies behind it are
// kept apart, because the one covers what is sharp and the other is covered.
@group(0) @binding(5) var<uniform> taps:array<vec4f,64>;
@group(0) @binding(6) var farMap:texture_2d<f32>;
@group(0) @binding(7) var nearMap:texture_2d<f32>;
@group(0) @binding(8) var spreadMap:texture_2d<f32>;
@group(0) @binding(9) var smoothly:sampler;
// Is the end of the world blurred already? Then it is a layer of its own behind
// these two (haze() in dist/outline-subject.wgsl).
fn veiled()->bool{return (u32(u[1019])&512u)!=0u;}
// far, near: light times its share of the pixel, and that share. spread: the
// radius of the disc behind and in front, times the share, the widest one, in
// quarter pixels, and the share of all that is not hidden by what is in focus.
struct Layers{@location(0) far:vec4f,@location(1) near:vec4f,@location(2) spread:vec4f}
@fragment fn collect(@builtin(position) at:vec4f)->Layers{
 let start=4*vec2i(at.xy);let last=vec2i(shownSize())-1;
 var o=Layers(vec4f(0.),vec4f(0.),vec4f(0.));
 // Every second pixel, like the black squares of a chessboard. The disc is
 // wider than the gaps between them.
 for(var i=0;i<8;i++){
   let p=min(start+vec2i(2*(i&1)+((i>>1)&1),i>>1),last);
   if(veiled()&&depthAt(p)>50000.){o.spread.w+=1./8.;continue;}
   let c=.25*blurAt(p);
   if(abs(c)<.5){continue;}
   let light=vec4f(min(pixel(p),vec3f(4000.)),1.);
   let share=smoothstep(.5,1.2,abs(c))/8.;
   if(c>0.){
     o.far+=share*light;o.spread.x+=share*c;o.spread.w+=share;
     if(veiled()){o.spread.z=max(o.spread.z,c);}
   }else{o.near+=share*light;o.spread.y-=share*c;o.spread.z=max(o.spread.z,-c);}
 }
 return o;
}
@fragment fn halve(@builtin(position) at:vec4f)->Layers{
 let last=vec2i(textureDimensions(farMap))-1;
 var o=Layers(vec4f(0.),vec4f(0.),vec4f(0.));
 for(var i=0;i<4;i++){
   let p=min(2*vec2i(at.xy)+vec2i(i%2,i/2),last);
   o.far+=.25*textureLoad(farMap,p,0);o.near+=.25*textureLoad(nearMap,p,0);
   let s=textureLoad(spreadMap,p,0);
   o.spread=vec4f(o.spread.xy+.25*s.xy,max(o.spread.z,s.z),o.spread.w+.25*s.w);
 }
 return o;
}
// The widest disc that may reach a point.
fn reachOf(p:vec2i)->f32{
 let top=i32(textureNumLevels(spreadMap))-1;
 var widest=0.;
 let whole=vec2i(textureDimensions(spreadMap,top));
 for(var i=0;i<whole.x*whole.y;i++){widest=max(widest,textureLoad(spreadMap,vec2i(i%whole.x,i/whole.x),top).z);}
 if(widest<.5){return 0.;}
 let level=clamp(i32(ceil(log2(max(1.,widest)))),0,top);
 let size=vec2i(textureDimensions(spreadMap,level));
 var most=0.;
 for(var i=0;i<9;i++){
   most=max(most,textureLoad(spreadMap,clamp((p>>vec2u(u32(level)))+vec2i(i%3-1,i/3-1),vec2i(0),size-1),level).z);
 }
 return most;
}
struct Spread{@location(0) far:vec4f,@location(1) near:vec4f}
@fragment fn gather(@builtin(position) at:vec4f)->Spread{
 let p=vec2i(at.xy);let size=vec2f(textureDimensions(farMap));
 let reach=reachOf(p);
 var own=0.;
 for(var i=0;i<9;i++){
   let q=clamp(p+vec2i(i%3-1,i/3-1),vec2i(0),vec2i(size)-1);
   own=max(own,textureLoad(spreadMap,q,0).x/max(.0001,textureLoad(farMap,q,0).a));
 }
 let radius=max(reach,own);
 if(radius<.5){return Spread(vec4f(0.),vec4f(0.));}
 // Each tap stands for the area around it.
 let gap=radius*.2216;let level=log2(max(1.,1.2*gap));
 var far=vec4f(0.);var near=vec4f(0.);
 // How far do discs behind the focus reach around here? Over the end of the
 // world nothing holds them back.
 let ring=log2(max(1.,radius));var typical=0.;var limit=own;var shown=0.;var whole=0.;
 if(veiled()){
   typical=textureSampleLevel(spreadMap,smoothly,at.xy/size,ring).x/max(.0001,textureSampleLevel(farMap,smoothly,at.xy/size,ring).a);
   if(textureLoad(spreadMap,p,0).w>textureLoad(farMap,p,0).a+.4){limit=1.e9;}
 }
 // The barrel of the lens cuts the disc into an ellipse.
 let place=4.*at.xy-.5*shownSize();let open=openingAt(place);
 let outward=place/max(.5,length(place));let aside=vec2f(-outward.y,outward.x);
 let squeeze=vec2f(open.y,open.z)/sqrt(open.y*open.z);
 for(var i=0;i<64;i++){
   let tap=radius*taps[i];
   let uv=(at.xy+outward*(dot(tap.xy,outward)*squeeze.x)+aside*(dot(tap.xy,aside)*squeeze.y))/size;
   let spread=textureSampleLevel(spreadMap,smoothly,uv,level);
   if(veiled()){let w=saturate((typical-tap.w)/gap+.5);shown+=w*spread.w;whole+=w;}
   if(limit>0.){
     let light=textureSampleLevel(farMap,smoothly,uv,level);
     if(light.a>.001){
       // What lies further behind cannot reach over what covers it.
       let c=min(spread.x/light.a,limit);
       far+=light*saturate((c-tap.w)/gap+.5)/max(.25,c*c);
     }
   }
   if(reach>0.){
     let light=textureSampleLevel(nearMap,smoothly,uv,level);
     if(light.a>.001){
       let c=spread.y/light.a;
       near+=light*saturate((c-tap.z)/gap+.5)/max(.25,c*c);
     }
   }
 }
 // Where one disc after another overlaps, nothing behind is left to see.
 let cover=saturate(near.a*radius*radius/64.);
 let light=far.rgb/max(1.e-6,far.a);let over=vec4f(near.rgb/max(1.e-6,near.a),1.)*cover;
 if(veiled()){
   // The rest of the disc shows what lies behind. What is in focus hides a part
   // of it: that part is taken to be like the one beside it.
   let part=saturate(far.a*radius*radius/64./max(.15,shown/max(whole,1.e-6)));
   return Spread(vec4f(light,1.)*part,over);
 }
 return Spread(vec4f(light,step(1.e-6,far.a)),over);
}
