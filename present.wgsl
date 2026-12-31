@group(0) @binding(0) var<storage,read> frame:array<vec4f>;
@group(0) @binding(1) var<storage,read> u:array<f32>;
@vertex fn vertex(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 let v=array<vec2f,3>(vec2f(-1,-1),vec2f(3,-1),vec2f(-1,3));
 return vec4f(v[i],0.,1.);
}
fn pixel(xy:vec2i,size:vec2i)->vec3f{
 let p=clamp(xy,vec2i(0),size-1);
 let sampleSum=filmAt(p,size);
 return sampleSum.xyz/max(1.,sampleSum.a);
}
fn edgePixel(xy:vec2i,size:vec2i)->vec3f{return pixel(xy,size);}
// The sum of the samples of a pixel and how many they are. While a still gathers
// its first ones, calmSource() in gpu.js reads them from dist/still.wgsl instead.
fn filmAt(p:vec2i,size:vec2i)->vec4f{
 let sum=frame[p.y*size.x+p.x];
 return vec4f(sum.rgb,select(u[1024]+u[1025],sum.a,u[1082]>.5&&u[1026]<.5));
}
// Match world.js windowPreview. The accumulator is read-only. A pixel
// stopped early by adaptive sampling retains its actual sample count.
fn windowPreview(c:vec3f,p:vec2i,size:vec2i)->vec3f{
 if(any(p<vec2i(1))||any(p>=size-1)){return c;}
 let n=filmAt(p,size).a;
 if(n<2.||n>=48.){return c;}
 let scale=max(max(u[1020],u[1021])/u[45],min(u[1020],u[1021])/u[46]);
 let radius=scale*u[33]*u[33]/(2.*u[34]*max(1.,1000.*u[35]-u[33]));
 let blend=clamp((radius-2.)/3.,0.,1.)*clamp((48.-n)/32.,0.,1.);
 if(blend<=0.){return c;}
 let luma=vec3f(.25,.5,.25);
 var sum=vec3f(0);
 var support=0.;
 for(var j=-1;j<=1;j++){
   for(var i=-1;i<=1;i++){
     if(i==0&&j==0){continue;}
     let q=pixel(p+vec2i(i,j),size);
     let diff=c-q;
     let total=.06+dot(luma,c+q);
     let range=1.+(3.+.4*n)*dot(luma,diff*diff)/(total*total);
     let weight=select(1.,.70710678,i*j!=0)/(range*range);
     sum+=q*weight;
     support+=weight;
   }
 }
 let center=clamp(.7*(support-1.),0.,2.);
 return c+(sum-support*c)*(blend/max(1e-12,support+center));
}
// Contour coverage. Classify in bounded display light, then mix in
// compressed HDR so that a small glint cannot flood a dark foreground.
fn edgeLuma(rgb:vec3f,gain:f32)->f32{
 let y:f32=dot(rgb,vec3f(.25,.5,.25))*gain;
 return y/(y+.24);
}
fn contour(c:vec3f,l:vec3f,r:vec3f,a:vec3f,b:vec3f,p:vec2i,size:vec2i,gain:f32,strength:f32)->vec4f{
 let cc:f32=edgeLuma(c,gain);
 let dl:f32=edgeLuma(l,gain)-cc;
 let dr:f32=edgeLuma(r,gain)-cc;
 let da:f32=edgeLuma(a,gain)-cc;
 let db:f32=edgeLuma(b,gain)-cc;
 let contrast:f32=min(abs(abs(dl)-abs(dr)),abs(abs(da)-abs(db)));
 if(contrast<=.0784){return vec4f(0.);}
 var x:vec2i=vec2i(1,0);
 var y:vec2i=vec2i(0,1);
 var dx:f32=dr;
 var dy:f32=db;
 var acrossX:vec3f=r;
 var acrossY:vec3f=b;
 if(abs(dl)>abs(dr)){x=-x;dx=dl;acrossX=l;}
 if(abs(da)>abs(db)){y=-y;dy=da;acrossY=a;}
 if(dx*dy<=0.){return vec4f(0.);}
 let change:f32=.5*(dx+dy);
 // The far quadrant and both shoulders distinguish a step in a diagonal
 // contour from an isolated stroke, checker pattern or square corner.
 let farSide:f32=(edgeLuma(edgePixel(p+x+y,size),gain)-cc)/change;
 let s:f32=(edgeLuma(edgePixel(p-x+y,size),gain)-cc)/change;
 let t:f32=(edgeLuma(edgePixel(p+x-y,size),gain)-cc)/change;
 let line:f32=clamp((farSide-.35)*2.,0.,1.)*clamp((.65-min(s,t))*2.,0.,1.);
 let conf:f32=clamp((contrast-.0784)*7.08,0.,1.)*clamp((1.-abs(dx-dy)/abs(change))*1.5,0.,1.);
 let coverage:f32=strength*line*conf*(.17+.135*clamp(max(s,t),0.,1.));
 let wx:f32=sqrt(max(.001,1.-cc-dx));
 let wy:f32=sqrt(max(.001,1.-cc-dy));
 let k:f32=.5*(wx+wy)*coverage;
 let weight:f32=k/(k+sqrt(max(.001,1.-cc))*(1.-coverage));
 return vec4f((acrossX*wx+acrossY*wy)/(wx+wy),weight);
}
// The film. Vignette, white balance and film stock belong to the light. The
// share of electrons and scattered particles is counted: probe.js holds the
// same hash and the same exact Poisson draw, so both devices show one grain.
fn mixBits(a:u32)->u32{
 var z:u32=(a^(a>>16u))*0x7feb352du;
 z=(z^(z>>15u))*0x846ca68bu;
 return z^(z>>16u);
}
fn countRatio(expected:f32,key:u32)->f32{
 if(expected>=24.){
   let a:f32=(f32(mixBits(key))+.5)/4294967296.;
   let b:f32=f32(mixBits(key^0x83d2e49bu))+.5;
   return 1.+sqrt(-2.*log(a))*cos(b*1.4629180792671596e-9)/sqrt(expected);
 }
 var n:f32=0.;
 var h:u32=mixBits(key^0xbef1a461u);
 let least:f32=exp(-expected);
 var product:f32=(f32(h)+.5)/4294967296.;
 for(var i:i32=0;i<96&&product>least;i++){
   n+=1.;h=mixBits(h+0x9e3779b9u);
   product*=(f32(h)+.5)/4294967296.;
 }
 return n/expected;
}
// The film of the heat view, as in dist/eyes-film.js.
fn heatColour(x:f32,palette:f32)->vec3f{
 let t=saturate(x);
 if(palette==1.){return vec3f(t);}
 if(palette==3.){return vec3f(1.-t);}
 if(palette==2.){
   let c=saturate(1.5-abs(4.*t-vec3f(3.1,2.1,1.05)))*(.25+.75*smoothstep(0.,.16,t));
   return mix(c,vec3f(1.),smoothstep(.88,1.,t));
 }
 // Iron: from the black of the sky over violet and red to a glow, lighter with every step.
 var iron=array<vec3f,9>(vec3f(4.,0.,24.),vec3f(38.,6.,108.),vec3f(98.,8.,150.),vec3f(158.,20.,146.),vec3f(206.,46.,104.),vec3f(236.,88.,44.),vec3f(250.,142.,14.),vec3f(255.,204.,56.),vec3f(255.,252.,226.));
 let at=min(7u,u32(8.*t));return mix(iron[at],iron[at+1u],8.*t-f32(at))/255.;
}
// The film of a bat's call: how loud the echo is, and by its colour how far it came. Where the
// call is just now (metres, word 2175) it flares up, as in dist/eyes-film.js.
fn echoColour(v:vec3f)->vec3f{
 let level=max(0.,v.x);let far=saturate(v.y/max(.0001,level));
 let hue=mix(mix(vec3f(1.,.86,.55),vec3f(1.,.3,.36),smoothstep(0.,.3,far)),vec3f(.2,.3,1.),smoothstep(.22,.8,far));
 let late=u[2175]-25.*far;let now=select(1.,.3+1.9*exp(-max(0.,late)*.35)*step(0.,late),u[2175]>0.);
 return saturate(hue*(1.35*pow(level,1.7)*now)+vec3f(.004,.005,.012));
}
// Wifi is blue and phones are orange. A step in the colour is ten decibels.
fn radioColour(v:vec3f)->vec3f{
 let step=.62+.38*fract(v.xy*7.5);let x=pow(saturate(v.xy),vec2f(1.7))*step;
 return saturate(v.z*(vec3f(.018,.02,.028)+1.25*x.x*mix(vec3f(.05,.25,1.),vec3f(.5,.95,1.),x.x)+1.25*x.y*mix(vec3f(1.,.22,.02),vec3f(1.,.8,.4),x.y)));
}
// The film for the way light swings, as in dist/eyes-film.js. v: what three filters let through.
fn swingColour(v:vec3f)->vec3f{
 let all=(v.x+v.y+v.z)/3.;let q=(2.*v.x-v.y-v.z)/3.;let k=(v.y-v.z)*.57735027;
 let share=saturate(sqrt(q*q+k*k)/max(1e-6,all));let turn=atan2(k,q);
 let hue=.5+.5*cos(turn-vec3f(0.,2.0943951,4.1887902));
 return all*mix(vec3f(.62),1.9*hue*hue+.06,smoothstep(.02,.75,share));
}
// The film of the X-ray view. mass: optical depth in flesh and wood, stone, metal.
fn rayColour(mass:vec3f,palette:f32)->vec3f{
 let all=mass.x+mass.y+mass.z;let thick=pow(.24*max(0.,all),.62);let tone=thick/(1.+thick);
 if(palette>0.){return pow(vec3f(tone),vec3f(1.12,1.,.9))*vec3f(.93,.98,1.);}
 let hue=(mass.x*vec3f(.98,.46,.05)+mass.y*vec3f(.13,.55,.33)+mass.z*vec3f(.05,.2,.78))/max(.00001,all);
 return mix(vec3f(1.),hue*(1.-.82*tone*tone*tone),min(1.,1.25*tone));
}
// What the screen can show beyond white and beyond the small gamut (dist/highlights.js
// has the same formulas). At 0, as in the light meter, not one number changes.
override glow:f32=0.;
override wide:f32=0.;
// Nothing up to diffuse white, then a soft shoulder that never reaches 1. Every channel
// goes on by itself, so a light keeps more of its colour than under the old end.
fn opened(color:vec3f)->vec3f{
 let past:vec3f=max(color-1.,vec3f(0.));
 return past*(past/(past*(past+8.)+4.));
}
fn encode(v:vec3f)->vec3f{return select(1.055*pow(max(v,vec3f(.0031308)),vec3f(1./2.4))-.055,12.92*v,v<=vec3f(.0031308));}
fn decode(v:vec3f)->vec3f{return select(pow((v+.055)/1.055,vec3f(2.4)),v/12.92,v<=vec3f(.04045));}
// The same colour in the primaries of Display P3. A colour at the edge of the small gamut
// was cut there and moves on to the edge of the large one. Greys, skin and leaves stay.
fn vivid(code:vec3f)->vec3f{
 let light:vec3f=decode(code);
 let least:f32=min(code.r,min(code.g,code.b));
 let most:f32=max(max(code.r,max(code.g,code.b)),1e-6);
 let same:vec3f=vec3f(dot(light,vec3f(.8224621,.1775379,0.)),dot(light,vec3f(.0331941,.9668059,0.)),dot(light,vec3f(.0170827,.0723974,.91052)));
 return encode(mix(same,light,smoothstep(.6,1.,1.-least/most)));
}
fn grade(linear:vec3f,q:vec2f,index:u32,frameKey:u32)->vec4f{
 if(u[2168]==5.){return vec4f(pow(rayColour(linear,u[2171]),vec3f(.455)),1.);}
 if(u[2168]==8.){return vec4f(pow(echoColour(linear),vec3f(.455)),1.);}
 if(u[2168]==9.){return vec4f(pow(radioColour(linear),vec3f(.455)),1.);}
 if(u[2168]==1.){return vec4f(heatColour((linear.r-u[2169])/(u[2170]-u[2169]),u[2171]),1.);}
 if(u[2168]==4.){return vec4f(pow(1.-exp(-4.*max(linear,vec3f(0.))),vec3f(.455)),1.);}
 let share:f32=u[1372]*(1.-u[1373]);
 let lit:f32=1.-share;
 var color:vec3f=linear;
 if(share>0.){
   let signal:f32=dot(color,vec3f(.24,.68,.08))/(.56*u[1311]);
   if(signal>0.){
     let key:u32=bitcast<u32>(u[0])^(bitcast<u32>(u[1280])*0x9e3779b1u)^frameKey;
     color*=1.+share*(countRatio(signal*u[1384],(index*0x9e3779b9u)^key)-1.);
   }
 }
 color*=.7793*u[1027]*(1.-1.06*dot(q,q)*lit)*vec3f(1.+.34*u[1028]*lit,1.,1.-.47*u[1028]*lit);
 // One band alone, 850 or 360 nm, out of what red and blue show of its light.
 if(u[2168]==2.&&u[2171]==0.){color=vec3f(max(0.,color.r-.2775*(color.b-color.r)));}
 if(u[2168]==3.&&u[2171]>0.){color=vec3f(max(0.,color.b+2.77*(color.b-color.r)));}
 if(u[2168]==10.){color=swingColour(color);}
 // Two kinds of cones, as a dog has them: what is red and what is green looks the same.
 if(u[2168]==7.){let yellow=.29275*color.r+.70725*color.g;color=vec3f(yellow,yellow,max(0.,color.b+.02234*(color.g-color.r)));}
 // The tube for the night counts single flashes of light, and its screen has one colour.
 if(u[2168]==6.){
   let seen=dot(color,vec3f(.62,.3,.08));let far=dot(q,q);
   let caught=seen*countRatio(max(.02,150.*seen),(index*0x9e3779b9u)^(bitcast<u32>(u[0])+frameKey*977u));
   let glow=1.-exp(-5.*max(0.,caught));
   color=vec3f(.012)+glow*select(vec3f(.3,1.,.36),vec3f(.74,.92,1.),u[2171]>0.)*(1.-.9*smoothstep(.16,.42,far));
   return vec4f(pow(color,vec3f(.455)),1.);
 }
 if(u[1029]==1.){color=color*(1.+vec3f(.1,-.02,-.1)*lit)+vec3f(0.,0.,.006)*lit;}
 if(u[1029]==2.||u[1030]>0.){color=vec3f(dot(color,vec3f(.24,.68,.08)));}
 else if(u[1029]==3.){color=color*(1.+vec3f(.1,-.06,-.21)*lit)+vec3f(.004,0.,.023)*lit;}
 let y:vec3f=color*(2.51*color+.03)/(color*(2.43*color+.59)+.14);
 if(wide>0.){return vec4f(vivid(pow(clamp(y,vec3f(0),vec3f(1))+glow*lit*opened(color),vec3f(.455))),1.);}
 return vec4f(pow(clamp(y,vec3f(0),vec3f(1)),vec3f(.455)),1.);
}
fn displayColor(pos:vec2f)->vec4f{
 let size=vec2i(i32(u[1020]),i32(u[1021]));
 let p=vec2i(pos.xy);let q=pos.xy/vec2f(size)-.5;
 var color=pixel(p,size);
 let window=u[1]==13.&&u[333]>0.&&u[1026]<.5;
 if(window){color=windowPreview(color,p,size);}
 let aa=u[1083]*max(0.,(7.-u[1024])/7.);
 if(aa>0.){
   let x=vec2i(1,0);let y=vec2i(0,1);
   let edge=contour(color,pixel(p-x,size),pixel(p+x,size),pixel(p-y,size),pixel(p+y,size),p,size,u[1027],aa);
   color=mix(color,edge.rgb,edge.a);
 }
 color=scatteredLight(color,pos);
 // A dog sees a quarter as sharply as we do, 8 lines in a degree (Miller and Murphy 1995).
 if(u[2168]==7.){
   let r=max(1.,.0007*u[33]*f32(size.x)/u[45]);let s=i32(round(r));let t=i32(round(.7071*r));
   color=.2*color+.12*(pixel(p+vec2i(s,0),size)+pixel(p-vec2i(s,0),size)+pixel(p+vec2i(0,s),size)+pixel(p-vec2i(0,s),size))
    +.08*(pixel(p+vec2i(t,t),size)+pixel(p-vec2i(t,t),size)+pixel(p+vec2i(t,-t),size)+pixel(p+vec2i(-t,t),size));
 }
 return grade(color,q,u32(p.y)*u32(size.x)+u32(p.x),0u);
}

@fragment fn fragment(@builtin(position) pos:vec4f)->@location(0) vec4f{
 return displayColor(pos.xy);
}

// Meter the displayed tone curve at regular sample centers. Keep the 4K
// floating-point accumulator on the GPU and read back 128 luminance bins and a convergence counter.
@group(0) @binding(2) var<storage,read_write> histogram:array<atomic<u32>,129>;
@group(0) @binding(3) var<storage,read> variance:array<vec2u>;
@compute @workgroup_size(8,8)
fn meter(@builtin(global_invocation_id) id:vec3u){
 let uv=(vec2f(id.xy)+.5)/vec2f(256.,192.);
 let pos=floor(uv*vec2f(u[1020],u[1021]))+.5;
 let rgb=round(displayColor(pos).rgb*255.);
 let bin=min(127u,u32(dot(rgb,vec3f(.21,.72,.07))*.5));
 atomicAdd(&histogram[bin],1u);
 if(u[1082]>.5&&u[1330]>0.){
   let j=u32(pos.y)*u32(u[1020])+u32(pos.x);
   if(variance[j].y>=2u){atomicAdd(&histogram[128],1u);}
 }
}

// Lens scatter. The moving finder shares this part (optics/motion.py).
// RGB is the light arriving from other pixels. Alpha is the fraction
// of our own light sent to them. Only the optical channel participates.
@group(0) @binding(4) var scatterMap:texture_2d<f32>;
@group(0) @binding(5) var smoothly:sampler;
fn scatteredLight(c:vec3f,pos:vec2f)->vec3f{
 let at=pos/(4.*vec2f(textureDimensions(scatterMap)));
 let haze=textureSampleLevel(scatterMap,smoothly,at,0.)/15.;
 return c+(haze.rgb-haze.a*c)*(1.-u[1372]*(1.-u[1373]));
}
// For upsampling P, restrict by its transpose. Carry the column
// sum in alpha. P averages at the corners by clamping, so collect
// those same weights here even at odd dimensions and cropped edges.
fn lensWeight(p:vec2i,size:vec2i,pos:vec2f,stepSize:i32)->f32{
 let hi=vec2f((size+stepSize-1)/stepSize)-.5;
 let q=clamp((vec2f(p)+.5)/f32(stepSize),vec2f(.5),hi);
 let w=1.-abs(pos-q);
 return w.x*w.y;
}
// One invocation handles a 4x4 patch between four output centres.
// Divide its flux among those cells. A workgroup shares the results
// across 15x15 output points, including a one-patch halo.
@group(0) @binding(10) var downLens:texture_storage_2d<rgba16float,write>;
var<workgroup> contributions:array<array<vec4f,256>,4>;
@compute @workgroup_size(16,16)
fn admit(@builtin(local_invocation_id) id:vec3u,@builtin(workgroup_id) tile:vec3u){
 let size=vec2i(i32(u[1020]),i32(u[1021]));
 let point=vec2i(tile.xy*15u+id.xy);
 let firstPoint=4*point-2;
 let last=(size+3)/4;
 var nw=vec4f(0.);var ne=vec4f(0.);var sw=vec4f(0.);var se=vec4f(0.);
 for(var j=0;j<4;j++){
   let w=select(select((f32(j)+.5)*.25,1.,point.y==0),0.,point.y>=last.y);
   for(var i=0;i<4;i++){
     let p=firstPoint+vec2i(i,j);
     if(all(vec2u(p)<vec2u(size))){
       let t=select(select((f32(i)+.5)*.25,1.,point.x==0),0.,point.x>=last.x);
       let c=pixel(p,size);
       let flux=vec4f(clamp(c,vec3f(0.),vec3f(64000.)),1.);
       let east=flux*t;let west=flux*(1.-t);
       nw+=west*(1.-w);ne+=east*(1.-w);sw+=west*w;se+=east*w;
     }
   }
 }
 let k=id.x+16u*id.y;
 contributions[0][k]=se;contributions[1][k]=sw;
 contributions[2][k]=ne;contributions[3][k]=nw;
 workgroupBarrier();
 if(all(id.xy<vec2u(15))&&all(point<last)){
   let total=contributions[0][k]+contributions[1][k+1u]+contributions[2][k+16u]+contributions[3][k+17u];
   textureStore(downLens,point,total/16.);
 }
}
// Restrict a level, then reassemble the octaves from broadest to
// narrowest. Each interpolation uses precisely the above pixel centres.
@group(0) @binding(6) var localMap:texture_2d<f32>;
@fragment fn reduceLens(@builtin(position) pos:vec4f)->@location(0) vec4f{
 let size=vec2i(textureDimensions(localMap));
 let firstPoint=2*vec2i(pos.xy)-1;
 var flux=vec4f(0.);
 for(var j=0;j<4;j++){
   for(var i=0;i<4;i++){
     let p=firstPoint+vec2i(i,j);
     if(all(vec2u(p)<vec2u(size))){
       flux+=textureLoad(localMap,p,0)*lensWeight(p,size,pos.xy,2);
     }
   }
 }
 return flux*.25;
}
@fragment fn spreadLens(@builtin(position) pos:vec4f)->@location(0) vec4f{
 let c=textureLoad(localMap,vec2i(pos.xy),0);
 let at=pos.xy/(2.*vec2f(textureDimensions(scatterMap)));
 let broad=textureSampleLevel(scatterMap,smoothly,at,0.);
 // The effective RMS width of a tent and its transpose is about
 // 1/sqrt(3) cells. Equal fractions per octave approximate a 1/r²
 // tail. Taper its two ends in angular units as the lens changes.
 let n=vec2f(textureDimensions(localMap));
 let scale=max(max(n.x,n.y)/u[45],min(n.x,n.y)/u[46]);
 let width=.57735/max(1.,scale*u[33]);
 let a=width/.044;let b=.00083/width;
 let share=.013/((1.+a*a)*(1.+b*b));
 // Store the weighted sum near the native scale of a light.
 // Five layers at most, 15*5*.013 < 1 even on the brightest pixel.
 return broad+c*(15.*share/c.a);
}
