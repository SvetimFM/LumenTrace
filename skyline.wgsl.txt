// Directional daylight from the live building envelopes.
// For observer i and slope s the highest obstruction is
// H(i,s) = max over j>i of h(j) - s (j-i-1/2) dx.
// A run can be concatenated with its neighbour by lowering the
// second run by its extra distance and taking a componentwise max.
// Five stages cover 32 cells at all slopes, for every observer.
// The low seven bits preserve which roof won each comparison.
struct Support{lo:vec4f,hi:vec4f}
@group(0) @binding(0) var<storage,read> city:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> horizons:array<Support>;
var<workgroup> runs:array<Support,128>;
// Eight neighbours and a second set of sheared rows between them.
// A row repeats after eight columns, exactly the origin shift. Its
// reverse visits the same cells in reverse order, even at a half step.
const bearings=array<vec2i,16>(
 vec2i(8,0),vec2i(8,3),vec2i(8,8),vec2i(3,8),
 vec2i(0,8),vec2i(-3,8),vec2i(-8,8),vec2i(-8,3),
 vec2i(-8,0),vec2i(-8,-3),vec2i(-8,-8),vec2i(-3,-8),
 vec2i(0,-8),vec2i(3,-8),vec2i(8,-8),vec2i(8,-3));
fn laneOf(p:vec2i,v:vec2i)->i32{
 let a=select(p.y,p.x,abs(v.x)==8);
 return select(a,127-a,select(v.y,v.x,abs(v.x)==8)<0);
}
fn atLane(v:vec2i,lane:i32)->vec2i{
 let a=select(v.yx,v,abs(v.x)==8);
 let p=select(lane,127-lane,a.x<0);
 let minor=select(a.y,-a.y,a.x<0);
 let j=((p*minor+4)>>3u)+select(0,127,minor<0);
 return select(vec2i(j,p),vec2i(p,j),abs(v.x)==8);
}
const lowSlopes=vec4f(0.,.19891237,.41421356,.66817864);
const highSlopes=vec4f(1.,1.49660576,2.41421356,5.02733949);
const pitch=2.;
const bins=16u;
const none=-16777216.;
fn onMap(p:vec2i)->bool{return all(p>=vec2i(0))&&all(p<vec2i(128));}
fn cell(p:vec2i)->u32{return u32(p.x+128*p.y);}

@compute @workgroup_size(128) fn profile(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) lane:u32){
 let side=group.y;
 let dir=bearings[side];
 let i=i32(lane);
 let startOfLine=i32(group.x)-127;
 if(startOfLine<0&&min(abs(dir.x),abs(dir.y))==0){return;}
 let p=atLane(dir,i)+select(vec2i(startOfLine,0),vec2i(0,startOfLine),abs(dir.x)==8);
 let start=p+(atLane(dir,i+1)-atLane(dir,i));
 let span=(pitch/8.)*length(vec2f(dir));
 // Elevations use 128 units/m. Make each increment even so that a
 // half-cell is exact. All max operations then compare integers.
 let dl=round(lowSlopes*(64.*span))*256.;
 let dh=round(highSlopes*(64.*span))*256.;
 var part=Support(vec4f(none),vec4f(none));
 if(onMap(start)){
   let h=city[cell(start)].x;
   if(h>0.){
     let top=vec4f(round(min(900.,h)*128.)*128.+f32(lane+1u));
     part=Support(top-.5*dl,top-.5*dh);
   }
 }
 for(var k=1u;k<32u;k*=2u){
   runs[lane]=part;
   workgroupBarrier();
   if(lane+k<128u){
     let next=runs[lane+k];
     part.lo=max(part.lo,next.lo-f32(k)*dl);
     part.hi=max(part.hi,next.hi-f32(k)*dh);
   }
   workgroupBarrier();
 }
 if(onMap(p)){horizons[cell(p)*bins+side]=part;}
}

// Integrate from the horizon up to the top of the visible obstruction.
// For an upward receiver the blocked fraction at one azimuth is sin²(a).
// For a horizontal normal it is (2 a + sin(2 a)) / π times the bearing
// cosine. Store the five axis responses and their common validity.
struct Day{sun:vec4f,ratio:vec4f,paving:vec4f}
@group(0) @binding(2) var<storage,read> source:Day;
@group(0) @binding(3) var light:texture_storage_3d<rgba16float,write>;
fn support(b:Support,i:u32)->f32{return select(b.lo[i&3u],b.hi[i&3u],i>=4u);}

// The two active supports bracket the slope at this height. Test
// their actual roofs, so a single wall has no angular quantisation.
fn blocker(p:vec2i,v:vec2i,lane:i32,tag:f32,y:f32)->vec3f{
 let offset=(i32(tag)&127)-lane;
 let q=p+(atLane(v,lane+offset)-atLane(v,lane));
 let rise=city[cell(q)].x-y;
 let range=(f32(offset)-.5)*(pitch/8.)*length(vec2f(v));
 return vec3f(rise,range,f32(cell(q)));
}
// The winning roof for the sun projects its shadow down this facade.
// Interpolate the two neighbouring solar bearings after projecting,
// since a single chimney can hide the sun on just one of them.
fn shadowLevel(p:u32,side:u32)->f32{
 let b=horizons[p*bins+side];
 let k=u32(min(6.,source.ratio.w));
 if(b.lo.x<=none){return -10000.;}
 let q=vec2i(i32(p%128u),i32(p/128u));
 let v=bearings[side];
 let lane=laneOf(q,v);
 let low=blocker(q,v,lane,support(b,k),0.);
 let high=blocker(q,v,lane,support(b,k+1u),0.);
 let rise=source.sun.y/max(.0001,length(source.sun.xz));
 return max(low.x-low.y*rise,high.x-high.y*rise);
}
// Sector integrals on a wall, from the horizon to atan(h/r).
// x and y are the axial responses relative to an unobstructed sky.
// z and w integrate cos²(t)sin(t) and cos³(t) for the two types
// of mixed term. The solid angle element contains one cosine.
fn arc(h:f32,r:f32)->vec4f{
 let inv=h/(h*h+r*r);
 let u=vec2f(h,r)*inverseSqrt(h*h+r*r);
 return vec4f(h*inv,.636619772*(atan2(h,r)+r*inv),
   (1.-u.y*u.y*u.y)/3.,u.x*(1.-u.x*u.x/3.));
}
fn sunlightOn(p:u32,side:u32,y:f32,rise:f32,r:f32,span:vec4f)->vec4f{
 let shade=clamp(shadowLevel(p,side)-y,0.,rise);
 return max(vec4f(0.),span-arc(shade,r));
}
// The elevation envelope is the same operation at the street and
// at every receiver height. Return the winning roof and its distance.
fn roof(p:vec2i,side:u32,y:f32)->vec3f{
 let v=bearings[side];
 let b=horizons[cell(p)*bins+side];
 let high=vec4f(ceil(128.*y)*128.);
 let n=dot(vec4u(b.lo>=high)+vec4u(b.hi>=high),vec4u(1u));
 if(n==0u){return vec3f(0.);}
 let lane=laneOf(p,v);
 // The maximizing column of H(s) moves only towards the
 // observer as s increases. Between two stored slopes a third
 // column can win, but only between their two winners. Reduce
 // that interval over actual roof heights, without angular bins.
 let last=i32(support(b,n-1u))&127;
 let first=select(lane+1,i32(support(b,n))&127,n<8u);
 var h=blocker(p,v,lane,f32(last),y);
 for(var k=first;k<last;k++){
   let alt=blocker(p,v,lane,f32(k),y);
   if(alt.x*h.y>h.x*alt.y){h=alt;}
 }
 return h;
}
// Mean direct flux on a whole wall. The final pass keeps the actual
// shadow edge for the visible part of this wall, not its mean.
fn wallBeam(h:vec3f,facing:f32)->vec3f{
 if(facing<=0.){return vec3f(0.);}
 let p=u32(h.z);
 let a=u32(source.sun.w)&15u;
 let dark=clamp(vec2f(shadowLevel(p,a),shadowLevel(p,(a+1u)&15u))/h.x,vec2f(0.),vec2f(1.));
 return source.ratio.rgb*facing*(1.-mix(dark.x,dark.y,fract(source.sun.w)));
}
// Hottel crossed strings for two vertical strips above a horizontal
// one. The common exchange lengths are reciprocal before division by
// receiver length. Escape through the opening completes each row.
struct PairLight{a:vec3f,b:vec3f,floorIrradiance:vec3f}
fn canyon(a:vec3f,b:vec3f,axis:vec2f)->PairLight{
 let sun=max(0.,source.sun.y);
 let ground=source.paving.rgb;
 let beam=source.ratio.rgb*sun;
 if(min(a.x,b.x)<=0.){
   // Width tends to infinity. A wall sees half sky, half paving.
   let open=.5*(vec3f(1.)+ground*(vec3f(1.)+beam));
   return PairLight(open,open,vec3f(1.)+beam);
 }
 let w=a.y+b.y;
 let da=length(vec2f(w,a.x));
 let db=length(vec2f(w,b.x));
 // Rationalize the differences. A thin parapet on a wide road
 // can lose its entire contribution when four long strings cancel.
 // da*db - w*dc = xy*(xy+2*w*w)/(da*db+w*dc).
 let dc=length(vec2f(w,a.x-b.x));
 let xy=a.x*b.x;
 let ab=xy*(1.+(xy+2.*w*w)/(da*db+w*dc))/(da+db+w+dc);
 let ag=w*a.x/(w+a.x+da);
 let bg=w*b.x/(w+b.x+db);
 let fa=vec2f(ab,ag)/a.x;
 let fb=vec2f(ab,bg)/b.x;
 let fg=vec2f(ag,bg)/w;
 // The remaining lengths to the sky can also be nearly zero.
 // For wall a, (a+dc-db)/(2*a) = (dc+a-b)/(a+dc+db).
 // Evaluate the shorter numerator by the product of the two.
 let edge=dc+abs(a.x-b.x);
 let arcPair=vec2f(edge,w*w/edge);
 let opening=select(arcPair,arcPair.yx,a.x<b.x)/(vec2f(a.x,b.x)+dc+vec2f(db,da));
 let sky=vec3f(opening,.5*w*(1./(da+a.x)+1./(db+b.x)));
 let cosine=dot(source.sun.xz,axis);
 let shadow=max(-cosine*b.x,cosine*a.x);
 let lit=clamp(1.-shadow/max(.00001,sun*w),0.,1.);
 let ra=clamp(city[u32(a.z)].yzw,vec3f(0.),vec3f(.96));
 let rb=clamp(city[u32(b.z)].yzw,vec3f(0.),vec3f(.96));
 let xa=ra*(sky.x+wallBeam(a,-cosine));
 let xb=rb*(sky.y+wallBeam(b,cosine));
 let xg=ground*(sky.z+lit*beam);
 // Solve B_i = X_i + rho_i * sum_j F_ij B_j per colour. Eliminate
 // the paving first, then recover it from the two wall radiances.
 let ga=ground*fg.x;let gb=ground*fg.y;
 let aa=1.-ra*fa.y*ga;let bb=1.-rb*fb.y*gb;
 let toA=ra*(fa.x+fa.y*gb);let toB=rb*(fb.x+fb.y*ga);
 let p=xa+ra*fa.y*xg;let q=xb+rb*fb.y*xg;
 let inv=1./max(vec3f(.00001),aa*bb-toA*toB);
 let left=(bb*p+toA*q)*inv;let right=(aa*q+toB*p)*inv;
 let floorLight=xg+ga*left+gb*right;
 return PairLight(sky.x+fa.x*right+fa.y*floorLight,sky.y+fb.x*left+fb.y*floorLight,
   sky.z+lit*beam+fg.x*left+fg.y*right);
}
// A square half-width r at height h subtends a fraction
// 2 atan(r² / (h sqrt(h² + 2r²))) / pi of the lower hemisphere.
// Six lanes form the exact area sums for nested squares in the
// material map. Share them across all twelve receiver heights.
// Beyond the final square, retain the district's mean paving.
var<workgroup> pavingSum:array<vec3f,48>;
var<workgroup> groundFlux:array<vec3f,64>;
fn squareSum(p:vec2i,k:u32)->vec3f{
 let r=1i<<k;
 let lo=p-r;
 let hi=p+r-1;
 let a=city[16384u+cell(hi)].xyz-city[16384u+cell(vec2i(lo.x,hi.y))].xyz;
 let b=city[16384u+cell(vec2i(hi.x,lo.y))].xyz-city[16384u+cell(lo)].xyz;
 return (a-b)*(1./1024.);
}
fn pavingChange(i:u32,h:f32)->vec3f{
 var area=0.;var angle=0.;var last=vec3f(0.);var colour=last;
 for(var k=0u;k<6u;k++){
   let r=f32((2u<<k)-1u);
   let fraction=.636619772*atan2(r*r,h*sqrt(h*h+2.*r*r));
   let total=pavingSum[i*6u+k];
   colour+=(total-last)*((fraction-angle)/(r*r-area));
   last=total;angle=fraction;area=r*r;
 }
 var incoming=vec3f(0.);
 for(var k=0u;k<8u;k++){incoming+=groundFlux[i*8u+k];}
 return incoming*colour*(source.paving.w/8.);
}
// Eight independent opposing pairs per column. Share their incident
// radiance between all twelve heights without storing a second volume.
var<workgroup> facade:array<vec3f,128>;
@compute @workgroup_size(8,1,12) fn exchange(@builtin(global_invocation_id) id:vec3u,@builtin(local_invocation_id) tid:vec3u){
 let p=vec2i(id.xy)+32;
 let first=tid.x*16u;
 let mapped=arrayLength(&city)>=32768u&&source.paving.w>0.&&city[16384].w>0.;
 if(mapped&&tid.z<6u){pavingSum[tid.x*6u+tid.z]=squareSum(p,tid.z);}
 if(tid.z<8u){
   let side=tid.z;
   let pair=canyon(roof(p,side,0.),roof(p,side+8u,0.),normalize(vec2f(bearings[side])));
   groundFlux[tid.x*8u+side]=pair.floorIrradiance;
   facade[first+side]=pair.a;
   facade[first+side+8u]=pair.b;
 }
 workgroupBarrier();
 let layer=f32(id.z);
 let y=layer*(1.5+.16*layer);
 let valid=select(1.,0.,city[cell(p)].x>y);
 var top=vec3f(0.);var east=top;var south=top;var west=top;var north=top;
 var xy=top;var yz=top;var xz=top;
 // Keep the apparent roof elevation and facade radiance at the
 // same bearings. Glossy surfaces can rotate the lobe of reflected
 // light through the current skyline, including off-camera buildings.
 let q=vec3i(id);
 var roofs:array<vec4f,16>;
 if(valid>.5){
   for(var side=0u;side<bins;side++){
     let v=bearings[side];
     let unit=normalize(vec2f(v));
     let h=roof(p,side,y);
     if(h.x<=0.){continue;}
     let span=arc(h.x,h.y);
     let sender=u32(h.z);
     let paint=city[sender].yzw;
     let diffuse=facade[first+side]*paint;
     let colour=diffuse-vec3f(1.);
     let cosine=max(0.,-dot(source.sun.xz,unit));
     var exposed=vec4f(0.);
     if(cosine>0.){
       let a=u32(source.sun.w)&15u;
       let l=sunlightOn(sender,a,y,h.x,h.y,span);
       let m=sunlightOn(sender,(a+1u)&15u,y,h.x,h.y,span);
       exposed=mix(l,m,fract(source.sun.w));
     }
     let sun=paint*source.ratio.rgb*cosine;
     let lit=exposed.y/max(.00001,span.y);
     roofs[side]=vec4f(diffuse+sun*lit,h.x*inverseSqrt(dot(h.xy,h.xy)));
     top+=(colour*span.x+sun*exposed.x)/f32(bins);
     let share=(colour*span.y+sun*exposed.y)*.200436197;
     // max(0,n·w) has a second-order coefficient 15/32 on (n·w)².
     // Each mixed product occurs twice. A bearing spans 2π/bins.
     let tilt=(colour*span.z+sun*exposed.z)*(.9375*2./f32(bins));
     xy+=tilt*unit.x;yz+=tilt*unit.y;
     xz+=(colour*span.w+sun*exposed.w)*(.9375*2./f32(bins)*unit.x*unit.y);
     east+=share*max(0.,unit.x);south+=share*max(0.,unit.y);
     west+=share*max(0.,-unit.x);north+=share*max(0.,-unit.y);
   }
 }
 for(var k=0;k<16;k++){
   textureStore(light,q+vec3i(0,0,84+12*k),roofs[k]);
 }
 // One spare channel in each mixed moment holds the change from
 // the mean pavement in units of the daylight above a level patch.
 var paving=vec3f(0.);
 if(mapped&&valid>.5){paving=pavingChange(tid.x,y);}
 textureStore(light,q+vec3i(0,0,48),vec4f(xy,paving.r));
 textureStore(light,q+vec3i(0,0,60),vec4f(yz,paving.g));
 textureStore(light,q+vec3i(0,0,72),vec4f(xz,paving.b));
 textureStore(light,q,vec4f(top,valid));
 textureStore(light,q+vec3i(0,0,12),vec4f(east,south.r));
 textureStore(light,q+vec3i(0,0,24),vec4f(west,south.g));
 textureStore(light,q+vec3i(0,0,36),vec4f(north,south.b));
}
