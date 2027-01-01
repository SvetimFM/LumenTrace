// A still while its samples come in.
//
// The first samples of a still are noisy. But the view has just been a moving
// picture, and that one is nearly free of noise: every pixel shows its own
// surface, the grain of it, what glass and wet ground mirror and how the lens
// blurs it. Only some of its light is taken for granted. So the samples need
// not say what the picture looks like. They only have to say how far it is off,
// and that is mostly soft. This filter spreads the difference between the two,
// as widely as the samples scatter, and adds it to the moving picture.
//
// The scatter is measured, not guessed. As it falls the filter closes by
// itself, and with the last sample it is gone. The film is only read here.
// A photograph, the meter and every question to a pixel know nothing of it.
@group(0) @binding(0) var<storage,read> u:array<f32>;
@group(0) @binding(1) var<storage,read> film:array<vec4f>;
@group(0) @binding(2) var<storage,read> guides:array<vec2u>;
@group(0) @binding(3) var prior:texture_2d<f32>;
// The difference, in parts of the light that is there, and how much of it is
// chance: the standard error of all three colours together.
@group(0) @binding(4) var notes:texture_2d<f32>;
struct Screen{@builtin(position) at:vec4f,@location(0) @interpolate(flat) given:u32}
// given: a whole number for the pass, which costs no buffer.
@vertex fn vertex(@builtin(vertex_index) i:u32,@builtin(instance_index) given:u32)->Screen{
 let v=array<vec2f,3>(vec2f(-1,-1),vec2f(3,-1),vec2f(-1,3));
 return Screen(vec4f(v[i],0.,1.),given);
}
fn size()->vec2i{return vec2i(textureDimensions(prior));}
fn inside(p:vec2i)->bool{return all(p>=vec2i(0))&&all(p<size());}
fn dark()->f32{return .03/max(1.e-6,u[1027]);}
fn sq(v:vec3f)->f32{return dot(v,v);}
fn unit(c:vec3f)->f32{return dot(c,vec3f(.25,.5,.25))+dark();}
fn priorAt(p:vec2i)->vec3f{return textureLoad(prior,p,0).rgb;}
// How alike two places of the moving picture are, in steps of colour.
fn tone(p:vec2i)->vec3f{return log(priorAt(p)+dark())/.35;}
@fragment fn compare(s:Screen)->@location(0) vec4f{
 let p=vec2i(s.at.xy);let j=p.y*size().x+p.x;
 let sum=film[j];let n=max(1.,sum.a);let g=priorAt(p);let k=1./unit(g);
 var chance=0.;
 // settle() in rays.wgsl adds up the squared deviations.
 if(n>1.5){chance=k*sqrt(max(0.,bitcast<f32>(guides[j].x))/(n*(n-1.)));}
 return vec4f(clamp((sum.rgb/n-g)*k,vec3f(-1000.),vec3f(1000.)),min(1000.,chance));
}
// A few samples say little about their own scatter. All around a pixel say more.
// A single one says nothing: then it is the scatter between neighbours.
//
// The moving picture may have missed something thin, a wire or a twig. Then three
// pixels in a row all stand out from both sides, which chance does to one but
// hardly to three. Such pixels get a negative error: they trade only with their
// like, so that the wire keeps its light.
@fragment fn steady(s:Screen)->@location(0) vec4f{
 let p=vec2i(s.at.xy);let own=textureLoad(notes,p,0);let look=tone(p);
 var mean=vec4f(0.);var square=0.;var chance=0.;
 var light:array<vec3f,25>;var error:array<f32,25>;
 for(var i=0;i<25;i++){
   let q=p+vec2i(i%5,i/5)-2;
   light[i]=vec3f(0.);error[i]=1.e6;
   if(!inside(q)){continue;}
   let c=textureLoad(notes,q,0);let w=exp(-sq(tone(q)-look));
   light[i]=c.rgb;error[i]=c.a*c.a;
   mean+=w*vec4f(c.rgb,1.);square+=w*sq(c.rgb);chance+=w*c.a*c.a;
 }
 if(u[1024]<.5){chance=square-sq(mean.rgb)/mean.a;}
 var side=1.;
 // Fewer than four samples too often agree by chance.
 if(u[1024]>2.5){
  for(var k=0;k<12;k++){
   // Along the rows, the columns and both diagonals of the 25 pixels, from two
   // before the pixel, from one before it, and from the pixel itself.
   let way=k/3;let first=k%3-2;
   var along=1;var left=5;var right=-5;
   if(way==1){along=5;left=1;right=-1;}
   if(way>1){
     let back=1-2*min(1,k%3);
     along=6-10*(way-2);left=back;right=back*(along-1);
   }
   var low=vec3f(1.e9);var high=vec3f(-1.e9);var a=vec3f(0.);var b=vec3f(0.);var scatter=0.;
   for(var t=first;t<first+3;t++){
     let j=12+t*along;
     low=min(low,light[j]);high=max(high,light[j]);
     a+=light[j+left]/3.;b+=light[j+right]/3.;scatter+=(error[j+left]+error[j+right])/6.;
   }
   let least=sqrt(scatter);
   if(any(low>max(a,b)+least)||any(high<min(a,b)-least)){side=-1.;}
  }
 }
 // Never zero, or the sign is lost.
 return vec4f(own.rgb,side*max(1.e-4,sqrt(max(0.,chance)/mean.a)));
}
// One of five rounds, each twice as wide as the one before. Two pixels trade the
// same amount: what one gains the other loses. A mean would let a rare bright
// sample shrink among its neighbours, and the picture would darken.
@fragment fn spread(s:Screen)->@location(0) vec4f{
 let p=vec2i(s.at.xy);let own=textureLoad(notes,p,0);let look=tone(p);
 let kernel=vec3f(.375,.25,.0625);
 var gain=vec3f(0.);var left=1.;var chance=0.;
 for(var i=0;i<25;i++){
   let o=vec2i(i%5,i/5)-2;let q=p+o*i32(s.given);
   if(i==12||!inside(q)){continue;}
   let c=textureLoad(notes,q,0);
   if(c.a*own.a<0.){continue;}
   let g=kernel[abs(o.x)]*kernel[abs(o.y)]*exp(-sq(tone(q)-look)-sq(c.rgb-own.rgb)/(9.*(own.a*own.a+c.a*c.a)+1.e-9));
   gain+=g*(c.rgb-own.rgb);left-=g;chance+=g*g*c.a*c.a;
 }
 return vec4f(own.rgb+gain,sign(own.a)*max(1.e-4,sqrt(chance+left*left*own.a*own.a)));
}
// The picture on the screen. The difference is added whole: to doubt the small ones
// would gain a decibel and lose a hundredth of the light.
// given: how much of the filter is left, of 1000.
@fragment fn reveal(s:Screen)->@location(0) vec4f{
 let p=vec2i(s.at.xy);let g=priorAt(p);
 let sum=film[p.y*size().x+p.x];let n=max(1.,sum.a);
 let calm=max(vec3f(0.),g+textureLoad(notes,p,0).rgb*unit(g));
 return vec4f(min(vec3f(64000.),mix(sum.rgb/n,calm,f32(s.given)/1000.)),n);
}
