// Ray-traced interactive street preview. Each tree is threaded in front-to-back memory order.
@group(0) @binding(0) var<storage,read> scene:array<vec4f>;
@group(0) @binding(1) var<storage,read> actors:array<vec4f>;
@group(0) @binding(4) var<storage,read> glyph:array<u32>;
struct Hit{t:f32,kind:i32,n:vec3f,uv:vec3f,sz:vec4f,prop:vec4f,velocity:vec2f,triangle:u32,tilt:vec2f,coat:vec2f}
fn load4(j:u32,which:bool)->vec4f{
 if(which){return actors[j];}return scene[j];
}
fn grassWord(tile:u32,word:u32)->u32{
 return u32(scene[1u+2u*u32(scene[0].x)+tile][word]);
}
fn least(p:vec3f)->f32{return min(min(p.x,p.y),p.z);}
fn most(p:vec3f)->f32{return max(max(p.x,p.y),p.z);}
fn turn(p:vec3f,c:f32,s:f32)->vec3f{return vec3f(p.x*c-p.z*s,p.y,p.x*s+p.z*c);}
// A solid is turned about the vertical, tilted about its own x and, if it tumbles,
// rolled about its own z. The tilt is a sine and a cosine. A rolled solid has both
// of them (3+tan(roll/2)) times as long, so that the two words say all of it.
// The solid transforms the eye, its direction and two pixel axes
// inward. Its normal uses the transpose. Decode tilt and roll once
// for all five vectors. These columns are the map in leanIn.
fn leanFrame(t:vec2f)->mat3x3f{
 let l=dot(t,t);
 if(l<2.){return mat3x3f(vec3f(1.,0.,0.),vec3f(0.,t.y,-t.x),vec3f(0.,t.x,t.y));}
 let m=sqrt(l);let e=t/m;let k=m-3.;let g=1./(1.+k*k);
 let c=(1.-k*k)*g;let s=2.*k*g;
 return mat3x3f(vec3f(c,-s,0.),vec3f(s*e.y,c*e.y,-e.x),vec3f(s*e.x,c*e.x,e.y));
}
fn leanIn(v:vec3f,t:vec2f)->vec3f{
 let long=dot(t,t);
 if(long<2.){return vec3f(v.x,t.y*v.y+t.x*v.z,t.y*v.z-t.x*v.y);}
 let m=sqrt(long);let k=m-3.;let g=1./(1.+k*k);let e=t/m;
 let y=e.y*v.y+e.x*v.z;let c=(1.-k*k)*g;let s=2.*k*g;
 return vec3f(c*v.x+s*y,c*y-s*v.x,e.y*v.z-e.x*v.y);
}
fn leanOut(v:vec3f,t:vec2f)->vec3f{
 let long=dot(t,t);
 if(long<2.){return vec3f(v.x,t.y*v.y-t.x*v.z,t.y*v.z+t.x*v.y);}
 let m=sqrt(long);let k=m-3.;let g=1./(1.+k*k);let e=t/m;
 let c=(1.-k*k)*g;let s=2.*k*g;let y=c*v.y+s*v.x;
 return vec3f(c*v.x-s*v.y,e.y*y-e.x*v.z,e.y*v.z+e.x*y);
}
fn topoNormal(code:f32)->vec3f{
 let m:vec2f=(vec2f(f32(u32(code)&4095u),floor(code/4096.))-2048.)/2046.;
 return vec3f(m.x,sqrt(max(.00001,1.-dot(m,m))),m.y);
}
var<private> pathDepth:i32;
var<private> sunFilter:vec3f;
fn beginVisibility(){
  sunFilter=vec3f(1.);
  lightLegs=AirLegs();
}
// Cluster traversal and tapered wood, matched to optics/street.h.
fn woodHit(x:vec3f,d:vec3f,sz:vec3f,taper:f32,salt:f32,kind:f32)->vec4f{
 let m:f32=max(0.,-dot(x,d));
 let p:vec3f=x+d*m;
 let grad:f32=sz.x*(1.-taper)/(.000001+2.*sz.y);
 let rad:f32=sz.x-grad*(p.y+sz.y);
 let slope:f32=grad*d.y;
 let A:f32=dot(d.xz,d.xz)-slope*slope;
 let B:f32=dot(p.xz,d.xz)+rad*slope;
 let C:f32=dot(p.xz,p.xz)-rad*rad;
 let disc:f32=B*B-A*C;
 var result:vec4f=vec4f(0.,1.,0.,1e8);
 if(disc>=0.&&abs(A)>.0000001){
   let R:f32=sqrt(disc);
   for(var i:i32=0;i<2;i++){
     let u0:f32=(-B+select(-R,R,i==1))/A;
     let hit:vec3f=p+d*u0;
     if(m+u0>.001&&m+u0<result.w&&abs(hit.y)<=sz.y){
       let relief=carveBark(hit.x,hit.y,hit.z,d.x,d.y,d.z,sz.x,sz.y,grad,salt,kind);
       let at=m+u0+relief.x;
       if(at>.001&&at<result.w&&relief.x<1e7){
         let h=hit+d*relief.x;
         let r=length(h.xz);
         result=vec4f(normalize(vec3f(h.x-h.z*relief.y,r*(grad+relief.z),h.z+h.x*relief.y)),at);
       }
     }
   }
 }
 if(abs(d.y)>.000001){
   let side:f32=select(1.,-1.,d.y>0.);
   let u0:f32=(side*sz.y-p.y)/d.y;
   let h:vec2f=p.xz+d.xz*u0;
   if(m+u0>.001&&m+u0<result.w&&dot(h,h)<=sq(sz.x*select(1.,taper,side>0.))){
     result=vec4f(0.,side,0.,m+u0);
   }
 }
 if(result.w==1e8){result.w= -1.;}
 return result;
}
// Within a crown, each occupied cell has a real slanted, two-sided leaf.
// Entry/exit and nearest-hit clipping matter for shadows from inside a tree.
struct LeafSample{tn:vec4f,coord:vec3f}
fn terrainPixel()->f32{
 return 1./(u[33]*max(max(u[1020],u[1021])/u[45],min(u[1020],u[1021])/u[46]))*footprintStretch;
}
// Camera footprint along the optical path plus diffusion after a scatter.
fn streetFootprint(t:f32)->f32{
 return (pathLength+t)*terrainPixel()+t*diffuseCone;
}
// The extent of a pixel along the two axes of a plane. ray: its direction in
// that plane, cosine: its angle to the normal, f: its width across the ray.
fn planeFootprint(ray:vec2f,cosine:f32,f:f32)->vec2f{
 let w=ray*ray/max(1e-9,dot(ray,ray));
 return sqrt(w*sq(f/max(.02,cosine))+w.yx*sq(f));
}
// Share of a pixel that a line covers at the end of every period. A still
// exposure samples the line itself. A moving view sees each pixel only once,
// and a line thinner than that would break into dots.
fn lineShare(x:f32,width:f32,footprint:f32)->f32{
 if(!quick||footprint<.0001){return select(0.,1.,fract(x)>1.-width);}
 let a=fract(x-.5*footprint);let b=a+footprint;
 return (floor(b)*width+max(0.,fract(b)-1.+width)-max(0.,a-1.+width))/footprint;
}
// The same for one stripe of a given width, by the distance to its middle.
fn stripeShare(x:f32,width:f32,footprint:f32)->f32{
 if(!quick){return select(0.,1.,abs(x)<.5*width);}
 return saturate((.5*(width+footprint)-abs(x))/max(1e-5,min(width,footprint)))*min(1.,width/max(1e-5,footprint));
}
// Cross sections through a midrib and a curved set of secondary veins.
// Output is extra optical depth and the two slopes of the raised network.
fn leafNetwork(U:f32,W:f32,grain:f32)->vec3f{
 let a:f32=abs(U);
 let width:f32=.025-.009*W;
 let primary:f32=U/width;
 let rib:f32=1./(1.+primary*primary);
 let phase:f32=(W-.67*a+.28*a*a)*4.3+.18*fract(grain);
 let branch:f32=(fract(phase)-.5)*17.;
 let side:f32=(1.-.79*a)/(1.+branch*branch);
 let slope:f32=branch*side*side;
 return vec3f(.57*rib+.32*side,.63*primary*rib*rib+(.39*a-.47)*sign(U)*slope,.43*slope);
}
fn laminaDepth(U:f32,W:f32,grain:f32)->f32{
 return .86+.22*fract(grain)-.21*min(1.,U*U+W*W)+leafNetwork(U,W,grain).x;
}
// Ray / parabolic leaf, expressed at the cell entrance. See street.h.
fn bladeRoots(side:f32,height:f32,across:f32,rise:f32,scale:f32)->vec2f{
 let a:f32=scale*across*across;
 let b:f32=rise+2.*scale*side*across;
 let c:f32=height+scale*side*side;
 if(a<1e-9){
   if(abs(b)>1e-9){return vec2f(-c/b,1e8);}
   return vec2f(1e8);
 }
 let disc:f32=b*b-4.*a*c;
 if(disc<0.){return vec2f(1e8);}
 let q:f32=-.5*(b+select(1.,-1.,b<0.)*sqrt(disc));
 if(abs(q)<1e-12){return vec2f(-.5*b/a,1e8);}
 let i:f32=q/a;
 let j:f32=c/q;
 return vec2f(min(i,j),max(i,j));
}
// What the thirteenth word of a leaf solid says, see dist/leaves.js and street.h: size, shape,
// how loosely a leaf hangs and its summer colour. 0: a plant that goes by its theme.
fn leafPitch(extent:f32,kind:i32,code:u32)->f32{
 if(kind==125){return .121;}
 if(code!=0u){return .07+.03*f32(code&7u);}
 return clamp(.177*extent,select(.139,.122,kind==122),select(.17,.128,kind==122));
}
// The width of a pixel in a picture 1440 pixels wide. A street in motion traces fewer rays
// than one at rest, and both have to see the same leaves.
// The sun is half a degree wide: what stands far from its shadow gives none with leaves in it.
var<private> seenFrom:f32;
fn leafPixel(t:f32,veil:bool)->f32{
 let pixel=max(u[45],u[46])/(1440.*u[33]);
 if(veil){return max((pathLength+seenFrom)*pixel,.0093*t);}
 return (pathLength+t)*pixel+t*diffuseCone;
}
// Start attire
// Written by optics/attire.mjs from dist/leaves.js: green, turned, blossom and bark of each genus.
const attire=array<vec4u,69>(vec4u(0u,0u,0u,0u),vec4u(4415028u,8545846u,8545846u,9801333u),vec4u(3757612u,12413228u,12413228u,6511697u),vec4u(3888687u,12098870u,11251561u,6051146u),vec4u(3625259u,8738348u,14406345u,5787462u),vec4u(4086323u,10852158u,14144687u,5590851u),vec4u(4612407u,7298873u,11112129u,6906198u),vec4u(3757358u,11833907u,11833907u,5590339u),vec4u(3954736u,12230969u,13223853u,7104090u),vec4u(3493674u,8213295u,8213295u,5459010u),vec4u(3362090u,5067055u,5067055u,5064254u),vec4u(4415795u,13412147u,13412147u,13617597u),vec4u(4086579u,13018934u,13018934u,6249039u),vec4u(5071166u,11642184u,11642184u,5656387u),vec4u(4744761u,12101448u,15000533u,5195582u),vec4u(5205049u,13217598u,13217598u,4867646u),vec4u(4876599u,14333996u,14333996u,6906197u),vec4u(3888942u,11495731u,11495731u,7301987u),vec4u(3822894u,10568501u,10568501u,6248525u),vec4u(4415284u,13018934u,12104818u,6709077u),vec4u(4085811u,11640121u,11640121u,7104865u),vec4u(3757358u,11242553u,11242553u,7104865u),vec4u(3625771u,10314544u,10314544u,8026225u),vec4u(3954735u,10584118u,10584118u,5787974u),vec4u(4415027u,9796921u,9796921u,7104349u),vec4u(4152370u,11375934u,11375934u,6578006u),vec4u(4282169u,11836732u,13004705u,4406585u),vec4u(3953967u,10834741u,15386319u,6244413u),vec4u(4085812u,10583353u,15521242u,6511183u),vec4u(3691819u,9584947u,15527140u,5590855u),vec4u(3691052u,9787443u,15197147u,5787974u),vec4u(4085813u,11624243u,14605775u,7498851u),vec4u(3757356u,9600318u,15190482u,7894382u),vec4u(3954482u,10044219u,15394779u,6248526u),vec4u(3757358u,11821875u,13591442u,10061167u),vec4u(3162671u,3162671u,3162671u,7689537u),vec4u(2570538u,2570538u,2570538u,6512472u),vec4u(2702377u,2702377u,2702377u,6049349u),vec4u(3294005u,3294005u,3294005u,5656906u),vec4u(4283444u,13281081u,13281081u,6509384u),vec4u(2307617u,2307617u,2307617u,6507070u),vec4u(2636072u,2636072u,2636072u,5787720u),vec4u(3031849u,3031849u,3031849u,6048577u),vec4u(3359543u,3359543u,3359543u,6049091u),vec4u(2900268u,2900268u,2900268u,6048321u),vec4u(2900520u,4406828u,4406828u,6507326u),vec4u(4086834u,11101749u,11101749u,6507842u),vec4u(4086578u,10576693u,10576693u,6246214u),vec4u(2702632u,2702632u,2702632u,6900284u),vec4u(2899500u,2899500u,2899500u,7097148u),vec4u(2636328u,2636328u,2636328u,5326913u),vec4u(2636584u,2636584u,2636584u,5326914u),vec4u(3362088u,4080425u,14407878u,7104351u),vec4u(2636834u,2636834u,2636834u,7697002u),vec4u(3098151u,3098151u,3098151u,6512471u),vec4u(5070152u,5070152u,5070152u,10589573u),vec4u(5397835u,5397835u,5397835u,6907228u),vec4u(3165476u,3165476u,3165476u,6709590u),vec4u(3889196u,7491884u,7491884u,5787974u),vec4u(3889196u,7491884u,7491884u,5787974u),vec4u(4086322u,12555574u,14008136u,6050632u),vec4u(4086323u,10852158u,14144687u,5590851u),vec4u(4086832u,12560190u,12560190u,6247752u),vec4u(4085812u,11626041u,15526886u,7104867u),vec4u(4086578u,11508028u,11508028u,6905169u),vec4u(3888944u,11639099u,11639099u,6511698u),vec4u(3757358u,11820083u,11820083u,8551017u),vec4u(3625771u,11353648u,11353648u,6051148u),vec4u(4086578u,11838275u,11838275u,5787975u));
// End attire
fn leafRoot(c:u32)->vec3f{let v=vec3f(f32((c>>16u)&255u),f32((c>>8u)&255u),f32(c&255u));return v*v/65025.;}
// Where the edge of a blade lies: 1 on average, and shaped like that of its genus.
fn leafRim(shape:u32,U:f32,W:f32,grain:f32)->f32{
 let a=abs(U);
 switch(shape){
 // Plane, maple, sweetgum: five lobes with teeth.
 case 1u:{return .74+.34*grain+.3*cos(5.*atan2(U,W))+.05*cos(31.*W);}
 // Ash, robinia, pagoda tree: leaflets in pairs along a stalk.
 case 2u:{return select(0.,1.5-.9*a,abs(fract(W*3.1-.55*a)-.5)<.36||a<.03);}
 // Horse chestnut: seven leaflets from one point.
 case 3u:{return .52+.95*sq(cos(3.5*atan2(U,W)));}
 // Ginkgo: a fan with a notch.
 case 4u:{return select(1.02-.6*(1.-smoothstep(0.,.09,a))*smoothstep(.1,.7,W),0.,W< -.62||a>1.3*(W+.62)+.04);}
 // Willow, olive: narrow.
 case 5u:{return 1.12-3.4*a*a;}
 // Oak: rounded lobes along both sides.
 case 6u:{return .72+.3*grain+.24*cos(13.*W)*smoothstep(.1,.5,a);}
 // Needles of pines and firs.
 case 7u:{return (.74+.37*grain)*(.83+.32*cos(W*35.-14.*a));}
 // Lime, beech, elm, cherry: whole, with a point.
 default:{return .74+.3*grain+.16*smoothstep(.45,.95,W)*(1.-smoothstep(0.,.25,a));}
 }
}
// One leaf that a hash draws: the way it points, how it leans, and a number of its own.
// A common gust drives each crown. The smaller flutter has a phase and frequency of the leaf.
fn leafLean(bits:u32,kind:i32,loose:f32,k:f32)->f32{
 if(kind==125){return .061;}
 var lean=(f32(bits>>24u)/255.-.39)*1.85;
 if(u[7]>.001){
   let seed=f32(bits&255u)/256.;
   lean+=min(2.5,u[7])*(.168*sin(2.43*tm+6.28*k)+.067*loose*sin((7.6+3.4*seed)*tm+41.3*seed));
 }
 return lean;
}
fn leafAim(bits:u32)->vec2f{return normalize(vec2f(f32((bits>>8u)&255u),f32((bits>>16u)&255u))-127.25);}
fn leafNormal(aim:vec2f,lean:f32)->vec3f{return vec3f(-aim.x*lean,1.,-aim.y*lean)/sqrt(1.+lean*lean);}
// A crown is a cloud of clumps with sky between them, and each clump is full of leaves. Near the
// eye a ray walks from leaf to leaf. Where a leaf is narrower than a third of a pixel it goes
// through a clump in one step and meets something after an optical depth that it draws, so that
// the same share of the sky comes through. See street.h.
// veil: a ray towards a lamp or the sun only asks how much of it is left. Then coord holds the
// light that comes through many leaves, and the distance is -2.
fn leafHit(x:vec3f,d:vec3f,sz:vec3f,k:f32,kind:i32,age:f32,code:u32,limit:f32,veil:bool)->LeafSample{
 var leaf:LeafSample=LeafSample(vec4f(0.,1.,0.,-1.),vec3f(0.));
 let dir:vec3f=d/sz;
 let orig:vec3f=x/sz;
 let den:f32=dot(dir,dir);
 let mid:f32=-dot(orig,dir)/den;
 let nearest:vec3f=orig+dir*mid;
 let r2:f32=(1.-dot(nearest,nearest))/den;
 if(r2<=0.){return leaf;}
 let span:f32=sqrt(r2);
 var t:f32=max(.0011,mid-span);
 let last:f32=min(limit,mid+span);
 if(t>=last){return leaf;}
 let big=most(sz);
 let pitch:f32=leafPitch(big,kind,code);
 var density:f32=.01*floor(age);
 var shape=select(select(0u,7u,kind==122),1u,kind==120);
 var loose=1.;
 if(code!=0u){
   shape=(code>>3u)&7u;loose=.5*f32((code>>6u)&3u);
   // The same area of leaves for each cubic metre, however large one is.
   density*=pitch*6.45;
 }
 let freq:f32=select(2.95,3.79,kind==121&&code==0u);
 let footprint=leafPixel(t,veil)/pitch;
 let distant=kind!=125&&footprint>.3;
 let pine=kind==122&&sz.y>1.25&&sz.y>1.23*max(sz.x,sz.z);
 let leader=smoothstep(1.86,2.31,sz.y/sz.x);
 let key:u32=u32(k*65535.);
 // How much of its cell a leaf of each outline covers, beside a whole one (the area within leafRim).
 let blade=select(select(select(1.,1.02,shape==1u),select(.79,1.11,shape==3u),shape>1u),select(select(.69,.58,shape==5u),select(.97,.85,shape==7u),shape>5u),shape>3u);
 // The rest is how much of its cell a whole one covers as the ray sees it, counted over all
 // the ways in which leafLean turns them: .12 of it from the side and .40 from below.
 let sigma=blade/pitch*(.115+(.08+.205*abs(d.y))*abs(d.y));
 var tau=0.;var want=60.;
 let own=bitcast<vec3u>(d);
 let draw=hash32(own.x*15391u+own.y*26393u+own.z*86561u+key);
 if(distant&&!veil){want=-log(1.-f32(draw>>8u)/16777216.*.99999);}
 let clumped=big>1.05&&kind!=125;
 let lump=select(4.*big,clamp(.27*big,.5,1.15),clumped);
 let dirs=d+vec3f(1e-16);
 let stepDir:vec3f=sign(dirs);
 let first:vec3f=(x+d*t)/lump;
 var room:vec3f=floor(first+.5);
 let wide:vec3f=abs(lump/dirs);
 var next:vec3f=t+(room+stepDir*.5-first)*wide*stepDir;
 let stride:vec3f=abs(pitch/dirs);
 var left=40;var found=false;
 for(var i=0;i<26&&t<last&&left>0&&!found;i++){
   var here=t;var to=min(last,least(next));var full=1.;
   if(clumped){
     let h=hash32(u32(i32(room.x))*73331u+u32(i32(room.y))*18397u+u32(i32(room.z))*54773u+key);
     let heart=(room+.3*(vec3f(f32(h&255u),f32((h>>8u)&255u),f32((h>>16u)&255u))/255.-.5))*lump;
     let e=heart/sz;let share=f32(h>>24u)/255.;let radius=lump*(.47+.2*share);let out=length(e);
     let rel=x-heart;let b=dot(rel,d);let offset=rel-b*d;
     let disc=radius*radius-dot(offset,offset);
     // Few leaves grow in the shade of the others, so the middle of a crown is thin.
     full=2.1*(.4+.6*smoothstep(.3,.62,out));
     if(out>1.-.3*lump/big||share<.13||disc<=0.){full=0.;}
     else{
       let chord=sqrt(disc);here=max(here,-b-chord);to=min(to,chord-b);
       if(pine){full*=1.4*pineCover(e.x,e.y,e.z,k,leader);}
     }
   }
   if(full>0.&&here<to){
     if(distant){
       // More than one leaf in every cell there can not be, near or far.
       let thick=sigma*min(1.,density*full);let part=thick*(to-here);
       if(tau+part>=want){
         t=here+(want-tau)/thick;
         let at=vec3i(floor((x+d*t)/pitch+.5));
         var bits=hash32(u32(at.x)*15391u+u32(at.y)*26393u+u32(at.z)*86561u+key+(draw&3u));
         let seed=f32(bits&255u)/256.;
         var N=leafNormal(leafAim(bits),leafLean(bits,kind,loose,k));
         // A leaf that shows its edge is seldom the one that was met.
         if(abs(dot(N,d))<f32((draw>>2u)&63u)/63.){bits=hash32(bits);N=leafNormal(leafAim(bits),leafLean(bits,kind,loose,k));}
         leaf=LeafSample(vec4f(select(N,-N,dot(N,d)>0.),t),vec3f(0.,0.,seed));found=true;
       }else{tau+=part;if(veil&&tau>5.){break;}}
     }else{
       let begin:vec3f=(x+d*here)/pitch;
       var cell:vec3f=floor(begin+.5);
       var edge:vec3f=here+(cell+stepDir*.5-begin)*stride*stepDir;
       let cover=density*full;
       for(;left>0&&here<to&&!found;left--){
         let bits:u32=hash32(u32(i32(cell.x))*15391u+u32(i32(cell.y))*26393u+u32(i32(cell.z))*86561u+key);
         let seedling:f32=f32(bits&255u)/256.;
         if(seedling<cover){
           let aim=leafAim(bits);let lean=leafLean(bits,kind,loose,k);let up=1./sqrt(1.+lean*lean);
           let N=leafNormal(aim,lean);
           // Which leaf grows here has nothing to do with whether one does.
           let grain=fract(seedling*29.73+.31);
           let jitter:f32=select((grain-.5)*.61,0.,kind==125);
           let center:vec3f=cell+vec3f(.32*(fract(seedling*51.67)-.5),0.,.32*(fract(seedling*13.89)-.5));
           let fold:vec3f=vec3f(aim.y,0.,-aim.x);
           let entry:vec3f=x+d*here-center*pitch;
           let roots:vec2f=bladeRoots(dot(entry,fold),dot(entry,N)-jitter*pitch,dot(d,fold),dot(d,N),.14*freq/pitch);
           for(var root:i32=0;root<2;root++){
             let tLeaf:f32=here+roots[root];
             if(tLeaf<here){continue;}
             if(tLeaf>=to||tLeaf>least(edge)){break;}
             let pt:vec3f=(x+d*tLeaf)/pitch-center;
             let U:f32=dot(pt,fold)*freq;
             let W:f32=(dot(pt.xz,aim)+pt.y*lean)*up*2.107;
             if(W*W+U*U*(1.+.47*W)<leafRim(shape,U,W,grain)){
               var blade:vec3f=N+fold*(.28*U);
               let px:f32=streetFootprint(tLeaf)/pitch;
               if(!veil&&px<.089){
                 let axis:vec3f=vec3f(aim.x,lean,aim.y)*up;
                 let ridges:vec3f=leafNetwork(U,W,grain);
                 blade+=(fold*ridges.y+axis*ridges.z)*(1.-smoothstep(.007,.089,px));
                 if(px*pitch<.00086){
                   let lace=leafLace(U*pitch/freq,W*pitch/2.107,px*pitch);
                   blade-=fold*lace.y+axis*lace.z;
                 }
               }
               let normal:vec3f=normalize(blade);
               t=tLeaf;found=true;
               leaf=LeafSample(vec4f(select(normal,-normal,dot(normal,d)>0.),t),vec3f(U,W,grain));
               break;
             }
           }
         }
         if(edge.x<=edge.y&&edge.x<=edge.z){here=edge.x;edge.x+=stride.x;cell.x+=stepDir.x;}
         else if(edge.y<=edge.z){here=edge.y;edge.y+=stride.y;cell.y+=stepDir.y;}
         else{here=edge.z;edge.z+=stride.z;cell.z+=stepDir.z;}
       }
     }
   }
   if(found){break;}
   if(next.x<=next.y&&next.x<=next.z){t=next.x;next.x+=wide.x;room.x+=stepDir.x;}
   else if(next.y<=next.z){t=next.y;next.y+=wide.y;room.y+=stepDir.y;}
   else{t=next.z;next.z+=wide.z;room.z+=stepDir.z;}
 }
 if(found){
   // How much of the sky the leaves above leave over, in fifteenths before the point.
   let e=(x+d*t)/sz;
   let above=sz.y*(sqrt(max(0.,1.-e.x*e.x-e.z*e.z))-e.y);
   var free=exp(-.42*density/pitch*max(0.,above));
   // Individual leaves retain their own paths. Use the open sides
   // to estimate diffuse escape in the unresolved clump.
   if(pine&&distant){
     let radius=length(e.xz);
     let edge=.75-.4*e.y-leader*(.09+.25*e.y);
     let toSide=sz.x*(min(edge,sqrt(max(0.,1.-e.y*e.y)))-radius);
     let tau=density/pitch;
     // The cone opens sideways. Approximate the sky over a needle by
     // an upward path and a shorter slant path out through the needles.
     let lateral=exp(-.175*tau*max(0.,toSide));
     let top=min(above,toSide*sz.y/(sz.x*(.4+.25*leader)));
     free=mix(free,max(free,.53*lateral+.47*exp(-.196*tau*max(0.,top))),smoothstep(.3,.85,footprint));
   }
   leaf.coord.z+=floor(15.99*select(.2+.8*free,1.,kind==125));
 }else if(distant&&veil&&tau>0.){
   // Leaves let a little light through and hand some on.
   leaf=LeafSample(vec4f(0.,1.,0.,-2.),exp(vec3f(-.93,-.83,-.95)*tau));
 }
 return leaf;
}
// Only an entirely clear sky lets a moving pane split the ray for
// free. An ambiguous box falls back to the same sampled continuation
// that a full exposure uses. It never counts as an opaque surface.
fn clearAbove(p:vec3f,d:vec3f)->bool{
 if(p.y<0.||d.y<=0.){return false;}
 let id=1./(d+vec3f(1.e-12));
 for(var layer=0;layer<2;layer++){
   let dyn=layer==1;
   if(dyn&&still){break;}
   let end=u32(load4(0u,dyn).x);
   var j=0u;
   while(j<end){
     let lo=load4(1u+2u*j,dyn);let hi=load4(2u+2u*j,dyn);
     let a=(lo.xyz-p)*id;let b=(hi.xyz-p)*id;
     if(max(.001,most(min(a,b)))>min(2000.,least(max(a,b))*1.000001)){j=u32(lo.w);continue;}
     j++;
     if(hi.w==0.){continue;}
     let k=u32(hi.w)/4u;let t=load4(k,dyn).w;
     if((t==7.||t==9.||t==25.)&&load4(k+2u,dyn).z==96.){continue;}
     return false;
   }
 }
 return true;
}
fn openSegment(p:vec3f,d:vec3f,reach:f32,lamp:u32,receiver:u32)->bool{
 return reach<=.001||districtQuery(p,d,true,false,reach,lamp,receiver,0u,false).kind<0;
}
fn closestBounded(p:vec3f,d:vec3f,shadow:bool,primary:bool,cutoff:f32,below:bool)->Hit{
 return districtQuery(p,d,shadow,primary,cutoff,0u,0u,0u,below);
}
// Tank and dome materials enclose even a resident district.
fn hasPlanet()->bool{return u[54]==0.&&u[1800]==12.;}
// Where a ray meets the plane of a triangle, and how far along it: below 0 if it
// does not. ab and ac lead from its first corner to the others, o to the ray.
fn flatHit(o:vec3f,d:vec3f,ab:vec3f,ac:vec3f)->vec3f{
 let r1:vec3f=cross(d,ac);
 let r2:vec3f=cross(o,ab);
 let detT:f32=dot(ab,r1);
 // det is a projected double area. An absolute cutoff discarded
 // sub-millimetre features even when they filled the frame. Test
 // the angle of the three directions without dividing by lengths.
 let scale=dot(ab,ab)*dot(ac,ac)*dot(d,d);
 if(abs(detT)<=1.e-6*sqrt(scale)){return vec3f(0.,0.,-1.);}
 return vec3f(dot(o,r1),dot(d,r2),dot(ac,r2))/detT;
}
// Only what does not move counts for the next ray.
var<private> still:bool;
// A skin (solid 26) is a smooth triangle with a colour at each corner, matched to
// optics/street.h. Its words are written by dist/skin-words.js.
fn skinCorner(code:f32)->vec3f{
 let k=u32(code);let m=(vec2f(f32(k&4095u),f32(k>>12u))-2047.)/2047.;
 let y=1.-abs(m.x)-abs(m.y);let fold=max(0.,-y);
 return normalize(vec3f(m.x,y,m.y)+vec3f(select(-fold,fold,m.x<0.),0.,select(-fold,fold,m.y<0.)));
}
// The colour between the corners, written as finishInk() reads one.
fn skinInk(first:f32,second:f32,share:vec3f)->f32{
 let a=u32(first);let b=u32(second);
 let code=vec3u(a&65535u,b&65535u,(a>>16u)*256u+(b>>16u));
 let red=vec3f(code>>vec3u(11u))/31.;let green=vec3f((code>>vec3u(5u))&vec3u(63u))/63.;let blue=vec3f(code&vec3u(31u))/31.;
 let c=floor(255.*sqrt(saturate(vec3f(dot(red*red,share),dot(green*green,share),dot(blue*blue,share))))+.5);
 return 1.+65536.*c.x+256.*c.y+c.z;
}
// What a ray sees of one. n: smooth and on the side of the ray. Close to an outline it
// can look away from a ray that sees the face, and is bent back until it does not.
// sz: the way from the flat triangle up to the round body that it stands for (Hanika
// 2021, Hacking the shadow terminator), and whether it is one that moves. Rays that
// leave from there do not meet the corners of their own body.
fn skinLook(met:Hit,d:vec3f,k:u32,dyn:bool)->Hit{
 var h=met;
 let v=load4(k,dyn);let z=load4(k+1u,dyn);let a=load4(k+2u,dyn);let e=load4(k+3u,dyn);
 // The painter also asks beside a corner.
 var share=max(vec3f(0.),vec3f(1.-h.uv.x-h.uv.y,h.uv.xy));share/=share.x+share.y+share.z;
 let ab=z.xyz-v.xyz;let ac=vec3f(a.x,e.xy)-v.xyz;let at=ab*share.y+ac*share.z;
 let one=skinCorner(z.w);let two=skinCorner(e.z);let three=skinCorner(e.w);
 let n=one*share.x+two*share.y+three*share.z;
 let side=select(1.,-1.,dot(n,h.n)<0.);
 let below=-side*share*min(vec3f(0.),side*vec3f(dot(at,one),dot(at-ab,two),dot(at-ac,three)));
 h.sz=vec4f(one*below.x+two*below.y+three*below.z,select(0.,1.,dyn));
 let near=normalize(n*side+h.n*.0001);let away=dot(near,d)+.02;
 h.n=normalize(near-d*max(0.,away));
 h.prop=vec4f(a.x,skinInk(a.y,a.w,share),a.z,0.);
 return h;
}
// Where a hit is, for whatever starts there.
fn skinPlace(p:vec3f,d:vec3f,h:Hit)->vec3f{return p+d*h.t+select(vec3f(0.),h.sz.xyz,h.kind==26);}
// The ways down to a station are holes in the plane. See optics/street.h.
fn groundOpen(at:vec2f)->bool{
 var k=u32(u[1384])+16u*u32(u[1385]);
 let end=k+6u*u32(u[1387]-1.);
 for(;k<end;k+=6u){
   let q=at-vec2f(u[k],u[k+1u]);
   if(abs(q.x*u[k+2u]-q.y*u[k+3u])<u[k+4u]&&abs(q.x*u[k+3u]+q.y*u[k+2u])<u[k+5u]){return true;}
 }
 return false;
}
// The moving view draws the analytic ground separately. A solid or a
// sun blocker never has to solve the ocean crossing at the same time.
fn baseHit(p:vec3f,d:vec3f,shadow:bool,cutoff:f32,below:bool)->Hit{
 let id=1./(d+vec3f(1e-12));
 let far=select(1200.,min(54000.,cutoff),hasPlanet());
 var h=Hit(far,-1,vec3f(0,1,0),vec3f(0),vec4f(1),vec4f(0),vec2f(0),0u,vec2f(0,1),vec2f(0));
 if(u[63]>0.){
   // Signed terrain is the first opaque surface. Only open water gets
   // an analytic boundary, with the same curvature as the CPU picker.
   h.t=54000.;
   if(u[63]==4.){
     let water=waterRay(p,d,0.,1./12742000.,select(1.,-1.,below),.001,min(h.t,cutoff));
     if(water.x>0.){
       h.t=water.x;h.kind=4;
       h.n=normalize(vec3f(-water.y,1.,-water.z));
       if(shadow){return h;}
     }
   }
 }else if(!below){
   if(d.y< -.00001&&p.y>0.&&-p.y*id.y<far){h.kind=0;h.t=-p.y*id.y;}
   if(u[1387]>0.&&scene[0].w<=0.&&p.y>0.&&d.y< -.00001){
     var t= -p.y/d.y;
     let base=p.xz+vec2f(u[55],u[56]);
     if(length(base+t*d.xz)>640.){
       t=oceanRange(base.x,p.y-640.*640./12742000.,base.y,d.x,d.y,d.z);
     }
     h.t=cutoff;h.kind= -1;
     if(t>=.001&&t<cutoff&&!(u[1387]>1.&&groundOpen(p.xz+t*d.xz))){
       h.t=t;h.kind=0;
       if(p.y+t*d.y< -.0001){h.n=normalize(vec3f(base.x+t*d.x,6371000.,base.y+t*d.z));}
     }
   }
   if(scene[0].w>0.){
     if(h.kind<0||length(p.xz+h.t*d.xz)>278.){h.t=54000.;h.kind=-1;}
   }
 }
 return h;
}
fn districtQuery(p:vec3f,d:vec3f,shadow:bool,primary:bool,cutoff:f32,lamp:u32,receiver:u32,list:u32,below:bool)->Hit{
 let id=1./(d+vec3f(1e-12));
 var h=baseHit(p,d,shadow,cutoff,below);
 if(shadow&&h.kind==4){return h;}
 var sheet=vec3f(-2.,0.,0.);var level=0.;
 // The painted picture lays the panes over what these rays measure.
 let through=primary&&quick&&(u32(u[1019])&128u)!=0u;
 if(shadow){h.t=cutoff;h.kind=-1;}
 else if(h.t>cutoff){h.t=cutoff;h.kind=-1;}
 for(var layer=0;layer<2;layer++){
   if(still&&layer>0){break;}
   let dyn=layer==1;let base=select(0u,u32(scene[0].z)/4u,primary&&!dyn);var end=u32(load4(base,dyn).x);var j=0u;var best=0u;
   // The loop runs for every ray and only carries what it compares: a distance, a
   // normal and a place on the solid. The rest is read once, from the best leaf.
   var strand=0u;
   let indexed=list>0u&&!dyn;
   if(indexed){end=u32(u[list]);}
   while(j<end){
    var index=j;
    if(indexed){index=u32(u[list+1u+j]);}
    let l=load4(base+1u+index*2u,dyn);let b=load4(base+2u+index*2u,dyn);
    let r=(l.xyz-p)*id;let q=(b.xyz-p)*id;
    if(max(.001,most(min(r,q)))>min(h.t,least(max(r,q))*1.000001)){j=select(u32(l.w),j+1u,indexed);continue;}
    j++;if(b.w==0.){continue;}
    let k=u32(b.w)/4u;let v=load4(k,dyn);let z=load4(k+1u,dyn);let a=load4(k+2u,dyn);
    let t=i32(v.w);var o=p-v.xyz;
    if(a.z==96.&&((through&&!dyn&&t==7)||(shadow&&t==26))){continue;}
    // Roads and paint are layers of one ground. Nothing leaves it through them.
    if((t==3||t==16)&&d.y>0.&&v.y<.3){continue;}
    if(lamp!=0u&&(((t==18||t==19)&&a.y==u[lamp+7u])||
       (t==8&&a.w<0.&&a.w==u[lamp+7u]))){continue;}
    if(dyn&&!quick&&t!=26){let vel=load4(k+3u,true).xy;o-=vec3f(vel.x,0,vel.y)*(tm-u[38]);}
    // Slopes and turned solids are rare, and every ray comes by here. This one
    // question is all that the other solids notice of them.
    if(t>=20){
      if(t>=22&&t<26){
        var tilt=load4(k+3u,dyn).zw;if(tilt.x==0.){tilt.y=1.;}
        let from0=turn(o,z.w,a.x);let along=turn(d,z.w,a.x);
        let basis=leanFrame(tilt);let x=basis*from0;
        let y=basis*along;
        var c:Turned;
        if(t==22){c=turnedHit(x,y,z.xyz,a.w);}else if(t==24){c=limbHit(x,y,z.xyz,a.w);}else{c=hullHit(x,y,z.xyz,a.w);}
        if(c.t<=.001||c.t>h.t||(c.t==h.t&&k>=best)){continue;}
        if(shadow&&t==25&&a.z==96.){sunFilter*=vec3f(.976,.997,.986)*(1.-paneReflect(-dot(y,c.n)))*(1.-a.y);continue;}
        h.t=c.t;h.kind=t;h.n=turn(c.n*basis,z.w,-a.x);h.uv=x+y*c.t;best=k;
        if(shadow){return h;}
        continue;
      }
      if((k|select(0u,0x80000000u,dyn))==receiver){continue;}
      let extra:vec4f=load4(k+3u,dyn);
      let ab:vec3f=z.xyz-v.xyz;
      let ac:vec3f=vec3f(a.x,extra.x,extra.y)-v.xyz;
      let bary=flatHit(o,d,ab,ac);
      if(bary.z<0.){continue;}
      // A gable touches the underside of its roof. No light comes in between.
      if(bary.x< -.000004||bary.y< -.000004||bary.x+bary.y>1.000004||bary.z<select(.00002,.001,t==20)||bary.z>=h.t){continue;}
      // Terrain bends between its corners. A roof is flat and has two sides. Both
      // are worked out: a branch at this place, though no ray of a city came here,
      // made every ray of a city a tenth slower on an Apple M4.
      let bent=(1.-bary.x-bary.y)*topoNormal(z.w)+bary.x*topoNormal(extra.z)+bary.y*topoNormal(extra.w);
      let across=cross(ab,ac);
      h.n=normalize(select(select(across,-across,dot(across,d)>0.),bent,t==20));
      h.t=bary.z;h.kind=t;h.uv=select(o,bary,t==26);best=k;if(shadow){return h;}
    }else if(t==2||t==4||t==5){
      if(below&&t!=4){continue;}
      var dist=-o.y*id.y;
      var normal=vec3f(0,1,0);
      if(t==4&&u[1914]>0.){
        // A pool, a canal and the sea need not lie equally high.
        if(sheet.x== -2.||v.y!=level){level=v.y;sheet=waterRay(p,d,level,0.,select(1.,-1.,below),.001,h.t);}
        dist=sheet.x;
        normal=normalize(vec3f(-sheet.y,1.,-sheet.z));
      }
      if(dist<=.001||dist>h.t||(dist==h.t&&k>=best)){continue;}
      let m=z.xy-v.xz;let n=vec2f(z.z,a.x)-v.xz;let w=o.xz+dist*d.xz;
      let det=m.x*n.y-m.y*n.x;
      let x=(w.x*n.y-w.y*n.x)/det;let y=(m.x*w.y-m.y*w.x)/det;
      if(x>=0.&&y>=0.&&x+y<=1.){h.t=dist;h.kind=t;h.n=normal;h.uv=o;best=k;if(shadow){return h;}}
    }else if(t==9&&a.z==129.){
      if(below){continue;}
      let grass=load4(k+3u,false);
      let blade=grassQuery(vec3f(p.x,o.y,p.z),d,v.x-z.x,v.z-z.z,u[55],u[56],z.x,z.z,z.w,a.x,a.w,
                           grass.x,a.y,grassShear(tm,u[7]),h.t,shadow);
      if(blade.t<0.){continue;}
      if(shadow){
        sunFilter*=blade.through;
        if(most(sunFilter)>.05){continue;}
      }
      h.t=blade.t;h.kind=t;h.n=blade.n;h.uv=blade.uv;best=k;strand=blade.token&1023u;
      if(shadow){return h;}
    }else{
      var x=turn(o,z.w,a.x);var y=turn(d,z.w,a.x);
      // The leaf centre bounds a stroke. Evaluate the contact relative
      // to its parent, so a raised or distant sign keeps the same chart.
      var stroke=vec3f(0);
      let compound=t==19&&dyn&&a.w==1.&&u[1402]>0.;
      if(compound){
        let start=u32(actors[0].y)/4u;
        let m=select(1560u,1408u,a.y<24.)+6u*u32(a.y);
        stroke=actors[1u+2u*end+(k-start)/4u].xyz;
        x=turn(p-rgb(m),z.w,a.x)-stroke;
      }
      var tilt=vec2f(0,1);
      if(t==14||t==15||t==19||t==9||t==7){
        tilt=load4(k+3u,dyn).zw;
        if(tilt.x==0.){tilt.y=1.;}
      }
      let basis=leanFrame(tilt);
      if(tilt.x!=0.){x=basis*x;y=basis*y;}
      var normal=vec3f(0);var dist=0.;
      var coord:vec3f=vec3f(0.);
      let isTree:bool=t==9&&a.z>=120.&&a.z<=130.;
      if(t==9&&leafSheet(a.w,i32(a.z))){
       let blade=sheetQuery(x,y,z.xyz,a.w,h.t,shadow);
       if(blade.t<0.){continue;}
       if(shadow){
         sunFilter*=blade.through;
         if(most(sunFilter)>.05){continue;}
       }
       dist=blade.t;normal=blade.n;coord=blade.uv;
       normal=normal*basis;
      }else if(isTree){
       if(a.z==130.){
         let mass=thicketQuery(x,y,z.xyz,a.y,a.w,grassShear(tm,u[7]),h.t,shadow);
         if(mass.t<0.){continue;}
         if(shadow){
           sunFilter*=mass.through;
           if(most(sunFilter)>.05){continue;}
         }
         dist=mass.t;normal=mass.n;coord=mass.uv;
       }else if(a.z>=126.){
         let wood:vec4f=woodHit(x,y,z.xyz,a.w,a.y,a.z);
         dist=wood.w;normal=wood.xyz;coord=x+y*dist;
       }else{
         let leaf:LeafSample=leafHit(x,y,z.xyz,a.y,i32(a.z),a.w,select(u32(load4(k+3u,false).y),0u,dyn),h.t,shadow);
         if(leaf.tn.w== -2.){sunFilter*=leaf.coord;if(most(sunFilter)>.02){continue;}h.t=.002;h.kind=9;return h;}
         dist=leaf.tn.w;normal=leaf.tn.xyz;coord=leaf.coord;
       }
       if(dist<0.||dist>=h.t){continue;}
       if(shadow&&a.z<126.){
         let path:f32=laminaDepth(coord.x,coord.y,coord.z)/max(.43,abs(dot(normal,y)));
         sunFilter*=select(vec3f(.07,.16,.04),vec3f(.2,.1,.03),fract(a.w)>.56)*exp(.69*(1.-path));
         if(most(sunFilter)>.05){continue;}
       }
       normal=normal*basis;
      }else if(t==9||t==14||t==15||t==12||t==18){
       // Match street.h. Solve for the chord around the nearest point
       // in unit-sphere space, with the ray first shifted near the object.
       let shift=-dot(x,y);
       let k0=(x+shift*y)/z.xyz;let m=y/z.xyz;
       let u2=dot(m,m);let mid=-dot(k0,m)/u2;
       let nearest=k0+mid*m;
       let span=1.-dot(nearest,nearest);if(span<0.){continue;}
       var stepAt=-sqrt(span/u2);
       if(t==15){stepAt=canopyTime(nearest,m,.001-(shift+mid));}
       if(t==18&&shift+(mid+stepAt)<=.001){stepAt=-stepAt;}
       var facet=vec3f(0.);
       if(t==9&&a.z==82.&&tilt.x!=0.&&z.z>.064){
         let worn=wornStone(nearest,m,u2,span,-stepAt,a.y);
         if(worn.t>worn.brim){continue;}
         stepAt=worn.t;facet=worn.n;
       }
       let unit=nearest+stepAt*m;
       dist=shift+(mid+stepAt);
       coord=unit*z.xyz;
       var gradient=unit+facet;
       if(t==15){gradient=canopyGradient(unit);}
       normal=normalize(gradient/z.xyz);
       // Choose the cloth side in the local frame, before rotating
       // the normal out to match the handle and the rain shadow.
       if(t==15&&dot(normal,y)>0.){normal=-normal;}
       if(tilt.x!=0.){normal=normal*basis;}
      }else{
       let inv=1./(y+vec3f(1e-12));let lo=(-x-z.xyz)*inv;let hi=(-x+z.xyz)*inv;
       let e=min(lo,hi);dist=most(e);if(dist>least(max(lo,hi))){continue;}
       normal=select(vec3f(0),-sign(y),e==vec3f(dist));
       // Bevel the body and slope the windshield. Intersect the four
       // half-spaces with the box interval, including at grazing angles.
       if((t==10||t==11)&&dist>.001&&dist<h.t){
         var exitDist=least(max(lo,hi));
         for(var side=-1;side<=1;side+=2){
           for(var wing=-1;wing<=1;wing+=2){
             let g=select(vec3f(.83*f32(wing),0,f32(side)),vec3f(.13*f32(wing),1,f32(side)*select(1.44,1.08,side>0)),t==11);
             let bound=dot(z.xyz,abs(g))-select(.135,.54,t==11);
             let denom=dot(g,y);let cut=(bound-dot(x,g))/(denom+1e-10);
             if(denom<0.){if(cut>dist){normal=normalize(g);dist=cut;}}
             else{exitDist=min(exitDist,cut);}
           }
         }
         if(dist>exitDist){continue;}
       }
       if(t==19&&dist<=.001){dist=least(max(lo,hi));normal=select(vec3f(0),sign(y),max(lo,hi)==vec3f(dist));}
       coord=x+y*dist;
       if(t==7&&(a.z==93.||(a.z==95.&&a.w==1.))){
         let axial=z.x>z.z;
         let cut=stockProfile(select(coord.x,coord.z,axial),coord.y,select(y.x,y.z,axial),y.y,select(z.x,z.z,axial),z.y,a.z==95.);
         if(cut.x<0.){continue;}
         if(cut.x>0.){
           dist+=cut.x;coord+=y*cut.x;
           if((axial&&abs(coord.x)>z.x)||(!axial&&abs(coord.z)>z.z)){continue;}
           normal=select(vec3f(cut.y,cut.z,0.),vec3f(0.,cut.z,cut.y),axial);
         }else if(a.w==2.&&normal.y==1.){
           let seat=deckSeat(coord.x,coord.z,y.x,y.y,y.z);
           dist+=seat.x;coord+=y*seat.x;
           if(seat.y!=0.||seat.z!=0.){normal=vec3f(seat.y,0.,seat.z);}
         }
       }
      }
      if(compound){
        coord=coord*basis+stroke;
        if(tilt.x!=0.){coord=vec3f(coord.z,coord.y,-coord.x);}
      }
      if((t==7||t==19)&&tilt.x!=0.){normal=normal*basis;}
      if(shadow&&(t==7||t==9)&&a.z==96.&&dist>.001&&dist<h.t){
        let along=turn(d,z.w,a.x);
        sunFilter*=vec3f(.976,.997,.986)*(1.-paneReflect(-dot(along,normal)))*select(1.,1.-a.y,t==9);
        continue;
      }
      if(dist>.001&&(dist<h.t||(dist==h.t&&k<best))){h.t=dist;h.kind=t;h.n=turn(normal,z.w,-a.x);h.uv=coord;best=k;if(shadow){return h;}}
    }
   }
   if(best>0u){
     let extra=load4(best+3u,dyn);
     h.sz=load4(best+1u,dyn);h.prop=load4(best+2u,dyn);
     h.velocity=vec2f(0);h.triangle=0u;h.tilt=vec2f(0,1);h.coat=vec2f(0);
     if(h.kind==20||h.kind==21||h.kind==26){
       h.triangle=best|select(0u,0x80000000u,dyn);
       if(h.kind==26){h=skinLook(h,d,best,dyn);}
     }
     else if(h.kind==9&&h.prop.z==129.){
       // Once the mask has selected a root, prop.w is free to carry
       // its strip identity. Keep displacements in the world frame.
       h.prop.w=f32(strand);
       if(primary&&quick&&u[1033]>.5&&u[1038]!=0.){
         let height=p.y-load4(best,dyn).y+h.t*d.y;
         let delta=grassShear(tm,u[7])-grassShear(tm-u[1038],u[7]);
         h.velocity=vec2f(1.,-.39)*(height*delta/u[1038]);
       }
     }else if(h.kind==14||h.kind==15||h.kind==19||h.kind==9||h.kind==7||h.kind>=22){
       h.tilt=extra.zw;
       if(h.tilt.x==0.){h.tilt.y=1.;}
     }else if(!dyn&&(h.kind==1||h.kind==3)){
       // A wall and a road stand level. Their last two words say what they are
       // made of.
       h.tilt=extra.zw;
     }
     // The words that say how fast a solid moves, or what coats it, are a corner there.
     if(h.triangle!=0u){}
     else if(dyn){
       if(primary&&quick&&u[1033]>.5){h.velocity=extra.xy;}
       let first=1u+2u*end;let start=u32(load4(0u,true).y)/4u;
       // Negative values refer to a rest transform in the moving tree.
       if(first<start){h.coat=vec2f(-f32(first+(best-start)/4u),0.);}
     }else if(h.kind!=4&&h.kind!=5){
       h.coat=extra.xy;
       if(h.kind==7&&h.prop.z==93.&&h.prop.w==2.&&deckMetal(h.uv.x,h.uv.y,h.uv.z)>0.){
         h.prop.z=95.;h.coat=vec2f(h.prop.y,6.);
       }
     }
   }
   if(shadow&&h.kind>0){return h;}
 }
 return h;
}
fn hash(m:vec2f)->f32{
 var v=fract(vec3f(m.xyx)*vec3f(.1031,.103,.0973));
 v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);
}
// A folded ribbon of light. Each horizontal scan has unit mean in
// every channel for every phase. max(0,cos(x))^6 integrates to 5/32
// of a complete turn. Changing the fold redistributes that energy.
fn displayWave(at:vec2f,t:f32,c:f32)->vec3f{
 let y=at.y;
 let k=sin(3.1*y+.3*t)+.23*cos(8.*y-.8*t)+.06*sin(27.*y-.42*t);
 let shape=select(select(1.4*k,3.9*abs(y-.23*sin(t)),c==1.),.67*k+3.*y,c==2.);
 let p=6.2831853*at.x+.59*t+shape+.24*cos(.39*t-3.*y);
 let wave=max(cos(vec3f(p)+vec3f(-1.25,.15,.65)),vec3f(0.));
 let square=wave*wave;
 return vec3f(.009)+6.3424*square*square*square*(1.+.72*cos(8.*p-2.*t));
}
// Diffuse irradiance divided by pi. Four Gauss points cover the
// face. For a tall blade, allocate all four along its height. The
// surface normal must see each point separately, even at grazing.
fn displayFlux(pos:vec3f,n:vec3f)->vec3f{
 var light=vec3f(0.);
 for(var j=2328u;j<2358u;j+=10u){
   let v=rgb(j)-pos;
   let r=dot(v,v);
   let area=u[j+3u];
   let w=vec2f(u[j+4u],u[j+5u]);
   let face=-dot(v.xz,w);
   if(face<=0.||r>=19600.){continue;}
   let inv=inverseSqrt(dot(w,w));
   let h=.78539816*area*inv;
   let tall=h*inv>2.;
   let x=select(vec4f(-1.,1.,-1.,1.)*.57735027,vec4f(0.),tall);
   let y=h*select(vec4f(-1.,-1.,1.,1.)*.57735027,vec4f(-.86113631,-.33998104,.33998104,.86113631),tall);
   let a=area*select(vec4f(.25),vec4f(.17392742,.32607258,.32607258,.17392742),tall);
   let tangent=vec2f(-w.y,w.x);
   let l=r+2.*(dot(v.xz,tangent)*x+v.y*y)+dot(w,w)*x*x+y*y;
   let projected=max(dot(n,v)+dot(n.xz,tangent)*x+n.y*y,vec4f(0.));
   let spread=select(0.,.32,tall);
   // Project each source point onto its column of building edges.
   // Occlusion starts beyond a wall and fades above the eave.
   var seen=vec4f(1.);
   let base=u32(u[2358]);
   if(base!=0u){
     let side=-dot(v.xz,tangent)-dot(w,w)*x;
     let sector=vec4u(clamp(128.*(1.+side/(face+abs(side))),vec4f(0.),vec4f(255.)));
     let depth=face*inv;
     for(var i=0u;i<4u;i++){
       let k=base+(j-2328u)/10u*2048u+(i&1u)*1024u+4u*sector[i];
       let z=vec2f(u[k],u[k+2u]);
       let dy=pos.y+(v.y+y[i])*(1.-z/depth)-vec2f(u[k+1u],u[k+3u]);
       let loss=clamp((depth-z-.15)*1.18,vec2f(0.),vec2f(1.))*clamp(.5-.83*dy,vec2f(0.),vec2f(1.));
       seen[i]=1.-max(loss.x,loss.y);
     }
   }
   let g=dot(a*seen,projected/max(l*(l+spread*a),vec4f(1e-5)));
   light+=rgb(j+6u)*(face*inv*g*(1.-smoothstep(9216.,19600.,r)));
 }
 return light;
}
fn tint(x:i32)->vec3f{
 switch(x%7){
 case 0:{return vec3f(1,.038,.048);}case 1:{return vec3f(.075,.72,1);}
 case 2:{return vec3f(1,.42,.056);}case 3:{return vec3f(.93,.054,.32);}
 case 4:{return vec3f(.18,.31,1);}case 5:{return vec3f(.036,.95,.68);}
 default:{return vec3f(1,.72,.46);}
 }
}
var<private> day:f32;
// The sun is up, or the Moon is the light (dist/night.js).
fn sunOrMoon()->bool{return day>.045||u[2314]>0.||u[2206]>0.;}
var<private> night:f32;
var<private> dusk:f32;
var<private> mist:vec3f;
// The light of the sky on a street, and what is left of it for eyes far above.
var<private> ambient:vec3f;
var<private> streetUnit:f32=1.;
// The air of a real place: what the dust takes in every km on the ground, all the
// light on a level street, and how much brighter that is than on the planet.
var<private> airDust:vec3f;
var<private> groundLight:vec3f;
var<private> airGain:f32;
// What makes the light of the table that of a street that eyes have adapted to.
var<private> tableGain:f32;
// The sky on level ground in the open. A still sends a ray for a part of it. Where no
// ray goes, that part is the mean of the sky one sees (clearSky, tests/open-ground.c).
var<private> openFill:vec3f;
var<private> meanSky:vec3f;
var<private> sunlight:vec3f;
// Ray intersections with a distant gas giant and the plane of its rings.
// The planet and the rings occlude one another for the observer and the sun.
fn starShell(d:vec3f,density:f32,threshold:f32,energy:f32)->vec3f{
 let p:vec3f=d*density;
 let cellX:u32=u32(i32(floor(p.x)));
 let cellY:u32=u32(i32(floor(p.y)));
 let cellZ:u32=u32(i32(floor(p.z)));
 let key:f32=unit(cellX*83839u+cellY*4591u+cellZ*279001u+u32(u[0]));
 if(key<threshold){return vec3f(0);}
 let delta:vec3f=fract(p)-.5;
 let mag:f32=(key-threshold)/(1.-threshold);
 let psf:f32=min(.48,.147+.21*mag+.19*terrainPixel()*density);
 let flux:f32=energy*(.08+sq(sq(mag)))*sq(.28/psf)*(1.-smoothstep(0.,sq(psf),dot(delta,delta)));
 return mix(vec3f(.53,.76,1.),vec3f(1.,.59,.31),fract(key*967.))*flux;
}
fn rings(r:f32)->f32{
 let cassini:f32=smoothstep(.014,.039,abs(r-1.948));
 let striae:f32=noise(vec2f(r*43.,9.),512u)*.47+noise(vec2f(r*138.,6.),1024u)*.33+noise(vec2f(r*388.,4.),2048u)*.2;
 return cassini*smoothstep(1.28,1.47,r)*(1.-smoothstep(2.21,2.49,r))*(.1+.83*striae);
}
fn meridian(d:vec3f)->vec3f{
 let key:f32=u[54]-1.;
 let center:vec3f=normalize(vec3f(-.31+.42*key,.43,1.));
 let right:vec3f=normalize(vec3f(center.z,0.,-center.x));
 let up:vec3f=cross(center,right);
 let dir:vec3f=vec3f(dot(d,right),dot(d,up),dot(d,center));
 let light:vec3f=vec3f(dot(sun,right),dot(sun,up),dot(sun,center));
 let r:f32=.225+.091*key;
 let rr:f32=r*r-dot(dir.xy,dir.xy);
 let coords:vec2f=(d.xy+d.z*vec2f(.36,.27))*4.63;
 let dust:f32=noise(coords,4096u)*.51+noise(coords*4.,4096u)*.29+noise(coords*17.,4096u)*.2;
 let arm:f32=exp(-abs(d.y+.39*d.x-.45*d.z+.23*(dust-.5))*11.);
 var col:vec3f=vec3f(.0013,.0025,.009)+mix(vec3f(.014,.024,.079),vec3f(.117,.054,.031),dust)*arm*sq(dust)*2.;
 col+=starShell(d,157.,.957,3.7)+starShell(d,507.,.949,.84+arm*3.9);
 let pole:vec3f=vec3f(-.23,1.,.288);
 let nearT:f32=dir.z-sqrt(max(0.,rr));
 if(rr>0.&&dir.z>0.){
   let n:vec3f=(dir*nearT-vec3f(0.,0.,1.))/r;
   var lat:f32=dot(pole,n);
   let lng:f32=n.x+.23*n.y;
   let swirl:f32=sq(lng-.23)+sq(1.82*(lat+.22));
   let wind:f32=lng+.137*sin(11.*lat)+.037*sin(39.*lat);
   let cloud:f32=noise(vec2f(wind*8.,lat*13.),4096u)*.54+noise(vec2f(wind*17.,lat*31.),4096u)*.30+noise(vec2f(wind*47.,lat*71.),4096u)*.16;
   lat+=.068*(cloud-.5)+.017*sin(26.*lng)*sin(14.*lat);
   let storm:f32=1.-smoothstep(.014,.048,swirl);
   var bands:f32=.47*noise(vec2f(lat*17.,3.),512u)+.19*noise(vec2f(lat*97.,4.),512u)+.13*noise(vec2f(lat*331.,7.),1024u)+.21*cloud;
   bands=mix(bands,.46+.19*sin(437.*swirl+6.*cloud)+.34*cloud,storm);
   var tinting:vec3f=mix(vec3f(.14,.038,.046),vec3f(1.15,.745,.462),clamp(1.5*bands-.17,0.,1.));
   tinting=mix(tinting,tinting.zyx,key*.79);
   tinting=mix(tinting,vec3f(.822,.23,.11),.71*(1.-smoothstep(.002,.013,swirl)));
   var nl:f32=dot(n,light);
   let mu:f32=clamp(sqrt(rr)/r,0.,1.);
   let k:f32=-dot(n,pole)/(dot(pole,light)+.000001);
   if(k>0.&&k<3.){nl*=1.-.81*rings(length(n+light*k));}
   let rim:f32=sq(sq(1.-mu))*(.1+clamp(nl+.12,0.,1.));
   col=tinting*(.014+1.72*clamp(nl+.023,0.,1.))+vec3f(.14,.45,1.14)*rim;
 }else if(dir.z>0.){
   col+=vec3f(.033,.135,.38)*exp(-abs(rr)*285.)*clamp(dot(dir.xy,light.xy)/r+.09,0.,1.);
 }
 let ring:f32=.288/(dot(dir,pole)+.000001);
 if(ring>0.&&(rr<=0.||ring<nearT)){
   let p:vec3f=(dir*ring-vec3f(0.,0.,1.))/r;
   let rad:f32=length(p);
   if(rad>1.28&&rad<2.49){
     let along:f32=min(0.,dot(p,light));
     let shade:f32=smoothstep(.964,1.018,dot(p,p)-along*along);
     let grain:f32=rings(rad);
     col=mix(col,vec3f(.79,.623,.473)*(.036+.92*shade)*(.43+grain),grain);
   }
 }
 return col+vec3f(.141,.073,.05)*exp(-abs(d.y)*34.)*clamp(dot(sun,d)+.27,0.,1.);
}
fn dropTimes(a:vec3f,b:vec3f)->vec3f{return a*b;}
fn dropMad(a:vec3f,b:vec3f,t:f32)->vec3f{return a+b*t;}
fn dropMul(a:vec3f,t:f32)->vec3f{return a*t;}
// Light in a droplet. Sample the projected ripples in three overlapping
// depth bands. As the eye moves these light shafts shift in parallax.
fn planktonNoise(x:f32,y:f32)->f32{
 return noise(vec2f(x,y),4096u);
}
fn dropBeam(X:f32,Z:f32)->f32{
 let tide:f32=planktonNoise(X*.17+tm*.046,Z*.21+tm*.031);
 let fold:f32=planktonNoise(X*.26+.28*tide-tm*.027,Z*.29+.52*tide);
 let fil:f32=1.-smoothstep(.012,.16,abs(fold-.52));
 return .08+.66*tide+fil*(.22+.17*tide);
}
fn dropWater(p:vec3f,d:vec3f,dist:f32)->vec3f{
 let x:f32=p.x+u[55];
 let z:f32=p.z+u[56];
 let slope:f32=.62*sun.x+.18;
 let drift:f32=.38*sun.z-.07;
 let dx:f32=d.x-slope*d.y;
 let dz:f32=d.z-drift*d.y;
 let X:f32=x-slope*p.y;
 let Z:f32=z-drift*p.y;
 let steps=vec3f(8.,19.,37.);var beams=vec3f(0.);
 for(var i=0;i<3;i++){beams[i]=dropBeam(X+dx*steps[i],Z+dz*steps[i]);}
 let a=beams.x;let b=beams.y;let c=beams.z;
 let shaft:f32=.31*a+.45*b+.24*c;
 let mu:f32=saturate(.14+.46*d.y+.34*dot(d,sun));
 let high:f32=smoothstep(-.42,.93,d.y);
 let sky:f32=sq(high)*.54+sq(mu)*1.44;
 let light:f32=.22+.78*day;
 let nearSurface:f32=high*(.54+.46*sq(high));
 let rays:f32=nearSurface*(.32*sq(a)+.47*sq(b)+.21*sq(c));
 let glitter:f32=pow(saturate(dot(d,sun)),82.);
 var water:vec3f=mix(vec3f(.0016,.005,.021),vec3f(.003,.049,.098),high);
 var hazeColor:vec3f=dropMad(water,vec3f(.012,.127,.164),light*(.18+sky)*sq(shaft)*1.6);
 hazeColor=dropMad(hazeColor,vec3f(.028,.287,.365),sq(rays)*light*1.64);
 hazeColor=dropMad(hazeColor,vec3f(.32,.74,.77),sq(sky)*sq(shaft)*.42*light);
 hazeColor=dropMad(hazeColor,vec3f(.66,1.,.95),glitter*light*(.35+a)*u[6]);
 // Transmission includes fine suspended scatterers. Particle size stays
 // bounded at long focal lengths. Finite motes also exist in the BVH.
 let u:f32=d.x+.51*d.z+.022*x+.002*tm;
 let w:f32=d.y+.68*d.z+.022*p.y-.00075*tm;
 let mistlet:f32=planktonNoise(u*137.,w*137.);
 let motes:f32=smoothstep(.908,.997,mistlet);
 return dropMad(hazeColor,vec3f(.25,.76,1.),motes*sq(.36+a)*.41*smoothstep(4.,24.,dist));
}
fn dropFog(color:vec3f,p:vec3f,d:vec3f,dist:f32)->vec3f{
 let t:f32=dist*(.026+.066*u[49]);
 let atten:f32=exp(-t*(1.+.014*dist));
 let red:f32=exp(-.022*dist);
 var tcol:vec3f=dropTimes(color,vec3f(red,.96+.04*red,1.));
 return mix(dropWater(p,d,dist),tcol,atten);
}
// Ellipsoid-local coordinates keep patterned frustules attached to moving
// organisms. Filter the rows of pores at subpixel projections.
fn dropPigment(c:i32,q:vec3f,k:f32,footprint:f32)->vec3f{
 let X:f32=q.x;
 let Y:f32=q.y;
 let Z:f32=q.z;
 let a:f32=atan2(X,Z+.000001);
 let f:f32=planktonNoise(12.*X+9.*Y,11.*Z-13.*Y);
 let grain:f32=planktonNoise(95.*X+117.*Y,131.*Z-47.*Y);
 let weight:f32=1.-smoothstep(.009,.042,footprint);
 let cloud:f32=.63+.5*f+weight*.32*(grain-.5);
 var ice:vec3f=mix(vec3f(.138,.91,1.32),vec3f(.71,1.17,1.08),k);
 var gold:vec3f=mix(vec3f(1.08,.31,.031),vec3f(1.42,.94,.21),k);
 var shell:vec3f=vec3f(.038,.20,.27);
 if(c==140){
   let rr:f32=sqrt(X*X+Z*Z);
   let rings:f32=rr*17.;
   let count:f32=12.+floor(8.*k)*2.;
   let rib:f32=cos(count*a);
   let frill:f32=cos(4.*count*a);
   let arc:f32=a*.159154943;
   let radial:f32=fract(rings)-.5;
   let spoke:f32=fract(arc*floor((floor(rings)+1.)*5.+3.)+.5*floor(rings))-.5;
   let radius:f32=sq(radial)+sq(spoke);
   let holes:f32=(1.-smoothstep(.039,.119,radius))*smoothstep(.12,.18,rr);
   let ridge:f32=smoothstep(.87,.992,rib);
   let beading:f32=1.-smoothstep(.013,.079,abs(radius-.124));
   let hub:f32=1.-smoothstep(.065,.145,rr);
   let girdle:f32=smoothstep(.813,.907,rr);
   let wire:f32=smoothstep(.62,.946,frill)*smoothstep(.88,.94,rr);
   let lace:f32=.56+.26*ridge+.32*weight*beading+.12*weight*frill;
   var body:vec3f=mix(shell,ice,saturate(.27+.33*rib+.36*girdle+.18*hub));
   body=mix(body,gold,saturate((.72+.16*rib)*(1.-girdle)+hub));
   body=mix(body,ice,saturate(.64*ridge+hub*.88+.35*wire));
   let lining:f32=1.-smoothstep(.002,.018,abs(rr-.883));
   body=dropMul(body,lace*mix(.78,1.-.93*holes,weight));
   return dropMad(dropMul(body,cloud),ice,.88*lining+wire*.39);
 }
 if(c==141){
   let spine:f32=abs(X+.035*sin(9.*Y));
   let bands:f32=33.*Y+3.2*X*X*Y;
   let ribs:f32=cos(bands*6.2831853);
   let dots:f32=cos(82.*X+Z*4.);
   let plate:f32=.55+.32*weight*ribs+.11*dots*weight;
   var body:vec3f=mix(gold,vec3f(.24,.56,.031),.34+.34*Y+.23*f);
   body=dropMul(body,plate);
   body=mix(body,ice,1.-smoothstep(.036,.096,spine));
   body=dropMul(body,.21+.79*smoothstep(.009,.043,spine));
   return dropMul(mix(body,ice,smoothstep(.786,.957,abs(X))),cloud);
 }
 if(c==142){
   let row:f32=Y*10.;
   let lats:f32=floor(row);
   let radius:f32=sqrt(max(.025,1.-sq((lats+.5)*.1)));
   let turns:f32=floor(radius*55.);
   let u:f32=fract(a*.159154943*turns+.5*lats)-.5;
   let vlocal:f32=fract(row)-.5;
   let r2:f32=u*u+vlocal*vlocal;
   let net:f32=smoothstep(.117,.208,r2);
   let edge:f32=1.-smoothstep(.008,.064,abs(r2-.163));
   var core:vec3f=dropMul(vec3f(.01,.063,.11),.53+f);
   var lace:vec3f=mix(ice,vec3f(.36,.376,1.23),.56*f);
   return dropMul(mix(core,lace,mix(.48,.82*net+.68*edge,weight)),cloud);
 }
 if(c==143){
   let stria:f32=cos(41.*a+8.*Y+1.4*f);
   let hairs:f32=sq(.5+.5*stria);
   var body:vec3f=mix(vec3f(.081,.016,.15),vec3f(1.1,.147,.285),.34*f+.22*k+.23*hairs);
   let pore:f32=smoothstep(.71,.98,grain)*weight;
   return dropMad(dropMul(body,cloud),vec3f(.83,.39,.91),pore*.91+.083*hairs);
 }
 if(c==144){return dropMul(mix(vec3f(.03,.27,.084),vec3f(.47,.88,.087),f),cloud*(.83+.17*cos(Y*35.)));}
 if(c==145){return dropMul(ice,.35+.55*f);}
 if(c==146){return dropMul(gold,1.7*cloud);}
 if(c==147){return dropMul(mix(vec3f(.87,.047,.081),vec3f(1.34,.45,.38),k),cloud);}
 if(c==148){return dropMul(ice,.81+1.27*k);}
 if(c==149){return dropMul(vec3f(.028,.63,.58),cloud);}
 if(c==150){
   let lobe:f32=planktonNoise(7.*Z+2.*f,14.*Y+2.*X);
   let glint:f32=smoothstep(.68,.92,grain)*weight;
   return dropMad(dropMul(mix(vec3f(.014,.034,.085),vec3f(.052,.128,.146),k),cloud*(.44+lobe)),vec3f(.07,.11,.14),glint);
 }
 if(c==151){
   let rib:f32=cos(36.*(Y-.39*abs(X)));
   return dropMul(mix(vec3f(.015,.155,.088),vec3f(.132,.61,.24),f),cloud*(.87+.13*rib+.54*(1.-smoothstep(.012,.11,abs(X)))));
 }
 return dropMul(vec3f(.021,.136,.137),cloud);
}
// The clouds of a street, in metres. dist/clouds.js says what hangs there: how much of
// the sky it covers (2169), where it begins (2170), how high it grows (2171), how dense it
// is (2172), whether it comes in heaps or as a sheet (2173) and what it keeps of the sun
// (2178). Keep in sync with optics/street.h.
const cloudReach=46000.;
// When the sun is far down the light of a street can be the Moon (dist/night.js). Its
// direction stands in 3 and 4 then, and the height of the sun here.
fn sunHeight()->f32{return select(u[4],u[2315],u[2314]>0.);}
fn windOffset()->vec2f{
 return vec2f(1.,-.36)*tm*(1.8+4.2*u[7]);
}
fn cloudBase()->f32{return u[2298];}
fn cloudCover(q:vec2f)->f32{
 // The two octaves share a sampler. Inlined in the cloud shadow,
 // the sky and each chord of the atmosphere, this saves ten copies.
 let cells=vec2f(1.74*q.x+.87*q.y,2.19*q.y-1.08*q.x);
 let curls=vec2f(3.9*q.x-3.1*q.y+13.7,3.9*q.y+3.1*q.x-7.2);
 var cover=0.;
 for(var i=0;i<2;i++){
   cover+=select(.64,.36,i>0)*noise(select(cells,curls,i>0),2048u);
 }
 return cover+u[2297];
}
// The deck goes with the height of the eye (approachShare), and so do its shadows. What
// a closed sheet takes from the sun is gone already (the veil in streetLighting()).
fn cloudShadow(p:vec3f)->f32{
 if(u[54]!=0.||sun.y<.026||u[2296]==0.||u[2206]>0.){return 1.;}
 let above=cloudBase()+.2*u[2299]-p.y;
 if(above<=0.){return 1.;}
 let q=(p.xz+vec2f(u[55],u[56])+windOffset()+sun.xz*(above/sun.y))/1800.;
 return 1.-.86*(1.-u[2306])*smoothstep(.47,.6,cloudCover(q))*smoothstep(0.,232.,above)*smoothstep(.026,.115,sun.y)*approachShare();
}
fn billow(q:vec2f,y:f32)->f32{
 let i=floor(y);
 let drift=vec2f(37.,-19.);
 var value=vec2f(0.);
 for(var j=0;j<2;j++){
   value[j]=noise(q+drift*(i+f32(j)),4096u);
 }
 return mix(value.x,value.y,smoothstep(0.,1.,y-i))-.5;
}
// Round heads with sharp creases between them, like those that rising air pushes out.
fn heads(q:vec2f,y:f32)->f32{return .27-abs(2.*billow(q,y));}
fn cloudChord(y:f32,b:f32,layer:f32)->vec2f{
 let c=(y-layer)*(12742000.+y+layer);let disc=b*b-c;
 if(disc<=0.){return vec2f(0);}
 let far= -b-select(-1.,1.,b>0.)*sqrt(disc);
 let near=c/far;
 return vec2f(min(near,far),max(near,far));
}
// How far a point lies inside a cloud, -1 to 1. q in units of 1800 m, h from the base (0)
// to the top of the highest heads (1).
fn cloudBody(q:vec2f,h:f32)->f32{
 let rise=max(0.,h-.06);
 return cloudCover(q)-.492-mix(.4*rise,.1*sq(rise),u[2301]);
}
// The heads of a cloud, larger ones first. fine: how much of the smallest one sees.
fn cloudHeads(q:vec2f,h:f32,fine:f32)->f32{
 let s=vec2f(10.*q.x+5.*q.y,11.*q.y-7.*q.x);let y=h*u[2299]/210.;
 var total=0.;
 for(var layer=0;layer<2;layer++){
   if(layer>0&&fine<=0.){break;}
   let p=select(s,2.3*s+vec2f(1.1,-1.1)*s.yx,layer>0);
   total+=select(.2,.1*fine,layer>0)*heads(p,select(y,2.6*y+7.3,layer>0));
 }
 return total;
}
// Mie's forward lobe and a wide one, 1 for light that goes everywhere alike.
fn dropLobe(mu:f32,g:f32)->f32{let q=1.+g*g-2.*g*mu;return (1.-g*g)/(q*sqrt(q));}
// RGB is the volume source. Alpha is the remaining transmittance.
// The heat view: what a surface sends out by being warm, instead of the light that falls
// on it. dist/heat.js works out the numbers from word 2168 on and says what they mean.
// Light is power here, so sun, shadow and sky go the same way as ever. Only the words of
// the answer differ: 0 is 45 degrees below the air, .9 the air, and 1 is 50 degrees.
fn byHeat()->bool{return u[2168]==1.;}
fn warmSky(y:f32)->f32{return max(.02,u[2176]-u[2177]*exp(-u[2178]/max(y,.02)));}
// Of a slope: what the air and the clouds before it leave of it, and what they add.
var<private> slopeVeil:vec2f;
// How much a kilowatt of light warms it (x), and how warm it is without the sun of the last
// hour (y). outside: how open it lies. glass: its share of window. moves: a body or a car.
fn warmth(made:i32,ink:vec3f,glow:vec3f,face:vec3f,d:vec3f,outside:f32,grows:bool,glass:f32,walled:bool,moves:bool)->vec2f{
 let n=normalize(face);let grey=dot(ink,vec3f(.3,.59,.11));
 var deep=min(.9,grey+.1);var eps=.93;var store=900.;var leafy=grows;
 if(made>=0){
   let word=u32(aspect(u32(made),63));
   if(word>0u){deep=sq(f32(word&127u)/127.);eps=f32((word>>13u)&63u)/63.;store=100.*f32(word>>19u);}
   leafy=leafy||made==66||made==100;
 }
 let polish=select(glass,1.,eps<.5);
 let wet=u[2175]*outside;var share=1.-.5*(grey+deep);
 // A leaf sweats, and stays near the air in full sun.
 if(leafy){share=.24;store=200.;eps=.97;}
 // Skin and hair belong to a body, also to one that stands still.
 let alive=moves||made==97||made==98;
 if(alive&&made!=91){store=0.;}
 share=mix(share,.14,glass)*(1.-.5*wet);eps=mix(eps,.84,glass);store*=1.-glass;
 var gain=20./(u[2172]+u[2173]*store);
 let thin=min(1.,store/600.);let thick=saturate(store/1200.-.5);
 let early=max(0.,dot(vec4f(u[2182],u[2183],u[2184],u[2185]),vec4f(1.,n)));
 let late=max(0.,dot(vec4f(u[2186],u[2187],u[2188],u[2189]),vec4f(1.,n)));
 var own=.9+thin*(share*outside*mix(early,late,thick)+mix(u[2190],u[2191],thick));
 own-=eps*(.5+.5*n.y)*outside*mix(mix(u[2192],u[2193],thin),u[2194],thick)+.05*wet;
 let room=u[2197];
 own=mix(room,own,outside);
 if(walled){own+=(room-.9)*mix(.04,.15,glass);}
 own+=min(.25,.03*most(glow));
 if(alive){
   // Skin is kept warm from inside, less so in the cold. Cloth lies between it and the air.
   let skin=(78.-.25*max(0.,22.-u[2195])-u[2195])/50.;
   if(made==97){own=skin;gain*=.3;}
   else if(made==98){own=mix(own,skin,.45);}
   else if(made>=79&&made<=86){own=mix(own,skin,.42);}
   else if(made==91){own+=.2;}
   else if(made==96){own+=.05;}
 }
 // What is not black mirrors the rest: a window and polished metal show the cold sky.
 let facing=saturate(-dot(d,n));let mirrored=1.-eps+eps*polish*pow(1.-facing,5.);let up=reflect(d,n).y;
 let around=mix(room,select(.9,warmSky(up),up>0.),outside);
 return vec2f(share*gain*(1.-mirrored),mix(own,around,mirrored));
}
// Light that eyes do not see: how much of it a colour gives back. At 850 nm leaves are
// white, most dyes are clear and show the cloth, water is black. At 360 nm nearly all is
// dark but snow, metal and what a flower keeps for bees. Measured for all that names a
// substance (optics/measured/beyond.csv), and a rule by its colour for the rest.
// What the camera sees moves by one band: red takes the place of green, the unseen that of red.
fn beyondInk(made:i32,ink:vec3f,grows:bool)->vec3f{
 let eye=vec3f(.3,.59,.11);let grey=dot(ink,eye);
 var word=0u;var shade=1.;
 if(made>=0){
   word=u32(aspect(u32(made),63));
   if(word>0u){shade=clamp(grey/max(.002,dot(rowInk(u32(made)),eye)),.35,1.8);}
 }
 if(u[2168]==3.){
   let far=select(min(.3,.03+.16*min(ink.x,min(ink.y,ink.z))),min(.95,sq(f32((word>>7u)&63u)/63.)*shade),word>0u);
   return select(vec3f(ink.yz,far),vec3f(far),u[2171]>0.);
 }
 let leaf=select(saturate(6.*(ink.g/max(.001,max(ink.r,ink.b))-1.03)),1.,grows);
 let far=select(mix(min(.9,grey+.08),min(.75,.34+1.4*grey),leaf),min(.95,sq(f32(word&127u)/127.)*shade),word>0u);
 return select(vec3f(far),vec3f(far,ink.xy),u[2171]>0.);
}
// The flash: a lamp that burns for a nanosecond, and a clock that stands still. A surface
// shows the light that is on it now. What comes by way of another surface has the longer
// way, so it arrives later. All lengths are metres of light, .2998 of them a nanosecond.
fn byFlash()->bool{return u[2168]==4.;}
var<private> flashFrom:f32;
fn byBand()->bool{return u[2168]==2.||u[2168]==3.;}
// How much of a lamp made for eyes is left there.
fn lampBand()->f32{return select(.3,.02,u[2168]==3.);}
fn cloudSegment(p:vec3f,d:vec3f,farT:f32,coarse:bool)->vec4f{
 if(u[54]!=0.||u[2296]==0.||(sunHeight()< -.185&&!byHeat())||byFlash()){return vec4f(0,0,0,1);}
 let floorY=cloudBase();let depthY=u[2299];let sheet=u[2301];
 let b=(6371000.+p.y)*d.y;
 let top=cloudChord(p.y,b,floorY+depthY);
 let entry=max(0.,top.x);let exit=min(min(top.y,farT),cloudReach);
 if(entry>=exit){return vec4f(0,0,0,1);}
 let bottom=cloudChord(p.y,b,floorY);
 let mu=dot(sun,d);
 // Light that has met few droplets keeps its way. After many it goes everywhere.
 let once=.8*min(24.,dropLobe(mu,.82))+.2*dropLobe(mu,-.25);let twice=.6*dropLobe(mu,.45)+.4;
 // Stratify along the ray without consuming the path's sampling stream.
 let shift=select(unit(state^0x3ba1bc29u),.5,quick);
 let offsetXZ=p.xz+vec2f(u[55],u[56])+windOffset();
 let dense=u[2300];
 let sunset=dusk*u[6]*smoothstep(-.127,-.02,sunHeight());
 // Clouds of a real place stand in the sunlight of their own height.
 let beamColor=select(sunlight+vec3f(1.,.284,.095)*(sunset*.6*f32(u[2314]==0.)),sunAir(sun.y,.001*(floorY+.5*depthY))*airGain,u[1853]>0.&&u[2314]==0.);
 let above=openFill*.9;let below=groundLight*.2+townGlow(.05);
 let to=vec3f(sun.x/1800.,sun.y/depthY,sun.z/1800.);
 var lightSum=vec3f(0.);
 var through=1.;var gain=1.;
 for(var chord=0;chord<2;chord++){
   let startT=select(entry,max(entry,bottom.y),chord>0);
   let endT=select(min(exit,bottom.x),exit,chord>0);
   if(startT>=endT){continue;}
   // Fine steps in a cloud, long ones between them, and all of them longer far away.
   let dt=max(select(16.+startT*.005,90.+startT*.016,coarse),(endT-startT)*select(.0125,.05,coarse));
   // Integrate only up to the mountain, including a fractional last step.
   var start=startT;
   for(var i=0;i<select(96,24,coarse);i++){
     if(start>=endT||through<.012){break;}
     let width=min(dt,endT-start);let t=start+width*shift;
     let h=(p.y-floorY+t*d.y+sq(t)*(1.-sq(d.y))/12742000.)/depthY;
     let q=(offsetXZ+t*d.xz)/1800.+vec2f(.045,-.015)*h;
     let body=cloudBody(q,h);
     if(body< -.06){
       // The field changes by less than 1 in 1800 m: nothing can be nearer.
       start+=max(dt,(-.06-body)*700.);continue;
     }
     let edge=body+cloudHeads(q,h,select(1.-smoothstep(60.,190.,dt),0.,coarse))*(.3+.7*smoothstep(0.,.4,h));
     let density=smoothstep(0.,.09,edge)*smoothstep(0.,.07,h)*smoothstep(0.,.1,1.-h);
     if(density>.002){
       // How much cloud lies between here and the sun: four looks, further and further.
       var depth=0.;var s=24.;
       for(var j=0;j<4;j++){
         let mid=s*(.6+.6*shift);let hs=h+to.y*mid;
         if(hs>1.){break;}
         depth+=s*1.6*smoothstep(0.,.12,cloudBody(q+to.xz*mid,hs)+.05*(1.-sheet));s*=2.9;
       }
       depth*=dense;
       let up=max(0.,1.-h)*depthY*dense*saturate(.35+1.9*body);
       let extinction=1.-exp(-width*dense*density);
       // Two streams: with a scattering that leans forward by .8 a slab of the depth
       // T lets 1/(1+.15 T) through, and the light inside falls evenly from top to base.
       let wide=1./(1.+.17*depth);let open=1./(1.+.13*up);
       let scatter=beamColor*(.25*(once*exp(-depth)+twice*.7*exp(-.3*depth))+.46*wide)
         +above*(.12+.7*open)+below*(.55*(1.-.7*saturate(h)));
       let fog=exp(-(.000028+.00009*u[49])*t);
       let weight=through*extinction*smoothstep(-.185,-.046,sunHeight())*(1.-smoothstep(.6*cloudReach,cloudReach,t))*fog;
       lightSum+=weight*scatter;
       gain-=weight;
       through*=1.-extinction;
     }
     start+=dt;
   }
 }
 // A cloud is as warm as the air at its foot, by night as well.
 if(byHeat()){return vec4f(vec3f((1.-through)*mix(.9,u[2181],exp(-.0001*entry))),through);}
 return vec4f(lightSum,clamp(gain,0.,1.));
}
// Below clouds with gaps the haze is lit in one place and dark in the next: beams that seem
// to come from the sun, and the shadows of heaps on the air beside it. Looks along the way
// up to the clouds, and gives their layer the light in front of it.
fn beamed(layer:vec4f,p:vec3f,d:vec3f)->vec4f{
 let mu=dot(sun,d);let deck=cloudBase()-p.y;
 if(mu<.5||u[2296]==0.||u[54]!=0.||u[2314]>0.||sun.y<.03||sun.y>.75||d.y<.01||deck<50.||u[2306]>.5){return layer;}
 let far=min(14000.,deck/max(.02,d.y));let looks=select(5,12,quick);
 let shift=select(unit(state^0x51c64e6du),.5,quick);
 var open=0.;
 for(var i=0;i<looks;i++){open+=cloudShadow(p+d*(far*(f32(i)+shift)/f32(looks)));}
 open/=f32(looks);
 let much=smoothstep(.5,.95,mu)*smoothstep(.03,.1,sun.y)*(1.-smoothstep(.4,.75,sun.y));let hazy=1.-exp(-(.000012+.00006*u[49])*far);
 let lit=sunlight*(.25*min(5.,dropLobe(mu,.7))*hazy*much*open);
 return vec4f(layer.xyz+lit*(1.-layer.w),layer.w*(1.-.55*much*(1.-open)*min(1.,6.*hazy)));
}
fn cloudLight(background:vec3f,p:vec3f,d:vec3f,farT:f32,coarse:bool)->vec3f{
 let layer=beamed(cloudSegment(p,d,farT,coarse),p,d);
 return layer.xyz+layer.w*background;
}
// Hexagonal needles and plates bend light by 22 degrees at least, red a little less than
// blue: a ring with a sharp inner edge. Plates that float level do it at the height of the
// sun and make its two dogs (dist/clouds.js has their distance).
fn iceEdge(x:f32,fall:f32)->vec3f{
 let e=vec3f(x+.0050,x,x-.0065);
 return smoothstep(vec3f(-.004),vec3f(.005),e)*exp(-max(vec3f(0.),e)*fall);
}
fn iceHalo(d:vec3f,mu:f32)->vec3f{
 let much=u[2322];
 if(much<=0.||mu<.6){return vec3f(0.);}
 var ring=1.5*iceEdge(acos(mu)-.3815,22.);
 let lean=u[2323];
 if(lean>0.){
   let turn=acos(min(1.,dot(d.xz,sun.xz)*inverseSqrt(dot(d.xz,d.xz)*dot(sun.xz,sun.xz)+1e-9)));
   ring+=iceEdge(turn-lean,19.)*(9.*exp(-sq((asin(d.y)-asin(sun.y))/.013)));
 }
 return ring*much;
}
// What falling drops send back of the sun (dist/bow.js).
fn bowLight(d:vec3f)->vec3f{
 let much=u[2321];
 if(much<=0.){return vec3f(0.);}
 let x=acos(clamp(-dot(d,sun),-1.,1.))*(255./1.1170107);
 if(x>=254.99){return vec3f(0.);}
 let i=u32(x);let at=u32(u[2320])+i;let a=u32(u[at]);let b=u32(u[at+1u]);
 let near=vec3f(vec3u(a,a>>8u,a>>16u)&vec3u(255u));let next=vec3f(vec3u(b,b>>8u,b>>16u)&vec3u(255u));
 return mix(near*near,next*next,fract(x))*rgb(1860u)*(much*smoothstep(-.035,.16,sunHeight())*u[6]*smoothstep(-.02,.02,d.y));
}
// Fibres of ice nine kilometres up, combed along the wind. Thin enough for the sun to
// shine through, so one look at them is all of them.
fn highIce(p:vec3f,d:vec3f)->vec4f{
 let amount=u[2302];
 if(amount<=0.||p.y>8000.||u[54]!=0.||sunHeight()< -.185){return vec4f(0.,0.,0.,1.);}
 let t=cloudChord(p.y,(6371000.+p.y)*d.y,9000.).y;
 if(d.y<.015||t<=0.){return vec4f(0.,0.,0.,1.);}
 let q=p.xz+vec2f(u[55],u[56])+3.*windOffset()+t*d.xz;
 let a=.941*q.x-.339*q.y;var c=.941*q.y+.339*q.x;
 let bend=noise(vec2f(a/6100.+3.1,c/4300.),512u);let patches=.62*noise(vec2f(a/11000.,c/6500.+.7*bend),1024u)+.38*bend;
 c+=1500.*bend+260.*noise(vec2f(a/1900.,c/1700.),1536u);
 // What is smaller than a pixel is left out, or it crawls.
 let near=1.-smoothstep(30.,140.,t*terrainPixel());
 let comb=.5*noise(vec2f(a/5200.,c/1100.),2560u)+.3*noise(vec2f(a/3100.,c/270.),3584u)+.2*mix(.5,noise(vec2f(a/1500.,c/90.),3072u),near);
 // Fibres, or a thin veil over all of the sky.
 let ice=mix(smoothstep(.7-.4*amount,1.15-.4*amount,patches)*sq(smoothstep(.2,.95,comb))*2.4,.3+.25*comb+.2*patches,u[2303]);
 let mu=min(1.,dot(sun,d));
 let beam=select(sunlight+vec3f(1.,.284,.095)*(dusk*u[6]*.4*f32(u[2314]==0.)),sunAir(sun.y,9.)*airGain,u[1853]>0.&&u[2314]==0.);
 let light=beam*(.25*(.6*min(9.,dropLobe(mu,.75))+.9+iceHalo(d,mu)))+openFill*.45;
 // Seen far off it drowns in the air between.
 let cover=(1.-exp(-.85*amount*ice/max(.1,d.y)))*smoothstep(.015,.2,d.y)*approachShare();
 return vec4f(light*cover,1.-cover);
}
fn overIce(behind:vec3f,p:vec3f,d:vec3f)->vec3f{let ice=highIce(p,d);return ice.xyz+ice.w*behind;}
// The light of the clear air from the table of dist/skylight.js, which says how it is read:
// all orders of scattering, ozone, dust, the shadow of the Earth. It is for one height of
// the sun, so a row of it goes from the sun around to the other side.
fn airAt(d:vec3f)->vec3f{
 let at=u32(u[2312]);
 let low=sunHeight();let s=select(sun,vec3f(sin(u[2319])*cos(low),sin(low),cos(u[2319])*cos(low)),u[2314]>0.);
 let y=saturate(d.y);let c=dot(d.xz,s.xz)*inverseSqrt(dot(d.xz,d.xz)*dot(s.xz,s.xz)+1e-12);
 let q=31.*vec2f(sqrt(max(0.,.5-.5*c)),sqrt(y/(1.+sqrt(1.-y))));
 let i=min(vec2u(q),vec2u(30u));let f=q-vec2f(i);var mixed=vec3f(0.);
 for(var k=0u;k<4u;k++){
   let w=u32(u[at+12u+(i.y+(k>>1u))*32u+i.x+(k&1u)]);
   mixed+=vec3f(f32(w>>12u),f32((w>>6u)&63u),f32(w&63u))*(select(1.-f.x,f.x,(k&1u)>0u)*select(1.-f.y,f.y,k>1u));
 }
 let l=exp(rgb(at)+rgb(at+3u)*mixed);
 let h=u[at+9u]/(u[at+9u]+max(0.,1.-dot(d,s)));
 return l.x*vec3f(l.y,1.,l.z)*(1.+rgb(at+6u)*(h*sqrt(h)))*tableGain;
}
// The Moon as dist/heavens.js draws it for this eye, and what it covers.
fn moonSeen(way:vec3f)->vec4f{
 let at=u32(u[2311]);
 if(at==0u){return vec4f(0.);}
 let center=rgb(at);let delta=way-center;
 let size=u[at+3u];let soft=max(.00006,.53*terrainPixel());let r=length(delta);
 if(dot(way,center)<.9||r>size+soft){return vec4f(0.);}
 let side=normalize(vec3f(center.z,0.,-center.x));let top=cross(center,side);
 let q=clamp(48.*vec2f(dot(delta,side),dot(delta,top))/size+47.5,vec2f(0.),vec2f(94.99));
 let i=vec2u(q);let f=fract(q);var sum=0.;
 for(var k=0u;k<4u;k++){
   let n=(i.y+(k>>1u))*96u+i.x+(k&1u);let byte=f32((u32(u[at+5u+n/3u])>>(8u*(n%3u)))&255u);
   sum+=select(1.-f.x,f.x,(k&1u)>0u)*select(1.-f.y,f.y,k>1u)*4.*sq(sq(byte/255.));
 }
 let cover=1.-smoothstep(size-soft,size+soft,r);
 return vec4f(vec3f(1.,.96,.88)*(u[at+4u]*sum*cover),cover);
}
// Lamps light the air over a town, most where one looks through much of it.
fn townGlow(y:f32)->vec3f{return vec3f(1.,.77,.52)*(u[2309]*1.1/(.1+max(0.,y)));}
// 0.53 degree solar diameter. Filter a subpixel sun with the ray cone.
// Around it lies the light that a lens scatters, on a street also that of its haze.
// The Moon is drawn darker than its light says (moonSeen), and so is the glow around it.
fn sunDisc(d:vec3f,hazy:f32)->f32{
 let mu=min(1.,dot(sun,d));
 if(mu<=.9){return 0.;}
 let r=.00465;
 let f=clamp(.53*terrainPixel(),.00013,.09);
 let a=max(f,r);
 let b=min(f,r);
 let disc=(1.-smoothstep(a-b,a+b,length(d-sun)))*sq(r/a);
 return select(68.*disc,0.,u[2314]>0.)+select(1.,.12,u[2314]>0.)*mix(.0001*smoothstep(.9,.97,mu),.00056*smoothstep(.98,.992,mu),hazy)/(1.00013-mu);
}
fn clearSky(d:vec3f,indirect:bool,column:f32)->vec3f{
 if(byHeat()){return vec3f(warmSky(d.y));}
 if(byFlash()){return vec3f(.0025,.003,.005);}
 let mu=min(1.,dot(sun,d));
 let y=clamp(d.y,0.,1.);
 let zenith=1.-exp(-y*(4.9-2.1*u[49]));
 let air=mix(vec3f(.005,.012,.033),vec3f(.026,.133,.355),day)+vec3f(.014,.034,.083)*day*(1.+mu*mu);
 var col=mix(mist,air*streetUnit,zenith);
 let gold=dusk*pow(max(mu,0.),5.)*exp(-3.2*y);
 col+=vec3f(1.,.348,.086)*(gold*1.66*streetUnit);
 col+=sunlight*(.0042+.012*u[49])/pow(1.057-mu,1.5);
 col*=column;
 if(!indirect){col+=sunlight*sunDisc(d,1.);}
 return col;
}
// The flash itself, before the clouds.
fn boltLight(d:vec3f)->vec3f{
 if(u[2206]<=0.||d.y<0.){return vec3f(0.);}
 let top=u[2208];var aside=atan2(d.x,d.z)-u[2207];
 aside-=6.2831853*floor(aside/6.2831853+.5);
 let x=aside/top;let h=d.y/(max(.02,length(d.xz))*top);let key=u[2209];
 var shape=.05*exp(-3.*(x*x+sq(h-1.)));
 if(key>=0.){shape=boltShape(x,h,key,streetFootprint(1.)/top);}
 return vec3f(.8,.88,1.1)*(u[2206]*22.*shape);
}
fn sky(p:vec3f,d:vec3f,indirect:bool)->vec3f{
 if(u[54]<0.){return dropWater(p,d,1200.);}
 if(u[54]>0.){return meridian(d);}
 let col=overIce(clearSky(d,indirect,1.),p,d);
 return cloudLight(col,p,d,cloudReach,quick||pathDepth>0)*select(1.,u[51],indirect)+boltLight(d);
}
fn cloth(k:f32)->vec3f{
 switch(i32(k*379.)%14){
 case 0:{return vec3f(0.035,0.047,0.079);}
 case 1:{return vec3f(0.78,0.147,0.067);}
 case 2:{return vec3f(0.035,0.305,0.324);}
 case 3:{return vec3f(0.91,0.556,0.087);}
 case 4:{return vec3f(0.9,0.751,0.572);}
 case 5:{return vec3f(0.48,0.061,0.114);}
 case 6:{return vec3f(0.118,0.169,0.379);}
 case 7:{return vec3f(0.205,0.263,0.102);}
 case 8:{return vec3f(0.59,0.301,0.368);}
 case 9:{return vec3f(0.31,0.192,0.088);}
 case 10:{return vec3f(0.146,0.13,0.229);}
 case 11:{return vec3f(0.94,0.88,0.845);}
 case 12:{return vec3f(0.102,0.14,0.149);}
 default:{return vec3f(0.16,0.421,0.551);}
 }
}
fn enamel(k:f32)->vec3f{
 switch(i32(k*379.)%9){
 case 0:{return vec3f(0.031,0.046,0.084);}
 case 1:{return vec3f(0.574,0.031,0.019);}
 case 2:{return vec3f(0.68,0.67,0.62);}
 case 3:{return vec3f(0.007,0.097,0.086);}
 case 4:{return vec3f(0.15,0.156,0.168);}
 case 5:{return vec3f(0.052,0.17,0.39);}
 case 6:{return vec3f(0.38,0.081,0.031);}
 case 7:{return vec3f(0.249,0.31,0.341);}
 default:{return vec3f(0.051,0.037,0.062);}
 }
}
var<private> mirror:f32;
var<private> wetRay:vec3f;
var<private> wetGain:f32;
var<private> nextDiffuse:vec3f;
// The gloss of the substance that is being lit. A path keeps it over all of its
// shadow rays, so these are few words: the row, its colour and the spread of its
// slopes. 0: there is none, below 0: a mirror whose ray finds the sun and the
// lamps by itself.
var<private> glossOf:u32;
var<private> glossInk:vec3f;
var<private> glossWide:f32;
// What it mirrors of the sun and the lamps.
var<private> glints:vec3f;
// One over the chance that the path goes on in the gloss, 0 if it does not.
var<private> nextGloss:f32;
// The part of an even light from all around that leaves in the gloss, and what
// it leaves to the colour below.
struct Below{ink:vec3f,share:vec3f}
// What the flakes below the clear coat send back, taken from the colour below it.
var<private> flakes:vec3f;
fn underGloss(id:u32,ink:vec3f,lost:f32,n:vec3f,d:vec3f,scattered:bool)->Below{
 glossWide=lobeWidth(id,lost);
 if(glossWide<=0.){return Below(ink,vec3f(0.));}
 // Something that is only seen by a scattered ray needs no sharp image.
 if(scattered){glossWide=max(glossWide,.12);}
 glossOf=id;glossInk=ink;
 let lobe=lobeOf(id,ink,glossWide);
 let share=lobeShare(lobe,max(.001,-dot(normalize(n),d)));
 let rest=belowGloss(lobe,ink,share);
 flakes=rest*flakesOf(id);
 return Below(rest-flakes,share);
}
// l: the light that a source leaves on the surface.
fn catchLight(l:vec3f,wi:vec3f,wide:f32,n:vec3f,d:vec3f){
 if(glossWide>0.){glints+=bandProduct(lobeLight(lobeOf(glossOf,glossInk,glossWide),normalize(n),d,wi,wide),l);}
 if(flakes.y>0.){glints+=bandProduct(flakes*lobeLight(flakeLobe(.09),normalize(n),d,wi,wide),l);}
}
// Go on in the gloss. Choosing a facet by its visible area leaves the Fresnel
// term and the masking of the way out. A masked ray meets one more facet.
// n: the normal of the relief, a unit vector.
fn glossPath(light:vec3f,weight:vec3f,point:vec3f,normal:vec3f,n:vec3f,d:vec3f)->Event{
 let lobe=lobeOf(glossOf,glossInk,abs(glossWide));let width=sqrt(lobe.a2);
 let facet=facetOn(n,d,width,width,0.);
 let gain=lobeRest(lobe,facet.w,lobeFresnel(lobe,-dot(d,facet.xyz)));
 let face:vec3f=select(-normal,normal,dot(d,normal)<0.);
 var ray=reflect(d,facet.xyz);
 ray-=face*(2.*min(0.,dot(ray,face)));
 diffuseCone=max(diffuseCone,.5*width);shiny=true;
 return scatterPath(light,weight*gain*nextGloss,point+face*.003,ray,select(-2,-1,glossWide<0.));
}
// How much of a point is the glass in front of a room.
var<private> glazing:f32;
// Where the pane in it faces.
var<private> glassFace:vec3f;
// How much of a colour each metre of the water takes that was shaded last.
var<private> boundaryLoss:vec3f;
// A name for a surface. Rays share their light only under one name, so every
// face of a box has its own, and so have the pitches of a roof, the ends of a
// turned solid and the glass in a wall. A hull that turns keeps the names of its
// faces. A limb of somebody who moves swings as the older parts of a body do.
// The first two numbers are what the solid says, so that the rest of it need not
// be kept until its look is known.
fn nameOf(h:Hit)->vec2f{
 // One full half-precision exponent band for the 1024 stable strip tags.
 if(h.kind==9&&h.prop.z==129.){return vec2f(-9.,8192.+8.*h.prop.w);}
 // A skin that moves bends as well. It has the name of a swinging limb, or else of one
 // that stands still. Its own colour changes from place to place.
 if(h.kind==26){return vec2f(select(24.,14.,h.sz.w>0.),fract(h.prop.z*.3719));}
 var key=fract(h.prop.y*13.719);var glass=0.;
 if(h.kind==1||h.kind==6||h.kind==21||(h.kind==7&&h.prop.z!=93.&&h.prop.z!=95.)){
   key+=dot(h.n,vec3f(.3717,1.9313,2.7129));glass=.5;
 }else if(h.kind==22&&abs(turnedFrame(h.uv,i32(h.prop.w)&3).y)>.99999*h.sz.y){key+=.41;
 }else if(h.kind==25){key+=dot(intoSolid(h,h.n),vec3f(.3717,1.9313,2.7129));}
 return vec2f(select(f32(h.kind),14.,h.kind==24&&h.coat.x<0.)+glass,key);
}
fn surfaceName(name:vec2f)->f32{
 if(name.x<-8.){return name.y;}
 let kind=floor(name.x);
 // In a wide gloss every ray finds something else. The memory of a moving
 // frame has to know (surface() in optics/recall.py).
 return 64.*(select(kind,23.,nextGloss>0.&&glossWide>.002)+1.)+floor(fract(name.y+select(0.,.41,name.x>kind&&glazing>.5))*64.);
}
// The radiance of a surface under plain light, through the air in front of it.
// A joint, a letter or a lane mark is not light and must not cost samples.
fn plainLook(a:vec3f,e:vec3f,l:vec3f,n:vec3f,wet:f32,h:Hit,p:vec3f,d:vec3f)->vec3f{
 // The room behind a window is a formula too. What its glass reflects is not:
 // leave some light to measure that against in a dark one. Open country (wet
 // below 0) already holds the air before it.
 if(wet<0.){return a*l+e;}
 // From above, a vertical pane mirrors the street below. Across the
 // horizon the pane may show both the street and distant haze.
 let outside=mix(fieldStreet(),mist,smoothstep(-.3,.05,reflect(d,h.n).y));
 var own=a*l+e+.12*glazing*outside+glints;
 if(h.kind==4){
   let share=wetFresnel(-dot(d,n),u[43]);
   own=own*(1.-share)+mirrorImage(p+d*h.t,reflect(d,n),share);
 }else if(wet>0.){own+=mirrorImage(p+d*h.t,wetRay,wet);}
 if(u[54]<0.){return dropFog(own,p,d,h.t);}
 return throughAir(own);
}
// The look of a mirror is the look of what it shows. Where the world has also
// been drawn as the ground mirrors it (bit 8, optics/sight.py), the next step
// of the path adds that by the same formulas. Without it haze stands in, as it
// does for a mirror within a mirror.
var<private> reflecting:bool;
// The way light swings, as in optics/polar.h: the three colours are three filters, at 0, 60
// and 120 degrees.
var<private> shiny:bool;
fn threeFilters(share:f32,e:vec3f,d:vec3f)->vec3f{
 let side=normalize(cross(d,vec3f(0.,1.,0.)));let up=cross(side,d);
 let x=dot(e,side);let y=dot(e,up);let all=max(1e-6,x*x+y*y);
 let c=share*(x*x-y*y)/all;let s=share*2.*x*y/all;
 return vec3f(1.+c,1.-.5*c+.8660254*s,1.-.5*c-.8660254*s);
}
fn polarised(made:Event,d:vec3f,depth:i32,sky:bool)->Event{
 var e=made;let eye=vec3f(.3,.59,.11);
 let blue=saturate(2.2*(1.-e.light.x/max(1e-5,e.light.z)));
 e.light=vec3f(dot(e.light,eye));e.weight=vec3f(dot(e.weight,eye));
 if(depth==0&&sky){
   let beam=normalize(vec3f(sin(u[3])*cos(u[4]),sin(u[4]),cos(u[3])*cos(u[4])));
   let c=dot(d,beam);let through=threeFilters(.8*blue*(1.-c*c)/(1.+c*c),cross(d,beam),d);
   e.light*=through;firstLook=vec3f(dot(firstLook,eye))*through;
 }
 let turn=e.direction-d;
 if(depth==0&&!e.transfer&&dot(turn,turn)>.0001&&e.weight.x>0.&&(shiny||e.medium==-1)){
   let facet=normalize(turn);let mu=saturate(-dot(d,facet));let bent=sqrt(1.-(1.-mu*mu)/2.25);
   let ps=(mu-1.5*bent)/(mu+1.5*bent);let pp=(bent-1.5*mu)/(bent+1.5*mu);let s=ps*ps;let p=pp*pp;
   e.weight*=threeFilters((s-p)/(s+p),cross(d,facet),d);
 }
 return e;
}
fn mirrorImage(at:vec3f,ray:vec3f,share:f32)->vec3f{
 if(pathDepth>0||(u32(u[1019])&8u)==0u){return share*mist;}
 reflecting=true;
 return vec3f(0.);
}
fn addLook(look:vec3f,bounce:bool){
 let own=select(look,vec3f(dot(look,vec3f(.3,.59,.11))),u[2168]==10.);
 if(bounce){firstLook+=pathWeight*own;reflecting=false;}else{firstLook=passed+pathWeight*own;}
}
var<private> scatterNormal:vec3f;
// [cell offset, unindexed count, total candidates] in practical.js.
fn lightsAt(pos:vec3f)->vec3u{
 let n=u32(u[53]);let head=u32(u[1395]);
 if(head==0u||u[1401]!=u[53]){return vec3u(0u,n,n);}
 let dim=vec2i(i32(u[1398]),i32(u[1399]));
 let count=u32(u[1400]);
 let ij=vec2i(floor(pos.xz/50.)-vec2f(u[1396],u[1397]));
 if(any(ij<vec2i(0))||any(ij>=dim)){return vec3u(0u,count,count);}
 let k=head+u32(ij.x+ij.y*dim.x);
 let first=u32(u[k]);
 return vec3u(first,count,count+u32(u[k+1u])-first);
}
// Keep inline materials and overflow in sync with practical.js.
fn propOffset(i:u32)->u32{return select(1384u,64u,i<24u)+8u*i;}
fn lampAt(span:vec3u,i:u32)->u32{
 if(i>=span.y){return u32(u[span.x+i-span.y]);}
 return select(2296u,256u,i<8u)+8u*i;
}
// Match the previous vertex's direct-light range, taper and depth.
fn unsampledLamp(id:f32,origin:vec3f,depth:i32)->f32{
 if(depth<1){return 1.;}
 let lights=lightsAt(origin);
 for(var i=0u;i<lights.z;i++){
   let k=lampAt(lights,i);
   if(u[k+7u]!=id){continue;}
   let delta:vec3f=rgb(k)-origin;
   let l2:f32=dot(delta,delta);
   return select(smoothstep(324.,625.,l2),1.,l2<.0001);
 }
 return 1.;
}
// Where the satellites saw an open sky the air is clean as well. Slot
// 1852 is zero without a survey and returns to zero in a storm.
fn airLoad()->f32{return 1.-.6*smoothstep(.12,.42,-u[1852]);}
// The mean along a segment of what is even below the height 0 and thins out
// above it by a factor e in every 1/k metres.
fn airBetween(low:f32,high:f32,k:f32)->f32{
 if(high<=0.){return 1.;}
 let z=max(0.,low);let q=(high-z)*k;
 var mean=1.-q*(.5-q*.16666667);
 if(q>=.01){mean=(1.-exp(-q))/q;}
 mean*=exp(-z*k);
 return select(1.+(mean-1.)*high/max(high-low,1e-9),mean,low>=0.);
}
fn streetTransmittance(t:f32,y0:f32,y1:f32)->vec3f{
 if(u[54]<0.){
   let water:f32=exp(-t*(.026+.066*u[49])*(1.+.014*t));
   let red:f32=exp(-.022*t);
   return vec3f(red,.96+.04*red,1.)*water;
 }
 // The air of a real place, as far as one sees in it (dist/air.js).
 if(u[1853]>0.){
   let low=min(y0,y1);let high=max(y0,y1);
   var fog=0.;if(u[1855]>0.){fog=t*u[1855]*airBetween(low,high,u[1856]);}
   return exp(-(vec3f(.0048,.0119,.0297)*airBetween(low,high,1./8000.)+airDust*airBetween(low,high,u[1854]))*(.001*t)-fog);
 }
 // Match the analytic surface layer integral in street.h.
 if(scene[0].w>0.||u[63]>0.){return vec3f(exp(-t*airLoad()*(.000066+u[49]*.0011+u[48]*.0003)));}
 var density:f32=.0025+u[49]*.013+u[48]*.00145;
 let ceilingY:f32=max(y0,y1)-3.;
 if(ceilingY>0.&&u[54]==0.){
   let floorY:f32=min(y0,y1)-3.;
   let scaleY:f32=29.+86.*u[49]*u[49];
   let z:f32=max(0.,floorY);
   let q:f32=(ceilingY-z)/scaleY;
   var mean:f32=1.-q*(.5-q*.16666667);
   if(q>=.01){mean=(1.-exp(-q))/q;}
   mean*=exp(-z/scaleY);
   let portion:f32=ceilingY/(ceilingY-min(0.,floorY));
   var background:f32=.000066+.0011*u[49]*u[49]+.0003*u[48];
   // Above the city the remaining aerosol thins out with a scale height
   // of 1.4 km. Slot 1827 is the survey flag of the planet's pose.
   if(u[1827]>0.){
     let k:f32=(ceilingY-z)/1400.;
     background*=exp(-z/1400.)*select((1.-exp(-k))/max(k,.001),1.-.5*k,k<.01);
   }
   density=mix(density,background,portion*(1.-mean));
 }
 return vec3f(exp(-t*airLoad()*density));
}
// Sunlight behind the clear air, h km above the sea. l: sine of the altitude of
// the sun. White paper that lies under a high sun and a clear sky has the value
// 1.5 for a camera that is balanced for daylight. See optics/street.h.
fn sunAir(l:f32,h:f32)->vec3f{
 let rise=l+.01772*sqrt(h);let up=max(0.,rise);let m=1./(up+.025*exp(-11.*up));
 return vec3f(1.826,1.858,1.926)*smoothstep(-.016,.016,rise)*
   exp(-m*(vec3f(.0502,.1070,.2302)*exp(-h/8.)+vec3f(.0728,.0914,.1271)*exp(-h/1.4)+vec3f(.0372,.0229,.0009)));
}
// Ozone leaves the twilight blue after the direct beam has gone.
fn twilight(l:f32)->vec3f{
 return vec3f(.0016,.0030,.0075)+vec3f(.0031,.0075,.0125)*(smoothstep(-.25,-.02,l)*(1.-smoothstep(.02,.30,l)));
}
// The clear sky on level ground in the same measure.
fn planetSky(l:f32)->vec3f{
 let up=max(0.,l);
 return twilight(l)+vec3f(.1668,.2619,.4933)*up/(up+vec3f(.2544,.2964,.4333));
}
// The clear air on a ray, from the pavement to space. One integral over the gas
// that thins out in 8 km, the dust in 1.4 km and the ozone around 22 km. Four
// steps lead to the lowest point of the ray and four beyond it, short where the
// air is dense. Light that turns towards the eye once has come through the air
// above the step. The constants, and the light that turns more often, are a fit
// to a Monte Carlo of the same air around a round Earth (tests/reference/air.c).
// The place of the eye is meant from the centre of the Earth, in km. b: place
// times ray, q: square of the place less that of the ground, light: place times
// direction of the sun, turn: cosine of ray and sun, dust: 1 on a clear day.
var<private> airAdds:vec3f; // the light of the air itself
var<private> airLeft:vec3f; // how much of the light from the end of the ray remains
var<private> airGlow:vec3f; // how much of the glow of the land below turns into the ray
fn alongAir(b:f32,q:f32,turn:f32,light:f32,until:f32,dust:f32,origin:f32){
 airAdds=vec3f(0.);airGlow=vec3f(0.);airLeft=vec3f(1.);
 let disc=b*b-q;let eye=q/(earthR+sqrt(earthR*earthR+q));let start=max(eye,origin);let top=clamp(start+24.,40.,80.);
 if(select(eye>top,disc+top*(2.*earthR+top)<=0.,b<0.)){return;}
 // The steps end at set heights over the lowest point, so rays on both sides of
 // the horizon are alike.
 let ground=b<0.&&disc>0.;let roof=min(start,top);let side=max(0.,b);
 let foot=select(select(eye,-disc/(earthR+sqrt(max(0.,earthR*earthR-disc))),b<0.),0.,ground);
 var near=select(0.,(eye-roof)*(2.*earthR+eye+roof)/(-b+sqrt(max(0.,disc+roof*(2.*earthR+roof)))),b<0.&&eye>roof);
 let ray=.1875*(1.+turn*turn);let bend=1.49-1.4*turn;let ahead=.1186/(bend*sqrt(bend));
 let gas=vec3f(.04301,.09689,.2186);let grain=vec3f(.06784,.08216,.09728)*dust;
 let last=select(8,4,ground);
 for(var i=select(4,0,b<0.);i<last&&near<until;i++){
   let u=.25*f32(select(i-3,3-i,i<4));var next=0.;
   if(i<4){let z=foot+(roof-foot)*u*u;next=(eye-z)*(2.*earthR+eye+z)/(-b+sqrt(max(0.,disc+z*(2.*earthR+z))));}
   else{let z=(top-foot)*u*u*u*u;let w=z*(2.*earthR+2.*foot+z);next=max(0.,-b)+w/(side+sqrt(side*side+w));}
   next=min(next,until);
   if(next<=near){continue;}
   let step=next-near;let s=.5*(next+near);let w=q+s*(2.*b+s);let z=max(0.,w/(earthR+sqrt(max(0.,earthR*earthR+w))));let l=(light+s*turn)/(earthR+z);
   near=next;
   // How much air the sun shines through. Below the horizontal its light has been
   // lower than the step, in denser air.
   let thin=exp(-z/8.);let low=exp(-z/1.4);let x=abs(l);
   var m=1./(x+.02974*exp(-9.572*x));var n=1./(x+.01269*exp(-70.71*x));
   if(l<0.){m=67.25*exp(min(30.,398.2*x*x))-m;n=157.6*exp(min(30.,2275.4*x*x))-n;}
   let over=(1.-smoothstep(7.,37.,z))/sqrt(x*x+.0069*max(.1,1.-z/22.));
   let rise=l+.01772*sqrt(z);let dusk=select(rise+.01325,.01325*exp(min(0.,rise)/.01325),rise<0.);
   let g=gas*(thin*step/8.);let grains=grain*(low*step/1.4);let both=g+grains;
   let all=both+vec3f(.0605,.03622,0.)*(max(0.,1.-abs(z-22.)/15.)*step/15.);let gone=exp(-all);
   let hold=airLeft*select((1.-gone)/max(vec3f(1e-9),all),1.-.5*all,all<vec3f(.001));
   let sunny=vec3f(2.339,2.509,3.047)*exp(-(vec3f(.04165,.03471,.02946)*over+gas*(thin*m)+grain*(low*n)))*smoothstep(-.1584,.1584,rise);
   let more=vec3f(.05605,.07186,.09761)*(dusk*sqrt(thin)/(dusk+.122));
   airAdds+=hold*(sunny*(g*ray+grains*ahead)+both*more);
   airGlow+=hold*(g*.5547+grains*(.5547-.3956*(b+s)/(earthR+z)))*(1.-.3075*(1.-thin));
   airLeft*=gone;
 }
}
// What lies at the end of the ray sends its light on detours as well: its own on
// a short way, that of the land all around on a long one. Returns what remains.
fn overLand(glow:vec3f)->vec3f{
 airAdds+=airGlow*glow*(1.-airLeft);
 return airLeft*(1.+airGlow);
}
// The transmittance of a segment, and what the air adds on it: airColour for
// every part of the light that it takes. Along the ground that is the colour of
// the horizon. Who looks down from a height y0 sees the ground through a thin
// blue layer. Light of the ground that comes on a detour is that of the ground
// all around. A mist looks alike from everywhere. c: cosine of ray and sun.
var<private> airColour:vec3f;
// Above the roofs of a place its own sky and mist turn into the measured ones.
fn aloft(eye:f32)->f32{return smoothstep(.3,2.5,eye);}
// The colour of the wide country around a real place (dist/surroundings.js).
fn country()->vec3f{return rgb(1153u);}
// Dust of the place for one of a clear day.
fn dusty()->f32{return airDust.y/.0671;}
// How much of a segment shows that measured air. The rest looks like a mist.
var<private> fogLeft:f32; // what a fog on the ground lets through there
fn airShare(t:f32,y0:f32,y1:f32)->f32{
 fogLeft=1.;
 if(!(y0>100.&&u[1853]>0.&&u[54]>=0.)){return 0.;}
 if(u[1855]>0.){fogLeft=exp(-t*u[1855]*airBetween(min(y0,y1),max(y0,y1),u[1856]));}
 return smoothstep(100.,400.,y0)*mix(smoothstep(0.,.06,abs(y1-y0)/max(t,1e-3)),1.,aloft(.001*y0))*(1.-smoothstep(2.7,11.,dusty()))*fogLeft;
}
fn streetAir(t:f32,y0:f32,y1:f32,c:f32)->vec3f{
 var left=streetTransmittance(t,y0,y1);
 if(byHeat()){airColour=vec3f(.9);return vec3f(exp(-u[2196]*t));}
 if(byFlash()){airColour=vec3f(0.);return vec3f(1.);}
 let share=airShare(t,y0,y1);
 airColour=mist;
 if(share>0.){
   let h=.001*y0;let r=earthR+h;
   alongAir(r*(y1-y0)/max(t,1e-3),h*(2.*earthR+h),c,r*sun.y,.001*t,dusty(),u[1819]);
   left=mix(left,airLeft*(1.+airGlow)*fogLeft,share);
   let adds=airGlow*(1.-airLeft)*groundLight*country()+airAdds*airGain;
   airColour=mix(mist,adds/max(vec3f(1e-6),1.-left),share);
 }
 return left;
}
// All contributions at a surface travel through the same air. Evaluate
// its transmittance and in-scattered light once for this segment.
var<private> pathAir:vec3f;
fn throughAir(light:vec3f)->vec3f{
 return mix(airColour,light,pathAir);
}
// What the air before a mountain lets through. It adds airColour to the rest.
// Mountains of a real place stand in the same air as its streets.
fn mountainAir(t:f32,extinction:f32)->vec3f{
 if(u[1853]>0.){return pathAir;}
 airColour=mist;
 return vec3f(exp(-t*extinction));
}
// The table of substances (optics/substance.py) lies behind the prints.
fn aspect(row:u32,slot:i32)->f32{return bitcast<f32>(glyph[1061376u+64u*row+u32(slot)]);}
fn printInk(index:u32)->vec3f{
 let rgba:u32=glyph[index];
 let v:vec3f=vec3f(f32(rgba&255u),f32((rgba>>8u)&255u),f32((rgba>>16u)&255u))*(1./255.);
 return v*v*(.56+1.4*v*v);
}
fn printColor(uv:vec2f,slot:u32)->vec3f{
 let p:vec2f=clamp(uv,vec2f(0.),vec2f(.999999))*vec2f(319.,179.);
 let key:u32=24576u+slot*57600u+u32(p.y)*320u+u32(p.x);
 return mix(mix(printInk(key),printInk(key+1u),fract(p.x)),mix(printInk(key+320u),printInk(key+321u),fract(p.x)),fract(p.y));
}
const grainCells=vec4u(0u,1u,83839u,83840u);
fn reliefNoise(p:vec2f,footprint:f32)->vec3f{
 if(footprint>=1.5){return vec3f(.5,0.,0.);}
 let weight=1.-smoothstep(.26,1.5,footprint);
 let cell=vec2u(vec2i(floor(p)));
 let f=fract(p);
 let s=f*f*(3.-2.*f);
 // Interpolate both rows together. The same four corners give
 // the two derivatives of height, even at negative coordinates.
 let w=units(cell.y*83839u+u32(u[0])+cell.x+grainCells);
 let row=mix(w.xz,w.yw,s.x);
 let delta=w.yw-w.xz;
 return vec3f(mix(.5,mix(row.x,row.y,s.y),weight),6.*f*(1.-f)*vec2f(mix(delta.x,delta.y,s.y),row.y-row.x)*weight);
}
// One tapered blade per seeded cell, parameterised from root to tip.
// Two rotated lattices make the profile respond to grazing sunlight.
// Remove each band when its width becomes smaller than a pixel.
fn grassStroke(x:f32,z:f32,pixel:f32)->vec3f{
 if(pixel>.48){return vec3f(0.,0.,0.);}
 let key:u32=u32(i32(floor(z)))*106013u+u32(i32(floor(x)))*70423u+u32(u[0]);
 let blade:f32=unit(key);
 let a:f32=fract(blade*113.68)-.497;
 let b:f32=fract(blade*71.44)-.501;
 let invLen:f32=1./sqrt(a*a+b*b+1e-6);
 let c:f32=a*invLen;
 let d:f32=b*invLen;
 let X:f32=fract(x)-.5;
 let Z:f32=fract(z)-.5;
 let t:f32=.5+X*d+Z*c;
 let lean:f32=.54*(blade-.5);
 let stem:f32=X*c-Z*d+lean*(t*t-.36)+.29*(fract(blade*42.33)-.5);
 let width:f32=(.145-.107*t)*(.8+.4*fract(blade*61.7));
 let edge:f32=.014+.39*pixel;
 let cover:f32=(1.-smoothstep(width-edge,width+edge,abs(stem)))*smoothstep(0.,.19,t)*(1.-smoothstep(.79,1.,t));
 let weight:f32=cover*(1.-smoothstep(.18,.25,X*X+Z*Z))*(1.-smoothstep(.11,.48,pixel));
 let curl:f32=stem/(width+edge);
 let bend:f32=.24-.36*t-2.*lean*curl*t;
 return vec3f(weight*(.86*t+.43*blade-.39),weight*(d*bend-c*curl),weight*(c*bend+d*curl));
}
// Ridge and fracture share one signed level set. The middle of the
// fissure occludes light while the flanks carry two opposing normals.
fn seamRelief(detail:vec3f,pixel:f32)->vec3f{
 let w:f32=.047+.27*pixel;
 let s:f32=(detail.x-.47)/w;
 let f:f32=(1.-smoothstep(.11,.81,pixel))/(1.+s*s);
 let edge:f32=2.43*f*s/(1.+s*s);
 return vec3f(-.57*f,detail.y*edge,detail.z*edge);
}
// The eight corners define both colour and its spatial gradient.
// Keep the full volume so fine grains cannot stretch into streaks
// where the surface turns parallel to a projection axis.
fn stoneNoise(r:vec3f,seed:u32)->vec4f{
 let f=fract(r);let cell=vec3u(vec3i(floor(r)));
 let id=cell.x+83839u*cell.y+1073479u*cell.z+seed+vec4u(0u,1u,83839u,83840u);
 let a=units(id);let b=units(id+1073479u);
 let m=f*f*(3.-2.*f);
 let z=mix(a,b,m.z);let x=mix(z.xz,z.yw,m.x);
 let dz=mix(b.xz-a.xz,b.yw-a.yw,m.x);
 let g=6.*f*(1.-f)*vec3f(mix(z.y-z.x,z.w-z.z,m.y),x.y-x.x,mix(dz.x,dz.y,m.y));
 return vec4f(mix(x.x,x.y,m.y),g);
}
// A stack of tilted, folded beds in geographical metres. At each scale
// use the gradient of sqrt((noise - .49)^2 + width^2). The height scale
// is lift / rate, so the frequency cancels in the slope. The last channel
// measures how far the folds close over a crevice.
fn alpineBeds(world:vec3f,spread:f32,seed:u32)->vec4f{
 let rowX=vec3f(.79,-.19,-.59);
 let rowY=vec3f(.105,.706,.12);
 let rowZ=vec3f(.55,-.28,.81);
 let q=vec3f(dot(world,rowX),dot(world,rowY),dot(world,rowZ));
 var slope=vec3f(0.);var recess=0.;
 var rate=.0065;var lift=.49;
 for(var i=0;i<6;i++){
   let foot=rate*spread;
   if(foot>=1.34){break;}
   let odd=(i&1)==1;
   let r=rate*select(q,vec3f(.87*q.x-.5*q.y,.5*q.x+.87*q.y,q.z),odd);
   let mineral=stoneNoise(r,seed);let g=mineral.yzw;
   let h=select(g,vec3f(.87*g.x+.5*g.y,.87*g.y-.5*g.x,g.z),odd);
   let fold=mineral.x-.49;
   let width=.023+.105*foot;
   let weight=lift*(1.-smoothstep(.17,1.34,foot));
   slope+=weight*fold*inverseSqrt(fold*fold+width*width)*(rowX*h.x+rowY*h.y+rowZ*h.z);
   recess+=weight*max(0.,1.-abs(fold)*12.);
   rate*=2.21;lift*=.96;
 }
 return vec4f(slope,recess);
}
fn rockNormal(n:vec3f,bump:vec3f)->vec3f{
 let g:vec3f=vec3f(bump.y,.47*bump.y-.74*bump.z,bump.z);
 return normalize(n*(1.+dot(g,n))-g);
}
// Directions between the world and the frame of a box or a turned solid.
fn leanOf(h:Hit)->vec2f{return select(h.tilt,vec2f(0.,1.),h.kind==1||h.kind==3);}
fn intoSolid(h:Hit,v:vec3f)->vec3f{
 let x=turn(v,h.sz.w,h.prop.x);let s=leanOf(h);
 return leanIn(x,s);
}
fn outOfSolid(h:Hit,x:vec3f)->vec3f{
 let s=leanOf(h);
 return turn(leanOut(x,s),h.sz.w,-h.prop.x);
}
// Lean a normal against the slope g. Its mean over a relief stays what it was.
// A flank that turns away from the sun loses what the other one gains, but
// never more than all of it.
fn reliefOn(n:vec3f,slope:vec3f,beam:vec3f)->vec3f{
 let g=slope-n*dot(slope,n);
 let facing=dot(n,beam);let lean=abs(dot(g,beam));
 return n-g*select(1.,facing/lean,facing>0.&&lean>facing);
}
fn cellSeed(i:f32,j:f32)->f32{
 return unit(u32(i32(i))*70423u+u32(i32(j))*106013u+u32(u[0]));
}
// The light of one lamp on a surface if nothing is in the way. w: squared
// distance, 0 if the lamp does not count.
fn lampOn(j:u32,pos:vec3f,n:vec3f,ignore:f32,leaf:bool,leafDepth:f32)->vec4f{
 let ray=rgb(j)-pos;let l2=dot(ray,ray);
 if(l2>=625.||l2<.0001||u[j+7u]==ignore){return vec4f(0.);}
 var nl=dot(n,ray)/sqrt(l2);
 if(nl<=0.){if(!leaf){return vec4f(0.);}nl*=-exp(-.45*leafDepth/max(.35,-nl));}
 let r2=sq(u[j+3u]);
 return vec4f(rgb(j+4u)*(nl*8.*r2/(l2+r2)*(1.-smoothstep(324.,625.,l2))),l2);
}
// All head lamps and stop lamps of vehicles on a surface (optics/beams.wgsl).
const beamWide=.0144;
fn beamGlow(pos:vec3f,n:vec3f,d:vec3f,leaf:bool,leafDepth:f32)->vec3f{
 var sum=vec3f(0.);
 let first=u32(u[1951])+1u;let count=u32(u[first-1u]);let shift=select(tm-u[38],0.,quick);
 for(var i=0u;i<count;i++){
   let j=first+12u*i;
   let one=beamColour(u[j+11u])*(beamFlux(j,-1.,pos,n,leaf,leafDepth,shift)+beamFlux(j,1.,pos,n,leaf,leafDepth,shift));
   if(one.x>0.){
     let ray=beamRay(j,0.,pos,shift);let l2=dot(ray,ray);
     sum+=one;catchLight(one,ray/sqrt(l2),.25*beamWide/l2,n,d);
   }
 }
 return sum;
}
fn lampGlow(pos:vec3f,n:vec3f,d:vec3f,ignore:f32,leaf:bool,leafDepth:f32)->vec3f{
 var sum=vec3f(0.);
 if(u[1951]>0.){sum=beamGlow(pos,n,d,leaf,leafDepth);}
 if(u[53]<=0.){return sum;}
 let span=lightsAt(pos);
 for(var i=0u;i<span.z;i++){
   let j=lampAt(span,i);
   let one=lampOn(j,pos,n,ignore,leaf,leafDepth);
   sum+=one.rgb;
   if(one.w>0.){catchLight(one.rgb,(rgb(j)-pos)/sqrt(one.w),.25*sq(u[j+3u])/one.w,n,d);}
 }
 return sum;
}
// A moving view already knows that sum for every pixel. Its paths only find
// out how much of it is hidden, and one lamp each, drawn by its share of the
// light, answers that without bias.
fn lampDraw(pos:vec3f,n:vec3f,ignore:f32,leaf:bool,leafDepth:f32,span:vec3u,key:u32)->vec3f{
 var sum=0.;var kept=1.;var drawn=0u;
 for(var i=0u;i<span.z;i++){
   let j=lampAt(span,i);
   let w=most(lampOn(j,pos,n,ignore,leaf,leafDepth).rgb);
   sum+=w;
   if(w>0.&&unit(key^(0x1f98c713u+j*0x9e3779b1u))*sum<w){kept=w;drawn=j;}
 }
 return vec3f(f32(drawn),sum/kept,sum);
}
// The share of the open sky that comes to a point (a), and what the lamps of its
// room send to and fro between the walls. sunlit: whether a line towards the sun
// leaves the room through its front. See optics/street.h.
var<private> sunlit:bool;
fn openShare(p:vec3f,sun:vec3f)->vec4f{
 var k=u32(u[1384]);
 sunlit=true;
 if(k>0u){let end=k+16u*u32(u[1385]);for(;k<end;k+=16u){
   let x=p.x-u[k];let z=p.z-u[k+1u];let c=u[k+2u];let s=u[k+3u];
   let across=x*c-z*s;let inward=x*s+z*c;
   if(inward>-.09&&inward<u[k+6u]&&across>u[k+4u]&&across<u[k+5u]&&p.y<u[k+7u]&&p.y>u[k+11u]){
     let inside=min(1.,(inward+.09)/.26);
     if(inward>0.&&u[k+8u]>0.){
       let reach=inward/max(.0001,-sun.x*s-sun.z*c);
       sunlit=p.y+reach*sun.y<u[k+9u]&&abs(across+reach*(sun.x*c-sun.z*s))<u[k+8u];
     }
     return vec4f(inside*rgb(k+12u),1.+inside*(u[k+10u]-1.));
   }
 }}
 return vec4f(0.,0.,0.,1.);
}
// What the sun and the lamps bring to a point, each with its own share of what a gloss
// shows of them. A driver copies the walk through the city into every place that asks for
// a shadow, so both ask in the same one. The sun comes first where cosine is above 0:
// start is where its ray begins, and own the triangle that it does not see.
struct Lighting{sun:vec3f,lit:f32,lamps:vec3f,gleam:vec3f,open:f32}
// What a place asks for besides its lamps: the sun or a flash (way, span, and how much of it a
// face takes), and whether snow finds the open sky above it.
struct Asks{start:vec3f,cosine:f32,way:vec3f,span:f32,tint:vec3f,shine:f32,roof:vec3f,own:u32,land:bool,up:bool}
fn practicalLight(pos:vec3f,n:vec3f,d:vec3f,except:f32,lamina:bool,leafDepth:f32,budget:i32,receiver:u32,asks:Asks)->Lighting{
 var l=vec3f(0.);var light=Lighting(vec3f(0.),0.,vec3f(0.),vec3f(0.),0.);let before=glints;glints=vec3f(0.);
 let mounted=!quick&&u[1]==13.&&budget>=3;
 let solar=mounted&&sunOrMoon()&&directBeam.y>0.;
 var lights=vec3u(0);
 if(u[53]>0.){lights=lightsAt(pos);}
 var choice=vec3f(-1.,1.,0.);
 // One ray at most for the lamps of all vehicles, and none by day.
 var car=vec3f(0.);let shift=select(tm-u[38],0.,quick);
 if(u[1951]>0.){car=pickBeam(pos,n,lamina,leafDepth,shift,state);}
 if(quick&&u[1]!=13.&&u[1033]>.5&&lights.z>=2u){
   choice=lampDraw(pos,n,except,lamina,leafDepth,lights,state);
   // The same ray serves both kinds.
   if(car.y>0.){
     let all=choice.z+car.y;
     if(unit(state^0x2545f491u)*all<car.y){car.y=all;choice=vec3f(0.,1.,0.);}
     else{choice.y*=all/choice.z;car.y=0.;}
   }
 }else if(quick&&u[1]!=13.&&day>.55&&lights.z>=2u&&lights.z<=8u){
   choice=lampChoice(pos,n,except,lamina,lights,lights.z,state,vec3f(1),vec3f(1));
 }
 let count=select(select(0,1,choice.x>0.),i32(lights.z),choice.x<0.);
 // The walk through the city is copied to each place that asks for it, so all of them ask at
 // one: -3 is what lies under the open sky (snow), -2 the sun, -1 the sun in water that
 // stands on a pane, then the lamps, and last the lamps of a vehicle.
 for(var i=select(select(select(0,-1,solar),-2,asks.cosine>0.),-3,asks.up);i<count+select(0,1,car.y>0.);i++){
     if((i== -2&&asks.cosine<=0.)||(i== -1&&!solar)){continue;}
     let up=i== -3;let sunny=i== -2;let head=i==count;
     var j=0u;
     var ray=directBeam.xyz;var r=0.;var l2=0.;
     if(head){ray=beamRay(u32(car.x),car.z,pos,shift);r=.3;l2=dot(ray,ray);}
     else if(i>=0){
       if(choice.x<0.){j=lampAt(lights,u32(i));}else{j=u32(choice.x);}
       if(except==u[j+7u]){continue;}
       ray=rgb(j)-pos;r=u[j+3u];l2=dot(ray,ray);
       if(l2>625.||l2<.0001){continue;}
     }
     if(mounted&&i>=-1&&!head){
       let reach=54000.;
       let beam=wetResponse(pos,n,ray,budget,reach,receiver,j,WetReceiver());
       if(most(beam)>0.){
         if(j>0u){l+=rgb(j+4u)*beam*(1.-smoothstep(324.,625.,l2));}
         else{l+=sunlight*beam*(cloudShadow(pos)/directBeam.w);}
       }
     }
     if(i== -1){continue;}
     beginVisibility();
     var origin=asks.start;var wi=asks.way;var reach=asks.span;var clear=asks.span;var link=0.;var nl=asks.cosine;var unseen=asks.own;
     if(up){let loose=select(.5,.1,quick);reach=60.;wi=normalize(vec3f(loose*(random()-.5),1.,loose*(random()-.5)));origin=asks.roof;}
     else if(sunny){link=f32(paneSun(pos,wi,budget,reach,asks.own));if(link<0.){continue;}}
     else{
       let dist=sqrt(l2);wi=ray/dist;
       if(!head){
         let connection=paneLamp(pos,ray,j,budget);link=connection.w;
         if(link<0.){continue;}
         if(link>0.){wi=connection.xyz;}
       }
       nl=dot(n,wi);if(lamina&&nl<0.){nl*=-exp(-.45*leafDepth/max(.35,-nl));}if(nl<=0.){continue;}
       origin=pos+select(n*.014,wi*.002,lamina);clear=dist-r;reach=clear-.001;unseen=receiver;
     }
     if(link>0.&&!slabVisible()){continue;}
     still=up;
     let open=link!=0.||openSegment(origin,wi,reach,j,unseen);
     still=false;
     if(up){light.open=select(0.,1.,open);continue;}
     if(!open){continue;}
     if(sunny&&asks.shine>0.){light.sun=vec3f(1.,.93,.82)*asks.shine;continue;}
     if(sunny){light.lit=asks.cosine*most(sunFilter);if(asks.land){sunFilter=vec3f(most(sunFilter));}}
     sunFilter*=plantFilter(pos,wi,clear,budget);
     var beam:vec3f;var wide=.0000054;
     if(sunny){beam=sunlight*asks.tint*sunFilter*(asks.cosine/directBeam.w)*cloudShadow(pos);light.sun=beam;}
     else if(head){beam=beamColour(u[u32(car.x)+11u])*sunFilter*car.y;l+=beam;wide=.25*beamWide/l2;}
     else{
       beam=rgb(j+4u)*sunFilter*nl*8.*r*r/(select(l2,link,link>0.)+r*r)*(1.-smoothstep(324.,625.,l2))*choice.y;
       l+=beam;wide=.25*r*r/l2;
     }
     catchLight(beam,wi,wide,n,d);
     if(sunny){light.gleam=glints;glints=vec3f(0.);}
 }
 light.lamps=l;let caught=glints;glints=before+light.gleam;light.gleam=caught;
 return light;
}
// Light from other surfaces, as a mean over those of one kind that face one way:
// the ground, what is built, what grows, and what moves (dist/fill-light.js).
// a: how sure that is.
fn fillKind(t:i32)->f32{
 if(t==9){return 2.;}
 if(t>=10&&t<=15){return 3.;}
 return select(1.,0.,t==0||t==3||t==5||t==16);
}
fn fillSide(k:u32)->vec4f{return vec4f(u[k],u[k+1u],u[k+2u],u[k+3u]);}
fn fillFrom(n:vec3f,kind:u32)->vec4f{
 let k=564u+24u*kind+select(vec3u(4u,12u,20u),vec3u(0u,8u,16u),n>vec3f(0.));let w=n*n;
 return w.x*fillSide(k.x)+w.y*fillSide(k.y)+w.z*fillSide(k.z);
}
fn towardsEye(n:vec3f,face:vec3f,d:vec3f)->vec3f{
 return select(-n,n,dot(n,face)*dot(d,face)<0.);
}
// The row of the substance that a solid names, below 0 if it has a look of its
// own. A street and a mapped wall keep it in another word than all others.
fn madeOf(kind:i32,prop:vec4f,tilt:vec2f)->i32{
 if(kind==1){return select(-1,i32(tilt.y)%128,prop.w==5.);}
 if(kind==3){return i32(tilt.x)-200;}
 return select(-1,i32(prop.z)-200,kind==2||kind==7||kind==9||(kind>20&&kind<27));
}
// The sky of a ray that meets nothing. Written out once for all who ask (districtSurface).
var<private> skyMet:vec3f;
// Where dist/weather.js keeps what lies on the ground.
const weatherAt=2200u;
// Each corner of a moving skin keeps its address on the unbent
// surface. The two reciprocal edges map material slopes and the pixel
// footprint back through the deformation. A loose quill has no chart.
fn skinPattern(h:Hit,d:vec3f,px:f32)->Place{
 var plain:Place;plain.fu=1000.;plain.fv=1000.;
 let base=1u+2u*u32(actors[0].x);let first=u32(actors[0].y)/4u;
 if(h.triangle<0x80000000u||base>=first){return plain;}
 let k=h.triangle&0x7fffffffu;let chart=actors[base+(k-first)/4u];
 if(chart.w==0.){return plain;}
 let a=actors[k].xyz;let ab=actors[k+1u].xyz-a;
 let ac=vec3f(actors[k+2u].x,actors[k+3u].xy)-a;
 let n=cross(ab,ac);let dual=n/max(1e-20,dot(n,n));
 let x=cross(ac,dual);let y=cross(dual,ab);
 let v=floor(chart.xyz/4096.);
 let U=(chart.xyz-4096.*v-2048.)*abs(chart.w);let V=(v-2048.)*abs(chart.w);
 let gu=x*(U.y-U.x)+y*(U.z-U.x);let gv=x*(V.y-V.x)+y*(V.z-V.x);
 let g=vec2f(dot(gu,gu),dot(gv,gv));
 if(any(g>vec2f(9.))){return plain;}
 let along=vec2f(dot(gu,d),dot(gv,d))/max(.08,abs(dot(h.n,d)));
 let span=px*sqrt(g+along*along);
 let p=max(vec3f(0.),vec3f(1.-h.uv.x-h.uv.y,h.uv.xy));
 let w=p/(p.x+p.y+p.z);
 return Place(dot(w,U),dot(w,V),span.x,span.y,1.,1.,chart.w,0.,0.,-26,gu.x,gu.y,gu.z,gv.x,gv.y,gv.z);
}
// Start analytic panes
// The periodic column repeats every 4096 world cells. Address both ends
// of both rows in one vector. Lanes match noise(p,4096u), including x<0.
fn fieldValue(x:f32,y:f32)->f32{
 return noise(vec2f(x,y),4096u);
}
fn fieldRelief(x:f32,y:f32,px:f32)->vec3f{return reliefNoise(vec2f(x,y),px);}
fn fieldFootprint(x:f32,y:f32,cosine:f32,px:f32)->vec3f{return vec3f(planeFootprint(vec2f(x,y),cosine,px),0.);}
fn fieldBlur(px:f32)->f32{return select(px,1.41421356*px,quick);}
fn fieldSky(d:vec3f)->vec3f{return clearSky(d,true,1.)*u[51];}
fn fieldStreet()->vec3f{return ambient*.15+sunlight*(.13*max(0.,sun.y));}
const hullAt=1077760u;
// The coast of the world map follows the hulls.
const coastAt=1088000u;
// a*x+b*y+c*z<=k holds inside, for x of either sign.
struct Cut{a:f32,b:f32,c:f32,k:f32}
fn hullCuts(row:i32)->i32{return i32(glyph[hullAt+32u*u32(row)]&15u);}
// 0 where another piece goes on.
fn hullFoot(row:i32)->f32{return f32(1u-((glyph[hullAt+32u*u32(row)]>>4u)&1u));}
fn hullTop(row:i32)->f32{return f32(1u-((glyph[hullAt+32u*u32(row)]>>5u)&1u));}
fn hullEdge(row:i32)->f32{return f32(glyph[hullAt+32u*u32(row)]>>8u)*.001;}
// How far the middle of a panel stands out: pressed steel is never flat. The
// normal at its rim leans by this much.
fn hullCrown(row:i32)->f32{return f32(glyph[hullAt+32u*u32(row)+1u]&255u)*.01;}
// The shut lines of a car, in metres from the middle of its body. 0 to 2: where the
// doors begin and end, 3: the wheel behind, 4: the foot of the doors, 5: the height of
// that wheel, 6: the radius of its arch. The first is 0 where there are none.
fn hullSeam(row:i32,i:i32)->f32{
 let at=hullAt+32u*u32(row);
 if(i<4){let w=glyph[at+30u+u32(i>>1u)];return f32(i32(w<<(16u-16u*u32(i&1)))>>16u)*.01*f32((glyph[at]&15u)<15u);}
 return f32(i32(glyph[at+1u]<<(48u-8u*u32(i)))>>24u)*.01;
}
fn hullCut(row:i32,i:i32)->Cut{
 let at=hullAt+32u*u32(row)+2u*u32(i);
 let p=unpack2x16snorm(glyph[at+2u]);let q=unpack2x16snorm(glyph[at+3u]);
 return Cut(p.x,p.y,q.x,q.y);
}
// A civil day runs from 03:00 to the next 03:00. Shift workers, apartments
// and storefronts may remain lit across midnight. Their stable address picks
// the routine and tint, the date adds a small variation to arrival and sleep.
// use: 0 a sitting room, 1 a study, 2 a bedroom, 3 a kitchen, below 0 any.
fn lampSchedule(hour:f32,weekend:f32,tenant:f32,routine:f32,room:f32,shop:bool,use1:f32)->f32{
 if(shop){
   // Some businesses trade all night. Others are cafes or late restaurants.
   if(tenant<.071){return .86;}
   let late:f32=select(0.,1.,tenant>.74);
   let opens:f32=5.5+4.6*tenant+5.8*late+weekend+.72*routine;
   let closes:f32=17.3+5.4*tenant+2.1*late-.68*weekend+.55*routine;
   let trade:f32=smoothstep(opens-.16,opens,hour)*(1.-smoothstep(closes,closes+.22,hour));
   return .063+.937*trade;
 }
 if(tenant<.043){return .25;}
 let wake:f32=5.2+2.71*tenant+1.18*weekend+.54*routine;
 let home:f32=15.7+3.8*tenant+1.34*routine-1.45*weekend;
 let bed:f32=20.3+4.42*tenant+.89*routine+.33*weekend;
 let morning:f32=smoothstep(wake,wake+.11,hour)*(1.-smoothstep(wake+1.18,wake+1.37,hour));
 // A bedroom has light for the last hour of a day, a kitchen while they cook and eat.
 var from1:f32=home;
 var till:f32=bed;
 if(use1==2.){from1=max(home,bed-.7-1.1*routine);till=bed+.45;}
 if(use1==3.){till=min(bed,home+2.1+2.6*room);}
 let evening:f32=smoothstep(from1,from1+.15,hour)*(1.-smoothstep(till,till+.13,hour));
 let indoors:f32=select(0.,.61,routine<.17+.32*weekend);
 let midday:f32=indoors*smoothstep(wake+.81,wake+1.02,hour)*(1.-smoothstep(home+.25,home+.46,hour));
 let presence:f32=max(midday,max(morning,evening));
 // A few unoccupied homes and secondary rooms stay dim even at peak hours.
 return .012+presence*select(.14,.65+.34*room,room>.18&&routine>.082);
}
// Each tenant owns an actual shared volume behind two apartment bays or
// four windows of a shop or an office. X is in bay pitches, Y in window heights, Z in
// 2.65 m units. A single set of rays handles both reflection and direct views. kind:
// 0 a flat, 1 a shop, 2 an office. look: one of the eight rooms below, less than 0
// if the tenant decides. tone: colour of its lamps, screen: light of a television.
fn bayRoom(x:f32,y:f32,du:f32,dv:f32,kind:f32,detail:f32,lit:f32,tone:vec3f,screen:f32,tenant:f32,bay:f32,inset:f32,look:f32)->vec3f{
 let shop:bool=kind==1.;
 let work:bool=kind==2.;
 let width:f32=select(4.,2.,kind==0.);
 // Most offices have no wall between them and the next.
 let open:bool=work&&fract(29.*tenant)<.7;
 let originX:f32=width*fract(bay/width)+inset+x*(1.-2.*inset);
 let vx:f32=du*(1.-2.*inset);
 // A ray straight ahead gets a tiny slope, whose sign tells the walls that it nears.
 let invX:f32=1./select(vx,.000001,abs(vx)<.000001);
 let invY:f32=1./select(dv,.000001,abs(dv)<.000001);
 let fit:f32=fract(17.*tenant);
 let scheme:f32=fract(53.*tenant);
 let style:f32=select(floor(fit*4.)+select(0.,4.,shop),look,look>=0.);
 let depth:f32=.98+.54*fract(7.*tenant)+select(0.,.55,shop)+select(0.,1.3,open);
 let current:f32=lit*(.2+night*select(1.34,1.92,shop))*(.84+.32*fract(83.*tenant));
 let coarse:f32=current*select(.33,.29,kind==0.);
 let flatR:f32=.014*day+coarse*tone.x+.035*screen;
 let flatG:f32=.018*day+coarse*tone.y+.075*screen;
 let flatB:f32=.02*day+coarse*tone.z+.17*screen;
 // Below the room's projected detail threshold avoid all intersections.
 if(detail<=.001){return vec3f(flatR,flatG,flatB);}
 let tx:f32=(select(0.,width,invX>0.)-originX)*invX;
 let ty:f32=(select(0.,1.,invY>0.)-y)*invY;
 var z:f32=max(0.,min(depth,min(select(tx,1000.,open),ty)));
 var mat:f32=0.;
 var facet:f32=1.;
 var contact:f32=1.;
 var localX:f32=0.;
 var localY:f32=0.;
 var lamp:f32=0.;
 var printKey:f32=0.;
 let wallX:f32=originX+vx*z;
 let wallY:f32=y+dv*z;
 // Plaster, a shallow coffered ceiling and wood or tiled floor.
 if(z==ty){
   if(invY>0.){
     mat=1.;facet=.89;
     if(work){
       // Lamps in rows as long as the storey: panels, lines along the front or
       // lines that lead away from it.
       let sort:f32=fract(41.*tenant);
       let row:f32=.9*abs(fract(z/.9+.35)-.5);
       let col:f32=abs(fract(wallX)-.5);
       let strip:bool=select(select(col<.045,row<.038,sort<.66),col<.24&&row<.09,sort<.4);
       if(strip){lamp=1.9;}
       else if(fract(z*4.4)<.045||fract(wallX*2.)<.02){facet=.7;}
     }else if(shop){
       let strip:f32=abs(fract(wallX)-.5);
       if(abs(z-.66)<.047&&strip<.32){lamp=2.4;}
       if(abs(z-.66)<.061&&strip<.34&&lamp==0.){facet=.3;}
       if(abs(z-.66)<.016){facet=.32;}
     }
   }else{
     mat=2.;
     if(style==0.||style==2.||style==6.){
       if(abs(wallX-.5*width)<.32*width&&abs(z-.5*depth)<.31*depth){mat=3.;}
     }
   }
 }else{
   let tangent:f32=select(z,wallX,z==depth);
   let span:f32=select(depth,width,z==depth);
   facet=select(.74,1.,z==depth)*(.44+.56*smoothstep(0.,.21,min(tangent,span-tangent)));
   if(wallY<.063||wallY>.959){facet*=.42;}
   if(style==4.&&wallY<.42){mat=4.;}
   // Framed geometric prints on the back wall, with a dark timber reveal.
   printKey=fract(tenant*23.+.387*floor(tangent)+select(.24,0.,z==depth));
   let printX:f32=fract(tangent)-.5;
   let printY:f32=wallY-.595;
   let wide:f32=.208+.132*printKey;
   if(style!=3.&&abs(printX)<wide&&abs(printY)<.176){
     mat=5.;
     if(abs(printX)<wide-.018&&abs(printY)<.163){
       mat=6.;localX=printX/wide;localY=printY/.176;
       if(abs(localX)>.882||abs(localY)>.857){mat=1.;}
     }
   }
 }
 // Ray/box slabs. All objects compete for the same nearest depth and hence
 // can cross the visible mullion. Small fittings are optional at distance.
 var side:f32=select(-1.,1.,scheme>.5);
 // The desks of an office come back with every second window.
 var middle:f32=width*.5;
 if(work){
   let nth:f32=max(0.,min(1.,floor(.5*(originX+vx*.55))));
   middle=1.+2.*select(nth,floor(.5*(originX+vx*.55)),open);
   side*=1.-2.*fract(.5*floor(.5*middle))*2.;
 }
 let count:i32=select(6,12,detail>.28);
 for(var i:i32=0;i<count;i++){
   var cx:f32=middle;var cy:f32=.17;var cz:f32=select(depth*.67,.7,open);
   var rx:f32=.22;var ry:f32=.17;var rz:f32=.18;
   var finish:f32=4.;
   if(style==0.){
     // Sitting room. Low settee, cushions, sideboard, books, coffee table.
     if(i==0){cx+=.23*side;cy=.096;rx=.54;ry=.068;rz=.235;finish=3.;}
     if(i==1){cx+=.23*side;cy=.23;cz+=.19;rx=.54;ry=.113;rz=.057;finish=3.;}
     if(i==2){cx-=.705*side;cy=.352;cz=depth-.12;rx=.217;ry=.352;rz=.12;finish=7.;}
     if(i==3){cx+=.19*side;cz=.293;cy=.139;rx=.37;ry=.017;rz=.154;}
     if(i==4||i==5){cx+=.19*side+select(-.295,.295,i==4);cz=.293;cy=.069;rx=.022;ry=.069;rz=.137;finish=5.;}
     if(i==6||i==7){cx+=.23*side+select(-.48,.48,i==6);cy=.179;rx=.062;ry=.078;rz=.224;finish=3.;}
     if(i==8||i==9){cx+=.23*side+select(-.315,.283,i==8);cy=.231;cz+=.075;rx=.106;ry=.079;rz=.063;finish=select(1.,8.,i==8);}
     if(i==10){cz=.262;cy=.171;rx=.118;ry=.014;rz=.074;finish=8.;}
     if(i==11){cz=.262;cy=.188;rx=.09;ry=.006;rz=.067;finish=1.;}
   }else if(style==1.){
     // Workspace. Desk, drawers, monitor, steel armature and high-backed chair.
     if(i==0){cy=.295;rx=.67;ry=.022;rz=.235;}
     if(i==1){cx+=.442*side;cy=.136;rx=.185;ry=.136;rz=.21;finish=9.;}
     if(i==2){cx-=.59*side;cy=.136;rx=.02;ry=.136;rz=.213;finish=5.;}
     if(i==3){cx-=.177*side;cy=.48;cz+=.102;rx=.231;ry=.116;rz=.022;finish=10.;}
     if(i==4){cx-=.177*side;cy=.341;cz+=.102;rx=.026;ry=.026;rz=.015;finish=5.;}
     if(i==5){cx-=.119*side;cy=.293;cz-=.42;rx=.181;ry=.155;rz=.035;finish=3.;}
     if(i==6){cx-=.119*side;cy=.141;cz-=.31;rx=.18;ry=.03;rz=.154;finish=3.;}
     if(i==7){cx-=.119*side;cy=.069;cz-=.31;rx=.033;ry=.07;rz=.034;finish=5.;}
     if(i==8){cx+=.46*side;cy=.375;rx=.128;ry=.06;rz=.082;finish=7.;}
     if(i==9){cx-=.17*side;cy=.324;cz-=.093;rx=.16;ry=.008;rz=.043;finish=5.;}
     if(i>=10){cx+=select(-.944,.944,i==10);cy=.42;rx=.056;ry=.42;rz=.251;finish=7.;}
   }else if(style==2.){
     // Bedroom. Bed frame, linen, pillows, headboard, two reading lamps.
     if(i==0){cy=.102;cz=depth-.52;ry=.066;rx=.496;rz=.495;}
     if(i==1){cy=.2;cz=depth-.52;ry=.056;rx=.505;rz=.49;finish=1.;}
     if(i==2){cy=.33;cz=depth-.031;ry=.127;rx=.56;rz=.031;finish=3.;}
     if(i==3){cy=.255;cz=depth-.79;ry=.02;rx=.516;rz=.16;finish=3.;}
     if(i==4||i==5){cx+=select(-.744,.744,i==4);cy=.1;cz=depth-.177;rx=.134;ry=.1;rz=.123;finish=9.;}
     if(i==6||i==7){cx+=select(-.234,.234,i==6);cy=.285;cz=depth-.234;rx=.204;ry=.043;rz=.108;finish=1.;}
     if(i==8||i==9){cx+=select(-.744,.744,i==8);cy=.259;cz=depth-.17;rx=.009;ry=.064;rz=.009;finish=5.;}
     if(i>=10){cx+=select(-.744,.744,i==10);cy=.357;cz=depth-.17;rx=.083;ry=.039;rz=.076;finish=11.;}
   }else if(style==3.){
     // Galley. Porcelain counters, cupboards, lit splashback and island.
     if(i==0){cy=.16;cz=depth-.146;rx=.98;ry=.16;rz=.144;finish=9.;}
     if(i==1){cy=.33;cz=depth-.152;rx=.98;ry=.018;rz=.152;finish=1.;}
     if(i==2){cy=.731;cz=depth-.09;rx=.97;ry=.183;rz=.088;finish=9.;}
     if(i==3){cy=.543;cz=depth-.147;rx=.91;ry=.006;rz=.018;finish=11.;}
     if(i==4){cy=.159;cz=.446;rx=.573;ry=.159;rz=.142;}
     if(i==5){cy=.33;cz=.446;rx=.624;ry=.014;rz=.162;finish=1.;}
     if(i>=6){
       let seat:f32=select(-.291,.291,(i%2)==0);
       cx+=seat;cz=.18;cy=.11;rx=.018;ry=.11;rz=.022;finish=5.;
       if(i>=8){cy=.226;rx=.113;ry=.015;rz=.082;finish=3.;}
       if(i>=10){cy=.294;cz=.1;rx=.113;ry=.065;rz=.015;}
     }
   }else if(style==4.){
     // Cafe with built-in banquette, paired tables and three stools.
     if(i==0){cy=.182;rx=1.85;ry=.16;rz=.152;finish=3.;}
     if(i==1){cy=.184;cz=.48;rx=1.73;ry=.184;rz=.182;finish=4.;}
     if(i==2){cy=.376;cz=.48;rx=1.79;ry=.018;rz=.211;finish=1.;}
     if(i==3){cx+=.98*side;cy=.51;cz=.48;rx=.233;ry=.116;rz=.132;finish=5.;}
     if(i>=4&&i<=9){
       cx+=f32((i-4)/2)-1.;cz=.172;cy=.106;rx=.024;ry=.106;rz=.028;finish=5.;
       if((i%2)==1){cy=.219;rx=.131;ry=.022;rz=.103;finish=3.;}
     }
     if(i>=10){cx+=select(-.484,.484,i==10);cy=.427;cz=.4;rx=.04;ry=.033;rz=.046;finish=1.;}
   }else if(style==5.){
     // Bookseller with wall shelves and low freestanding display tables.
     if(i==0){cy=.423;cz=depth-.069;rx=1.98;ry=.423;rz=.069;finish=7.;}
     if(i==1||i==2){cx+=select(-1.73,1.73,i==1);cy=.375;cz=.87;rx=.23;ry=.375;rz=.437;finish=7.;}
     if(i==3){cy=.156;cz=.57;rx=1.09;ry=.156;rz=.211;finish=9.;}
     if(i==4){cy=.318;cz=.57;rx=1.124;ry=.017;rz=.218;finish=1.;}
     if(i>=5){cx+=(f32(i)-8.)*.294;cz=.52;rx=.126;ry=.017+.053*fract(f32(i)*.39);rz=.141;cy=.335+ry;finish=select(8.,3.,(i%2)==0);}
   }else if(style==6.){
     // Ceramic gallery. Plinths and stacked turned forms.
     cx+=f32(i%3)-1.;cz=.54+.28*fract(cx*.51);
     let baseY:f32=.265+.199*fract(cx*.43+scheme);
     cy=baseY*.5;ry=cy;rx=.209;rz=.186;finish=1.;
     if(i>=3){cy=baseY+.062;rx=.115;ry=.062;rz=.096;finish=select(3.,8.,i%3==0);}
     if(i>=6){cy=baseY+.171;rx=.07;ry=.047;rz=.059;}
     if(i>=9){cy=baseY+.234;rx=.096;ry=.016;rz=.082;}
   }else{
     // Restaurant. Booths, table linens and rear bar.
     if(i==0){cy=.324;cz=depth-.108;rx=1.84;ry=.324;rz=.108;finish=7.;}
     if(i==1){cy=.651;cz=depth-.122;rx=1.84;ry=.008;rz=.108;finish=11.;}
     if(i>=2){
       cx+=select(-.968,.968,(i%2)==0);cz=.58;cy=.137;rx=.342;ry=.137;rz=.221;finish=1.;
       if(i>=4&&i<8){cx+=select(-.481,.481,i<6);cy=.196;rx=.082;ry=.196;rz=.253;finish=3.;}
       if(i>=8){cx+=.081;cy=.304;rx=.015;ry=.031;rz=.015;finish=11.;}
       if(i>=10){cx-=.235;cy=.365;rx=.049;ry=.096;rz=.044;finish=5.;}
     }
   }
   // A soft contact shadow around furniture that meets the floor.
   if((mat==2.||mat==3.)&&z==ty){
     let edge:f32=max(abs(wallX-cx)-rx,abs(z-cz)-rz);
     contact=min(contact,.52+.48*smoothstep(-.02,.122,edge+cy-ry));
   }
   let ax:f32=(cx-originX)*invX;
   let ay:f32=(cy-y)*invY;
   let wx:f32=abs(invX)*rx;
   let wy:f32=abs(invY)*ry;
   var hit:f32=max(cz-rz,max(ax-wx,ay-wy));
   if(style==6.&&i>=3&&hit<z){
     // Intersect the elliptical cylinder inside a ceramic's bounding box.
     let ox:f32=(originX-cx)/rx;
     let dx:f32=vx/rx;
     let a:f32=dx*dx+1./(rz*rz);
     let b:f32=ox*dx-cz/(rz*rz);
     let det:f32=b*b-a*(ox*ox+sq(cz/rz)-1.);
     if(det<0.){continue;}
     let span:f32=sqrt(det);
     hit=max(ay-wy,(-b-span)/a);
     if(hit>(span-b)/a){continue;}
   }
   if(hit>0.&&hit<z&&hit<=min(cz+rz,min(ax+wx,ay+wy))){
     z=hit;mat=finish;lamp=0.;contact=1.;
     localX=(originX+vx*z-cx)/rx;
     localY=(y+dv*z-cy)/ry;
     facet=select(.68,1.,hit==cz-rz);
     if(hit==ay-wy){facet=select(1.28,.29,invY>0.);}
     if(style==6.&&i>=3){
       facet*=1.52-.74*localX*localX+1.84*sq(max(0.,1.-abs(localX+.49)*8.));
       if(abs(localY)>.77){facet*=.66;}
     }
   }
 }
 // A lamp on a cable, a lamp on a stand or a bowl under the ceiling. Shops have
 // one of the first before every window, a flat has one lamp in a room.
 let drop:f32=.54+.34*scheme;
 let fixture:f32=select(floor(3.*fract(29.*tenant)),0.,shop);
 let pendX:f32=originX+vx*drop;
 let pendY:f32=y+dv*drop;
 let hang:f32=select(select(.93,.5,fixture==1.),.656+.12*fract(tenant*8.),fixture==0.);
 let offset:f32=width*(.22+.56*scheme);
 let cable:f32=select(abs(pendX-offset),abs(fract(pendX-.3-.42*scheme+.5)-.5),shop);
 if(!work){
   if(z>drop&&select(hang-pendY,pendY-hang,fixture==0.)>0.&&cable<.006&&fixture<2.){z=drop;mat=5.;facet=.62;lamp=0.;}
   if(z>drop&&abs(pendY-hang)<select(.056,.02,fixture==2.)&&cable<.131-.91*(pendY-hang)){
     z=drop;mat=select(4.,11.,pendY<hang-.026||fixture>0.);facet=.74;lamp=.16;
   }
 }
 // A few have a large plant between the glass and the room, with paired leaves.
 let stemX:f32=width*.5+side*(width*.5-.205);
 let leafX:f32=originX+vx*.255-stemX;
 let leafY:f32=y+dv*.255;
 if(z>.255&&abs(leafX)<.18&&leafY<.587&&fract(11.3*tenant)<.22){
   let shoot:f32=fract(8.7*leafY+select(.36,0.,leafX<0.))-.5;
   let u:f32=abs(leafX)*6.;
   let mask:f32=sq(2.*u-1.)+sq(4.3*(shoot-.46*(u-.5)));
   if(leafY>.1&&(mask<1.||abs(leafX)<.007)){
     z=.255;mat=12.;facet=.76+.36*shoot;lamp=0.;
   }
   if(leafY<=.19&&abs(leafX)<.066+leafY*.24){z=.255;mat=8.;facet=.94-3.*leafX;lamp=0.;}
 }
 let px:f32=originX+vx*z;
 let py:f32=y+dv*z;
 var color:vec3f=vec3f(.66,.618,.53);
 let accent:vec3f=vec3f(.064+.58*scheme,.155+.22*fract(tenant*71.),.515-.452*scheme);
 if(mat==1.){color=vec3f(.86,.812,.717);}
 if(mat==2.||mat==4.){
   let grain:f32=.85+.1*cos(72.*px+2.*cos(py*37.+z*15.))+.13*fract(px*6.);
   color=vec3f(.311,.151,.061);facet*=grain;
   if(mat==2.&&fract(px*5.)<.033){facet*=.51;}
 }
 if(mat==3.){
   color=accent;
   facet*=.93+.13*cos(54.*px)+.07*cos(py*141.);
   if(style==0.&&abs(localY)>.89){facet*=.58;}
 }
 if(mat==5.){color=vec3f(.026,.024,.021);}
 if(mat==6.){
   color=accent;
   let sun:vec3f=vec3f(.93,.571,.137);
   let ink:vec3f=vec3f(.035,.067,.105);
   let paper:vec3f=vec3f(.811,.719,.571);
   if(printKey<.33){
     if(sq(localX-.4+2.*printKey)+sq(localY-.27)<.127){color=sun;}
     if(localY<.24*cos(5.*localX+fit*4.)-.31){color=ink;}
   }else if(printKey<.66){
     color=paper;
     if(sq(localX+.23)+sq(localY-.21)<.247){color=accent;}
     if(abs(localY+localX*.64)<.126){color=ink;}
     if(sq(localX-.39)+sq(localY+.35)<.118){color=sun;}
   }else{
     color=ink;
     if(localY<.47-1.42*abs(localX+.19)){color=paper;}
     if(localY<.19-1.22*abs(localX-.37)){color=accent;}
     if(localY<-.44){color=vec3f(.05,.27,.296);}
   }
 }
 if(mat==7.){
   let index:f32=floor(34.*px)+17.*floor(7.*py);
   let hue:f32=fract(index*.437+scheme);
   color=vec3f(.044+.45*hue,.088+.297*fract(37.*hue),.36-.326*hue);
   if(fract(7.*py)>.65+.23*hue){color=vec3f(.033,.027,.019);}
   if(fract(7.*py)<.066||fract(2.7*px)<.055){color=vec3f(.43,.254,.107);}
   if(fract(7.*py)>.225&&fract(7.*py)<.31){facet*=2.;}
 }
 if(mat==8.){color=vec3f(.78,.246,.073);}
 if(mat==9.){
   color=accent;
   if(fract(px*3.9)<.027||fract(py*7.8)<.045){facet*=.35;}
   if(fract(py*7.8)>.84&&abs(fract(px*3.9)-.5)<.22){color=vec3f(.73,.48,.19);}
 }
 if(mat==10.){
   color=vec3f(.015,.032,.052);
   if(abs(localX)<.93&&abs(localY)<.87){lamp=.52+.227*cos(4.*localX+1.3*localY);}
 }
 if(mat==11.){color=vec3f(.921,.635,.374);lamp=2.72;}
 if(mat==12.){color=vec3f(.046,.241,.058);}
 // Inverse-square falloff softened by finite shade size. The rows of lamps
 // over an office give the same light everywhere.
 let distance2:f32=sq(select(px-offset,fract(px-.3-.42*scheme+.5)-.5,shop))+sq(py-hang)+sq(z-drop);
 let pool:f32=select(.145/(.087+distance2),.42,work);
 // What comes in from the sky is a few hundredths of the light outside, but close
 // to the window it is more.
 let skylight:f32=day*(.012+.16/(1.+6.*z*z));
 let indirect:f32=facet*contact*current*(.27+pool+.32*py)*(.77+.23*py);
 let bulbs:f32=current*lamp;
 let glow1:f32=screen*facet*(.12+.3/(1.+3.*distance2));
 let red:f32=color.x*(indirect*tone.x+.72*skylight+.3*glow1)+bulbs*select(tone.x,.31,mat==10.);
 let green:f32=color.y*(indirect*tone.y+.89*skylight+.62*glow1)+bulbs*select(tone.y,.76,mat==10.);
 let blue:f32=color.z*(indirect*tone.z+skylight+1.5*glow1)+bulbs*select(tone.z,1.32,mat==10.);
 return vec3f(mix(flatR,red,detail),mix(flatG,green,detail),mix(flatB,blue,detail));
}
// Two switches. paneLean 1: every pane has a face of its own. 0: all glass of a front
// is one mirror.
fn paneLean()->f32{return 1.;}
// glassLives 1: every window has a life of its own. 0: the rooms of
// optics/interior-before.wgsl, because closed curtains near the street look like
// painted boards and lit windows do not add up to their share.
fn glassLives()->f32{return 0.;}
// No two panes lie in one plane, and none is flat. That breaks the roof line that
// a glass front mirrors at every bar and bows it inside each pane. Slopes along u
// and v in radians: a lean of the pane in its frame, the pillow of a sealed unit
// and the ripples of the sheet. Every part has the mean zero and fades before a
// pixel is wider than what it draws, so a wall keeps its mean reflection.
// window: its number, pane: which of its panes, u w: metres from the middle, hu
// hv: half its size, fu fv: what a pixel spans there. wave: as in facade.py.
fn paneBend(window:u32,pane:f32,u:f32,w:f32,hu:f32,hv:f32,fu:f32,fv:f32,wave:f32)->vec3f{
 let near:f32=1.-smoothstep(.35,1.,.5*max(fu/hu,fv/hv));
 if(near<=0.||paneLean()<=0.){return vec3f(0.,0.,0.);}
 // A third of the old windows has new glass (assumed).
 let old:bool=wave>0.&&unit(window+4409u)<.67;
 let key:u32=window+u32(pane)*40503u;
 let a:f32=2.*unit(key+1187u)-1.;
 let b:f32=2.*unit(key+2521u)-1.;
 // Units of a glass front are set to 2 or 3 mm over their width (assumed: within
 // 3 mrad), sashes and putty are less exact.
 let lean:f32=select(.003,.0025+.6*wave,wave>0.);
 var su:f32=lean*a*(.4+.6*a*a);
 var sv:f32=lean*b*(.4+.6*b*b);
 let c:f32=2.*unit(key+3643u)-1.;
 if(!old){
   // The gas between two panes keeps its mass. 20 K or 40 hPa away from the day
   // when it was sealed, 16 mm of it move the middle of each pane by 1.7 mm
   // (ideal gas, a plate on four edges). Panes under 0.4 m are too stiff for that
   // (characteristic length of EN 16612).
   let rise:f32=.0017*c/(1.+sq(sq(.195/min(hu,hv))));
   let x:f32=1.5708*u/hu;
   let y:f32=1.5708*w/hv;
   su-=1.5708*rise/hu*sin(x)*cos(y);
   sv-=1.5708*rise/hv*cos(x)*sin(y);
 }
 // Sheet that was drawn from the melt has ripples across its way, most of 5 to 20
 // cm. Tempered float glass has the print of the rollers of its furnace, less than
 // a tenth of a millimetre every 27 cm.
 let deep:f32=select(.0007,wave,old);
 let turned:bool=old&&c>.4;
 let s:f32=select(w,u,turned);
 let t:f32=select(u,w,turned);
 let f:f32=select(fv,fu,turned);
 let g:f32=select(fu,fv,turned);
 let turn:f32=6.2832*unit(key+5689u);
 var along:f32=0.;
 var aside:f32=0.;
 if(old){
   along=deep*(.5*sin(31.4*s+turn+1.7*sin(2.3*t+turn))*(1.-smoothstep(.05,.13,f))
     +.36*sin(68.*s+2.*turn+1.1*sin(5.1*t))*(1.-smoothstep(.023,.06,f))
     +.18*sin(121.*s-turn+1.9*sin(3.7*t-turn))*(1.-smoothstep(.013,.034,f)));
   aside=.28*deep*sin(17.*t+3.*turn+sin(6.3*s))*(1.-smoothstep(.09,.24,g));
 }else{
   along=deep*sin(23.3*s+turn)*(1.-smoothstep(.068,.18,f));
 }
 su+=select(aside,along,turned);
 sv+=select(along,aside,turned);
 return vec3f(su*near,sv*near,0.);
}
// Light of a lamp of so many kelvin beside a white of 4200 K, which a picture of a
// street at night takes for white. Planck's law, fitted from 2000 to 6500 K.
fn lampTone(kelvin:f32)->vec3f{
 let m:f32=1000./kelvin;
 return vec3f(.149+3.372*m+.929*m*m,1.095-.106*m-1.287*m*m,max(.05,3.367-12.882*m+12.818*m*m));
}
// What the people behind a window have done, from a few numbers of its own. lamp:
// how bright their lamps are, tone: the colour of that light, screen: the light of
// a television. front: what hangs before the window, 0 nothing, 1 a net curtain,
// 2 a roller blind, 3 slats. drop: how far it is down. left right: how much of
// the width a curtain covers from either side. cloth: its colour, paint: that of
// the blind. still: what stands on the sill.
struct Life{lamp:f32,tone:vec3f,screen:f32,front:f32,drop:f32,left:f32,right:f32,cloth:vec3f,paint:vec3f,still:f32}
// kind: 0 a flat, 1 a shop, 2 an office. storey room window: their numbers. share:
// of the rooms that are lit in the evening. sunny: how much the sun falls on the
// front.
fn lifeOf(kind:f32,look:f32,hour:f32,weekend:f32,tenant:f32,routine:f32,storey:u32,room:u32,window:u32,share:f32,net:f32,cool:f32,sunny:f32)->Life{
 let own:f32=unit(window+571u);
 let mood:f32=unit(room+1297u);
 let tint:f32=unit(room+2963u);
 let cloth:f32=unit(room+4111u);
 let taste:f32=unit(room+7001u);
 var lamp:f32=0.;
 var kelvin:f32=2700.;
 var screen:f32=0.;
 var front:f32=0.;
 var drop:f32=0.;
 var left:f32=0.;
 var right:f32=0.;
 var still:f32=0.;
 var paint:vec3f=vec3f(.62,.6,.55);
 if(kind==1.){
   lamp=lampSchedule(hour,weekend,tenant,routine,fract(31.75*tenant),kind==1.,-1.)*select(.06,1.,unit(room+911u)<=share)*(.7+.7*mood);
   kelvin=2800.+1700.*tint+900.*cool;
 }else if(kind==2.){
   // One firm has a storey. Half of them are gone by seven, one in six still has
   // light at nine and one in ten at midnight. A few rooms stay on by themselves,
   // and one in eight is dark all day (assumed).
   let firm:f32=unit(storey+3331u);
   let start:f32=6.4+2.6*unit(storey+5227u);
   let close:f32=17.7+1.6*share*firm/(1.02-firm);
   let open:f32=select(1.,0.,weekend>.5&&firm<.88);
   var on:f32=open*smoothstep(start,start+.1,hour)*(1.-smoothstep(close,close+.1,hour))*select(1.,0.,mood<.12);
   on=max(on,select(0.,1.,firm>.97));
   on=max(on,select(0.,1.,tint<.09)*smoothstep(8.,8.1,hour)*(1.-smoothstep(19.+40.*tint,19.1+40.*tint,hour)));
   lamp=(.012+.988*on)*(.8+.45*unit(storey+811u));
   kelvin=3500.+1500.*unit(storey+811u)+900.*cool;
   // A house has one sort of blinds. People let them down when the sun is on them,
   // and many forget to pull them up again.
   let sort:f32=fract(7.*cool+13.*net+unit(storey%7u+433u));
   front=select(2.,3.,sort<.5);
   let level:f32=mix(mood,own,.35);
   drop=select(.05,.05+.9*fract(5.3*level),level>.62-.42*sunny);
   if(level>.9-.45*sunny){drop=1.;}
   paint=vec3f(.5+.2*sort,.5+.18*sort,.48+.16*sort);
   if(own>.42){still=5.+floor(3.*fract(own*9.7));}
 }else{
   let use1:f32=select(floor(4.*fract(17.*tenant)),look,look>=0.);
   lamp=lampSchedule(hour,weekend,tenant,routine,fract(31.75*tenant),kind==1.,use1)*select(.06,1.,unit(room+911u)<=share);
   // Most lamps of a home are as warm as a filament. Kitchens are whiter, and in
   // some countries every room is.
   kelvin=2150.+950.*tint+select(0.,700.,use1==3.)+select(0.,2300.,unit(room+77u)<cool);
   if(use1==0.&&taste<.24&&lamp>.2){screen=night;lamp*=.12;}
   lamp*=.22+1.5*mood*mood+.35*own;
   // Curtains are drawn when it gets dark, in a bedroom nearly always.
   let shut:f32=mix(.07+.2*sunny,select(.34,.72,use1==2.),night);
   let gather:f32=.05+.12*fract(cloth*7.);
   if(taste<.8){
     left=gather;
     right=gather*(.6+.8*own);
     if(own<shut){left=.5+.02*own;right=.5;}
     else if(own<shut+.16){left=.12+.36*fract(own*37.);right=.1+.38*fract(own*91.);}
   }
   if(unit(room+6133u)<net){front=1.;drop=1.;}
   else if(taste>.62){
     front=select(2.,3.,cloth<.4);
     drop=select(.04+.3*own,.15+.8*fract(own*23.),own<.3+.3*sunny+.2*night);
   }
   if(own>.5){still=1.+floor(4.*fract(own*11.3));}
   paint=vec3f(.74-.3*cloth,.7-.34*cloth,.62-.34*cloth);
 }
 // Linen and grey for most, a strong colour for some.
 var dye:vec3f=vec3f(.7-.25*tint,.66-.27*tint,.57-.27*tint);
 if(cloth>.62){dye=vec3f(.42,.27,.11);}
 if(cloth>.71){dye=vec3f(.36,.07,.05);}
 if(cloth>.8){dye=vec3f(.09,.15,.24);}
 if(cloth>.88){dye=vec3f(.14,.22,.13);}
 if(cloth>.95){dye=vec3f(.09,.085,.08);}
 return Life(lamp,lampTone(kelvin),screen,front,drop,left,right,dye,paint,still);
}
// The inner side of the glass as one layer. clear: how much of the room can still
// be seen, ink: what it sends back of the light from outside, back: what it lets
// through of the light of the room.
struct Screen{clear:f32,ink:vec3f,back:vec3f}
fn stepAt(x:f32,edge:f32,f:f32)->f32{return max(0.,min(1.,.5+(x-edge)/f));}
// x y: place in the window from its left lower corner in metres, wide high: its
// size, floor1: how high it begins above the floor. run rise: slope of the ray, fx
// fy: what a pixel spans.
fn hungAt(life:Life,x:f32,y:f32,wide:f32,high:f32,floor1:f32,run:f32,rise:f32,fx:f32,fy:f32)->Screen{
 var clear:f32=1.;
 var ink:vec3f=vec3f(0.,0.,0.);
 var back:vec3f=vec3f(0.,0.,0.);
 // What stands on the sill or close behind the glass, 15 cm away.
 if(life.still>0.){
   let sx:f32=x+.15*run;
   let sy:f32=y+.15*rise;
   let at:f32=wide*(.2+.6*fract(life.still*.37+life.left*5.+3.*life.cloth.x));
   let q:f32=sx-at;
   var share:f32=0.;
   var c:vec3f=vec3f(.05,.05,.05);
   if(life.still<3.){
     // A plant in its pot. Leaves hide half of what is behind them.
     let big:f32=select(.14,.27,life.still==2.);
     let pot:f32=stepAt(sx,at-.07,fx)*(1.-stepAt(sx,at+.07,fx))*stepAt(sy,0.,fy)*(1.-stepAt(sy,.13,fy));
     let r:f32=(sq(q/big)+sq((sy-.13-big)/(1.25*big)))*(1.+.35*sin(23.*q+31.*sy)*cos(41.*q-17.*sy));
     let leaf:f32=(1.-smoothstep(.6,1.25,r))*(.62+.38*sin(67.*q+29.*sy)*cos(53.*sy-31.*q)*(1.-smoothstep(.03,.1,fx)));
     share=max(pot,leaf);
     c=vec3f(mix(.05,.34,pot),mix(.11,.15,pot),mix(.03,.08,pot));
   }else if(life.still<4.){
     // Books and boxes.
     share=stepAt(q,-.2,fx)*(1.-stepAt(q,.2,fx))*stepAt(sy,0.,fy)*(1.-stepAt(sy,.17+.07*floor(6.*q),fy));
     c=vec3f(.3,.2+.1*sin(40.*q),.16);
   }else if(life.still<5.){
     // A table lamp: its shade glows with the others.
     let shade1:f32=stepAt(.14-.35*(sy-.3),abs(q),fx)*stepAt(sy,.24,fy)*(1.-stepAt(sy,.44,fy));
     let foot:f32=stepAt(.012+.05*(1.-stepAt(sy,.03,fy)),abs(q),fx)*stepAt(sy,0.,fy)*(1.-stepAt(sy,.24,fy));
     share=max(shade1,foot);
     c=vec3f(.5*shade1+.06,.46*shade1+.05,.38*shade1+.04);
     back=vec3f(6.*shade1,5.6*shade1,5.*shade1);
   }else{
     // The backs of screens on their desks, 75 cm above the floor.
     let h:f32=sy+floor1-.75;
     let nearest:f32=abs(sx-1.4*floor(sx/1.4)-.7);
     let screen1:f32=stepAt(.27,nearest,fx)*stepAt(h,.12,fy)*(1.-stepAt(h,.46,fy));
     let stand:f32=stepAt(.03,nearest,fx)*stepAt(h,0.,fy)*(1.-stepAt(h,.12,fy));
     let desk:f32=stepAt(h,-.03,fy)*(1.-stepAt(h,0.,fy));
     share=max(select(0.,max(screen1,stand),life.still<7.),desk);
     c=vec3f(.045,.047,.05);
   }
   ink=vec3f(c.x*share,c.y*share,c.z*share);
   clear-=share;
 }
 // Curtains hang in folds, a hand behind the glass.
 let cx:f32=(x+.11*run)/wide;
 let gone:f32=max(1.-stepAt(cx,life.left,fx/wide),stepAt(cx,1.-life.right,fx/wide))*select(0.,1.,life.left>0.);
 let folds:f32=(1.-smoothstep(.03,.1,fx))*sin(58.*cx*wide+1.3*sin(9.*cx*wide+20.*life.cloth.y));
 if(gone>0.){
   let lit:f32=gone*(1.+.34*folds);
   let thin:f32=gone*(.1+.16*life.cloth.y)*(1.-.4*folds);
   clear*=1.-gone;
   ink=vec3f(mix(ink.x,life.cloth.x*lit/max(.001,gone),gone),mix(ink.y,life.cloth.y*lit/max(.001,gone),gone),mix(ink.z,life.cloth.z*lit/max(.001,gone),gone));
   back=vec3f(back.x*(1.-gone)+thin*(.25+life.cloth.x),back.y*(1.-gone)+thin*(.25+life.cloth.y),back.z*(1.-gone)+thin*(.25+life.cloth.z));
 }
 // A net or a blind is the nearest to the glass.
 if(life.front>0.){
   let edge:f32=high*(1.-life.drop);
   let by:f32=y+.05*rise;
   let down:f32=stepAt(by,edge,fy);
   var dense:f32=.97;
   var thin:f32=.16;
   var c:vec3f=life.paint;
   var tone:f32=1.-.45*down*(1.-stepAt(by,edge+.03,fy));
   if(life.front==1.){
     dense=.6;thin=.33;
     c=vec3f(.8,.8,.78);
     tone=1.+.16*(1.-smoothstep(.03,.1,fx))*sin(71.*(x+.05*run)+2.*sin(5.*x));
   }
   if(life.front==3.){
     // Slats of 5 cm, half open. Seen from below, more of the room is hidden.
     dense=max(.35,min(.95,.62+.5*rise));
     let slat:f32=lineShare(by*20.,dense,20.*fy);
     tone*=1.1-.25*fract(by*20.)*(1.-smoothstep(.02,.05,fy));
     dense=slat;thin=.12;
   }
   let hides:f32=down*dense;
   let behind:f32=thin*(.2+.8*clear);
   clear*=1.-hides;
   ink=vec3f(mix(ink.x,c.x*tone,hides),mix(ink.y,c.y*tone,hides),mix(ink.z,c.z*tone,hides));
   back=vec3f(back.x*(1.-hides)+hides*behind*c.x,back.y*(1.-hides)+hides*behind*c.y,back.z*(1.-hides)+hides*behind*c.z);
 }
 return Screen(clear,ink,back);
}
// All that a pane shows from behind it. light: what comes out, ink: how much of the
// light from the street the things behind it send back, sun: share of the sunlight
// that falls on them.
struct Behind{light:vec3f,ink:vec3f,sun:f32}
// x y du dv inset bay look: as bayRoom() has them. half tall: half the width of the
// window and the height of the storey in metres, foot head: where the window begins
// and ends in the storey, floor1: how high above the floor. fx fy: metres that a
// pixel spans. house storey room window: numbers of the place. share net cool: see
// lifeOf(). deep: metres from the wall to the glass. sun: cosine of the sunlight,
// and how far a shadow falls to the right and down for every metre of depth.
fn lifeBehind(x:f32,y:f32,du:f32,dv:f32,kind:f32,look:f32,detail:f32,bay:f32,inset:f32,half:f32,tall:f32,foot:f32,head:f32,floor1:f32,fx:f32,fy:f32,house:u32,storey:u32,room:u32,window:u32,hour:f32,weekend:f32,date:u32,share:f32,net:f32,cool:f32,deep:f32,sun:vec3f)->Behind{
 let tenant:f32=unit(room+2387u);
 let routine:f32=unit(room+date*7877u);
 let sunny:f32=day*smoothstep(.05,.3,sun.x);
 // Some flats lie beside the stairs, whose lamps burn on every floor.
 let stairs:bool=kind==0.&&look<0.&&unit(house+8089u)<.6&&bay-8.*floor(.125*bay)==floor(8.*unit(house+6997u));
 var life:Life=lifeOf(kind,look,hour,weekend,tenant,routine,storey,room,window,share,net,cool,sunny);
 var close:f32=detail;
 if(stairs){
   life=Life(.75,lampTone(3000.+1800.*unit(house+331u)),0.,0.,0.,0.,0.,life.cloth,life.paint,0.);
   close=0.;
 }
 let wide:f32=2.*half;
 let run:f32=du*half/1.325;
 let rise:f32=dv*tall/2.65;
 let px:f32=x*wide;
 let py:f32=(y-foot)*tall;
 let high:f32=(head-foot)*tall;
 let screen:Screen=hungAt(life,px,py,wide,high,floor1,run,rise,fx,fy);
 var light:vec3f=vec3f(0.,0.,0.);
 if(screen.clear>.004){
   light=bayRoom(x,y,du,dv,kind,close,life.lamp,life.tone,life.screen,tenant,bay,inset,look);
 }
 // The light of the room on the back of what hangs there.
 let level:f32=life.lamp*(.2+1.34*night)*.5;
 let blue:f32=.12*life.screen;
 let shown:vec3f=vec3f(light.x*screen.clear+screen.back.x*(level*life.tone.x+.3*blue),
  light.y*screen.clear+screen.back.y*(level*life.tone.y+.6*blue),
  light.z*screen.clear+screen.back.z*(level*life.tone.z+1.5*blue));
 // The wall throws its shadow on them.
 let open:f32=stepAt(high-py,deep*sun.z,fy)*stepAt(select(wide-px,px,sun.y<0.),deep*abs(sun.y),fx);
 return Behind(shown,screen.ink,sun.x*open);
}
// Uncoated air / glass / air slab, incoherent internal reflections and an
// optional linear analyser. The emerging ray is parallel to the incident ray.
fn paneFresnel(c:f32,polar:f32)->f32{
 if(polar<0.){return paneReflect(c);}
 let w:Dielectric=dielectric(1.,spectralGlass(1.52),c);
 let s:f32=2.*w.rs/(1.+w.rs);
 let p:f32=2.*w.rp/(1.+w.rp);
 return mix(p,s,sq(cos(polar)));
}
// The rooms as they were before every window had a life of its own. Only drawn while
// glassLives() in optics/interior.wgsl is 0. This file goes when that stays 1.
// A civil day runs from 03:00 to the next 03:00. Shift workers, apartments
// and storefronts may remain lit across midnight. Their stable address picks
// the routine and tint, the date adds a small variation to arrival and sleep.
fn lampBefore(hour:f32,weekend:f32,tenant:f32,routine:f32,room:f32,shop:bool)->f32{
 if(shop){
   // Some businesses trade all night. Others are cafes or late restaurants.
   if(tenant<.071){return .86;}
   let late:f32=select(0.,1.,tenant>.74);
   let opens:f32=5.5+4.6*tenant+5.8*late+weekend+.72*routine;
   let closes:f32=17.3+5.4*tenant+2.1*late-.68*weekend+.55*routine;
   let trade:f32=smoothstep(opens-.16,opens,hour)*(1.-smoothstep(closes,closes+.22,hour));
   return .063+.937*trade;
 }
 if(tenant<.043){return .25;}
 let wake:f32=5.2+2.71*tenant+1.18*weekend+.54*routine;
 let home:f32=15.7+3.8*tenant+1.34*routine-1.45*weekend;
 let bed:f32=20.3+4.42*tenant+.89*routine+.33*weekend;
 let morning:f32=smoothstep(wake,wake+.11,hour)*(1.-smoothstep(wake+1.18,wake+1.37,hour));
 let evening:f32=smoothstep(home,home+.15,hour)*(1.-smoothstep(bed,bed+.13,hour));
 let indoors:f32=select(0.,.61,routine<.17+.32*weekend);
 let midday:f32=indoors*smoothstep(wake+.81,wake+1.02,hour)*(1.-smoothstep(home+.25,home+.46,hour));
 let presence:f32=max(midday,max(morning,evening));
 // A few unoccupied homes and secondary rooms stay dim even at peak hours.
 return .012+presence*select(.14,.65+.34*room,room>.18&&routine>.082);
}
// Each tenant owns an actual shared volume behind two apartment bays or
// four shop windows. X is in bay pitches, Y in window heights, Z in 2.65 m
// units. A single set of rays handles both reflection and direct views. look: one
// of the eight rooms below, less than 0 if the tenant decides.
fn roomBefore(x:f32,y:f32,du:f32,dv:f32,f:f32,shop:bool,detail:f32,lit:f32,tenant:f32,bay:f32,inset:f32,look:f32)->vec3f{
 let width:f32=select(2.,4.,shop);
 let originX:f32=width*fract(bay/width)+inset+x*(1.-2.*inset);
 let vx:f32=du*(1.-2.*inset);
 // A ray straight ahead gets a tiny slope, whose sign tells the walls that it nears.
 let invX:f32=1./select(vx,.000001,abs(vx)<.000001);
 let invY:f32=1./select(dv,.000001,abs(dv)<.000001);
 let fit:f32=fract(17.*tenant);
 let scheme:f32=fract(53.*tenant);
 let style:f32=select(floor(fit*4.)+select(0.,4.,shop),look,look>=0.);
 let depth:f32=.98+.54*fract(7.*tenant)+select(0.,.55,shop);
 let warmth:f32=.21+.74*scheme;
 let current:f32=lit*(.2+night*select(1.34,1.92,shop))*(.84+.32*fract(83.*tenant));
 let coarse:f32=.032*day+current*select(.29,.37,shop);
 let flatR:f32=coarse*(.57+.58*warmth);
 let flatG:f32=coarse*(.85-.18*warmth);
 let flatB:f32=coarse*(1.14-.85*warmth);
 // Below the room's projected detail threshold avoid all intersections.
 if(detail<=.001){return vec3f(flatR,flatG,flatB);}
 let tx:f32=(select(0.,width,invX>0.)-originX)*invX;
 let ty:f32=(select(0.,1.,invY>0.)-y)*invY;
 var z:f32=max(0.,min(depth,min(tx,ty)));
 var mat:f32=0.;
 var facet:f32=1.;
 var contact:f32=1.;
 var localX:f32=0.;
 var localY:f32=0.;
 var lamp:f32=0.;
 var printKey:f32=0.;
 let wallX:f32=originX+vx*z;
 let wallY:f32=y+dv*z;
 // Plaster, a shallow coffered ceiling and wood or tiled floor.
 if(z==ty){
   if(invY>0.){
     mat=1.;facet=.89;
     let strip:f32=abs(fract(wallX)-.5);
     if(abs(z-.66)<.047&&strip<.32){lamp=select(.74,2.4,shop);}
     if(abs(z-.66)<.061&&strip<.34&&lamp==0.){facet=.3;}
     if(shop&&abs(z-.66)<.016){facet=.32;}
   }else{
     mat=2.;
     if(style==0.||style==2.||style==6.){
       if(abs(wallX-.5*width)<.32*width&&abs(z-.5*depth)<.31*depth){mat=3.;}
     }
   }
 }else{
   let tangent:f32=select(z,wallX,z==depth);
   let span:f32=select(depth,width,z==depth);
   facet=select(.74,1.,z==depth)*(.44+.56*smoothstep(0.,.21,min(tangent,span-tangent)));
   if(wallY<.063||wallY>.959){facet*=.42;}
   if(style==4.&&wallY<.42){mat=4.;}
   // Framed geometric prints on the back wall, with a dark timber reveal.
   printKey=fract(tenant*23.+.387*floor(tangent)+select(.24,0.,z==depth));
   let printX:f32=fract(tangent)-.5;
   let printY:f32=wallY-.595;
   let wide:f32=.208+.132*printKey;
   if(style!=3.&&abs(printX)<wide&&abs(printY)<.176){
     mat=5.;
     if(abs(printX)<wide-.018&&abs(printY)<.163){
       mat=6.;localX=printX/wide;localY=printY/.176;
       if(abs(localX)>.882||abs(localY)>.857){mat=1.;}
     }
   }
 }
 // Ray/box slabs. All objects compete for the same nearest depth and hence
 // can cross the visible mullion. Small fittings are optional at distance.
 let side:f32=select(-1.,1.,scheme>.5);
 let count:i32=select(6,12,detail>.28);
 for(var i:i32=0;i<count;i++){
   var cx:f32=width*.5;var cy:f32=.17;var cz:f32=depth*.67;
   var rx:f32=.22;var ry:f32=.17;var rz:f32=.18;
   var finish:f32=4.;
   if(style==0.){
     // Sitting room. Low settee, cushions, sideboard, books, coffee table.
     if(i==0){cx+=.23*side;cy=.096;rx=.54;ry=.068;rz=.235;finish=3.;}
     if(i==1){cx+=.23*side;cy=.23;cz+=.19;rx=.54;ry=.113;rz=.057;finish=3.;}
     if(i==2){cx-=.705*side;cy=.352;cz=depth-.12;rx=.217;ry=.352;rz=.12;finish=7.;}
     if(i==3){cx+=.19*side;cz=.293;cy=.139;rx=.37;ry=.017;rz=.154;}
     if(i==4||i==5){cx+=.19*side+select(-.295,.295,i==4);cz=.293;cy=.069;rx=.022;ry=.069;rz=.137;finish=5.;}
     if(i==6||i==7){cx+=.23*side+select(-.48,.48,i==6);cy=.179;rx=.062;ry=.078;rz=.224;finish=3.;}
     if(i==8||i==9){cx+=.23*side+select(-.315,.283,i==8);cy=.231;cz+=.075;rx=.106;ry=.079;rz=.063;finish=select(1.,8.,i==8);}
     if(i==10){cz=.262;cy=.171;rx=.118;ry=.014;rz=.074;finish=8.;}
     if(i==11){cz=.262;cy=.188;rx=.09;ry=.006;rz=.067;finish=1.;}
   }else if(style==1.){
     // Workspace. Desk, drawers, monitor, steel armature and high-backed chair.
     if(i==0){cy=.295;rx=.67;ry=.022;rz=.235;}
     if(i==1){cx+=.442*side;cy=.136;rx=.185;ry=.136;rz=.21;finish=9.;}
     if(i==2){cx-=.59*side;cy=.136;rx=.02;ry=.136;rz=.213;finish=5.;}
     if(i==3){cx-=.177*side;cy=.48;cz+=.102;rx=.231;ry=.116;rz=.022;finish=10.;}
     if(i==4){cx-=.177*side;cy=.341;cz+=.102;rx=.026;ry=.026;rz=.015;finish=5.;}
     if(i==5){cx-=.119*side;cy=.293;cz-=.42;rx=.181;ry=.155;rz=.035;finish=3.;}
     if(i==6){cx-=.119*side;cy=.141;cz-=.31;rx=.18;ry=.03;rz=.154;finish=3.;}
     if(i==7){cx-=.119*side;cy=.069;cz-=.31;rx=.033;ry=.07;rz=.034;finish=5.;}
     if(i==8){cx+=.46*side;cy=.375;rx=.128;ry=.06;rz=.082;finish=7.;}
     if(i==9){cx-=.17*side;cy=.324;cz-=.093;rx=.16;ry=.008;rz=.043;finish=5.;}
     if(i>=10){cx+=select(-.944,.944,i==10);cy=.42;rx=.056;ry=.42;rz=.251;finish=7.;}
   }else if(style==2.){
     // Bedroom. Bed frame, linen, pillows, headboard, two reading lamps.
     if(i==0){cy=.102;cz=depth-.52;ry=.066;rx=.496;rz=.495;}
     if(i==1){cy=.2;cz=depth-.52;ry=.056;rx=.505;rz=.49;finish=1.;}
     if(i==2){cy=.33;cz=depth-.031;ry=.127;rx=.56;rz=.031;finish=3.;}
     if(i==3){cy=.255;cz=depth-.79;ry=.02;rx=.516;rz=.16;finish=3.;}
     if(i==4||i==5){cx+=select(-.744,.744,i==4);cy=.1;cz=depth-.177;rx=.134;ry=.1;rz=.123;finish=9.;}
     if(i==6||i==7){cx+=select(-.234,.234,i==6);cy=.285;cz=depth-.234;rx=.204;ry=.043;rz=.108;finish=1.;}
     if(i==8||i==9){cx+=select(-.744,.744,i==8);cy=.259;cz=depth-.17;rx=.009;ry=.064;rz=.009;finish=5.;}
     if(i>=10){cx+=select(-.744,.744,i==10);cy=.357;cz=depth-.17;rx=.083;ry=.039;rz=.076;finish=11.;}
   }else if(style==3.){
     // Galley. Porcelain counters, cupboards, lit splashback and island.
     if(i==0){cy=.16;cz=depth-.146;rx=.98;ry=.16;rz=.144;finish=9.;}
     if(i==1){cy=.33;cz=depth-.152;rx=.98;ry=.018;rz=.152;finish=1.;}
     if(i==2){cy=.731;cz=depth-.09;rx=.97;ry=.183;rz=.088;finish=9.;}
     if(i==3){cy=.543;cz=depth-.147;rx=.91;ry=.006;rz=.018;finish=11.;}
     if(i==4){cy=.159;cz=.446;rx=.573;ry=.159;rz=.142;}
     if(i==5){cy=.33;cz=.446;rx=.624;ry=.014;rz=.162;finish=1.;}
     if(i>=6){
       let seat:f32=select(-.291,.291,(i%2)==0);
       cx+=seat;cz=.18;cy=.11;rx=.018;ry=.11;rz=.022;finish=5.;
       if(i>=8){cy=.226;rx=.113;ry=.015;rz=.082;finish=3.;}
       if(i>=10){cy=.294;cz=.1;rx=.113;ry=.065;rz=.015;}
     }
   }else if(style==4.){
     // Cafe with built-in banquette, paired tables and three stools.
     if(i==0){cy=.182;rx=1.85;ry=.16;rz=.152;finish=3.;}
     if(i==1){cy=.184;cz=.48;rx=1.73;ry=.184;rz=.182;finish=4.;}
     if(i==2){cy=.376;cz=.48;rx=1.79;ry=.018;rz=.211;finish=1.;}
     if(i==3){cx+=.98*side;cy=.51;cz=.48;rx=.233;ry=.116;rz=.132;finish=5.;}
     if(i>=4&&i<=9){
       cx+=f32((i-4)/2)-1.;cz=.172;cy=.106;rx=.024;ry=.106;rz=.028;finish=5.;
       if((i%2)==1){cy=.219;rx=.131;ry=.022;rz=.103;finish=3.;}
     }
     if(i>=10){cx+=select(-.484,.484,i==10);cy=.427;cz=.4;rx=.04;ry=.033;rz=.046;finish=1.;}
   }else if(style==5.){
     // Bookseller with wall shelves and low freestanding display tables.
     if(i==0){cy=.423;cz=depth-.069;rx=1.98;ry=.423;rz=.069;finish=7.;}
     if(i==1||i==2){cx+=select(-1.73,1.73,i==1);cy=.375;cz=.87;rx=.23;ry=.375;rz=.437;finish=7.;}
     if(i==3){cy=.156;cz=.57;rx=1.09;ry=.156;rz=.211;finish=9.;}
     if(i==4){cy=.318;cz=.57;rx=1.124;ry=.017;rz=.218;finish=1.;}
     if(i>=5){cx+=(f32(i)-8.)*.294;cz=.52;rx=.126;ry=.017+.053*fract(f32(i)*.39);rz=.141;cy=.335+ry;finish=select(8.,3.,(i%2)==0);}
   }else if(style==6.){
     // Ceramic gallery. Plinths and stacked turned forms.
     cx+=f32(i%3)-1.;cz=.54+.28*fract(cx*.51);
     let baseY:f32=.265+.199*fract(cx*.43+scheme);
     cy=baseY*.5;ry=cy;rx=.209;rz=.186;finish=1.;
     if(i>=3){cy=baseY+.062;rx=.115;ry=.062;rz=.096;finish=select(3.,8.,i%3==0);}
     if(i>=6){cy=baseY+.171;rx=.07;ry=.047;rz=.059;}
     if(i>=9){cy=baseY+.234;rx=.096;ry=.016;rz=.082;}
   }else{
     // Restaurant. Booths, table linens and rear bar.
     if(i==0){cy=.324;cz=depth-.108;rx=1.84;ry=.324;rz=.108;finish=7.;}
     if(i==1){cy=.651;cz=depth-.122;rx=1.84;ry=.008;rz=.108;finish=11.;}
     if(i>=2){
       cx+=select(-.968,.968,(i%2)==0);cz=.58;cy=.137;rx=.342;ry=.137;rz=.221;finish=1.;
       if(i>=4&&i<8){cx+=select(-.481,.481,i<6);cy=.196;rx=.082;ry=.196;rz=.253;finish=3.;}
       if(i>=8){cx+=.081;cy=.304;rx=.015;ry=.031;rz=.015;finish=11.;}
       if(i>=10){cx-=.235;cy=.365;rx=.049;ry=.096;rz=.044;finish=5.;}
     }
   }
   // A soft contact shadow around furniture that meets the floor.
   if((mat==2.||mat==3.)&&z==ty){
     let edge:f32=max(abs(wallX-cx)-rx,abs(z-cz)-rz);
     contact=min(contact,.52+.48*smoothstep(-.02,.122,edge+cy-ry));
   }
   let ax:f32=(cx-originX)*invX;
   let ay:f32=(cy-y)*invY;
   let wx:f32=abs(invX)*rx;
   let wy:f32=abs(invY)*ry;
   var hit:f32=max(cz-rz,max(ax-wx,ay-wy));
   if(style==6.&&i>=3&&hit<z){
     // Intersect the elliptical cylinder inside a ceramic's bounding box.
     let ox:f32=(originX-cx)/rx;
     let dx:f32=vx/rx;
     let a:f32=dx*dx+1./(rz*rz);
     let b:f32=ox*dx-cz/(rz*rz);
     let det:f32=b*b-a*(ox*ox+sq(cz/rz)-1.);
     if(det<0.){continue;}
     let span:f32=sqrt(det);
     hit=max(ay-wy,(-b-span)/a);
     if(hit>(span-b)/a){continue;}
   }
   if(hit>0.&&hit<z&&hit<=min(cz+rz,min(ax+wx,ay+wy))){
     z=hit;mat=finish;lamp=0.;contact=1.;
     localX=(originX+vx*z-cx)/rx;
     localY=(y+dv*z-cy)/ry;
     facet=select(.68,1.,hit==cz-rz);
     if(hit==ay-wy){facet=select(1.28,.29,invY>0.);}
     if(style==6.&&i>=3){
       facet*=1.52-.74*localX*localX+1.84*sq(max(0.,1.-abs(localX+.49)*8.));
       if(abs(localY)>.77){facet*=.66;}
     }
   }
 }
 // Clusters of pendant shades hang over the shared space.
 let drop:f32=.54+.34*scheme;
 let pendX:f32=originX+vx*drop;
 let pendY:f32=y+dv*drop;
 let hang:f32=.656+.12*fract(tenant*8.);
 let offset:f32=select(.5,.3+.42*scheme,shop);
 let cable:f32=abs(fract(pendX-offset+.5)-.5);
 if(z>drop&&pendY>hang&&cable<.006){z=drop;mat=5.;facet=.62;lamp=0.;}
 if(z>drop&&abs(pendY-hang)<.056&&cable<.131-.91*(pendY-hang)){
   z=drop;mat=select(4.,11.,pendY<hang-.026);facet=.74;lamp=.16;
 }
 // A potted plant between the glass and the room, with paired leaf blades.
 let stemX:f32=width*.5+side*(width*.5-.205);
 let leafX:f32=originX+vx*.255-stemX;
 let leafY:f32=y+dv*.255;
 if(z>.255&&abs(leafX)<.18&&leafY<.587&&style!=3.){
   let shoot:f32=fract(8.7*leafY+select(.36,0.,leafX<0.))-.5;
   let u:f32=abs(leafX)*6.;
   let mask:f32=sq(2.*u-1.)+sq(4.3*(shoot-.46*(u-.5)));
   if(leafY>.1&&(mask<1.||abs(leafX)<.007)){
     z=.255;mat=12.;facet=.76+.36*shoot;lamp=0.;
   }
   if(leafY<=.19&&abs(leafX)<.066+leafY*.24){z=.255;mat=8.;facet=.94-3.*leafX;lamp=0.;}
 }
 // Folded curtain panels and venetian blinds sit just behind the glass.
 if(!shop&&z>.036){
   let edge:f32=abs(x+du*.036-.5);
   if(f<.47&&edge>.246+.32*f){
     z=.036;mat=1.;facet=.38+.18*cos(edge*141.);lamp=0.;
   }
   if(f>.75&&y+dv*.036>.48*scheme+.4){
     let slat:f32=fract((y+dv*.036)*26.);
     facet*=.17+.78*smoothstep(.08,.35,slat);lamp*=.19;
   }
 }
 let px:f32=originX+vx*z;
 let py:f32=y+dv*z;
 var color:vec3f=vec3f(.66,.618,.53);
 let accent:vec3f=vec3f(.064+.58*scheme,.155+.22*fract(tenant*71.),.515-.452*scheme);
 if(mat==1.){color=vec3f(.86,.812,.717);}
 if(mat==2.||mat==4.){
   let grain:f32=.85+.1*cos(72.*px+2.*cos(py*37.+z*15.))+.13*fract(px*6.);
   color=vec3f(.311,.151,.061);facet*=grain;
   if(mat==2.&&fract(px*5.)<.033){facet*=.51;}
 }
 if(mat==3.){
   color=accent;
   facet*=.93+.13*cos(54.*px)+.07*cos(py*141.);
   if(style==0.&&abs(localY)>.89){facet*=.58;}
 }
 if(mat==5.){color=vec3f(.026,.024,.021);}
 if(mat==6.){
   color=accent;
   let sun:vec3f=vec3f(.93,.571,.137);
   let ink:vec3f=vec3f(.035,.067,.105);
   let paper:vec3f=vec3f(.811,.719,.571);
   if(printKey<.33){
     if(sq(localX-.4+2.*printKey)+sq(localY-.27)<.127){color=sun;}
     if(localY<.24*cos(5.*localX+fit*4.)-.31){color=ink;}
   }else if(printKey<.66){
     color=paper;
     if(sq(localX+.23)+sq(localY-.21)<.247){color=accent;}
     if(abs(localY+localX*.64)<.126){color=ink;}
     if(sq(localX-.39)+sq(localY+.35)<.118){color=sun;}
   }else{
     color=ink;
     if(localY<.47-1.42*abs(localX+.19)){color=paper;}
     if(localY<.19-1.22*abs(localX-.37)){color=accent;}
     if(localY<-.44){color=vec3f(.05,.27,.296);}
   }
 }
 if(mat==7.){
   let index:f32=floor(34.*px)+17.*floor(7.*py);
   let hue:f32=fract(index*.437+scheme);
   color=vec3f(.044+.45*hue,.088+.297*fract(37.*hue),.36-.326*hue);
   if(fract(7.*py)>.65+.23*hue){color=vec3f(.033,.027,.019);}
   if(fract(7.*py)<.066||fract(2.7*px)<.055){color=vec3f(.43,.254,.107);}
   if(fract(7.*py)>.225&&fract(7.*py)<.31){facet*=2.;}
 }
 if(mat==8.){color=vec3f(.78,.246,.073);}
 if(mat==9.){
   color=accent;
   if(fract(px*3.9)<.027||fract(py*7.8)<.045){facet*=.35;}
   if(fract(py*7.8)>.84&&abs(fract(px*3.9)-.5)<.22){color=vec3f(.73,.48,.19);}
 }
 if(mat==10.){
   color=vec3f(.015,.032,.052);
   if(abs(localX)<.93&&abs(localY)<.87){lamp=.52+.227*cos(4.*localX+1.3*localY);}
 }
 if(mat==11.){color=vec3f(.921,.635,.374);lamp=2.72;}
 if(mat==12.){color=vec3f(.046,.241,.058);}
 // Inverse-square falloff softened by finite shade size. The overhead
 // fixture and spill from the facade light surfaces independently.
 let distance2:f32=sq(fract(px-offset+.5)-.5)+sq(py-hang)+sq(z-drop);
 let pool:f32=.145/(.087+distance2);
 let skylight:f32=day*(.056+.31*sq(1.-z/depth));
 let indirect:f32=facet*contact*current*(.27+pool+.32*py)*(.77+.23*py);
 let bulbs:f32=current*lamp;
 let red:f32=color.x*(indirect*(.66+.53*warmth)+.72*skylight)+bulbs*select(1.,.31,mat==10.);
 let green:f32=color.y*(indirect*(.98-.32*warmth)+.89*skylight)+bulbs*.76;
 let blue:f32=color.z*(indirect*(1.12-.81*warmth)+skylight)+bulbs*select(.49,1.32,mat==10.);
 return vec3f(mix(flatR,red,detail),mix(flatG,green,detail),mix(flatB,blue,detail));
}
// What a pane showed from behind it, with the numbers that lifeBehind() gets.
fn lifeBefore(x:f32,y:f32,du:f32,dv:f32,kind:f32,look:f32,detail:f32,bay:f32,inset:f32,storey:u32,hour:f32,weekend:f32,date:u32,share:f32)->vec3f{
 let shop:bool=kind==1.;
 let household:u32=storey+u32(i32(floor(bay/select(2.,4.,shop))))*6197u;
 let tenant:f32=unit(household+2387u);
 let routine:f32=unit(household+date*7877u);
 var lamps:f32=select(1.,.06,unit(household+911u)>share);
 var close:f32=detail;
 if(look<-1.){lamps=0.;close=0.;}
 let lit:f32=lamps*lampBefore(hour,weekend,tenant,routine,fract(31.75*tenant),shop);
 return roomBefore(x,y,du,dv,unit(u32(i32(bay))*139u+storey),shop,close,lit,tenant,bay,inset,look);
}
// The same scalar material functions are compiled into the district,
// linked garden, planet approach and wet-window kernels. Metres throughout.
// Deposits follow a folded stratigraphic coordinate. Erosion cuts across
// bedding. Keep desert varnish on steep, sheltered walls, with bright talus
// on the shallower benches. Return linear reflectance including fissures.
fn sandstone(x:f32,z:f32,y:f32,h:f32,slope:f32,grain:f32,seams:f32,px:f32)->vec3f{
 let fault:f32=fieldValue(.004*x+.006*z,.011*z+.003*y);
 let bed:f32=h*.016+.43*fault+.11*grain;
 let iron:f32=fieldValue(bed,3.41+seams*.43);
 let vein:f32=fieldValue(4.1*bed,7.82+.29*seams);
 let fines:f32=fieldValue(13.7*bed,.44*grain);
 let outcrop:f32=smoothstep(.32,.77,iron*.66+vein*.34);
 let s:f32=.051*x+.037*z+.23*fault+.001*y;
 let streak:f32=fieldValue(s,y*.0041+z*.009);
 let runoff:f32=smoothstep(.56,.82,.72*streak+.28*fieldValue(3.7*s,z*.014+.006*y));
 let varnish:f32=runoff*(1.-slope)*(.36+.64*seams);
 let sandstoneRed:f32=.284+.186*outcrop+.086*iron;
 let pale:f32=.3*slope+.16*smoothstep(.35,.72,vein+.26*(grain-.5));
 let brightness:f32=(1.-.52*varnish)*(1.+.23*(fines-.5)*(1.-smoothstep(1.1,7.,px)));
 return vec3f(brightness*(sandstoneRed+.24*pale),brightness*(.086+.095*iron+.29*pale),brightness*(.048+.044*vein+.20*pale+.021*varnish));
}
// Intersect a continuous extrusion inside its existing conservative box.
// x,y are measured at the near face in the part's own coordinate frame.
// Return distance from that face and the normal in the transverse plane.
// A zero distance preserves a flat end cap. Negative means a clean miss.
fn stockProfile(x:f32,y:f32,dx:f32,dy:f32,w:f32,h:f32,wire:bool)->vec3f{
 let miss:vec3f=vec3f(-1.,0.,0.);
 if(wire){
   if(x*x+y*y<=w*w){return vec3f(0.,0.,0.);}
   let speed:f32=dx*dx+dy*dy;
   if(speed<.00000000000001){return miss;}
   let centre:f32= -(x*dx+y*dy)/speed;
   let u:f32=x+centre*dx;
   let nearestY:f32=y+centre*dy;
   let chord:f32=w*w-u*u-nearestY*nearestY;
   if(chord<=0.){return miss;}
   let t:f32=centre-sqrt(chord/speed);
   if(t<0.){return miss;}
   return vec3f(t,(x+t*dx)/w,(y+t*dy)/w);
 }
 let bevel:f32=min(.0016,.18*min(w,h));
 let excess:f32=abs(x)+abs(y)-(w+h-bevel);
 if(excess<=0.){return vec3f(0.,0.,0.);}
 let nx:f32=select(-1.,1.,x>=0.);
 let ny:f32=select(-1.,1.,y>=0.);
 let approach:f32= -(nx*dx+ny*dy);
 if(approach<=0.){return miss;}
 let t:f32=excess/approach;
 if(abs(x+dx*t)>w+.0000002||abs(y+dy*t)>h+.0000002){return miss;}
 return vec3f(t,.70710678*nx,.70710678*ny);
}
// Six flush fasteners are part of one addressed deck board. The opening,
// steel head and dark drive stay fixed in the transverse saw coordinates.
// No triangle, map entry or per-bolt texture has to go over the bus.
fn deckX(x:f32)->f32{return x-.94*floor(x/.94+.5);}
fn deckZ(z:f32)->f32{return z-select(-.054,.054,z>0.);}
fn deckMetal(x:f32,y:f32,z:f32)->f32{
 let a:f32=deckX(x);
 let b:f32=deckZ(z);
 return select(0.,1.,y>.0116&&a*a+b*b<=.000025);
}
fn deckSeat(x:f32,z:f32,dx:f32,dy:f32,dz:f32)->vec3f{
 let a:f32=deckX(x);
 let b:f32=deckZ(z);
 let radius:f32=.00565;
 let gap:f32=radius*radius-a*a-b*b;
 if(gap<=0.||dy>=0.){return vec3f(0.,0.,0.);}
 let base:f32= -.00032/dy;
 let slope:f32=a*dx+b*dz;
 let speed:f32=dx*dx+dz*dz;
 if(base*(2.*slope+speed*base)<=gap){return vec3f(base,0.,0.);}
 let chord:f32=sqrt(slope*slope+gap*speed);
 var t:f32=0.;
 if(slope>=0.){t=gap/(chord+slope);}else{t=(chord-slope)/speed;}
 return vec3f(t,-(a+t*dx)/radius,-(b+t*dz)/radius);
}
// Turned head with an annular bevel and a stamped drive. Slopes are
// evaluated in the same coordinates as the displacement of the seat.
fn driveFinish(x:f32,z:f32,key:f32,px:f32)->vec3f{
 let a:f32=deckX(x);
 let b:f32=deckZ(z);
 let angle:f32=fract(key/512.)*6.28318531+(x-a)*9.+(z-b)*66.;
 let cs:f32=cos(angle);
 let sn:f32=sin(angle);
 let u:f32=cs*a+sn*b;
 let w:f32=cs*b-sn*a;
 let slot:f32=max(min(abs(u),abs(w))-.00054,max(abs(u),abs(w))-.00272);
 let edge:f32=.00007+min(.0025,px)*.54;
 let rim:f32=sqrt(a*a+b*b+.000000000001);
 let cut:f32=smoothstep(-edge,edge,slot);
 let dull:f32=smoothstep(.00452-edge,.00511+edge,rim);
 let band:f32=1.-smoothstep(.00031,.00287,px);
 let mark:f32=fieldValue(2441.*a,1094.*b)-.5;
 let tool:f32=band*(.86-abs(cut-.5)*1.72);
 let small:f32=abs(u)-abs(w);
 let dx:f32=select(0.,select(tool,-tool,u>=0.),small<0.);
 let dy:f32=select(select(tool,-tool,w>=0.),0.,small<0.);
 let tilt:f32=band*(46.+.54*dull/rim+11.*sin(rim*2741.)+14.*mark);
 let gain:f32=mix(.84,(.065+.935*cut)*(1.-.43*dull)+.081*mark,band);
 return vec3f(a*tilt+dx*cs-dy*sn,b*tilt+dy*cs+dx*sn,gain);
}
// Six outer lays. The neutral cylinder remains the collision envelope.
// Only the resolvable share of a helix contributes a directional slope.
fn strandFinish(x:f32,y:f32,z:f32,key:f32,px:f32)->vec3f{
 let band:f32=1.-smoothstep(.00058,.0062,px);
 if(band==0.){return vec3f(0.,0.,1.);}
 let theta:f32=atan2(y,x);
 let turn:f32=6.*theta-z*399.+fract(key/1024.)*6.28318531;
 let joint:f32=smoothstep(.47,.978,cos(turn));
 let micro:f32=(1.-smoothstep(.00016,.00096,px))*sin(turn*5.+64.*z);
 let rough:f32=sin(turn)*(.114+.24*joint)+.047*micro;
 return vec3f(band*rough,-.399*band*rough,1.+band*(.068-.34*joint+.044*micro));
}
// A flat-sawn board cuts a continuous three-dimensional growth field.
// a follows the trunk, b is the width, c the cut height, all in metres.
// The same pith, early/late wood and branch knots reach every cut face.
// Resolve narrow pores only when the ray footprint can distinguish them.
// Return diffuse gain and slopes along/across the grain.
fn sawnBoard(a:f32,b:f32,c:f32,key:f32,px:f32)->vec3f{
 let batch:f32=fract(key/4194304.);
 let cut:f32=fract(key/4096.);
 let salt:f32=fract(key/512.)*57.;
 let pitch:f32=131.+84.*cut;
 let diffuse:f32=.655+.135*(batch-.5);
 if(px>.15){return vec3f(diffuse,0.,0.);}
 let u:f32=a+salt*.0625;
 let pith:f32=b+.29*(cut-.5)+.016*(fieldValue(.73*u,salt)-.5);
 let lift:f32=c+.093+.115*batch+.013*(fieldValue(salt,.46*u)-.5);
 let r:f32=sqrt(pith*pith+lift*lift+.000001);
 let warp:f32=fieldValue(u*2.8,r*19.+salt);
 let axis:f32=a+.34*salt;
 let segment:f32=floor(axis);
 let dx:f32=fract(axis)-.31-.38*fieldValue(salt,segment);
 let dy:f32=b+.16*(fieldValue(segment+31.,salt)-.5);
 let q:f32=dx*dx*.42+dy*dy;
 let size:f32=.00012+.00076*fieldValue(segment,salt+31.);
 let knot:f32=(1.-smoothstep(1.,11.,q/size))*smoothstep(.32,.55,fieldValue(segment+4.,salt));
 let core:f32=knot*(1.-smoothstep(.21,1.,q/size));
 let fibreBend:f32=fieldValue(u*4.12,73.*r+salt);
 let ring:f32=r*pitch+1.42*warp+2.5*knot+.87*fibreBend;
 let flat:f32=1.-smoothstep(.035,.15,px);
 let finish:f32=1.-smoothstep(.001,.011,px);
 let ridge:f32=sin(6.28318531*ring);
 let late:f32=smoothstep(.23,.96,ridge);
 var value:f32=diffuse*(1.+flat*(.29*(warp-.5)-.58*core+.16*knot));
 // Leached fibres turn pale, while interrupted checks collect dirt.
 let exposure:f32=fieldValue(.98*u+salt,47.*b+1.7*warp);
 value*=1.+finish*.286*(.31-late)+flat*.237*(exposure-.5);
 var tiltA:f32=.006*finish*(warp-.5);
 var tiltB:f32=.039*finish*ridge*pith/r;
 if(px<.009){
   let fibres:f32=(b+.48*c)*495.+ring*.89+salt+1.18*fibreBend;
   let checkLine:f32=abs(fract(.135*fibres+.45*warp)-.5);
   let split:f32=smoothstep(.65,.92,fieldValue(4.4*u,63.*b+salt))*(1.-smoothstep(.017,.093,checkLine));
   value*=1.-.59*split*(1.-smoothstep(.00038,.003,px));
   let ray:f32=fieldValue(12.*u,fibres);
   let grain:f32=(1.-smoothstep(.001,.009,px))*(ray-.5);
   value*=1.+.31*grain;
   tiltB+=.091*grain;
   if(px<.0021){
     let fleck:f32=fieldValue(84.*u,3.8*fibres+ray);
     let pores:f32=(1.-smoothstep(.00019,.0021,px))*(fleck-.5);
     value*=1.+.22*pores;
     tiltA+=.032*pores;
     tiltB+=.081*pores;
   }
 }
 return vec3f(value,tiltA,tiltB);
}
// Where tyres run, from 0 to 1, with x from the middle of the road and half its width, in metres.
fn wheelPath(x:f32,half:f32)->f32{
 let lane:f32=half/max(1.,floor(half/3.3+.5));
 let place:f32=abs(fract(abs(x)/lane)-.5)*lane-.86;
 return 1.-smoothstep(.12,.52,abs(place));
}
// How wet a street is at one place while it dries. High ground and wheel paths go first.
fn dampness(broad:f32,grain:f32,wet:f32,path:f32)->f32{
 return min(1.,max(0.,2.4*wet-1.4*(.2+.95*broad+.22*(grain-.5)+.42*path)));
}
// Pores fill before low points connect. Broad depressions stay mirror-like,
// while a thinner film over aggregate inherits the slope of the pavement.
// level: the height up to which the hollows are full, where the heights have a mean of 1/2
// and a spread of 1/7, rate: how thick the drops come. kerb: metres to the gutter, below 0
// where there is none. Keep resolved slopes apart from the mean square slope of
// finer facets. At grazing angles the eye sees only some of those facets.
struct RoadFilm{x:f32,z:f32,cover:f32,mss:f32}
fn pooledFilm(x:f32,z:f32,broad:f32,grain:f32,fine:f32,sx:f32,sz:f32,px:f32,wet:f32,t:f32,level:f32,rate:f32,kerb:f32)->RoadFilm{
 let trough:f32=fieldValue(1.42*x+.81*z,1.26*z-.73*x);
 var height:f32=.59*broad+.28*trough+.1*grain+.03*fine;
 if(kerb>=0.){height+=.1*smoothstep(.1,2.6,kerb)-.13*(1.-smoothstep(0.,.55,kerb));}
 let filterWidth:f32=.02+min(.2,.32*px);
 let pool:f32=smoothstep(height-filterWidth,height+filterWidth,level);
 let cover:f32=mix(.55*wet*wet,1.,pool);
 // Between the pools the film follows the stone: slopes near 1/5 draw lights into streaks.
 let scale:f32=mix(.16,.0016,pool);
 let lost:f32=.15*(1.-pool)*smoothstep(.003,.05,px)+.0022;
 var a:f32=scale*(sx+.38*(grain-.5));
 var b:f32=scale*(sz+.38*(fine-.5));
 if(px<.042&&pool>.01&&rate>0.){
   // Finite, decaying capillary rings. Each wave dies before it can touch
   // the cell edge. A new impact gets its own position on the next cycle.
   let u:f32=2.4*x+.7*z;
   let v:f32=2.4*z-.7*x;
   let i:f32=floor(u);
   let j:f32=floor(v);
   let phase:f32=t*1.82+fieldValue(i,j)*21.;
   let age:f32=fract(phase);
   if(fieldValue(i+3.*floor(phase),j-7.*floor(phase))<rate){
     let du:f32=fract(u)-.36-.28*fieldValue(i+floor(phase),j+73.);
     let dv:f32=fract(v)-.36-.28*fieldValue(i-15.,j+floor(phase));
     let r:f32=sqrt(du*du+dv*dv+.00001);
     let radius:f32=r-.338*age;
     let window:f32=smoothstep(0.,.09,age)*(1.-smoothstep(.39,.99,age))*(1.-smoothstep(.27,.35,r));
     let ripple:f32=.013*pool*window*(1.-smoothstep(.006,.042,px))*sin(79.*radius)/(r*(1.+380.*radius*radius));
     a+=ripple*(.96*du-.28*dv);
     b+=ripple*(.28*du+.96*dv);
   }
 }
 return RoadFilm(a,b,cover,2.*lost*lost);
}
// How much of a surface snow of this depth hides, from 0 to 1 at most: a thin one lies in patches,
// and a slope steeper than 50 degrees keeps none. up: how far the surface looks up.
fn snowOn(up:f32,depth:f32,x:f32,z:f32)->f32{
 let rough:f32=.62*fieldValue(1.3*x+.4*z,1.3*z-.4*x)+.38*fieldValue(9.1*x-3.*z,9.1*z+3.*x);
 return smoothstep(0.,.4,80.*depth-1.1*rough)*smoothstep(.46,.8,up+.16*(rough-.5)+min(.08,depth));
}
// What wheels and feet leave of it. busy: how many of them there are, path: where they go.
fn snowWorn(busy:f32,path:f32,x:f32,z:f32)->f32{
 return min(1.,max(0.,busy*(.45+1.3*path*path)-.75*fieldValue(.8*x-.3*z,.8*z+.3*x)-.35*fieldValue(6.3*x,6.3*z)));
}
// A rib lies on each axis and diagonal in the canopy's own frame.
// Distances are in metres so that a seam narrows to its mean coverage
// even where all eight ribs converge. Resolve the weave and beads only
// while the footprint is small enough. x,z on the cap are expanded
// towards the hem to follow the extra length over the curve.
struct Parasol{gain:f32,piping:f32,depth:f32,gx:f32,gz:f32}
fn parasol(p:vec3f,h:f32,key:f32,px:f32,rain:f32)->Parasol{
 let x:f32=abs(p.x);let z:f32=abs(p.z);
 let gap:f32=min(min(x,z),.70710678*abs(x-z));
 let width:f32=max(.00045,px);
 let rib:f32=max(0.,min(1.,(.004-gap)/width+.5)-max(0.,.5-(gap+.004)/width));
 let tape:f32=max(0.,min(1.,(.010-p.y)/width+.5)-max(0.,.5-(.010+p.y)/width));
 let edge:f32=1.-smoothstep(.002,.019+width,gap);
 let alt:f32=select(-1.,1.,(p.x*p.z>0.)!=(x>z))*smoothstep(0.,width,gap);
 var gain:f32=(.948+.052*alt-.087*edge)*(1.-.69*rib);
 let pipe:f32=tape*(.44-.26*rib);
 var gx:f32=0.;var gz:f32=0.;
 if(px<.006){
   let arc:f32=(1.25-.36*p.y/h)*85.;
   let u:f32=p.x*arc+193.+48.*key;let v:f32=p.z*arc+152.;
   let site:u32=hash32(u32(u)+4099u*u32(v));
   let dx:f32=fract(u)-.24-.52*unit(site);
   let dz:f32=fract(v)-.24-.52*unit(site+1u);
   let r:f32=.04+.17*unit(site+2u);
   let bead:f32=rain*(1.-smoothstep(.0005,.006,px))*max(0.,1.-(dx*dx+dz*dz)/(r*r));
   gx=dx*bead*5.5;gz=dz*bead*5.5;
   let weave:f32=sin(4012.*p.x)*sin(3982.*p.z);
   gain*=1.+.14*weave*(1.-smoothstep(.0002,.0014,px))-.28*bead;
 }
 return Parasol(gain,pipe,3.3+5.*rib+1.9*tape,gx,gz);
}
// The painted iris and aperture lie under one uninterrupted tear film.
// The local horizontal radius is 1.25 times the vertical. Foreshorten
// the disc as the gaze turns, then filter both edges in eye radii.
fn eyeFilm(x:f32,y:f32,z:f32,dye:vec3f,code:f32,px:f32)->vec3f{
 let k:u32=u32(-code);
 let u:f32=(f32(k&511u)-256.)/448.;
 let tilt:f32=(f32((k>>9u)&511u)-256.)/512.;
 let pupil:f32=.085+.0037*f32((k>>18u)&63u);
 let a:f32=(1.25*x-u)/sqrt(1.-u*u);
 let b:f32=(y-tilt)/sqrt(1.-tilt*tilt);
 let r:f32=sqrt(a*a+b*b);
 let w:f32=.55*px;
 let iris:f32=(1.-smoothstep(.462-w,.493+w,r))*smoothstep(.29,.66,z);
 let surround:f32=smoothstep(.382-w,.478+w,r);
 let streak:f32=sin(37.*atan2(b,a)+5.*r)*(1.-smoothstep(.017,.053,px));
 let fibre:f32=(1.-.73*surround)*(2.24+.55*streak)*smoothstep(pupil-.012-w,pupil+.012+w,r);
 let shadow:f32=1.-.43*smoothstep(-.16,.41,y)-.19*smoothstep(.35,.9,abs(x));
 let base:f32=.58*(1.-iris)*shadow;
 let glint:f32=fibre*iris*shadow;
 return vec3f(.004+base+glint*dye.x,.003+.91*base+glint*dye.y,.003+.84*base+glint*dye.z);
}
// Eight ribs on the original half ellipsoid. Each pair of opposite
// panels lies on one quadric. In plan, move 71% of the way from a
// circle to a straight edge between adjacent ribs, in squared radius.
// The intersection of the four intervals leaves the stitched octagon.
// p is already shifted to the nearest point in unit-sphere space.
fn canopyTime(p:vec3f,d:vec3f,near:f32)->f32{
 let A:f32=.29*(d.x*d.x+d.z*d.z)+d.y*d.y;
 let B:f32=.29*(d.x*p.x+d.z*p.z)+d.y*p.y;
 let C:f32=.29*(p.x*p.x+p.z*p.z)+p.y*p.y-1.;
 var loT:f32=-1.e15;var hiT:f32=1.e15;
 for(var i:i32=0;i<4;i++){
   let x:f32=select(1.,.41421356,i>1);
   let z:f32=select(.41421356,1.,i>1)*select(-1.,1.,(i&1)==0);
   let e:f32=x*d.x+z*d.z;let f:f32=x*p.x+z*p.z;
   let a:f32=A+.71*e*e;let b:f32=B+.71*e*f;
   let delta:f32=b*b-a*(C+.71*f*f);
   if(delta<0.){return 1.e15;}
   let span:f32=sqrt(delta);
   loT=max(loT,(-b-span)/a);hiT=min(hiT,(-b+span)/a);
 }
 if(hiT<loT){return 1.e15;}
 if(loT>=near&&p.y+d.y*loT>=0.){return loT;}
 if(hiT>=near&&p.y+d.y*hiT>=0.){return hiT;}
 return 1.e15;
}
fn canopyGradient(p:vec3f)->vec3f{
 let wide:bool=abs(p.x)>abs(p.z);
 let a:f32=select(.41421356,1.,wide)*select(-1.,1.,p.x>=0.);
 let b:f32=select(1.,.41421356,wide)*select(-1.,1.,p.z>=0.);
 let w:f32=.71*(a*p.x+b*p.z);
 return vec3f(.29*p.x+w*a,p.y,.29*p.z+w*b);
}
// The heading is the direction of the packed pair, the sine of
// the tilt is its length minus two. Keep the heading even when the
// umbrella is level, or a windless day would rotate its panels.
fn rainOnCanopy(x:vec3f,d:vec3f,nx:f32,nz:f32,radius:f32)->bool{
 let norm2:f32=sqrt(nx*nx+nz*nz);
 let c:f32=nz/norm2;let s:f32=nx/norm2;
 let a:f32=norm2-2.;let b:f32=sqrt(max(0.,1.-a*a));
 let z:f32=d.x*s+d.z*c;let h:f32=x.x*s+x.z*c;
 let k:f32=.495/.183;
 let D:vec3f=vec3f((d.x*c-d.z*s)/radius,(b*d.y+a*z)*k/radius,(b*z-a*d.y)/radius);
 let P:vec3f=vec3f((x.x*c-x.z*s)/radius,(b*x.y+a*h)*k/radius,(b*h-a*x.y)/radius);
 let t:f32=-(P.x*D.x+P.y*D.y+P.z*D.z)/(D.x*D.x+D.y*D.y+D.z*D.z);
 let m:vec3f=vec3f(P.x+t*D.x,P.y+t*D.y,P.z+t*D.z);
 return m.x*m.x+m.y*m.y+m.z*m.z<=1.&&canopyTime(m,D,-t)<1.e14;
}
// Integral of (1-r²)² in the ellipsoid of one breath. Parameterize
// each chord by [-1,1] and clip to the eye and the first solid.
// Normalized to unit depth looking down the long axis through the centre.
fn breathCDF(t:f32)->f32{
 let x:f32=max(-1.,min(1.,t));
 return x*(.9375+x*x*(.1875*x*x-.625));
}
fn breathDepth(o:vec3f,d:vec3f,reach:f32,axial:f32,r:f32,yaw:f32)->f32{
 let u:f32=sin(yaw);let v:f32=cos(yaw);
 let k:f32=r*r/(axial*axial)-1.;
 let a:f32=u*d.x+v*d.z;
 let b:f32=1.+k*a*a;
 let t:f32=-(o.x*d.x+o.y*d.y+o.z*d.z+k*a*(u*o.x+v*o.z))/b;
 let x:f32=o.x+t*d.x;let y:f32=o.y+t*d.y;let z:f32=o.z+t*d.z;
 let f:f32=u*x+v*z;
 let g:f32=r*r-x*x-y*y-z*z-k*f*f;
 if(g<=0.){return 0.;}
 let h:f32=sqrt(g/b);
 let q:f32=g/(r*r);
 return q*q*h/axial*(breathCDF((reach-t)/h)-breathCDF(-t/h));
}
// A plume is a chain of six soft balls that rise, widen, fade and go with the wind. Any
// moment can be asked for. a: how old this ball is, 0 to 1, now: how many went before it.
// o: the eye from the foot of the plume, d: the ray. How much of the light it takes away.
fn puffDepth(ox:f32,oy:f32,oz:f32,d:vec3f,reach:f32,a:f32,now:f32,rise:f32,size:f32,wx:f32,wz:f32,key:f32)->f32{
 let away:f32=a*a*rise*.7;
 let r:f32=size*(.4+1.5*a);
 let x:f32=wx*away+size*(fieldValue(key+3.7*a,now)-.5)-ox;
 let y:f32=rise*a*(1.6-.6*a)-oy;
 let z:f32=wz*away+size*(fieldValue(key+3.7*a,now+57.)-.5)-oz;
 let s:f32=x*d.x+y*d.y+z*d.z;
 let qx:f32=d.x*s-x;let qy:f32=d.y*s-y;let qz:f32=d.z*s-z;
 let b:f32=(qx*qx+qy*qy+qz*qz)/(r*r);
 if(b>5.||s< -r){return 0.;}
 let u0:f32=(qx*d.z-qz*d.x)/r;let v0:f32=qy/r;
 let n:f32=.6*fieldValue(1.3*u0+now*7.3+key,1.3*v0-1.1*a)+.4*fieldValue(3.6*u0-now*3.1,3.6*v0+key-2.3*a);
 return exp(-1.4*b)*smoothstep(.22,.74,n+.25*exp(-3.*b))*smoothstep(0.,.1,a)*(1.-a)*smoothstep(-r,r,reach-s)*smoothstep(-r,r,s)*1.9/(.6+1.8*a);
}
// A finite column in coordinates attached to the fuel. Integrate its
// emissivity and extinction only between the eye and the first solid.
// The shear is the mean wind. Smaller eddies are carried up the column
// on a buoyancy time scale proportional to the square root of its size.
struct Flame{red:f32,green:f32,blue:f32,left:f32}
fn flameLight(o:vec3f,d:vec3f,reach:f32,rise:f32,size:f32,wx:f32,wz:f32,key:f32,t:f32,thick:f32)->Flame{
 var light:Flame=Flame(0.,0.,0.,1.);
 let y:f32=o.y/rise;let b:f32=d.y/rise;
 let x:f32=o.x/size-.23*wx*y;let a:f32=d.x/size-.23*wx*b;
 let z:f32=o.z/size-.23*wz*y;let c:f32=d.z/size-.23*wz*b;
 let m:f32=a*a+b*b+c*c;
 let at:f32=-(x*a+(y-.48)*b+z*c)/m;
 let u:f32=x+a*at;let v:f32=y+b*at-.48;let w:f32=z+c*at;
 let r:f32=.86-u*u-v*v-w*w;
 if(r<=0.){return light;}
 let halfSpan:f32=sqrt(r/m);
 let near:f32=max(0.,at-halfSpan);let far:f32=at+halfSpan;
 if(near>=min(reach,far)){return light;}
 // Occluders truncate the last interval only. Sliding a spark
 // through the volume must leave every nearer sample in place.
 // Concentrate the quadrature about closest approach with a monotone
 // cubic. At both ends of the chord the density has already fallen.
 var end:f32=near;
 let wind:f32=t/sqrt(max(.08,rise));
 for(var j:i32=0;j<76;j++){
   let start:f32=end;
   let p:f32=f32(j+1)/76.;
   end=near+(far-near)*p*(1.-0.8*(1.-p)*(2.*p-1.));
   let width:f32=min(end,reach)-start;
   if(width<=0.){break;}
   let open:f32=width/size*thick;
   let s:f32=start+.5*width;
   let h:f32=y+s*b;
   if(h< -.075||h>1.23){continue;}
   let X:f32=x+s*a;let Z:f32=z+s*c;
   // A corrugated rising sheet, fed in tongues along the edge of
   // the bed. Lateral eddies convect the same fold up the column.
   // Even the largest bend moves a point by at most bend / sqrt(2).
   // The outermost possible burning radius squared is bounded
   // by this line throughout the height interval above.
   if(X*X+Z*Z>.58+.23*h){continue;}
   let drift:f32=h-.93*wind;
   let bend:f32=.15+.49*h;
   let U:f32=X+bend*(fieldValue(2.5*Z+key,3.2*drift)-.5);
   let V:f32=Z+bend*(fieldValue(2.5*X-key,3.2*drift+17.)-.5);
   let body:f32=U*U+V*V;
   // Below the lower ignition threshold the sheet neither absorbs
   // nor emits. After each octave, bound every finer one by half
   // its amplitude before evaluating another value of the field.
   var margin:f32=.392-.624*h-2.41*body;
   if(margin<=-.636){continue;}
   let curl:f32=fieldValue(5.7*U+key+2.7*V,2.61*drift+4.6*V);
   margin+=.64*(curl-.5);
   if(margin<=-.316){continue;}
   let fold:f32=fieldValue(10.4*V-6.9*U,4.8*drift+key-2.6*U-1.84*curl);
   margin+=.36*(fold-.5);
   if(margin<=-.136){continue;}
   let rag:f32=fieldValue(26.8*U+12.1*V+1.3*fold,9.*drift-7.2*V-2.*curl);
   let gas:f32=margin+.22*(rag-.5);
   let soot:f32=smoothstep(-.026,.075,gas)*smoothstep(-.075,.14,h)*(1.-smoothstep(.85,1.23,h));
   let edge:f32=1.-smoothstep(.016,.13,abs(gas-.055));
   let hot:f32=smoothstep(.01,.45,gas+.091*(fold-.5));
   let layer:f32=1.-exp(-open*soot*(1.48+4.1*edge));
   let energy:f32=light.left*layer*(.38+.62*smoothstep(-.025,.108,gas));
   light.red+=energy*(10.+9.*edge);
   light.green+=energy*(.32+8.3*hot+1.35*edge);
   light.blue+=energy*(.024+2.94*hot*hot+.07*edge);
   light.left*=1.-layer;
 }
 return light;
}
// Project the clipped flight interval of each nozzle onto the image.
// Integrate a finite column, rather than adding the two end caps at
// every join. Advection uses the clock at emission. See dist/nozzle.js.
fn jetDepth(o:vec3f,d:vec3f,reach:f32,rise:f32,size:f32,wx:f32,kind:f32,key:f32,t:f32,window:f32)->f32{
 let ring:bool=key>=64.&&key<128.;let single:bool=key>=192.;
 let spray:bool=key>=128.&&!single;
 // A parabola launched before a gust retains its earlier acceleration.
 // The part of its shift due to later winds is in the supplied origin.
 let wind:f32=select(wx,8.*(kind-4.25),kind>4.);
 let nx:f32=.085*wind*8.*rise/9.81;let nz:f32=-.36*nx;
 let flight:f32=sqrt(8.*rise/9.81);
 let high:f32=floor(window/4096.);
 let young:f32=(window-4096.*high)/4095.;
 let old:f32=high/4095.;
 if(old<=young){return 0.;}
 let step:f32=(old-young)/16.;
 var depth:f32=0.;
 for(var i:i32=0;i<8;i++){
   let phase:f32=key+f32(i)*1.731;
   let angle:f32=select(.7853981634*f32(i),193.57079633-key,single);
   let start:f32=select(select(0.,.565,ring),2.46153846,single)*size;
   let radius:f32=select(select(.49,.16,spray),0.,single)*size;
   let travel:f32=select(radius-start,-.78*start,ring);
   let vx:f32=travel*cos(angle);let vz:f32=travel*sin(angle);
   let x:f32=start*cos(angle)-o.x;let z:f32=start*sin(angle)-o.z;
   // Project the arc onto a horizontal axis perpendicular to the
   // view. All chords lie in the convex hull of these three quadratic
   // Bezier ordinates. Enlarge it by two radii at the oldest end.
   let base:f32=x*d.z-z*d.x;let slope:f32=vx*d.z-vz*d.x;let curve:f32=nx*d.z-nz*d.x;
   let left:f32=base+young*(slope+young*curve);
   let right:f32=base+old*(slope+old*curve);
   let mid:f32=base+.5*(young+old)*slope+young*old*curve;
   let pad:f32=size*(.0081+.02*old+.092*old*old)*select(1.,2.,single||spray);
   if(min(left,min(mid,right))>pad||max(left,max(mid,right))< -pad){
     if(single){break;}
     continue;
   }
   for(var j:i32=0;j<16;j++){
     let a:f32=young+step*f32(j);let b:f32=a+step;
     let X:f32=x+a*(vx+a*nx);let Y:f32=4.*rise*a*(1.-a)-o.y;let Z:f32=z+a*(vz+a*nz);
     let U:f32=step*(vx+(a+b)*nx);let V:f32=step*4.*rise*(1.-a-b);let W:f32=step*(vz+(a+b)*nz);
     let s:f32=X*d.x+Y*d.y+Z*d.z;let l:f32=U*d.x+V*d.y+W*d.z;
     let u:f32=X-s*d.x;let v:f32=Y-s*d.y;let w:f32=Z-s*d.z;
     let dx:f32=U-l*d.x;let dy:f32=V-l*d.y;let dz:f32=W-l*d.z;
     let rr:f32=max(1.e-10,dx*dx+dy*dy+dz*dz);
     let f:f32=-(u*dx+v*dy+w*dz)/rr;
     let along:f32=max(0.,min(1.,f));
     let spot:f32=s+along*l;
     if(spot<=0.||spot>reach){continue;}
     let age:f32=a+step*along;
     let r:f32=size*(.004+.01*age+.046*age*age)*select(1.,2.,single||spray);
     let A:f32=(u+along*dx)/r;let B:f32=(v+along*dy)/r;let C:f32=(w+along*dz)/r;
     let q:f32=A*A+B*B+C*C;
     if(q>4.){continue;}
     let width:f32=sqrt(rr)/r;
     let edge:f32=smoothstep(-1.,1.,width*f)-smoothstep(-1.,1.,width*(f-1.));
     let drops:f32=fieldValue(phase+2.3*(A+B),2.6*C+159.*(age*flight-t));
     let gain:f32=.062+3.2*smoothstep(.39,.88,drops);
     depth+=edge*exp(-1.47*q)*gain/(1.+2.8*age);
   }
   if(single){break;}
 }
 return depth*select(.69,.26,ring);
}
// Where the channel of a flash is at this height, 0 at the ground and 1 in the cloud.
fn boltWay(h:f32,key:f32)->f32{
 return min(1.,5.*h)*(.34*(fieldValue(2.7*h,key)-.5)+.13*(fieldValue(9.*h,key+37.)-.5)+.05*(fieldValue(33.*h,key+71.)-.5));
}
// The brightness of a flash beside the light that it throws on the street. x: how far to
// the right of its foot, h: how high, both in heights of the cloud. px: a pixel in them.
fn boltShape(x:f32,h:f32,key:f32,px:f32)->f32{
 if(h<0.||h>1.15){return 0.;}
 let wide:f32=.0022+.6*px;
 let off:f32=abs(x-boltWay(h,key));
 var sum:f32=(1.-smoothstep(0.,2.*wide,off))*.0022/wide+.0011/(.012+off);
 let h1:f32=.48+.3*fieldValue(key,3.);let h2:f32=.3+.3*fieldValue(key,9.);
 if(h<h1&&h>h1-.3){
   let side:f32=abs(x-boltWay(h1,key)-(h1-h)*(.55+.4*fieldValue(key,5.))-.6*boltWay(h1-h,key+111.));
   sum+=.4*(1.-smoothstep(0.,2.*wide,side))*.0022/wide*(1.-(h1-h)/.3);
 }
 if(h<h2&&h>h2-.25){
   let side:f32=abs(x-boltWay(h2,key)+(h2-h)*(.5+.5*fieldValue(key,7.))-.6*boltWay(h2-h,key+151.));
   sum+=.3*(1.-smoothstep(0.,2.*wide,side))*.0022/wide*(1.-(h2-h)/.25);
 }
 return sum*(1.-smoothstep(.96,1.15,h));
}
// Reflected energy of the air-water interface. The analyser angle is
// relative to horizontal for the nearly level surfaces used here.
fn wetFresnel(mu:f32,polar:f32)->f32{
 let w:Dielectric=dielectric(1.,cauchyIndex(1.333,56.),mu);
 if(polar<0.){return .5*(w.rs+w.rp);}
 return mix(w.rp,w.rs,sq(cos(polar)));
}

// Each pin has its own tangent frame. Solve the near root of the local
// sea surface y = -(x*x+z*z)/(2R) without subtracting similar numbers.
fn oceanRange(x:f32,y:f32,z:f32,dx:f32,dy:f32,dz:f32)->f32{
 let a:f32=dx*dx+dz*dz;
 let b:f32=6371000.*dy+x*dx+z*dz;
 let c:f32=12742000.*y+x*x+z*z;
 let disc:f32=b*b-a*c;
 if(b>=0.||c<=0.||disc<0.){return -1.;}
 return c/(sqrt(disc)-b);
}
// Work in one continuous noise field across the local terrain. Land cover
// modulates the grain, while slope and the seasonal snow line are local.
// Root mat between grass shoots. Most coarse mineral soil is covered
// by thatch. Exposed fragments follow both the local soil and finer
// gravel, so an eight-centimetre noise lobe is not a single tan rock.
fn forestFloor(cover:f32,bank:f32,fleck:f32,stone:f32,grit:f32,wet:f32)->vec3f{
 let wear:f32=smoothstep(.61,.91,bank+.19*(fleck-.5));
 let dry:f32=smoothstep(.43,.86,.46*stone+.24*grit+.30*fleck);
 let moss:f32=cover*(1.-.5*wear);
 let bright:f32=.71+.26*fleck+.37*grit-.17*wet;
 let straw:f32=.74*wear+.59*dry;
 let red:f32=.025+.064*moss+.079*straw;
 let green:f32=.047+.107*moss+.024*straw;
 let blue:f32=.016+.019*moss+.007*straw;
 return vec3f(bright*red,bright*green,bright*blue);
}
// A signed contrast band converges to the reflected energy of cut grass
// as the narrow blades merge within a footprint. Retain the same colour
// under indirect illumination when the blade normals are unresolved.
fn mulch(stone:f32,grit:f32,chip:f32)->f32{
 return smoothstep(.633,.799,.48*grit+.41*stone+.11*chip);
}
fn thatch(broad:f32,thin:f32,density:f32,px:f32)->f32{
 let amount:f32=.59*(broad-.023*(1.-smoothstep(.11,.48,9.434*px)))+.68*(thin-.023*(1.-smoothstep(.11,.48,28.6*px))-.0177*(1.-smoothstep(.11,.48,68.31*px)));
 return max(.35,1.+density*amount);
}
fn landPalette(red:f32,green:f32,blue:f32,up:f32,height:f32,region:f32,settled:f32,bank:f32,fleck:f32,turf:f32,wet:f32)->vec3f{
 let grain:f32=.39+.47*fleck+.24*turf+.31*bank;
 let lichen:f32=select(0.,.65,region==3.);
 let stone:f32=1.-smoothstep(.49,.91,up+.17*(fleck-.5));
 let packed:f32=.29*settled*smoothstep(.24,.73,bank+.31*(fleck-.5));
 let mineral:f32=grain*(stone+packed*(1.-stone));
 let snow:f32=smoothstep(-66.,59.,height+138.*(bank-.5)+57.*(turf-.5)+24.*(fleck-.5))*smoothstep(.38,.81,up);
 let soil:f32=(1.-stone)*(1.-packed);
 let dry:f32=(1.-.24*wet)*(1.-snow);
 let r:f32=mix(red,.226*grain,lichen)*soil+.245*mineral;
 let g:f32=mix(green,.204*grain,lichen)*soil+.198*mineral;
 let b:f32=mix(blue,.119*grain,lichen)*soil+.157*mineral;
 let ice:f32=snow*(.81+.19*fleck);
 return vec3f(r*dry+.84*ice,g*dry+.91*ice,b*dry+.98*ice);
}

// Macro relief in surface coordinates. X is a change in reflectance and
// YZ are slopes. The two closest seeds define a bisector. Measure distance
// to that line rather than to a seed so the gaps have a consistent width.
// Widen the profile and fade unresolved features with the ray footprint.
// dome: how far a plate leans outwards on its way to the border.
fn plateProfile(x:f32,y:f32,px:f32,radius:f32,area:f32,dome:f32)->vec3f{
 if(px>=.62){return vec3f(0.,0.,0.);}
 let u0:f32=fract(x);
 let v0:f32=fract(y);
 var best:f32=9.;
 var next:f32=9.;
 var ax:f32=0.;
 var ay:f32=0.;
 var bx:f32=0.;
 var by:f32=0.;
 var shadeSeed:f32=0.;
 for(var j:i32=-1;j<=1;j++){
   for(var i:i32=-1;i<=1;i++){
     let r:f32=cellSeed(floor(x)+f32(i),floor(y)+f32(j));
     let dx:f32=u0-f32(i)-.17-.66*r;
     let dy:f32=v0-f32(j)-.17-.66*fract(r*173.1);
     let dist:f32=dx*dx+dy*dy;
     if(dist<best){
       next=best; bx=ax; by=ay;
       best=dist; ax=dx; ay=dy; shadeSeed=r;
     }else if(dist<next){
       next=dist; bx=dx; by=dy;
     }
   }
 }
 let invLen:f32=1./sqrt(sq(bx-ax)+sq(by-ay)+.000001);
 // Filter the trough over the ray cone. Conserve its coverage as
 // the width grows, accounting for the finite distance to a cell's
 // outer edge. The mean coverage is measured on this lattice.
 let width:f32=sqrt(sq(radius)+sq(.29*px));
 let signal:f32=radius*(width+.158)/(width*(radius+.158));
 let t:f32=(next-best)*.5*invLen/width;
 let seam:f32=1./(1.+t*t);
 let resolved:f32=1.-smoothstep(.12,.62,px);
 let slope:f32=resolved*signal*3.6*t*seam*seam*invLen;
 let dye:f32=.53*(fract(23.*shadeSeed)-.5)*(1.-signal*seam)-.58*(signal*seam-area);
 return vec3f(resolved*dye,slope*(bx-ax)-dome*resolved*ax,slope*(by-ay)-dome*resolved*ay);
}

fn cellPlate(x:f32,y:f32,px:f32)->vec3f{
 return plateProfile(x,y,px,.047,.228,0.);
}
// Cell walls have finite width even in a perfectly resolved section.
fn cellWall(x:f32,y:f32,px:f32)->vec3f{
 return plateProfile(x,y,px,.065,.29,0.);
}

// Raised veinlets surround small patches of mesophyll. The finer pattern
// appears only when individual epidermal cells (roughly 60 um) resolve.
fn leafLace(x:f32,y:f32,px:f32)->vec3f{
 if(px>=.00086){return vec3f(0.,0.,0.);}
 let warp:f32=fieldValue(410.*x,528.*y);
 let curl:f32=fieldValue(x*1470.,y*1180.)*(1.-smoothstep(.0001,.00055,px));
 let veins:vec3f=cellPlate(730.*x+.65*warp+.17*curl,510.*y-.42*warp+.086*curl,px*730.);
 let cells:vec3f=cellWall(16200.*x+warp,13800.*y+warp,px*8100.);
 return vec3f(-.54*veins.x+.51*cells.x,-.18*veins.y+.092*cells.y,-.13*veins.z+.081*cells.z);
}

// Bark has broken scales, finer longitudinal fibres and small pores. On
// birch the scales open across the limb. Moss obscures the bark below it.
fn barkScale(x:f32,y:f32,px:f32,warp:f32,birch:bool,moss:f32)->vec3f{
 if(px>=.0087){return vec3f(-(1.-.88*moss)*.212*select(.82,.46,birch),0.,0.);}
 let uScale:f32=select(72.,32.,birch);
 let vScale:f32=select(23.,121.,birch);
 let bend:f32=fieldValue(x*108.,y*49.);
 let split:f32=fieldValue(x*343.,y*167.)*(1.-smoothstep(.0005,.0029,px));
 let plates:vec3f=cellPlate(x*uScale+2.*warp+.63*bend+.19*split,y*vScale-.58*bend+.14*split,px*max(uScale,vScale));
 let exposed:f32=1.-.88*moss;
 // The dark wall coverage is already in the bulk pigment. Reserve
 // the high-frequency variation for the filtered plates.
 var tint:f32=exposed*(plates.x-.212)*select(.82,.46,birch);
 var sx:f32=exposed*plates.y*select(.49,.11,birch);
 var sy:f32=exposed*plates.z*select(.16,.39,birch);
 if(moss>.001&&px<.0013){
   let mat:vec3f=cellPlate(x*512.+bend,y*473.-.46*bend,px*512.);
   tint+=moss*(1.19*mat.x+.35*(bend-.5)*(1.-smoothstep(.0003,.0012,px)));
   sx+=moss*.62*mat.y;
   sy+=moss*.57*mat.z;
 }
 if(px<.00039){
   let grain:f32=fieldValue(1830.*x,871.*y);
   let fibre:vec3f=cellWall(x*3200.+6.*bend+.42*grain,y*712.+2.*warp+.25*grain,px*1600.);
   // Integrate over jittered rays with a half-pixel cone radius.
   let pores:vec3f=cellWall(x*17400.+grain,y*13200.+split,px*8700.);
   tint+=exposed*.69*fibre.x+.64*pores.x;
   sx+=exposed*.27*fibre.y+.15*pores.y;
   sy+=exposed*.06*fibre.z+.12*pores.z;
 }
 return vec3f(tint,sx,sy);
}

fn mineralScale(x:f32,y:f32,px:f32)->vec3f{
 let grit:f32=fieldValue(x*1720.,y*1460.)*(1.-smoothstep(.0001,.00053,px));
 let sand:vec3f=cellPlate(x*1100.+.27*grit,y*980.-.16*grit,px*1100.);
 let dust:vec3f=cellPlate(x*8700.+grit,y*9300.,px*9300.);
 return vec3f(.82*sand.x+.41*dust.x,.34*sand.y+.17*dust.y,.3*sand.z+.18*dust.z);
}

// Keep sloping, discontinuous whorls on tall spruce and pine crowns. Only
// the narrow upper volume tapers all the way to the leader. Sample at the
// cell centre so that every ray sees exactly the same set of needles.
fn pineCover(x:f32,y:f32,z:f32,k:f32,leader:f32)->f32{
 let radius2:f32=x*x+z*z;
 let tier:f32=fract(y*(4.61+k)+.79*radius2+.24*x-.34*z+7.*k);
 let plume:f32=1.-abs(2.*tier-1.);
 let reach:f32=.75-.4*y-leader*(.09+.25*y);
 let rim:f32=reach*(.77+.47*plume);
 return (1.-smoothstep(.76,1.12,radius2/(rim*rim+.0001)))*(.68+.32*plume);
}
// The finish of a solid, one text for both ray kernels (optics/interior.py).
// @name is a slot of a substance's row, see SLOTS in optics/substance.py. A new
// substance is a new row there and never a new line here.
//
// Every term swings around zero over its own period and fades before it gets
// narrower than a pixel, so that a surface keeps its measured mean colour from
// any distance. Lengths are metres.

// Where a ray met the solid. u v: along the surface, fu fv: what the pixel
// spans there, cu cv: 0 where one piece goes through and has no joints. a b c:
// the same place inside the block, a along its grain. face: 0 shows b, 1 shows
// c, 2 goes across the grain, 3 is turned. t and b: directions of u and v.
struct Place{u:f32,v:f32,fu:f32,fv:f32,cu:f32,cv:f32,a:f32,b:f32,c:f32,face:i32,tx:f32,ty:f32,tz:f32,bx:f32,by:f32,bz:f32}
// tone: brightness of the units, 1 on average. seam: share of the pixel that is
// joint. gu gv: slope of the relief. lost: variance of the slopes that a pixel
// is too wide to show. They still blur what a glossy surface mirrors. sun: the
// sunlight on it, compared with a flat piece.
struct Finish{tone:f32,seam:f32,gu:f32,gv:f32,lost:f32,sun:f32}

fn axisOf(p:vec3f,i:i32)->f32{
 return select(select(p.z,p.y,i==1),p.x,i==0);
}
fn axisUnit(i:i32,s:f32)->vec3f{
 return vec3f(select(0.,s,i==0),select(0.,s,i==1),select(0.,s,i==2));
}
fn placeOn(u:f32,v:f32,cu:f32,cv:f32,a:f32,b:f32,c:f32,face:i32,t:vec3f,s:vec3f,d:vec3f,cosine:f32,px:f32)->Place{
 // Straight on, a pixel is as wide as it is high.
 let f:vec3f=fieldFootprint(dot(d,t),dot(d,s),cosine,px);
 return Place(u,v,max(px,f.x),max(px,f.y),cu,cv,a,b,c,face,t.x,t.y,t.z,s.x,s.y,s.z);
}
// Without units a ground goes on from one piece of street to the next.
fn laidOut(id:u32)->bool{return aspect(id,26)>0.;}
// Lane lines are painted on asphalt and concrete only.
fn paintedGround(id:u32)->f32{return aspect(id,7);}
// Stones and slabs are cut to size: up to two and a half units are one piece.
fn jointed(cut:bool,unit:f32,extent:f32)->f32{return select(1.,0.,cut&&extent<2.5*unit);}
// The chart of a street (kind 3), a box, a hull, an ellipsoid (kind 9), a turned
// solid or a limb (kinds 22 and 24, axis: see turnedFrame) in its own frame. Wood and
// veined stone are cut from one block, so their pattern goes on inside.
// Everything else is laid around the sides, course by course from the bottom.
fn placeSolid(id:u32,kind:i32,axis:i32,p:vec3f,size:vec3f,n:vec3f,d:vec3f,px:f32)->Place{
 let cosine:f32=abs(dot(n,d));
 // Setts, slabs and boards lie in rows across a street.
 if(kind==3){
   return placeOn(p.x,p.z,1.,1.,p.x,p.z,p.y,0,axisUnit(0,1.),axisUnit(2,1.),d,cosine,px);
 }
 let wood:bool=aspect(id,55)>0.;
 let block:bool=wood||aspect(id,58)>0.;
 let pv:f32=aspect(id,27);
 // Not bricks and small tiles, the beams of a frame, or tiles that overlap.
 let cut:bool=pv>.15&&aspect(id,29)<.02&&aspect(id,38)==0.;
 if(kind==22||kind==24){
   let q:vec3f=turnedFrame(p,axis);
   let x:f32=q.x;
   let y:f32=q.z;
   let axle:vec3f=turnedFrame(vec3f(0.,1.,0.),axis);
   if(abs(dot(n,axle))>.9){
     return placeOn(x,y,select(1.,0.,block),select(1.,0.,block),q.y,y,x,2,turnedFrame(vec3f(1.,0.,0.),axis),turnedFrame(vec3f(0.,0.,1.),axis),d,cosine,px);
   }
   let r:f32=sqrt(x*x+y*y+.000000000001);
   let turn:vec3f=turnedFrame(vec3f(-y/r,0.,x/r),axis);
   let girth:f32=3.14159265*(size.x+size.z);
   // Whole units go around, so that no joint shows where they meet.
   let unit:f32=max(aspect(id,26),aspect(id,39));
   let whole:f32=select(girth,unit*max(1.,floor(girth/max(unit,.0001)+.5)),unit>0.&&!block);
   let round:f32=.159154943*atan2(y,x)*whole;
   if(block){return placeOn(q.y,round,0.,0.,q.y,y,x,3,axle,turn,d,cosine,px);}
   // A drum of a column is one stone up to twice a stone's length across.
   let drums:f32=jointed(cut,pv,2.*size.y);
   return placeOn(round,q.y+size.y-.5*pv,drums*jointed(cut,unit,2.5*size.x),drums,q.y,y,x,3,turn,axle,d,cosine,px);
 }
 let ax:f32=abs(n.x);
 let ay:f32=abs(n.y);
 let az:f32=abs(n.z);
 let face:i32=select(select(2,1,ay>=az),0,ax>ay&&ax>=az);
 let wide:i32=select(2,0,size.x>=size.z);
 if(block){
   // a is the longest side. Slabs of stone stand upright, boards lie along.
   var a:i32=wide;
   var b:i32=select(1,2-wide,size.y<min(size.x,size.z));
   if(wood&&size.y>max(size.x,size.z)){a=1;b=wide;}
   let c:i32=3-a-b;
   let A:f32=axisOf(p,a);
   var B:f32=axisOf(p,b);
   let C:f32=axisOf(p,c);
   // Whole boards fill the width. A narrow piece is one of them.
   let width:f32=2.*axisOf(size,b);
   var ends:f32=1.;
   if(wood){
     if(width>pv){
       let count:f32=max(1.,floor(width/pv+.5));
       B=B*count*pv/width+select(0.,.5*pv,fract(.5*count)<.25);
     }
     ends=select(0.,1.,2.*axisOf(size,a)>1.25*aspect(id,26));
   }
   if(face==a){return placeOn(C,B,0.,1.,A,B,C,2,axisUnit(c,1.),axisUnit(b,1.),d,cosine,px);}
   if(face==b){return placeOn(A,C,ends,0.,A,B,C,1,axisUnit(a,1.),axisUnit(c,1.),d,cosine,px);}
   return placeOn(A,B,ends,1.,A,B,C,0,axisUnit(a,1.),axisUnit(b,1.),d,cosine,px);
 }
 if(face==1){
   return placeOn(axisOf(p,wide),axisOf(p,2-wide),jointed(cut,aspect(id,26),2.*axisOf(size,wide)),jointed(cut,pv,2.*axisOf(size,2-wide)),0.,0.,0.,0,axisUnit(wide,1.),axisUnit(2-wide,1.),d,cosine,px);
 }
 let side:f32=select(-1.,1.,axisOf(n,face)>=0.);
 let half:f32=size.x+size.z;
 let u:f32=select(select(3.*half,half,side>0.)-side*p.z,select(2.*half,0.,side>0.)+side*p.x,face==2);
 return placeOn(u,p.y+size.y-.5*pv,jointed(cut,aspect(id,26),2.*axisOf(size,2-face)),jointed(cut,pv,2.*size.y),0.,0.,0.,0,axisUnit(2-face,select(-side,side,face==2)),axisUnit(1,1.),d,cosine,px);
}
// The chart of a plane in the world: a flat roof, the pitch of a roof, a square.
// Courses run level. The directions are rounded, so that all triangles of one
// plane agree about every tile.
fn placePlane(p:vec3f,n:vec3f,d:vec3f,px:f32)->Place{
 let cosine:f32=abs(dot(n,d));
 let steep:f32=sqrt(n.x*n.x+n.z*n.z);
 if(steep<.05){
   return placeOn(p.x,p.z,1.,1.,p.x,p.z,p.y,0,vec3f(1.,0.,0.),vec3f(0.,0.,1.),d,cosine,px);
 }
 let i:f32=floor(128.*n.x/steep+.5);
 let j:f32=floor(128.*n.z/steep+.5);
 let k:f32=1./sqrt(i*i+j*j);
 let rise:f32=max(1.,floor(256.*steep+.5))/256.;
 let along:f32=(j*p.x-i*p.z)*k;
 let up:f32=p.y/rise;
 return placeOn(along,up,1.,1.,along,up,0.,0,vec3f(j*k,0.,-i*k),vec3f(-n.x*n.y/steep,steep,-n.z*n.y/steep),d,cosine,px);
}
// Mean slope of round threads that lie side by side, over a pixel f wide.
fn threadSlope(x:f32,f:f32)->f32{
 let w:f32=max(.001,f);
 let a:f32=fract(x-.5*w);
 let b:f32=fract(x+.5*w);
 return (b*(b-1.)-a*(a-1.))/w;
}
// How far the sunlight comes down along v on its last metre to the surface.
fn sunFall(at:Place,sun:vec3f,facing:f32)->f32{
 return (at.bx*sun.x+at.by*sun.y+at.bz*sun.z)/max(.001,facing);
}
// key: a number of its own for every solid, 0 where neighbours share a pattern.
// Elongated checks open across the grain, revealing the hot core.
// The cut shows the same fibres in section. Distances are in metres.
struct Hearth{surface:Finish,light:vec3f}
fn hearthFinish(at:Place,code:f32,wood:bool)->Hearth{
 let x:f32=at.u;let y:f32=at.v;
 let px:f32=max(at.fu,at.fv);
 let bend:vec3f=fieldRelief(x*27.,y*39.,px*33.);
 let grit:vec3f=fieldRelief(x*342.,y*419.,px*380.);
 if(!wood){
   let chip:vec3f=fieldRelief((x+.35*y)*132.+.73*bend.x,(y-.35*x)*132.+.73*bend.x,px*138.);
   let joint:f32=(1.-smoothstep(.02,.11,abs(bend.x+.15*chip.x-.55)))*(1.-smoothstep(.002,.021,px));
   let gu:f32=.14*bend.y+.26*chip.y+.19*grit.y;
   let gv:f32=.14*bend.z+.26*chip.z+.19*grit.z;
   let shade:f32=.32*(bend.x-.5)+.69*(chip.x-.5)+.74*(grit.x-.5)-.37*joint;
   return Hearth(Finish(max(.24,1.+shade),0.,gu,gv,.025,1.),vec3f(0.,0.,0.));
 }
 let seam:vec3f=fieldRelief(x*25.+1.7*bend.x,y*216.+1.7*bend.x,px*143.);
 if(code>.65){
   let radius:f32=sqrt(x*x+y*y);
   let visible:f32=1.-smoothstep(.00048,.00293,px);
   let a:f32=1260.*radius+4.8*bend.x+1.38*seam.x+1.9*grit.x;
   let ridge:f32=.25*visible*cos(a)/max(.0001,radius);
   let gu:f32=.17*grit.y+.24*bend.y+ridge*x;
   let gv:f32=.17*grit.z+.24*bend.z+ridge*y;
   return Hearth(Finish(.88+.36*visible*sin(a)+.68*(grit.x-.5)+.4*(bend.x-.5),0.,gu,gv,.02,1.),vec3f(0.,0.,0.));
 }
 let crust:vec3f=cellPlate(y*76.+1.1*bend.x+.39*seam.x,x*21.+.76*bend.x+.16*grit.x,px*52.);
 let fibre:f32=seam.x-.5;
 let gu:f32=.3*crust.z+.21*grit.y+.06*seam.y;
 let gv:f32=.61*crust.y+.21*grit.z+.37*seam.z;
 // Filter this field once, after the nonlinear response below.
 let core:f32=fieldRelief(x*9.,y*32.,0.).x;
 let burnt:f32=1.-smoothstep(.061,.307,abs(x)+.087*(bend.x-.5));
 let dye:f32=.87+1.42*crust.x+.58*fibre+.53*(grit.x-.5);
 let glowing:f32=smoothstep(.18,.55,-crust.x+.235*fibre+.19*(grit.x-.5))+.14*smoothstep(.56,.98,seam.x);
 let levels:u32=u32(code*32768.);
 let power:f32=mix(f32(levels&127u),f32(levels>>7u),smoothstep(-.224,.224,x))/127.;
 // Keep mean emission when a pixel spans several cracks. These two
 // fits average the opening and its square over the seam and grain
 // at a given core brightness. Once the core is also below resolution
 // both converge to the unconditional mean of the field.
 let gain:f32=burnt*sq(power);
 let open:f32=glowing*(.061+2.76*sq(smoothstep(.38,.92,core+.39*fibre)));
 let tilt:f32=.39+1.16*bend.x;
 let far:f32=smoothstep(.014,.05,px);
 let area:f32=mix(tilt*(.0058+.27*sq(smoothstep(.215,.96,core))),.0597,far);
 let hot:f32=mix(sq(tilt)*(.0002+.471*sq(smoothstep(.34,.97,core))),.0664,far);
 let first:f32=gain*(open*tilt+area*smoothstep(.00034,.00640,px));
 let second:f32=sq(gain)*(sq(open*tilt)+hot*smoothstep(.00001,.00512,px));
 let glow:vec3f=vec3f(2.95*first,.083*first+.45*second,.02*second);
 return Hearth(Finish(max(.09,dye),0.,gu,gv,.032,1.),glow);
}
// The common marine mark follows repeated high water and wave
// wash. Height is measured from mean canal level, even under a
// trough. Keep the green belt in place as its wet edge changes.
fn intertidal(along:f32,height:f32,span:f32,joint:f32,rainfall:f32,lift:f32,timber:bool)->vec3f{
 var scale:f32=1.08;
 var amount:f32=.9;
 var stains:f32=0.;
 var grit:f32=0.;
 for(var i:i32=0;i<4;i++){
   let grain:f32=fieldRelief(scale*along,scale*height,scale*span).x-.5;
   stains+=amount*grain;
   grit+=grain;
   scale*=5.83;
   amount*=.57;
 }
 // Height of the common mark today, about 47 cm above mean
 // sea level. Water and salts climb higher in the mortar.
 let reach:f32=.47+.21*stains+.036*joint;
 let w:f32=min(.55,.036+span*.63);
 let green:f32=1.-smoothstep(reach-w,reach+w,height);
 let damp:f32=exp(-max(0.,height-reach)/(.155+.105*rainfall));
 let wet:f32=.31+.69*smoothstep(-.06,.46,height);
 // A reflected long wave doubles the local excursion against a
 // vertical wall. Only travelling packets change the fresh film.
 let edge:f32=.047+.029*grit+select(2.,1.,timber)*lift*(1.-smoothstep(.24,.49,height));
 let film:f32=1.-smoothstep(edge-w,edge+w,height);
 let dark:f32=(1.-.35*damp)*(1.-.33*joint)*(1.-.37*film);
 let patina:f32=green*wet*max(0.,1.+.42*grit)*(1.-.38*film);
 let base:f32=select(.91+.08*stains+.153*grit,1.35+.44*grit,timber);
 let tone:f32=max(.19,base)*dark*(1.-.82*green);
 return bandValue(vec3f(tone+.062*patina,tone+.115*patina,tone+.025*patina));
}
fn finishAt(id:u32,at:Place,key:f32,fall:f32)->Finish{
 var tone:f32=1.;
 var seam:f32=0.;
 var gu:f32=0.;
 var gv:f32=0.;
 var lost:f32=0.;
 var sun:f32=1.;
 // A still blurs a pattern by this formula and once more by the many places in a
 // pixel that it asks for. A moving view asks for one, so its formula has to
 // blur for both, or grain gets crisp and beats against the pixels as soon as
 // the camera moves. Lines are exact in both (lineShare) and take the pixel.
 let wu:f32=fieldBlur(at.fu);
 let wv:f32=fieldBlur(at.fv);
 let ring:f32=aspect(id,55);
 let pu:f32=aspect(id,26);
 let pv:f32=aspect(id,27);
 // The edge of a table top shows the board that lies there.
 var row:f32=0.;
 // The lap of a rolled tile follows its wave.
 var swell:f32=0.;
 let wave:f32=aspect(id,39);
 // Below 1: how round the backs of loose stones are. Above: crystals in a metre
 // of granite. A seventh of them are black mica, two sevenths grey quartz and
 // the rest feldspar.
 let stone:f32=aspect(id,61);
 if(stone>1.){
   let near:f32=1.-smoothstep(.3,1.3,stone*max(wu,wv));
   if(near>0.){
     let r:f32=plateProfile(at.u*stone+key,at.v*stone,0.,.00001,.00006,0.).x;
     tone+=near*select(.315,select(-.21,-.84,r<-.189),r<-.038);
   }
 }
 if(wave>0.){
   let near:f32=1.-smoothstep(.25,1.,wu/wave);
   let crest:f32=aspect(id,40);
   let skew:f32=aspect(id,60);
   let phase:f32=6.28318531*(at.u/wave+.2);
   let s:f32=sin(phase);
   let c:f32=cos(phase);
   gu-=near*crest*(s+4.*skew*s*c);
   // A trough sees less of the sky.
   tone+=.22*near*crest*c;
   lost+=.5*crest*crest*(1.+4.*skew*skew)*(1.-near*near);
   swell=.055*wave*crest*c;
 }
 if(pu>0.){
   let fu:f32=wu/pu;
   let fv:f32=wv/pv;
   let lu:f32=at.fu/pu;
   let lv:f32=at.fv/pv;
   let ju:f32=aspect(id,28)/pu;
   let jv:f32=aspect(id,29)/pv;
   let bond:f32=aspect(id,30);
   let vary:f32=aspect(id,34);
   let slope:f32=aspect(id,37);
   let weave:f32=aspect(id,41);
   let near:f32=1.-smoothstep(.4,1.4,max(fu,fv));
   // What only stands out near its rim is gone earlier.
   let close:f32=1.-smoothstep(0.,.8,max(fu,fv));
   var X:f32=at.u/pu+.5;
   var Y:f32=(at.v+swell)/pv+.5;
   row=floor(select(Y,at.b/pv+.5,ring>0.));
   if(stone>0.&&stone<1.){
     // A pixel as wide as a stone still sees a third of its light and shade. The
     // samples of a still find that by themselves.
     let plate:vec3f=plateProfile(X+key,Y,.45*max(fu,fv),stone,stone/(stone+.158),1.4);
     let blur:f32=1./(1.+6.*(max(fu,fv)-max(lu,lv)));
     tone+=blur*vary*plate.x;
     gu+=blur*slope*plate.y;
     gv+=blur*slope*plate.z;
   }else if(aspect(id,8)>0.){
     let radius:f32=aspect(id,8);
     let x:f32=pu*(fract(X)-.5);
     let y:f32=pv*(fract(Y)-.5);
     let r:f32=sqrt(x*x+y*y+.0000001)/radius;
     let steep:f32=close*slope*smoothstep(.45,1.,r)*(1.-smoothstep(1.,1.2,r));
     gu-=steep*x/(r*radius);
     gv-=steep*y/(r*radius);
   }else if(weave>0.){
     // Warp and weft take turns on top. A thread is round, and bends a
     // little where it dives under the next one.
     let over:bool=fract((floor(X)+floor(Y))/weave+.01)<bond;
     tone+=close*vary*select(-bond,1.-bond,over);
     gu-=slope*threadSlope(X,fu)*select(1.,.4,over);
     gv-=slope*threadSlope(Y,fv)*select(.4,1.,over);
     lost+=.19*slope*slope*(1.-near*near);
     seam=1.-(1.-lineShare(X-.5*ju,ju,lu))*(1.-lineShare(Y-.5*jv,jv,lv));
   }else{
     X=select(.5,X+select(bond*row,cellSeed(row,key+71.),bond<0.),at.cu>0.);
     Y=select(.5,Y,at.cv>0.);
     // A second joint in every period makes long and short units.
     let split:f32=aspect(id,31);
     let x:f32=fract(X);
     let y:f32=fract(Y);
     let second:bool=split>0.&&x>=split;
     var su:f32=lineShare(X-.5*ju,ju,lu);
     var joints:f32=ju;
     if(split>0.){
       su+=lineShare(X-split-.5*ju,ju,lu);
       joints+=ju;
     }
     let sv:f32=at.cv*lineShare(Y-.5*jv,jv,lv);
     // A pixel over several courses sees the joints of all of them.
     if(bond!=0.){su=mix(su,joints,smoothstep(.5,1.5,lv));}
     seam=1.-(1.-at.cu*su)*(1.-sv);
     let r:f32=cellSeed(2.*floor(X)+select(0.,1.,second)+key,row);
     // Metres to the four borders of the unit.
     let left:f32=pu*(x-select(0.,split,second)-.5*ju);
     let right:f32=pu*(select(select(1.,split,split>0.),1.,second)-x-.5*ju);
     let low:f32=pv*(y-.5*jv);
     let high:f32=pv*(1.-y-.5*jv);
     let du:f32=min(left,right);
     let dv:f32=min(low,high);
     tone+=near*vary*(r-.5)*max(0.,min(1.,.5+min(du/max(.000001,wu),dv/max(.000001,wv))));
     let edge:f32=aspect(id,36);
     if(edge>0.){
       let cu:f32=1.-smoothstep(.3,1.2,wu/edge);
       let cv:f32=1.-smoothstep(.3,1.2,wv/edge);
       if(du>0.&&du<edge){gu+=cu*slope*(1.-du/edge)*select(-1.,1.,left<right);}
       if(dv>0.&&dv<edge){gv+=cv*slope*(1.-dv/edge)*select(-1.,1.,low<high);}
       lost+=.67*slope*slope*edge*((1.-cu*cu)/pu+(1.-cv*cv)/pv);
     }
     let lay:f32=2.*aspect(id,35);
     gu+=near*lay*(fract(r*173.1)-.5);
     gv+=near*lay*(fract(r*71.44)-.5);
     lost+=.083*lay*lay*(1.-near*near);
     // Every course leans out over the one below it. A sun from above lights
     // the boards a little more and leaves a shadow under each of them, a sun
     // from below lights their edges. Together they receive what a flat wall
     // does. The gap is dark for the light of the sky, and in the shadow anyway,
     // so it must not count twice where a pixel is wider.
     let lap:f32=aspect(id,38);
     if(lap>0.&&at.cv>0.){
       let lean:f32=max(-jv,min(8.,lap*fall));
       let above:f32=max(0.,lean);
       let gap:f32=1.-aspect(id,33);
       sun=((1.-lineShare(Y-.5*jv,above/(1.+above),lv))*(1.+lean)+(above-lean)*sv/jv)*(1.-gap*jv)/(1.-gap*sv);
     }
   }
 }
 if(ring>0.){
   // Every board is cut from a log. Its heart lies beside and below the
   // board, the trunk is a little bent and the rings are not quite round.
   let r:f32=cellSeed(row+key,57.);
   let y:f32=at.b-row*pv+.24*(r-.5)+.02*(fieldValue(.8*at.a+97.*r,row)-.5);
   let z:f32=at.c+.045+.09*fract(r*61.7);
   let r2:f32=y*y+z*z+.000001;
   let radius:f32=sqrt(r2);
   let turn:f32=radius/ring+1.3*fieldValue(2.6*at.a+31.*r,11.*radius);
   // How fast rings and rays pass along v on this face.
   // v runs up a board, across its top, or around what was turned on a lathe.
   let round:f32=1./sqrt(sq(at.b)+sq(at.c)+.000001);
   let up:f32=select(select(0.,1.,at.face==0),at.c*round,at.face==3);
   let deep:f32=select(select(1.,0.,at.face==0),-at.b*round,at.face==3);
   let rate:f32=select(abs(y*up+z*deep)/radius,1.,at.face==2);
   let fan:f32=select(abs(z*up-y*deep)/r2,1./radius,at.face==2);
   let px:f32=max(wv,select(0.,wu,at.face==2));
   let near:f32=1.-smoothstep(.3,1.1,px*rate/ring);
   let phase:f32=fract(turn);
   // Pale wood of spring darkens towards autumn and ends sharply.
   let late:f32=smoothstep(.25,.95,phase)*(1.-smoothstep(.95,1.,phase));
   tone-=aspect(id,56)*near*(late-.375);
   // Rays run from the heart outwards: lines on the end of a log, flecks on
   // the face of a board.
   let ray:f32=aspect(id,57);
   if(ray>0.){
     let around:f32=atan2(y,z)*190.;
     tone+=ray*(fieldRelief(around+31.*r,38.*at.a,max(190.*px*fan,select(38.*wu,0.,at.face==2))).x-.5);
   }
 }
 let vein:f32=aspect(id,58);
 if(vein>0.){
   // Veins are sheets through the block, so they turn every corner. Most of
   // them follow the bed that the stone was pressed in.
   let x:f32=vein*(at.a+.47*at.c);
   let y:f32=vein*(at.b-.74*at.c);
   let a:f32=.34*(.83*x+.56*y)+3.1*key;
   let b:f32=1.25*(.83*y-.56*x);
   let px:f32=1.25*vein*max(wu,wv);
   let bend:f32=fieldValue(1.3*a,.8*b+7.);
   let fold:f32=fieldRelief(6.*a+2.*bend,2.4*b,3.*px).x;
   let field:f32=fieldValue(a+1.4*bend,b+1.6*bend+.27*fold)-.5;
   let blur:f32=.6*px;
   let width:f32=sqrt(sq(.012+.05*fold*fold)+blur*blur);
   // The second term is the measured mean of the first for a pixel this wide.
   tone+=aspect(id,59)*(.018/(width*(1.+sq(field/width)))-.0843/sqrt(1.+2.15*blur+20.4*blur*blur));
 }
 let plumage:bool=at.face==-26&&id==113u;
 var drift:f32=0.;var barb:f32=0.;
 let sharp:f32=aspect(id,54);
 for(var i:i32=0;i<3;i++){
   var along:f32=aspect(id,42+4*i);
   var across:f32=aspect(id,43+4*i);
   if(plumage&&i==2){along=427.;across=172.;}
   if(along==0.){break;}
   // Fibres that run along the grain are pores on its cut end.
   let u:f32=select(along,across,at.face==2&&ring>0.);
   let px:f32=max(wu*u,wv*across);
   // Every size has a lattice of its own, turned by another angle. Otherwise
   // rows and squares show.
   let c:f32=select(.8,.28,i==1);
   let s:f32=select(.6,.96,i==1);
   let grit:vec3f=fieldRelief(c*at.u*u-s*at.v*across+13.*f32(i)+key,s*at.u*u+c*at.v*across,px);
   tone+=aspect(id,44+4*i)*select(grit.x-.5,max(-.5,min(.5,sharp*(grit.x-.5))),i<2);
   var steep:f32=aspect(id,45+4*i);
   if(plumage){
     if(i==1){drift=grit.x-.5;}
     if(i==2){barb=grit.x-.5;steep=.163;}
   }
   gu+=steep*(c*grit.y+s*grit.z);
   gv+=steep*(c*grit.z-s*grit.y);
   lost+=.3*steep*steep*(1.-sq(1.-smoothstep(.26,1.5,px)));
 }
 // The overlap of successive feather tips. The fine barbs turn with
 // the broader swath. Transfer the pattern back to its mean as the
 // footprint grows to cover the spacing between adjacent tips.
 if(plumage){
   let wide:f32=max(121.*wu,91.*wv);
   let cover:f32=1.-smoothstep(.15,.73,wide);
   let s:f32=121.*at.u+12.*at.v+.94*drift+.33*barb;
   let t:f32=91.*at.v-19.*at.u+.97*drift+.23*barb;
   let x:f32=fract(s+.5*floor(t))-.5;
   let h:f32=fract(t)-.22-1.36*x*x+.08*barb;
   let e:f32=.068+.49*wide;
   let side:f32=1.-smoothstep(.27,.5,abs(x));
   let rim:f32=1.-smoothstep(0.,e,abs(h));
   let lip:f32=1.-smoothstep(.02,e+.08,abs(h-e));
   let edge:f32=cover*side*(lip-rim);
   gu+=.26*edge*x;
   gv-=.076*edge;
   tone+=.34*barb+.21*drift+.21*edge;
   if(at.a<0.){
     // Over uniform (x,t), the mean area of the darker centre
     // is (1-.22-.085)*2/3 - 1.36/30, independent of resolution.
     let centre:f32=max(0.,1.-4.*x*x);
     let vane:f32=centre*smoothstep(-.08,.25,h);
     tone+=.56*barb+.65*drift+.62*cover*(.418-vane);
   }
 }
 // Years of rain and dust.
 let age:f32=aspect(id,22);
 if(age>0.){tone+=age*(fieldRelief(.37*at.u+key,.23*at.v,.37*max(wu,wv)).x-.5);}
 return Finish(max(0.,tone),seam,gu,gv,lost,sun);
}
// What wheels and years leave on a road. x: metres from its middle, z: along
// it, half: half its width, fx fz: what a pixel spans, age: that of its
// substance, sealed: 1 where cracks are filled and patches cut, as in asphalt,
// and 0 for stones. Comes back as: tone of the surface, what is left of its paint, how
// far the wheels have polished it. The kinds and their sizes follow the
// Distress Identification Manual of the FHWA (2014): polished aggregate in the
// wheel paths, bleeding and drippings between them, sealed cracks of 10 to 40
// mm across and along, patches and cuts for pipes, covers of 600 mm. How
// often they come is assumed, for a street of a city some twenty years old.
// A lane is some three metres wide, the wheels of a car a metre and a half apart.
fn wornTo(x:f32,s:f32,f:f32)->f32{
 let w:f32=sqrt(s*s+.08*f*f);
 return s/w*exp(-x*x/(w*w));
}
fn roadWear(age:f32,sealed:f32,x:f32,z:f32,half:f32,fx:f32,fz:f32)->vec3f{
 let lanes:f32=max(1.,floor(half/1.625+.5));
 let wide:f32=2.*half/lanes;
 let lane:f32=max(0.,min(lanes-1.,floor((x+half)/wide)));
 let xl:f32=x+half-(lane+.5)*wide;
 let wheel:f32=min(.8,.27*wide);
 let tracks:f32=wornTo(abs(xl)-wheel,.24,fx);
 let far:f32=max(fx,fz);
 // Engines drip where cars wait, more in some places than in others.
 let drips:f32=fieldRelief(.07*z+17.*lane,3.*lane,.07*fz).x;
 let oil:f32=wornTo(xl,.3,fx)*(.2+1.6*drips*drips);
 let mottle:f32=fieldRelief(.23*x+.11*z,.19*z-.07*x,.23*far).x-.5;
 let fine:f32=fieldRelief(1.7*x,1.3*z,1.7*far).x-.5;
 // Dust and damp lie along the kerb.
 let gutter:f32=smoothstep(half-.6,half-.05,abs(x))*(.5+fieldRelief(.4*z,lane,.4*fz).x)*.3/(.3+fx*fx);
 var tone:f32=1.+.09*tracks-.16*oil+.22*mottle+.10*fine-.16*gutter;
 // A patch is younger than the road around it, and its rim is sealed.
 let piece:f32=floor(z/11.);
 let r:f32=cellSeed(piece+31.*lane,7.);
 if(sealed>.5&&r<.2){
   let q:f32=cellSeed(piece+31.*lane,19.);
   let reach:f32=1.2+3.6*q;
   let broad:f32=select(wide,.7+.5*q,r<.11);
   let zm:f32=z-11.*(piece+.25+.5*fract(57.*r));
   let xm:f32=xl-select(0.,(wide-broad)*(fract(91.*r)-.5),r<.11);
   let inside:f32=stripeShare(zm,reach,fz)*stripeShare(xm,broad,fx);
   let rim:f32=stripeShare(zm,reach+.07,fz)*stripeShare(xm,broad+.07,fx)-inside;
   tone=mix(tone,select(.74,1.16,q>.8)*(1.+.12*fine),inside)*(1.-.45*max(0.,rim));
 }
 // Cracks across the road, filled with bitumen, every few metres.
 let span:f32=floor(z/7.);
 let s:f32=cellSeed(span,23.);
 if(sealed>.5&&s<.6){
   let bend:f32=.5*(fieldRelief(.9*x+span,span,.9*fx).x-.5);
   tone*=1.-.5*stripeShare(z-7.*(span+.2+s)-bend,.024,fz);
 }
 // And along it, where two widths of asphalt were laid side by side.
 if(sealed>.5&&lanes>1.&&cellSeed(floor(z/19.),29.+lane)<.55){
   let seam:f32=abs(xl)-.5*wide+.06*fieldRelief(.6*z,lane,.6*fz).x;
   tone*=1.-.4*stripeShare(seam-.12,.016,fx);
 }
 // The cover of a shaft: cast iron in a collar of concrete.
 let shaft:f32=floor(z/29.);
 let m:f32=cellSeed(shaft,37.);
 if(m<.6){
   let dz:f32=z-29.*(shaft+.3+.6*m);
   let dx:f32=x+half-(floor(lanes*fract(13.*m))+.5)*wide-.5*(fract(29.*m)-.5);
   let d:f32=sqrt(dx*dx+dz*dz);
   if(d<.6){
     let e:f32=max(.003,.5*far);
     // A cover that is smaller than a pixel darkens it by its share.
     let share:f32=.09/(.09+.5*far*far);
     let cover:f32=(1.-smoothstep(.3-e,.3+e,d))*share;
     let collar:f32=(1.-smoothstep(.42-e,.42+e,d))*share-cover;
     let ribs:f32=(1.-smoothstep(.01,.03,far))*cos(105.*d)*cos(26.*atan2(dz,dx));
     tone=mix(mix(tone,1.5,collar),.5+.16*ribs,cover);
   }
 }
 // Paint chips off, most where wheels cross it.
 let chips:f32=fieldRelief(6.*x,6.*z,6.*far).x;
 let kept:f32=1.-age*(.3+.5*tracks)*smoothstep(.42,.7,chips);
 return vec3f(max(.2,1.+age*(tone-1.)),kept,age*tracks);
}
// How old a substance looks, 1 for a road of asphalt.
fn worn(id:u32)->f32{return aspect(id,22)/.18;}
// What people walk on: cast concrete and the rows from asphalt to brick paving.
// Saved scenes hold these numbers, so they stay.
fn pavedGround(id:u32)->f32{return select(0.,1.,id==5u||(id>=55u&&id<=61u));}
// What feet and years leave on a pavement: gum trodden flat, two or three
// pieces to a square metre and 2 to 4 cm across, what was spilled, and the grey
// of dust. x z: metres on the ground, fx fz: what a pixel spans, age: that of
// the substance. Comes back as the tone of the stone. How much there is of each
// is assumed, for a pavement that is swept but not washed.
fn walkWear(age:f32,x:f32,z:f32,fx:f32,fz:f32)->f32{
 let far:f32=max(fx,fz);
 let mottle:f32=fieldRelief(.31*x+.12*z,.27*z-.1*x,.31*far).x-.5;
 let spill:f32=fieldRelief(.9*x+7.,.9*z+3.,.9*far).x;
 var tone:f32=1.+.2*mottle-.16*smoothstep(.66,.8,spill);
 let cx:f32=floor(x/.4);
 let cz:f32=floor(z/.4);
 let r:f32=cellSeed(cx,cz);
 if(r<.4){
   let size:f32=.011+.011*fract(31.*r);
   let dx:f32=x-.4*(cx+.2+.6*fract(57.*r));
   let dz:f32=z-.4*(cz+.2+.6*fract(91.*r));
   let e:f32=max(.002,.5*far);
   // A piece that is smaller than a pixel darkens it by its share.
   let piece:f32=(1.-smoothstep(size-e,size+e,sqrt(dx*dx+dz*dz)))*size*size/(size*size+.5*far*far);
   tone*=1.-(.25+.3*fract(13.*r))*piece;
 }
 return max(.3,1.+age*(tone-1.));
}
// Linear colour of a row, or its reflectance at the wavelength of a spectral
// lane, which is measured and not guessed from the colour.
fn rowInk(id:u32)->vec3f{
 if(wavelength>0.){
   let band:f32=aspect(id,9+i32(max(0.,min(11.,(wavelength-397.)*.04))));
   return vec3f(band,band,band);
 }
 return vec3f(aspect(id,0),aspect(id,1),aspect(id,2));
}
// 1+r*65536+g*256+b, square roots of linear values in 8 bits.
fn ownInk(k:f32)->vec3f{
 let code:f32=k-1.;
 let r:f32=floor(code/65536.);
 let g:f32=floor((code-65536.*r)/256.);
 let b:f32=code-65536.*r-256.*g;
 return bandValue(vec3f(sq(r/255.),sq(g/255.),sq(b/255.)));
}
// k below 1 varies the measured colour, 0 keeps it. From 1 on it is a colour of
// its own.
fn finishInk(id:u32,k:f32,f:Finish)->vec3f{
 var ink:vec3f=rowInk(id);
 var tone:f32=f.tone;
 if(k>=1.){ink=ownInk(k);}else if(k>0.){tone*=.85+.3*k;}
 let swing:vec3f=bandValue(vec3f(1.+(tone-1.)*aspect(id,23),1.+(tone-1.)*aspect(id,24),1.+(tone-1.)*aspect(id,25)));
 var gap:vec3f=ink;
 let joint:f32=aspect(id,32);
 if(joint>0.){gap=rowInk(u32(joint));}
 let unit:f32=1.-f.seam;
 let seam:f32=f.seam*aspect(id,33);
 return vec3f(min(1.,max(0.,ink.x*swing.x)*unit+gap.x*seam),min(1.,max(0.,ink.y*swing.y)*unit+gap.y*seam),min(1.,max(0.,ink.z*swing.z)*unit+gap.z*seam));
}

// A glossy surface is a crowd of small mirrors. f0: what they send back straight
// on, a b: how their curve bends towards grazing angles (grazing() in
// optics/colour.py), a2: the spread of their slopes, 0 for a matte surface.
struct Lobe{f0:vec3f,a:vec3f,b:vec3f,a2:f32}
// The spread of a substance and of the relief that a pixel does not show. If it
// is any rougher nothing stands out, and the measured colour holds all of the
// light.
fn lobeWidth(id:u32,lost:f32)->f32{
 let rough:f32=aspect(id,3);
 return select(0.,min(.5,sq(rough*rough)+lost),rough<.7);
}
fn lobeOf(id:u32,ink:vec3f,a2:f32)->Lobe{
 let f:f32=aspect(id,4);
 let a:f32=aspect(id,5);
 let b:f32=aspect(id,6);
 if(f<1.){return Lobe(vec3f(f,f,f),vec3f(a,a,a),vec3f(b,b,b),a2);}
 // A metal keeps both in rows of their own, one for each colour and band.
 return Lobe(ink,rowInk(u32(f)),rowInk(u32(f)+1u),a2);
}
// Metals and smooth surfaces show what stands around them. Where a rough one
// mirrors a few percent of it, the sky and the street stand in for the rest.
fn showsWorld(id:u32,a2:f32)->bool{return a2<.0005||aspect(id,4)>1.;}
// The Fresnel equations of the row's metal or glass at the cosine mu.
fn lobeFresnel(s:Lobe,mu:f32)->vec3f{
 let x:f32=1.-max(0.,min(1.,mu));
 let p:f32=x*x*x*x;
 let q:f32=(1.-x)*p;
 let r:f32=q*p;
 let e:f32=p*x;
 return vec3f(max(0.,min(1.,s.f0.x+(1.-s.f0.x)*e-q*s.a.x-r*s.b.x)),max(0.,min(1.,s.f0.y+(1.-s.f0.y)*e-q*s.a.y-r*s.b.y)),max(0.,min(1.,s.f0.z+(1.-s.f0.z)*e-q*s.a.z-r*s.b.z)));
}
// The mirrors stand in each other's way. This share of the light leaves at the
// first try. A fit to the integral over the lobe, and never below it, or a
// surface would send out more than it receives (tests/reflection.mjs).
fn lobeKept(a2:f32,mu:f32)->f32{
 let a:f32=sqrt(a2);
 let m:f32=max(0.,min(1.,mu));
 let w2:f32=sq(a/(m+a));
 return 1.-w2*max(0.,10.906*a-.205)/(1.+w2*(7.647+20.952*w2))-.105*m*m*m*max(0.,a-.23);
}
// The rest hits one more mirror and takes its colour once more.
fn lobeRest(s:Lobe,kept:f32,f:vec3f)->vec3f{
 return vec3f(f.x*(kept+s.f0.x*(1.-kept)),f.y*(kept+s.f0.y*(1.-kept)),f.z*(kept+s.f0.z*(1.-kept)));
}
// How much of an even light from all around it sends towards an eye at mu. The
// mirrors that an eye at a grazing angle sees lean towards it. A fit to the
// paths of a still exposure.
fn lobeShare(s:Lobe,mu:f32)->vec3f{
 let a:f32=sqrt(s.a2);
 let lean:f32=s.a2*(.242+.872*min(a,.15))*(1.-mu*mu)/(a+.285*mu);
 return lobeRest(s,lobeKept(s.a2,mu),lobeFresnel(s,sqrt(mu*mu+lean)));
}
// What is left of the measured colour below the gloss. Straight on, both
// together are the measurement. Gold leaves nothing of red, and no paint sends
// back more than .98.
fn belowGloss(s:Lobe,ink:vec3f,share:vec3f)->vec3f{
 let own:vec3f=lobeShare(s,1.);
 let r:f32=min(.98,max(0.,ink.x-own.x)/max(.0001,1.-own.x));
 let g:f32=min(.98,max(0.,ink.y-own.y)/max(.0001,1.-own.y));
 let b:f32=min(.98,max(0.,ink.z-own.z)/max(.0001,1.-own.z));
 return vec3f(r*(1.-share.x),g*(1.-share.y),b*(1.-share.z));
}
// The image of a small bright source, for a source that leaves the light 1 on
// this surface. wide: half its radius over its distance, squared.
fn lobeLight(s:Lobe,n:vec3f,d:vec3f,wi:vec3f,wide:f32)->vec3f{
 let nl:f32=dot(n,wi);
 if(nl<=0.){return vec3f(0.,0.,0.);}
 let nv:f32=max(.001,-dot(n,d));
 let m:vec3f=normalize(vec3f(wi.x-d.x,wi.y-d.y,wi.z-d.z));
 let a2:f32=s.a2+wide;
 // The sine comes from the cross product. One minus a cosine near 1 has no
 // digits left for the image of the sun in a mirror.
 let t:f32=a2+(1.-a2)*(sq(n.y*m.z-n.z*m.y)+sq(n.z*m.x-n.x*m.z)+sq(n.x*m.y-n.y*m.x));
 let kept:f32=lobeKept(s.a2,nv);
 let k:f32=a2/(t*t*(nl+sqrt(nl*nl*(1.-a2)+a2))*(nv+sqrt(nv*nv*(1.-a2)+a2))*kept);
 let f:vec3f=lobeRest(s,kept,lobeFresnel(s,dot(m,wi)));
 return vec3f(k*f.x,k*f.y,k*f.z);
}
// Where the eye's ray d goes on from a relief of the normal n. A facet that
// turns away from the eye is not seen, and a ray that would enter the solid
// meets the next flank and leaves again, as it does on the path of a still. side:
// the normal of the solid.
fn sentOut(d:vec3f,n:vec3f,side:vec3f)->vec3f{
 let a:f32=2.*min(0.,dot(d,n));
 let r:vec3f=vec3f(d.x-a*n.x,d.y-a*n.y,d.z-a*n.z);
 let b:f32=2.*min(0.,dot(r,side));
 return vec3f(r.x-b*side.x,r.y-b*side.y,r.z-b*side.z);
}
// The part of the sky in what a gloss shows there. A lobe as wide as w blurs the
// horizon. Below an eave most of that lobe is sent down again.
fn skyShare(r:vec3f,side:vec3f,w:f32)->f32{
 return smoothstep(-w,w,r.y-.03+.5*min(0.,side.y)*max(0.,w-dot(r,side)));
}
// What a gloss shows where nothing is traced: the open sky, and below the roofs
// the daylight of a street.
fn aroundLook(d:vec3f,n:vec3f,side:vec3f,a2:f32)->vec3f{
 let w:f32=.05+.9*sqrt(a2);
 let r:vec3f=sentOut(d,n,side);
 let up:f32=skyShare(r,side,w);
 let high:vec3f=fieldSky(normalize(vec3f(r.x,max(r.y,.5*w),r.z)));
 let low:vec3f=fieldStreet();
 return vec3f(low.x+(high.x-low.x)*up,low.y+(high.y-low.y)*up,low.z+(high.z-low.z)*up);
}
// The flakes in a metallic paint lie almost flat below its clear coat, and each
// is a small mirror. So the paint is bright where it would mirror the light and
// dark where it turns away. This is one even white light in them.
fn flakesOf(id:u32)->f32{return max(0.,-aspect(id,60));}
fn flakeLobe(spread:f32)->Lobe{return Lobe(vec3f(1.,1.,1.),vec3f(0.,0.,0.),vec3f(0.,0.,0.),spread);}
// The road leaves its dust and its splashes on the lower part of a body. low: metres
// above the sill, key: a number of the car, because not everybody washes theirs.
// Rain rinses most of it away.
fn roadDirt(low:f32,s:f32,t:f32,key:f32,rain:f32)->f32{
 let own:f32=fieldValue(floor(17.*key),3.);
 let film:f32=fieldValue(2.3*s+31.*own,6.*t)+.5*fieldValue(19.*s,23.*t);
 return min(1.,max(0.,(1.-smoothstep(.02,.52,low))*(.08+.8*own*own)*(.35+film)))*(1.-.75*rain);
}
// Rain stands on glass in beads. The slope of the bead at this place, and 1 where
// one is. They fade before they get narrower than a pixel.
fn beadOn(s:f32,t:f32,px:f32,rain:f32)->vec3f{
 let near:f32=1.-smoothstep(.0022,.0075,px);
 if(near<=0.||rain<=.03){return vec3f(0.,0.,0.);}
 let cell:f32=.0125;
 let i:f32=floor(s/cell);
 let j:f32=floor(t/cell);
 let r:f32=cell*(.13+.31*fieldValue(i+7.,j+91.));
 let x:f32=s-cell*(i+.5)-(.46*cell-r)*(2.*fieldValue(i+41.,j+3.)-1.);
 let y:f32=t-cell*(j+.5)-(.46*cell-r)*(2.*fieldValue(i+5.,j+57.)-1.);
 let q:f32=(x*x+y*y)/(r*r);
 if(q>=1.||fieldValue(i+23.,j+29.)>.2+.7*rain){return vec3f(0.,0.,0.);}
 let steep:f32=near*.9/(r*sqrt(1.25-q));
 return vec3f(steep*x,steep*y,near);
}
// The same slope on a hull of glass in its own frame. n: the way that the pane faces.
fn beadSlope(p:vec3f,n:vec3f,px:f32,rain:f32)->vec3f{
 if(abs(n.x)>.6){
   let b:vec3f=beadOn(p.z,p.y,px,rain);
   return vec3f(0.,b.y,b.x);
 }
 let c:vec3f=beadOn(p.x,p.y*abs(n.z)-p.z*n.y*select(-1.,1.,n.z>0.),px,rain);
 return vec3f(c.x,c.y*abs(n.z),-c.y*n.y*select(-1.,1.,n.z>0.));
}
// A mapped wall: type 1 with the code 5. Its style is a row of numbers, see
// optics/facade.py. One text for both ray kernels: a new style is a new row
// there and never a new line here.
//
// Every part is a rectangle that comes back with each bay and each storey, and
// a pixel sees the share that a box filter finds, once across and once up. So
// bars and joints never break into dots, and a wall keeps its colour from any
// distance. What stands out or lies deep is a shift: metres of depth times the
// slope of the ray that looks past it, or of the sunlight that falls past it.

// What the wall shows where a ray met it. id: the substance that is drawn with
// its pattern, ink: its colour (finishInk), main: how much of it there is, times
// its brightness. other: the light of all the rest. n: where the parts face, on
// average. lit: how much of them faces forward and has the sun, aside: sunlight
// on those that face elsewhere. glass: share of the pixel, coat: what it mirrors
// more than plain glass. x y dx dy inset: place and ray in the window, as
// bayRoom() has them. soil: what years of weather have left of the colour of all
// that is not glass. row: the row of the window. half: half its width, tall: height
// of the storey, foot head: where the window begins and ends in it. pane: number of
// the pane, u v: metres from its middle, hu hv: half its size.
struct Front{id:i32,ink:f32,main:f32,other:vec3f,n:vec3f,lit:f32,aside:f32,glass:f32,coat:f32,x:f32,y:f32,dx:f32,dy:f32,inset:f32,bay:f32,level:f32,soil:f32,row:i32,half:f32,tall:f32,foot:f32,head:f32,pane:f32,u:f32,v:f32,hu:f32,hv:f32,at:Place}

// Share of a pixel between a and b, which come back with every period.
fn between(x:f32,a:f32,b:f32,period:f32,f:f32)->f32{
 let width:f32=(b-a)/period;
 if(width<=0.){return 0.;}
 return lineShare((x-b)/period,min(1.,width),f/period);
}
// The same for what is there once.
fn once(x:f32,a:f32,b:f32,f:f32)->f32{
 if(b<=a){return 0.;}
 return stripeShare(x-.5*(a+b),b-a,f);
}
// Shelves differ from storey to storey. From a to b at the floor of this one,
// from c to d at the next. A pixel higher than a storey sees the mean.
fn shelves(y:f32,a:f32,b:f32,c:f32,d:f32,tall:f32,f:f32)->f32{
 if(f>=tall){return between(y,a,b,tall,f);}
 return once(y,a,b,f)+once(y,tall+c,tall+d,f);
}
// When only the upper railing is visible the tall-pixel average
// belongs to the lower storey. Avoid evaluating a second empty band.
fn highShelf(y:f32,c:f32,d:f32,tall:f32,f:f32)->f32{
 if(f>=tall){return 0.;}
 return once(y,tall+c,tall+d,f);
}
// What a railing leaves of the heights from low to high. It stands from a to b
// in this storey and from c to e before the next, dense: how much it covers.
fn past(y:f32,low:f32,high:f32,a:f32,b:f32,c:f32,e:f32,dense:f32,tall:f32,f:f32)->f32{
 let all:f32=between(y,low,high,tall,f);
 if(dense==0.){return all;}
 let blocked:f32=shelves(y,max(a,low),min(b,high),max(c,low-tall),min(e,high-tall),tall,f);
 return max(0.,all-dense*blocked);
}
// Parts share a pixel in the order of their depth.
fn taken(rest:f32,share:f32)->f32{return max(0.,min(rest,share));}
fn besides(a:vec3f,b:vec3f,s:f32)->vec3f{return vec3f(a.x+b.x*s,a.y+b.y*s,a.z+b.z*s);}
// How far the head of an arch lies below its top, x from the middle. A pixel
// wider than the arch sees its mean height.
fn headDrop(row:u32,x:f32,half:f32,f:f32)->f32{
 let r:f32=aspect(row,12);
 if(r==0.){return 0.;}
 let c:f32=aspect(row,11);
 let t:f32=min(1.,abs(x)/half);
 let here:f32=sqrt(max(0.,r-sq(c+t)));
 return half*(sqrt(r-c*c)-here-(aspect(row,13)-here)*smoothstep(.3,1.2,f/half));
}
// A part has the colour of a substance, or one of its own (tint() in solids.js).
fn partInk(code:f32)->vec3f{
 if(code<256.){return rowInk(u32(code));}
 return ownInk(code);
}
fn glow(c:vec3f)->f32{return .25*c.x+.65*c.y+.1*c.z;}
// Mean colour of a substance with its joints.
fn plainInk(id:u32,k:f32)->vec3f{
 let pu:f32=aspect(id,26);
 var joints:f32=0.;
 if(pu>0.&&aspect(id,41)==0.&&aspect(id,61)==0.){
   joints=1.-(1.-aspect(id,28)/pu*select(1.,2.,aspect(id,31)>0.))*(1.-aspect(id,29)/aspect(id,27));
 }
 return finishInk(id,k,Finish(1.,joints,0.,0.,0.,1.));
}
// What runs along the wall at the floor of a storey, the slab of a balcony or a
// string course. x: its height, y: how far it stands out, z: 1 for a balcony.
// level counts from the street, left from the roof.
fn shelfAt(row:u32,level:f32,left:f32)->vec3f{
 if(level<1.){return vec3f(0.,0.,0.);}
 let first:f32=aspect(row,40);
 if(first<0.||first==level||aspect(row,41)==left){return vec3f(aspect(row,42),aspect(row,43),1.);}
 if(level==1.||aspect(row,46)>0.){return vec3f(aspect(row,44),aspect(row,45),0.);}
 return vec3f(0.,0.,0.);
}
// The rooms behind a wall, four programs in a row of the table.
fn roomOf(program:f32,slot:i32)->f32{
 let row:f32=floor(.25*program);
 return aspect(176u+u32(row),16*i32(program-4.*row)+slot);
}
fn roomLook(program:f32)->f32{return roomOf(program,0);}
// 0 a flat, 1 a shop, 2 an office.
fn roomKind(program:f32)->f32{return roomOf(program,1)+2.*roomOf(program,2);}
// The glass of a window and the habits of its country: ripples, net curtains, cool
// lamps. And how deep the glass lies.
fn paneRow(row:i32)->vec3f{return vec3f(aspect(u32(row),60),aspect(u32(row),61),aspect(u32(row),62));}
fn paneDeep(row:i32)->f32{return aspect(u32(row),10);}
// What somebody points at: a pane, one of the wall's own two substances, or the
// paint on frames, doors and railings.
fn facedWith(word:f32,front:Front)->f32{
 let row:u32=224u+u32(floor(word/128.)-32.*floor(word/4096.));
 if(front.glass>.5){return aspect(row,59);}
 return select(0.,f32(front.id),front.main>.5);
}
// word: substance, style, height of a storey, width of a bay. k: a number of the
// house. foot: height above the street. p n d s: place, normal, ray and sun in
// the frame of the solid.
fn frontAt(word:f32,k:f32,ink:f32,size:vec3f,foot:f32,p:vec3f,n:vec3f,d:vec3f,s:vec3f,px:f32)->Front{
 // The wall as a drawing: X from its left end, Y from its foot.
 let along:bool=abs(n.z)>abs(n.x);
 let side:f32=select(-1.,1.,n.x+n.z>0.);
 let right:vec3f=vec3f(select(0.,side,along),0.,select(-side,0.,along));
 let half:f32=select(size.z,size.x,along);
 let X:f32=half+dot(p,right);
 let Y:f32=p.y+size.y;
 let cosine:f32=max(.02,abs(dot(n,d)));
 let f:vec3f=fieldFootprint(dot(d,right),d.y,cosine,px);
 let fu:f32=max(px,f.x);
 let fv:f32=max(px,f.y);
 let run:f32=dot(d,right)/cosine;
 let rise:f32=d.y/cosine;
 let facing:f32=dot(n,s);
 let sunny:f32=select(0.,1.,facing>0.);
 let sx:f32=dot(s,right)/max(.05,facing);
 let sy:f32=max(0.,s.y)/max(.05,facing);
 let style:f32=floor(word/128.);
 let high:f32=floor(word/4096.);
 let wide:f32=floor(word/524288.);
 let front:u32=224u+u32(style-32.*high);
 // Whole storeys fill the wall and whole bays every storey.
 let want:f32=max(1.,.0625*(high-128.*wide));
 let storeys:f32=max(1.,floor(2.*size.y/want+.5));
 let tall:f32=2.*size.y/storeys;
 let j:f32=max(0.,min(storeys-1.,floor(Y/tall)));
 let y:f32=Y-j*tall;
 let level:f32=floor(foot/tall+j+.5);
 let left:f32=storeys-j;
 var row:u32=front;
 if(level<1.&&aspect(front,56)>0.){row=u32(aspect(front,56));}
 let corner:f32=aspect(row,3);
 let room:f32=2.*half-2.*corner;
 var pitch:f32=select(aspect(front,0),.125*wide,wide>0.)/aspect(row,1);
 let bays:f32=select(0.,floor(room/pitch+.5),room>.7*pitch&&tall>.6*want);
 if(bays>0.){pitch=room/bays;}
 let bay:f32=floor((X-corner)/pitch);
 let inside:bool=bay>=0.&&bay<bays;
 let x:f32=X-corner-(bay+.5)*pitch;
 let house:f32=floor(997.*k);
 // row: the wall of this storey, part: what stands in this bay of it.
 var part:u32=row;
 let door:f32=aspect(row,57);
 if(door>0.&&level<1.&&inside){
   let every:f32=min(bays,aspect(row,58));
   if(bay-every*floor(bay/every)==floor(every*cellSeed(house,floor(16.*half)))){part=u32(door);}
 }
 let hw:f32=.5*min(aspect(part,5),pitch-aspect(part,4));
 let sill:f32=aspect(part,6);
 let head:f32=min(tall-aspect(part,7)-aspect(part,9)*max(0.,level-1.),sill+aspect(part,8));
 // Windows stand close in the middle. Beside them every second place is wall.
 let middle:f32=aspect(row,2);
 let beside:f32=abs(bay+.5-.5*bays)-.5*middle;
 let filled:bool=middle==0.||bays<=middle||beside<0.||fract(.5*floor(beside))>.25;
 let open:bool=inside&&filled&&hw>.12&&head-sill>.25;

 // Two substances share the wall. Light weighs a part by its brightness.
 let base:f32=aspect(row,19);
 var dress:f32=aspect(part,18);
 if(dress<0.){dress=aspect(row,18);}
 var id:i32=i32(word-128.*style);
 var own:f32=ink;
 if(base>=0.){id=i32(base);own=0.;}
 let fieldInk:vec3f=plainInk(u32(id),own);
 var trimInk:vec3f=fieldInk;
 if(dress>=0.){trimInk=plainInk(u32(dress),0.);}
 let wf:f32=glow(fieldInk);
 let wt:f32=glow(trimInk);
 // Shares of the wall and of its trim, and the light of what faces forward, of
 // that in the sun, of what faces up, down and to the right.
 var field:f32=0.;
 var trim:f32=0.;
 var other:vec3f=vec3f(0.,0.,0.);
 var ahead:f32=0.;
 var sun:f32=0.;
 var over:f32=0.;
 var under:f32=0.;
 var flank:f32=0.;
 // Share of the pixel that is still free, and share of the wall in shadow.
 var rest:f32=1.;
 var shade:f32=0.;
 let across:f32=select(0.,between(x,-hw,hw,pitch,fu),open);

 // A railing stands before everything else: on the balcony of this storey or in
 // the window, and on the balcony of the next one, which hangs before this one
 // when somebody looks down on it.
 let here:vec3f=shelfAt(front,level,left);
 let next:vec3f=shelfAt(front,select(0.,level+1.,left>1.),left-1.);
 let balcony:bool=here.z>0.;
 var owner:u32=part;
 if(next.z>0.&&aspect(part,35)==0.){owner=front;}
 let rail:f32=aspect(owner,35);
 // It stands from a to b in this storey and from c to e before the next.
 var a:f32=0.;
 var b:f32=0.;
 var c:f32=0.;
 var e:f32=0.;
 var dense:f32=0.;
 let guard:bool=balcony||(open&&aspect(part,39)>0.);
 if(rail>0.&&(guard||next.z>0.)){
   var o:f32=.06;
   var broad:f32=1.;
   if(guard){
     if(balcony){o=here.y;}else{broad=between(x-o*run,-hw-.05,hw+.05,pitch,fu);}
     a=o*rise+select(sill,here.x,balcony);
     b=a+select(min(rail,head-sill),rail,balcony);
   }
   var over1:f32=1.;
   if(next.z>0.){
     c=next.x+next.y*rise;
     e=c+rail;
     if(y>tall+c-.5*fv){o=next.y;}
   }else if(guard&&!balcony&&left>1.){c=a;e=b;over1=broad;}
   let near:f32=shelves(y,a,b,0.,0.,tall,fv)*broad;
   let above:f32=highShelf(y,c,e,tall,fv)*over1;
   let gap:f32=aspect(owner,36);
   dense=1.;
   if(gap>0.){
     let bars:f32=between(X-o*run,0.,aspect(owner,37),gap,fu);
     let rims:f32=broad*(shelves(y,b-.045,b,0.,0.,tall,fv)+shelves(y,a+.05,a+.075,0.,0.,tall,fv))+over1*(highShelf(y,e-.045,e,tall,fv)+highShelf(y,c+.05,c+.075,tall,fv));
     dense=bars+(1.-bars)*min(1.,rims/max(.0001,near+above));
   }
   let r:f32=(near+above)*dense;
   let iron:f32=aspect(owner,38);
   var weight:f32=wf;
   if(iron<0.){field+=r;}else{
     let metal:vec3f=partInk(iron);
     other=besides(other,metal,r);
     weight=glow(metal);
   }
   ahead+=r*weight;
   sun+=r*weight;
   rest-=r;
 }
 // Between bottom and lid no shelf and no cornice hides the wall.
 var bottom:f32=-1.;
 var lid:f32=tall+1.;
 // The cornice, with its teeth.
 let crown:f32=aspect(front,47);
 if(crown>0.){
   let eaves:f32=aspect(front,48);
   let tooth:f32=aspect(front,49);
   let from1:f32=2.*size.y-crown;
   let o:f32=max(0.,min(.55*crown,eaves*rise));
   // The wall ends here. Mirrored there, it keeps its share of a wide pixel.
   lid=min(lid,from1-j*tall);
   let face:f32=taken(rest,once(Y,from1+o,from1+2.*crown-o,fv));
   rest-=face;
   let below:f32=taken(rest,once(Y,from1,from1+o,fv));
   rest-=below;
   var tone:f32=face;
   if(tooth>0.){tone-=.55*between(X,0.,.45*tooth,tooth,fu)*taken(face,once(Y,from1+o,from1+o+.3*crown,fv));}
   trim+=tone+.6*below;
   ahead+=tone*wt;
   sun+=tone*wt;
   under+=.6*below*wt;
   shade=min(1.,once(Y,from1-eaves*sy,from1,fv)/max(.01,rest));
 }
 // What runs along the floor of this storey and of the next, and its shadow.
 if(here.x+next.x>0.){
   let o:f32=here.y*rise;
   let o2:f32=next.y*rise;
   if(here.x>0.){bottom=here.x+max(0.,o);}
   if(next.x>0.){lid=min(lid,tall+min(0.,o2));}
   let face:f32=taken(rest,shelves(y,o,here.x+o,o2,next.x+o2,tall,fv));
   rest-=face;
   let edge:f32=taken(rest,shelves(y,select(here.x+o,0.,rise>0.),select(here.x,o,rise>0.),
     select(next.x+o2,0.,rise>0.),select(next.x,o2,rise>0.),tall,fv));
   rest-=edge;
   trim+=face+edge*select(1.,.6,rise>0.);
   ahead+=face*wt;
   sun+=face*wt*(1.-shade);
   if(rise>0.){under+=.6*edge*wt;}else{over+=edge*wt;}
   shade=1.-(1.-shade)*(1.-min(1.,shelves(y,-here.y*sy,0.,-next.y*sy,0.,tall,fv)/max(.01,rest)));
 }
 // Posts between the bays.
 let post:f32=.5*aspect(row,50);
 if(post>0.&&bays>0.){
   let depth:f32=aspect(row,51);
   let q:f32=x+.5*pitch;
   let o:f32=max(-.4*pitch,min(.4*pitch,depth*run));
   // They pass behind what runs along the wall.
   let face:f32=rest*between(q,o-post,o+post,pitch,fu);
   let edge:f32=rest*select(between(q,post+o,post,pitch,fu),between(q,-post,o-post,pitch,fu),o>0.);
   rest-=face+edge;
   field+=face+.8*edge;
   ahead+=face*wf;
   sun+=face*wf*(1.-shade);
   flank+=edge*wf*select(.8,-.8,o>0.);
   shade=1.-(1.-shade)*(1.-select(between(q,post,post-depth*sx,pitch,fu),between(q,-post-depth*sx,-post,pitch,fu),sx>0.)/max(.01,1.-between(q,-post,post,pitch,fu)));
 }
 // A pipe brings the rain down from the gutter, at one end of most houses that
 // stand on the street: 9 cm of zinc, 7 cm before the wall, held by a clasp
 // every two metres. It throws its shadow beside itself.
 let drain:f32=min(.5*corner,.4);
 if(corner>.24&&foot<.5&&storeys>1.&&aspect(u32(id),22)>.05&&cellSeed(house,11.)<.7){
   let pipeAt:f32=select(drain,2.*half-drain,cellSeed(house,13.)<.5)+.07*run;
   let clasp:f32=between(Y,0.,.05,2.,fv);
   let tube:f32=rest*(once(X,pipeAt-.045,pipeAt+.045,fu)*(1.-clasp)+once(X,pipeAt-.07,pipeAt+.07,fu)*clasp);
   let zinc:vec3f=vec3f(.2,.21,.22);
   rest-=tube;
   other=besides(other,zinc,tube);
   ahead+=tube*glow(zinc);
   sun+=tube*glow(zinc)*(1.-shade);
   let fallen:f32=pipeAt-.07*(run+sx);
   shade=1.-(1.-shade)*(1.-min(1.,once(X,fallen-.045,fallen+.045,fu)/max(.01,rest)));
 }
 var glass:f32=0.;
 var pane1:f32=0.;
 var paneU:f32=0.;
 var paneV:f32=0.;
 var paneW:f32=1.;
 var paneH:f32=1.;
 let reveal:f32=aspect(part,10);
 let gx:f32=x+reveal*run;
 let gy:f32=y+reveal*rise;
 if(open){
   let jamb:f32=aspect(part,14);
   let ledge:f32=aspect(part,16);
   let stand:f32=aspect(part,17);
   let top:f32=min(lid,head-headDrop(part,x,hw,fu));
   let foot1:f32=max(sill,bottom);
   // The sill. inner: what is taken inside the border.
   let whole1:f32=across*between(y,foot1,top,tall,fv);
   var inner:f32=whole1;
   let high1:f32=past(y,foot1,top,a,b,c,e,dense,tall,fv);
   var hole:f32=across*high1;
   if(ledge>0.){
     let o:f32=max(-.6*ledge,stand*rise);
     let w:f32=between(x,-hw-jamb-.03,hw+jamb+.03,pitch,fu);
     let face:f32=taken(rest,w*between(y,sill-ledge+o,sill+o,tall,fv));
     rest-=face;
     let edge:f32=taken(rest,w*select(between(y,sill+o,sill,tall,fv),between(y,sill-ledge,sill-ledge+o,tall,fv),o>0.));
     rest-=edge;
     inner+=face+edge;
     trim+=face+edge*select(1.,.6,o>0.);
     ahead+=face*wt;
     sun+=face*wt*(1.-shade);
     if(o>0.){under+=.6*edge*wt;}else{over+=edge*wt;}
   }
   // Shutters lie beside the window or close it.
   let shut:f32=aspect(part,32);
   if(shut>0.){
     let leaf:f32=min(hw,.5*pitch-hw-.02);
     let closed:bool=cellSeed(bay+57.*level,house+floor(16.*half))<shut;
     var s1:f32=(between(x,-hw-leaf,hw+leaf,pitch,fu)-across)*between(y,sill,head,tall,fv);
     if(closed){s1=hole;hole=0.;}else{inner+=s1*min(1.,jamb/leaf);}
     s1=taken(rest,s1);
     rest-=s1;
     // Slats, and the gap between two leaves.
     let slats:f32=1.-.35*between(y,0.,.02,.055,fv)-.5*between(x,-.008,.008,pitch,fu);
     let paint:f32=select(aspect(part,33),aspect(part,34),cellSeed(house,5.)<.35);
     let wood:vec3f=partInk(paint);
     other=besides(other,wood,s1*slats);
     ahead+=s1*slats*glow(wood);
     sun+=s1*slats*glow(wood)*(1.-shade);
   }
   if(hole>0.){
     let keep:f32=min(1.,rest/hole);
     // The frame lies deep. Around it the ray sees the sides of the hole.
     let x0:f32=max(-hw,-hw-reveal*run);
     let x1:f32=min(hw,hw-reveal*run);
     let y0:f32=max(foot1,sill-reveal*rise);
     let y1:f32=min(top,head-headDrop(part,gx,hw,fu)-reveal*rise);
     let w:f32=between(x,x0,x1,pitch,fu);
     let h:f32=past(y,y0,y1,a,b,c,e,dense,tall,fv);
     let border:f32=aspect(part,26);
     let panel:f32=aspect(part,30);
     let low:f32=sill+border+panel;
     let up:f32=head-border-headDrop(part,gx,hw-border,fu);
     let w1:f32=between(x,max(x0,border-hw-reveal*run),min(x1,hw-border-reveal*run),pitch,fu);
     let pane:f32=w1*past(y,max(y0,low-reveal*rise),min(y1,up-reveal*rise),a,b,c,e,dense,tall,fv);
     var solid:f32=0.;
     if(panel>0.){solid=w1*past(y,max(y0,sill+border-reveal*rise),min(y1,min(up,low)-reveal*rise),a,b,c,e,dense,tall,fv);}
     // Posts between lights, then the bars of each.
     let lights:f32=aspect(part,20);
     let mull:f32=aspect(part,21);
     let bar:f32=aspect(part,24);
     let light:f32=(2.*(hw-border)-(lights-1.)*mull)/lights;
     let across1:f32=gx+hw-border;
     var mulls:f32=0.;
     if(lights>1.){
       let nth:f32=max(0.,min(lights-2.,floor((across1-.5*light)/(light+mull))));
       let from2:f32=light+nth*(light+mull);
       mulls=mix(once(across1,from2,from2+mull,fu),.5*(lights-1.)*mull/(hw-border),smoothstep(.3,1.2,fu/light));
     }
     let across2:f32=across1-(light+mull)*floor(across1/(light+mull));
     let cols:f32=aspect(part,22);
     let rows:f32=aspect(part,23);
     let meet:f32=aspect(part,25);
     let panes:f32=max(.1,head-border-low);
     // Bars cut a window into panes, and every one was set by itself.
     paneW=.5*light/cols;
     paneH=.5*panes/rows;
     let nthU:f32=max(0.,min(cols-1.,floor(.5*across2/paneW)));
     let nthV:f32=max(0.,min(rows-1.,floor(.5*(gy-low)/paneH)));
     paneU=max(-paneW,min(paneW,across2-(2.*nthU+1.)*paneW));
     paneV=max(-paneH,min(paneH,gy-low-(2.*nthV+1.)*paneH));
     pane1=nthU+cols*max(0.,min(lights-1.,floor(across1/(light+mull))))+32.*nthV;
     var clear:f32=1.;
     if(cols>1.){clear*=1.-between(across2,-.5*bar,.5*bar,light/cols,fu);}
     let leaves:f32=1.-clear;
     if(rows>1.){clear*=1.-between(gy-low,-.5*bar,.5*bar,panes/rows,fv);}
     if(meet>0.){clear*=1.-between(gy-low,meet*panes-.024,meet*panes+.024,panes,fv);}
     glass=keep*pane*(1.-mulls)*clear;
     let posts:f32=keep*w*h*mulls;
     // A door has sunk panels.
     let doors:f32=keep*solid*(1.-.5*leaves)*(1.-.3*between(gy-low,.05,.075,.66,fv))*(1.-.3*between(across2,.11,.135,.5*light,fu));
     let frame:f32=max(0.,keep*(1.-mulls)*(w*h-solid-pane*clear));
     // The sun comes in past the head and the sides.
     let past1:f32=reveal*(run+sx);
     let deep:f32=(1.-shade)*min(1.,between(x,max(x0,-hw-past1),min(x1,hw-past1),pitch,fu)*past(y,y0,min(y1,up-reveal*(rise+sy)),a,b,c,e,dense,tall,fv)/max(.0001,w*h));
     let paint:f32=select(aspect(part,27),aspect(part,28),cellSeed(house,3.)<.4);
     var bright:f32=posts*wt;
     if(paint<0.){field+=frame;bright+=frame*wf;}else{
       let wood:vec3f=partInk(paint);
       other=besides(other,wood,frame);
       bright+=frame*glow(wood);
     }
     if(solid>0.){
       let leaf:vec3f=partInk(aspect(part,31));
       other=besides(other,leaf,doors);
       bright+=doors*glow(leaf);
     }
     // Its sides and its head get less light than the front, the sill more.
     let jambs:f32=.8*keep*max(0.,hole-w*high1);
     let ends:f32=keep*max(0.,w*(high1-h))*select(1.,.7,rise>0.);
     trim+=jambs+ends+posts;
     ahead+=bright;
     sun+=bright*deep;
     flank+=jambs*wt*select(1.,-1.,run>0.);
     if(rise>0.){under+=ends*wt;}else{over+=ends*wt;}
     rest-=keep*hole;
   }
   // Its border of stone.
   let lintel:f32=aspect(part,15);
   let low2:f32=max(bottom,sill-ledge);
   let high2:f32=min(lid,head+lintel-headDrop(part,x,hw+jamb,fu));
   if(jamb+lintel>0.){
     let ring:f32=taken(rest,between(x,-hw-jamb,hw+jamb,pitch,fu)*between(y,low2,high2,tall,fv)-inner);
     rest-=ring;
     trim+=ring;
     ahead+=ring*wt;
     sun+=ring*wt*(1.-shade);
   }
   // It throws a shadow on the wall beside and below it, but not on itself.
   if(jamb+lintel+ledge>0.){
     let mx:f32=stand*sx;
     let my:f32=stand*sy;
     let high3:f32=head+lintel-headDrop(part,x+mx,hw+jamb,fu)-my;
     let gloom:f32=between(x,-hw-jamb-mx,hw+jamb-mx,pitch,fu)*between(y,max(0.,low2-my),high3,tall,fv)
       -between(x,max(-hw-jamb,-hw-jamb-mx),min(hw+jamb,hw+jamb-mx),pitch,fu)*between(y,low2,min(high2,high3),tall,fv);
     shade=1.-(1.-shade)*(1.-min(1.,max(0.,gloom)/max(.01,rest)));
   }
   let apron:f32=aspect(row,52);
   if(apron>=0.){
     let filled1:f32=taken(rest,across-whole1);
     let plate:vec3f=partInk(apron);
     rest-=filled1;
     other=besides(other,plate,filled1);
     ahead+=filled1*glow(plate);
     sun+=filled1*glow(plate)*(1.-shade);
   }
 }
 // The wall itself, with the joints of its panels or courses.
 var tone:f32=rest;
 let seam:f32=aspect(row,53);
 if(seam>0.){tone*=1.-.62*(1.-(1.-select(0.,between(x+.5*pitch,-.5*seam,.5*seam,pitch,fu),bays>0.))*(1.-between(y,0.,seam,tall,fv)));}
 let groove:f32=aspect(row,54);
 if(groove>0.){tone*=1.-.5*between(y,0.,.03,tall/max(1.,floor(tall/groove+.5)),fv);}
 let quoin:f32=aspect(front,55);
 if(quoin>0.){
   let long1:bool=fract(.5*floor(Y/.34))<.25;
   let w:f32=min(half,quoin*select(.62,1.,long1));
   // Mirrored at both ends, as the cornice at the top.
   let stones:f32=taken(tone,once(X,-w,w,fu)+once(X,2.*half-w,2.*half+w,fu));
   trim+=stones;
   tone-=stones;
   ahead+=stones*wt;
   sun+=stones*wt*(1.-shade);
 }
 field+=tone;
 ahead+=tone*wf;
 sun+=tone*wf*(1.-shade);

 // One of the two substances is drawn with its pattern, the larger one.
 if(dress<0.){field+=trim;trim=0.;}
 var whole:f32=1.;
 var main:f32=field;
 if(trim>field){
   other=besides(other,fieldInk,field);
   id=i32(dress);own=0.;main=trim;
   // A lintel or a post is one stone.
   whole=0.;
 }else{other=besides(other,trimInk,trim);}
 // Courses fill a storey and slabs a bay, so that joints meet the windows.
 let pu:f32=aspect(u32(id),26);
 let pv:f32=aspect(u32(id),27);
 var U:f32=X;
 var W:f32=Y;
 if(pu>0.&&bays>0.){U=(X-corner)*max(1.,floor(pitch/pu+.5))*pu/pitch-.5*pu;}
 if(pv>0.){W=Y*max(1.,floor(tall/pv+.5))*pv/tall-.5*pv;}
 let at:Place=Place(U,W,fu,fv,whole,whole,U,W,0.,0,right.x,right.y,right.z,0.,1.,0.);
 // Glass has a face as well, but hardly any light of its own.
 let dark:f32=.002*glass+.000001;
 let total:f32=ahead+over+under+abs(flank)+dark;
 let up:f32=(over-under)/total;
 let out:f32=(ahead+dark)/total;
 let turn:f32=flank/total;
 let mean:vec3f=vec3f(n.x*out+right.x*turn,up,n.z*out+right.z*turn);
 // Years of weather, each mark with its cause. Rain splashes dirt up the foot of
 // a wall that stands on the street, and dust gathers in the corner. Water runs
 // off the two ends of a sill and leaves a streak below each. Under a ledge the
 // rain does not wash, so soot stays there, and what it washes elsewhere runs
 // down in stripes. How dark each mark is, is assumed: about a fifth, as on
 // rendered and stone fronts some decades after their last cleaning. A
 // substance that ages little (glass, metal, glazed tiles) shows little of it.
 let years:f32=min(1.5,aspect(u32(id),22)/.12);
 let above:f32=foot+Y;
 var marks:f32=0.;
 if(above<1.2){
   let splash:f32=.25+.6*fieldRelief(.8*X+house,3.,.8*fu).x;
   marks-=.24*(1.-smoothstep(0.,splash+fv,above))+.22*(1.-smoothstep(0.,.05+fv,above));
 }
 if(open&&y<sill){
   let down:f32=sill-y;
   let seed:f32=cellSeed(bay+57.*level,house+3.);
   let end:f32=abs(x)-hw-aspect(part,14);
   marks-=(.1+.3*seed)*stripeShare(end+.02,.09,fu)*smoothstep(0.,.04+fv,down)*(1.-smoothstep(.1,.5+1.3*fract(7.*seed),down));
 }
 let ledge1:f32=select(0.,1.,next.x>0.||(left==1.&&crown>0.));
 let sooty:f32=ledge1*(1.-smoothstep(.05,.5,lid-y));
 let wash:f32=fieldRelief(6.*X+house,.27*above,max(6.*fu,.27*fv)).x-.5;
 let patch1:f32=fieldRelief(.19*X+3.*house,.13*above+house,max(.19*fu,.13*fv)).x-.5;
 marks+=wash*(.1+.25*ledge1*(1.-smoothstep(.2,2.2,lid-y)))+.2*patch1-.16*sooty;
 let soil:f32=max(.3,1.+years*marks);
 let aside:f32=sunny*(over*max(0.,s.y)+max(0.,flank*dot(s,right)))/total;
 return Front(id,own,main,other,mean,sunny*sun/total,aside,glass,aspect(part,29),.5+.5*gx/max(.01,hw),gy/tall,1.325*run/max(.01,hw),2.65*rise/tall,.5-hw/pitch,bay,level,soil,i32(part),max(.01,hw),tall,sill/tall,head/tall,pane1,paneU,paneV,paneW,paneH,at);
}
// A 4 m footprint takes 64 occupancy bits. Inside it a signed 62.5 mm
// address denotes one tuft. The search visits slabs along the major ray
// direction and expands them by the maximum blade radius. A blade may
// cross a cell or patch boundary. Only its root cell owns it.
struct TurfHit{t:f32,n:vec3f,uv:vec3f,through:vec3f,token:u32}
fn grassShear(t:f32,speed:f32)->f32{
 return .12*min(2.5,max(0.,speed))*(.43+.55*sin(2.1*t)+.22*sin(4.639*t));
}
// Two-metre moisture cells share their four boundary samples. Masking
// the coarse index gives the same neighbours across signed origin zero.
fn grassVigor(x:u32,z:u32,key:u32)->f32{
 let i:u32=x>>5u;
 let j:u32=z>>5u;
 let u:u32=(i+1u)&134217727u;
 let v:u32=(j+1u)&134217727u;
 let s:u32=key^(i*0x4c2688fbu);
 let t:u32=key^(u*0x4c2688fbu);
 let a:u32=j*0x8262a14bu;
 let b:u32=v*0x8262a14bu;
 let dx:f32=f32(x&31u)*.03125;
 let dz:f32=f32(z&31u)*.03125;
 let A:f32=f32(hash32(s^a)&65535u);
 let B:f32=f32(hash32(t^a)&65535u);
 let C:f32=f32(hash32(s^b)&65535u);
 let D:f32=f32(hash32(t^b)&65535u);
 let value:f32=((A+(B-A)*dx)*(1.-dz)+(C+(D-C)*dx)*dz)*.0000152587890625;
 return smoothstep(.193,.806,value);
}
// One number says how a lawn stands: below two how green it is, and in the
// steps above how short it is cut (3 bits), how many daisies and how many
// dandelions there are (3 bits each). What nobody mows has no step.
fn grassCut(state:f32)->f32{
 let cut:u32=u32(state*.5)&7u;
 return select(.26+.1*f32(cut),1.,cut==0u);
}
// Preserve the squared radius and class of a flower. The fraction
// of the class records the radial fold at this azimuth.
fn flowerFlutes(x:f32,z:f32,gold:f32,tint:f32)->vec3f{
 let count:f32=14.+floor(7.*tint)+gold*19.;
 let angle:f32=atan2(z,x+1e-10)+tint*6.2831853;
 return vec3f(x*x+z*z,2.+gold+.25*(1.+cos(count*angle)),tint);
}
fn grassQuery(o:vec3f,d:vec3f,mx:f32,mz:f32,surveyX:f32,surveyZ:f32,hw:f32,hl:f32,first:f32,columns:f32,level:f32,key:f32,state:f32,lean:f32,limit:f32,shadow:bool)->TurfHit{
 var hit:TurfHit=TurfHit(-1.,vec3f(0.,1.,0.),vec3f(0.,0.,0.),vec3f(1.,1.,1.),0u);
 let shiftX:f32=-lean*o.y;
 let shiftZ:f32=.39*lean*o.y;
 let ox:f32=o.x-mx+shiftX;
 let oz:f32=o.z-mz+shiftZ;
 let dx:f32=d.x-lean*d.y;
 let dz:f32=d.z+.39*lean*d.y;
 let major:bool=abs(dx)>=abs(dz);
 let lengthA:f32=select(2.*hl,2.*hw,major);
 let lengthB:f32=select(2.*hw,2.*hl,major);
 let a0:f32=select(oz,ox,major);
 let b0:f32=select(ox,oz,major);
 let da:f32=select(dz,dx,major);
 let db:f32=select(dx,dz,major);
 let ia:f32=1./(da+1e-16);
 let ib:f32=1./(db+1e-16);
 let iy:f32=1./(d.y+1e-16);
 let pitch:f32=.0625;
 let radius:f32=.043;
 let ax:f32=(-radius-a0)*ia;
 let bx:f32=(lengthA+radius-a0)*ia;
 let az:f32=(-radius-b0)*ib;
 let bz:f32=(lengthB+radius-b0)*ib;
 let ay:f32=(-o.y)*iy;
 let code:u32=u32(state*.5);
 let green:f32=state-2.*f32(code);
 let cut:f32=grassCut(state);
 let by:f32=(.154*cut-o.y)*iy;
 let entry:f32=max(.001,max(min(ax,bx),max(min(az,bz),min(ay,by))));
 var bound:f32=min(limit,min(max(ax,bx),min(max(az,bz),max(ay,by))));
 if(entry>=bound){return hit;}
 let rootX:u32=u32(i32(floor((mx+surveyX)*.25+.5)))*64u;
 let rootZ:u32=u32(i32(floor((mz+surveyZ)*.25+.5)))*64u;
 let full:bool=first>=0.;
 let grow:f32=cut*(.62+.38*green);
 let even:f32=select(0.,.36,code>0u);
 let daisies:f32=f32((code>>3u)&7u)*.0086;
 let flowers:f32=daisies+f32((code>>6u)&7u)*.0043;
 let along:f32=select(-1.,1.,da>=0.);
 let nA:f32=lengthA*16.-1.;
 let nB:f32=lengthB*16.-1.;
 let head:f32=a0+da*entry;
 let tail:f32=a0+da*bound;
 let beginA:i32=i32(max(0.,min(nA,floor((head-along*radius)*16.))));
 let endA:i32=i32(max(0.,min(nA,floor((tail+along*radius)*16.))));
 let invL:f32=1./max(1e-18,dx*dx+dz*dz);
 for(var row:i32=beginA;row>=0&&row<=i32(nA);row+=i32(along)){
   let axis:f32=f32(row)*pitch;
   // Measure from the cell, never from the volume centre. The rounded
   // coordinate system must not depend on which neighbours were packed.
   let localA:f32=select(o.z-(mz+axis)+shiftZ,o.x-(mx+axis)+shiftX,major);
   let l0:f32=(-radius-localA)*ia;
   let l1:f32=(pitch+radius-localA)*ia;
   let nearT:f32=max(.001,max(min(ay,by),min(l0,l1)));
   let farT:f32=min(bound,max(l0,l1));
   if(nearT>=bound){break;}
   let x0:f32=b0+db*nearT;
   let x1:f32=b0+db*farT;
   let beginB:i32=i32(max(0.,floor((min(x0,x1)-radius)*16.)));
   let endB:i32=i32(min(nB,floor((max(x0,x1)+radius)*16.)));
   let y:f32=o.y+d.y*nearT;
   let minY:f32=min(y,o.y+d.y*farT);
   let baseX:f32=shiftX+dx*nearT;
   let baseZ:f32=shiftZ+dz*nearT;
   for(var col:i32=beginB;col<=endB;col++){
     var i:i32=row;
     var j:i32=col;
     if(!major){i=col;j=row;}
     if(!full){
       let ui:u32=u32(i)>>u32(level);
       let uj:u32=u32(j)>>u32(level);
       let tile:u32=(ui>>3u)+(uj>>3u)*u32(columns);
       let mask:u32=grassWord(u32(-1.-first)+tile,(uj>>1u)&3u);
       let bit:u32=(ui&7u)+8u*(uj&1u);
       if(((mask>>bit)&1u)==0u){continue;}
     }
     let X:u32=rootX+u32(i);
     let Z:u32=rootZ+u32(j);
     let id:u32=hash32(u32(key)^((Z>>31u)*0x3f8ec311u)^(X*0x9e3779b1u)^(Z*0x85ebca77u));
     let vigor:f32=f32(id&255u)*.00390625;
     let potential:f32=grow*(.064+.089*vigor);
     if(vigor<.024||minY>=potential){continue;}
     let u:f32=o.x-(mx+f32(i)*pitch)+baseX-f32((id>>8u)&255u)*.000244140625;
     let v0:f32=o.z-(mz+f32(j)*pitch)+baseZ-f32((id>>16u)&255u)*.000244140625;
     // Distance to the finite chord in the undeformed horizontal plane.
     let alongT:f32=max(0.,min(farT-nearT,-(u*dx+v0*dz)*invL));
     let vx:f32=u+dx*alongT;
     let vz:f32=v0+dz*alongT;
     if(vx*vx+vz*vz>radius*radius){continue;}
     let lush:f32=grassVigor(X,Z,u32(key));
     let height:f32=potential*(.668+.332*lush);
     var flowering:bool=flowers>0.;
     if(flowering){
       // Weeds of a lawn stand together where it is moist. A head is a low dome.
       let bud:u32=hash32(id+30011u);
       let draw:f32=f32(bud&65535u)*.0000152587890625;
       let many:f32=lush*lush*(1.+lush);
       flowering=draw<flowers*many;
       if(flowering){
         let gold:f32=select(0.,1.,draw>=daisies*many);
         let wideness:f32=(.0088+.0062*gold)*(.8+.4*f32((bud>>16u)&255u)*.00390625);
         let squash:f32=2.6-1.1*gold;
         let up:f32=(y-.92*potential)*squash;
         let climb:f32=d.y*squash;
         let a2:f32=dx*dx+climb*climb+dz*dz;
         let b2:f32=u*dx+up*climb+v0*dz;
         let c2:f32=u*u+up*up+v0*v0-wideness*wideness;
         let root:f32=b2*b2-a2*c2;
         if(root>0.){
           let l:f32=(-b2-sqrt(root))/a2;
           let t:f32=nearT+l;
           if(t>.001&&t<bound){
             if(shadow){
               let tr:vec3f=hit.through;
               hit.through=vec3f(.24*tr.x,.21*tr.y,(.19-.15*gold)*tr.z);
               hit.t=t;
             }else{
               let X1:f32=(u+dx*l)/wideness;
               let Z1:f32=(v0+dz*l)/wideness;
               let n1:vec3f=normalize(vec3f(.6*X1,.8,.6*Z1));
               bound=t;
               hit=TurfHit(t,n1,flowerFlutes(X1,Z1,gold,f32(bud>>24u)*.00390625),hit.through,bud);
             }
           }
         }
       }
     }
     if(minY>=height&&!flowering){continue;}
     let twist:f32=f32(id>>24u)*.0245436926;
     let distance:f32=dx*v0-dz*u;
     var startX:f32=cos(twist);
     var startZ:f32=sin(twist);
     for(var line:i32=0;line<7;line++){
       let cs:f32=startX;
       let sn:f32=startZ;
       startX= -.737368879*cs-.675490294*sn;
       startZ=.675490294*cs-.737368879*sn;
       let rand:u32=hash32(id+u32(line)*45889u);
       // On a flowering plant the first shoot carries the head.
       let stem:bool=flowering&&line==0;
       let tip:f32=select(height*(.46+even+(.54-even)*f32(rand&255u)*.00390625),.92*potential,stem);
       let spread:f32=select(.011+.031*f32((rand>>8u)&255u)*.00390625,0.,stem);
       let wide:f32=select(.00267+.0039*f32((rand>>16u)&255u)*.00390625,.00125,stem);
       // Project the tapered strip and the incoming ray onto the
       // transverse axis. A separated pair has no quadratic roots in
       // the physical ribbon. Include a conservative rounding margin.
       let reach:f32=(dx*sn-dz*cs)*spread;
       let across:f32=abs(dx*cs+dz*sn)*wide+.000003;
       if(minY>=tip||distance<min(0.,reach)-across||distance>max(0.,reach)+across){continue;}
       let rise:f32=y/tip;
       let slope:f32=d.y/tip;
       let A:f32=.75*spread*slope*slope;
       let B:f32=.5*(spread*slope*(.25+1.5*rise)-cs*dx-sn*dz);
       let C:f32=spread*rise*(.25+.75*rise)-cs*u-sn*v0;
       let disc:f32=B*B-A*C;
       if(disc>0.){
         let chord:f32=sqrt(disc);
         let q:f32=select(chord-B,-chord-B,B>=0.);
         for(var side:i32=0;side<2;side++){
           let l:f32=select(C/q,q/(A+1e-24),side>0);
           let fraction:f32=rise+l*slope;
           let t:f32=nearT+l;
           if(l<0.||t>=bound||fraction<0.||fraction>=1.){continue;}
           let width:f32=wide*(1.-select(1.,.36,stem)*fraction*fraction);
           let offset:f32=cs*(v0+dz*l)-sn*(u+dx*l);
           if(abs(offset)>=width){continue;}
           let rib:f32=offset/width;
           let tilt:f32=spread*(.25+1.5*fraction)/tip+lean*(cs-.39*sn);
           let signN:f32=select(1.,-1.,cs*d.x+sn*d.z>tilt*d.y)/sqrt(1.+tilt*tilt);
           let tint:f32=.23*(1.-lush)+.32*vigor+.45*f32(rand>>24u)*.00390625;
           let n:vec3f=vec3f(cs*signN,-tilt*signN,sn*signN);
           if(shadow){
             // Continue the entire finite segment. Each lamina contributes
             // once at its physical crossing, independent of the tiling.
             let path:f32=laminaDepth(rib,fraction,tint)/max(.43,abs(dot(n,d)));
             let tr:f32=exp(.69*(1.-path));
             let thru:vec3f=hit.through;
             hit.through=vec3f(thru.x*.132*tr,thru.y*.313*tr,thru.z*.067*tr);
             hit.t=t;
             if(hit.through.y<=.05){return hit;}
           }else{
             // Two crossing blades can round to adjacent floats along
             // the same advected ray. Within 0.5 micrometre, break a
             // geometry tie by the stable strip key. Keep the finite
             // segment and the current cell bounds exclusive.
             if(hit.t>=0.&&t>=hit.t-.0000005&&(rand>hit.token||(rand==hit.token&&t>=hit.t))){continue;}
             bound=min(bound,t+.0000005);
             hit=TurfHit(t,n,vec3f(rib,fraction,tint),hit.through,rand);
           }
         }
       }
     }
   }
   if(row==endA){break;}
 }
 return hit;
}
fn grassTint(x:f32,y:f32,tint:f32,state:f32,px:f32)->vec3f{
 if(y>=2.){
   // A daisy is a yellow button in a white frill, a dandelion is all yellow.
   let gold:f32=floor(y)-2.;
   let fold:f32=2.*(y-floor(y));
   let heart:f32=max(1.-smoothstep(.13,.21,x),gold);
   let detail:f32=1.-smoothstep(.00029,.00155,px*(1.+gold));
   let petal:f32=smoothstep(.08,.62,x)*detail;
   let rim:f32=smoothstep(.71,.98,x)*detail;
   let shade:f32=(.8+.2*tint)*(1.+.27*petal*(fold-.5)-.42*rim*fold*fold);
   return vec3f(shade*(.71+.05*heart),shade*(.71-.23*heart),shade*(.67-.64*heart));
 }
 let green:f32=state-2.*floor(state*.5);
 let rim:f32=smoothstep(.76,1.,abs(x));
 let vein:f32=1.-smoothstep(.03,.18,abs(x));
 let detail:f32=1.-smoothstep(.00025,.004,px);
 let stripe:f32=detail*(.078*sin(19.*x)+.15*rim+.22*vein);
 let light:f32=(.42+.81*y)*(.75+.47*tint)*(1.+stripe);
 let senescence:f32=smoothstep(.72,.854,tint);
 let dry:f32=min(1.,(1.-green)+.89*senescence*smoothstep(.25,.82,y)+.36*smoothstep(.78,.96,y)*smoothstep(.49,.82,tint));
 let r:f32=.042+.119*tint*tint;
 let g:f32=.092+.188*tint;
 return vec3f(light*(r+(.335-r)*dry),light*(g+(.22-g)*dry),light*(.016+.032*tint+.016*dry));
}
// Elliptic, two-sided blades. The planted axis joins the root to the
// tip. In the local chart the membrane obeys
// Y = bend * (1 - Z*Z) + cup * X*X + twist * X*Z.
// These profiles stay inside the parent box. A grazing ray can meet
// BOTH branches. Test the second if the nearer root falls off the rim.
fn leafSheet(code:f32,theme:i32)->bool{
 return (theme==83||theme==84)&&code>=2.&&code<4.;
}
fn sheetDepth(x:f32,z:f32,petal:bool)->f32{
 let rib:f32=1.-smoothstep(.01,.081,abs(x));
 return select(.88,.65,petal)+.48*rib-.24*min(1.,x*x+z*z);
}
fn sheetQuery(o:vec3f,d:vec3f,ext:vec3f,code:f32,limit:f32,shadow:bool)->TurfHit{
 var hit:TurfHit=TurfHit(-1.,vec3f(0.,1.,0.),vec3f(0.,0.,0.),vec3f(1.,1.,1.),0u);
 let petal:bool=code>=3.;
 let packedRoll:f32=(code-floor(code))*2048.;
 let s:f32=(floor(packedRoll)-1024.)/1024.;
 let co:f32=sqrt(max(0.,1.-s*s));
 let twist:f32=(packedRoll-floor(packedRoll)-.5)*.58;
 let bend:f32=select(.52,-.33,petal);
 let cup:f32=select(.17,.53,petal);
 // Rebase near the organ before dividing by its millimetre dimensions.
 let shift:f32=-(o.x*d.x+o.y*d.y+o.z*d.z);
 let hx:f32=o.x+shift*d.x;
 let hy:f32=o.y+shift*d.y;
 let x:f32=(co*hx+s*hy)/ext.x;
 let y:f32=(-s*hx+co*hy)/ext.y;
 let z:f32=(o.z+shift*d.z)/ext.z;
 let dx:f32=(co*d.x+s*d.y)/ext.x;
 let dy:f32=(-s*d.x+co*d.y)/ext.y;
 let dz:f32=d.z/ext.z;
 let a:f32=bend*dz*dz-cup*dx*dx-twist*dx*dz;
 let b:f32=.5*(dy-twist*(x*dz+z*dx))+bend*z*dz-cup*x*dx;
 let c:f32=y-bend*(1.-z*z)-cup*x*x-twist*x*z;
 let disc:f32=b*b-a*c;
 if(disc<0.){return hit;}
 let root:f32=sqrt(disc);
 let q:f32=select(-b+root,-b-root,b>=0.);
 var first:f32=0.;
 var last:f32=0.;
 if(abs(a)<1e-8){
   if(abs(b)<1e-9){return hit;}
   first=-.5*c/b;
   last=first;
 }else if(abs(q)<1e-10){
   first=-b/a;
   last=first;
 }else{
   first=min(q/a,c/q);
   last=max(q/a,c/q);
 }
 for(var side:i32=0;side<2;side++){
   let t:f32=select(first,last,side==1);
   let dist:f32=t+shift;
   if(dist<=.001||dist>=limit){continue;}
   let u:f32=x+t*dx;
   let w:f32=z+t*dz;
   let w2:f32=w*w;
   if(w2>=1.){continue;}
   let profile:f32=select(.955-.36*w2,.8+.18*w-.085*w2,petal);
   let edge:f32=select(.027,.012,petal)*sin(w*42.+29.*code);
   let width:f32=profile+edge;
   if(u*u>(1.-w2)*width*width){continue;}
   let nx:f32=-(2.*cup*u+twist*w)*ext.y/ext.x;
   let nz:f32=(2.*bend*w-twist*u)*ext.y/ext.z;
   let uX:f32=co*nx-s;
   let uY:f32=s*nx+co;
   let facing:f32=uX*d.x+uY*d.y+nz*d.z;
   let r:f32=select(1.,-1.,facing>0.)/sqrt(1.+nx*nx+nz*nz);
   hit.t=dist;
   hit.n=vec3f(r*uX,r*uY,r*nz);
   hit.uv=vec3f(u*ext.x,(bend*(1.-w2)+cup*u*u+twist*u*w)*ext.y,w*ext.z);
   if(shadow){
     let depth:f32=sheetDepth(u,w,petal)/max(.39,abs(facing*r));
     let light:f32=exp(.64*(1.-depth));
     hit.through=vec3f(select(.09,.39,petal)*light,select(.288,.143,petal)*light,select(.054,.032,petal)*light);
   }
   return hit;
 }
 return hit;
}
// A solid turned around its long axis: a pipe, a column, a cone, a chimney pot.
// Half extents: one radius, half the length, the other radius. The code says
// where the axis lies, how much narrower the far end is and how wide the hole:
// axis (0 y, 1 x, 2 z) + 4*round(63*taper) + 256*round(63*hole).
// brim: how close the next face is along the ray, 0 on an edge of a hull.
struct Turned{t:f32,n:vec3f,brim:f32}
// Water-worn fractures. Clip the unit ball by three broader balls.
// A ball centred at -b, |b|=2, crosses its outward axis at height h.
// Its squared distance field differs by e = 1 + 2 dot(b,x) - h(h+4).
// Around the join replace max(0,e) by (e+.25)^2 for |e|<.25. The
// result is C1 and still quadratic along the chord p + t d.
//
// The offsets point to three vertices of a regular tetrahedron. No
// point of the unit ball projects beyond 1/sqrt(3) on two such axes.
// With h>=.76 each blend starts beyond .591, so they cannot overlap.
fn wornStone(p:vec3f,d:vec3f,u:f32,span:f32,halfChord:f32,tone:f32)->Turned{
 var first:f32=-halfChord;var last:f32=halfChord;
 var face:vec3f=vec3f(0.,0.,0.);
 let angle:f32=117.1*tone;
 var x:f32=1.8856181*cos(angle);var z:f32=1.8856181*sin(angle);
 for(var i:i32=0;i<3;i++){
   let b:vec3f=vec3f(x,.53333333-.6*z,.4+.8*z);
   let old:f32=x;
   x=-.5*x-.8660254*z;z=.8660254*old-.5*z;
   let h:f32=.76+.30*fract((24.18+81.3*f32(i))*tone);
   let k:f32=b.x*d.x+b.y*d.y+b.z*d.z;
   let c:f32=1.+2.*(b.x*p.x+b.y*p.y+b.z*p.z)-h*(h+4.);
   if(c+2.*max(k*first,k*last)<=-.25){continue;}
   // First intersect the two sharp intervals. Only an endpoint in
   // the transition needs a second quadratic for the round shoulder.
   let delta:f32=k*k+u*(span-c);
   if(delta<0.){return Turned(1.,face,-1.);}
   let r:f32=sqrt(delta);let t:f32=(-k-r)/u;
   if(t>first){first=t;face=b;}
   last=min(last,(-k+r)/u);
   if(first>last){break;}
   let left:bool=abs(c+2.*k*first)<.25;
   let right:bool=abs(c+2.*k*last)<.25;
   if(left||right){
     let a:f32=u+4.*k*k;let j:f32=c+.25;
     let disc:f32=a*span-u*j*j;
     if(disc<0.){return Turned(1.,face,-1.);}
     let root:f32=sqrt(disc);
     if(left){
       first=(-2.*k*j-root)/a;
       let f:f32=2.*(j+2.*k*first);
       face=vec3f(b.x*f,b.y*f,b.z*f);
     }
     if(right){last=(-2.*k*j+root)/a;}
   }
 }
 return Turned(first,face,last);
}
// The frame in which the axis is y. The same swap leads back out of it.
fn turnedFrame(p:vec3f,axis:i32)->vec3f{
 return vec3f(select(p.x,p.y,axis==1),select(select(p.y,p.x,axis==1),p.z,axis==2),select(p.z,p.y,axis==2));
}
// The part of a ray inside a cone. Its radius is sqrt(g)*(r-slope*t), and at t=0
// the ray is nearest to the axis. If it passes by, the second number is the
// smaller one.
fn coneSpan(w:f32,miss:f32,r:f32,slope:f32,g:f32)->vec3f{
 // b*b-a*c, without the large terms that cancel along the axis.
 let root:f32=g*(w*r*r+slope*slope*miss)-w*miss;
 if(root<0.){return vec3f(1.,0.,0.);}
 let a:f32=w-g*slope*slope;
 let b:f32=g*r*slope;
 let q:f32=-b-select(-1.,1.,b>=0.)*sqrt(max(.00000000000000000001,root));
 let near:f32=(miss-g*r*r)/q;
 let away:f32=q/select(a,.000000000001,abs(a)<.000000000001);
 let low:f32=min(near,away);
 let high:f32=max(near,away);
 if(a>=0.){return vec3f(low,high,0.);}
 // Steeper than the side, a ray meets it once. The other root lies in the
 // mirror image of the cone beyond its tip.
 return vec3f(select(-1000000000.,high,slope<0.),select(low,1000000000.,slope<0.),0.);
}
// A turned solid is met from outside, like a box, or from within its hole.
// Every ray of a city passes this code, so it stays short (tests/solids.mjs
// knows the long way round).
fn turnedHit(p:vec3f,d:vec3f,size:vec3f,code:f32)->Turned{
 let shape:i32=i32(code);
 let axis:i32=shape&3;
 let s:f32=f32((shape>>2u)&63)/126.;
 let hole:f32=f32((shape>>8u)&63)/63.;
 // Rebase near the solid, then where the ray passes the axis. A distant or a
 // long thin pipe would lose its width to rounding otherwise.
 let shift:f32=-(p.x*d.x+p.y*d.y+p.z*d.z);
 let o:vec3f=turnedFrame(vec3f(p.x+d.x*shift,p.y+d.y*shift,p.z+d.z*shift),axis);
 let e:vec3f=turnedFrame(d,axis);
 let dx:f32=e.x/size.x;
 let dy:f32=e.y/size.y;
 let dz:f32=e.z/size.z;
 // Along the axis it passes it a kilometre away at most, or the way back from
 // there costs millimetres.
 let w:f32=max(.000001,dx*dx+dz*dz);
 let mid:f32=-(o.x*dx/size.x+o.z*dz/size.z)/w;
 let x:f32=o.x/size.x+mid*dx;
 let y:f32=o.y/size.y+mid*dy;
 let z:f32=o.z/size.z+mid*dz;
 let miss:f32=x*x+z*z;
 let none:Turned=Turned(1000000000.,vec3f(0.,1.,0.),0.);
 if(miss>1.){return none;}
 // Between the two ends, and inside the wall between them.
 let r:f32=1.-s-s*y;
 let slope:f32=s*dy;
 let k:f32=1./select(dy,.000000000001,abs(dy)<.000000000001);
 let first:f32=-y*k-abs(k);
 let last:f32=-y*k+abs(k);
 let start:f32=.001-shift-mid;
 let wall:vec3f=coneSpan(w,miss,r,slope,1.);
 var t:f32=max(wall.x,first);
 var side:f32=select(1.,0.,first>wall.x);
 if(min(wall.y,last)<max(t,start)){return none;}
 if(hole>0.){
   // In through an end, or inside from the start: the far side of the hole.
   let core:vec3f=coneSpan(w,miss,r,slope,hole*hole);
   let now:f32=max(t,start);
   if(core.x<=now&&core.y>now){
     if(core.y>=last){return none;}
     t=core.y;
     side=-1.;
   }
 }
 if(t<=start){return none;}
 let lean:f32=side*select(1.,hole*hole,side<0.)*s*(r-slope*t);
 let n:vec3f=vec3f(side*(x+t*dx)/size.x,select(lean,select(1.,-1.,dy>0.),side==0.)/size.y,side*(z+t*dz)/size.z);
 return Turned(shift+mid+t,turnedFrame(normalize(n),axis),1.);
}
// A limb: all that a ball passes on its way along the axis while its radius
// changes. An arm, a neck, a bottle, a cushion. Its box and its axis are those of
// a turned solid. The code says how much smaller the last ball is than the first
// one, and how far the way between them swells:
// axis (0 y, 1 x, 2 z) + 4*round(63*taper) + 256*round(63*bulge).
// Let t go from -1 to 1 on the way and the first ball have the radius 1. Then the
// square of the radius is (a+b*t)^2+belly*(1-t*t), and because that is a
// quadratic in t, the outside is one quadric between two balls and has no crease.
// unit: from metres to these lengths, reach: half the way.
struct Limb{unit:vec3f,a:f32,b:f32,belly:f32,reach:f32}
fn limbOf(size:vec3f,code:f32)->Limb{
 let shape:i32=i32(code);
 let b:f32=-f32((shape>>2u)&63)/126.;
 let a:f32=1.+b;
 // The ends of a flat one are as long as its two radii are on average. The way
 // is never nothing, or the quadric would be.
 let s:f32=min(sqrt(size.x*size.z),.995*size.y);
 let high:f32=size.y/s;
 // A ball cannot swell: nothing on the way may reach beyond the ends.
 let belly:f32=min(f32((shape>>8u)&63)/31.5,(1.+2.*b)*(high-1.));
 // The widest ball fills the box.
 let g:f32=belly-b*b;
 let at:f32=max(-1.,a*b/max(.000001,g));
 let wide:f32=sqrt(a*a+belly+at*(2.*a*b-g*at));
 return Limb(vec3f(wide/size.x,wide/s,wide/size.z),a,b,belly,high*wide-a);
}
fn limbHit(p:vec3f,d:vec3f,size:vec3f,code:f32)->Turned{
 let axis:i32=i32(code)&3;
 let k:Limb=limbOf(size,code);
 // Rebased twice, as above.
 let shift:f32=-(p.x*d.x+p.y*d.y+p.z*d.z);
 let o:vec3f=turnedFrame(vec3f(p.x+d.x*shift,p.y+d.y*shift,p.z+d.z*shift),axis);
 let e:vec3f=turnedFrame(d,axis);
 let dx:f32=e.x*k.unit.x;
 let dy:f32=e.y*k.unit.y;
 let dz:f32=e.z*k.unit.z;
 let w:f32=max(.000001,dx*dx+dz*dz);
 let mid:f32=-(o.x*k.unit.x*dx+o.z*k.unit.z*dz)/w;
 let x:f32=o.x*k.unit.x+mid*dx;
 let y:f32=o.y*k.unit.y+k.b+mid*dy;
 let z:f32=o.z*k.unit.z+mid*dz;
 let miss:f32=x*x+z*z;
 let none:Turned=Turned(1000000000.,vec3f(0.,1.,0.),0.);
 // The quadric. It holds the balls as well, so whoever misses it misses all.
 let ab:f32=k.a*k.b;
 let g:f32=k.belly-k.b*k.b;
 let r:f32=k.a+k.b;
 let span:f32=k.reach*k.reach+g;
 let c:f32=span*(miss-k.a*k.a-k.belly)+(g*y-2.*k.reach*ab)*y-ab*ab;
 let root:f32=dy*dy*(k.belly*(r+k.belly)-g*miss)-w*c;
 if(root<0.){return none;}
 let u:f32=span*w+g*dy*dy;
 let q:f32=dy*(g*y-k.reach*ab);
 let s:f32=sqrt(span*root);
 // Of the two forms of a root the one that takes no difference.
 var t:f32=select(c/max(.000000000001,s-q),-(q+s)/select(u,.000000000001,abs(u)<.000000000001),q>=0.);
 // The place on the way of the ball that the quadric touches there. Beyond the
 // ends the last ball takes over. A ray steeper than the side of a cone that
 // comes from its wide end has been within the quadric all the time.
 var at:f32=min(1.,max(-1.,(k.reach*(y+t*dy)+ab)/span));
 if(u<0.&&dy>0.){at=-1.;}
 if(abs(at)==1.){
   let up:f32=y-k.reach*at;
   let l:f32=w+dy*dy;
   let ball:f32=l*(select(1.,r*r,at>0.)-miss)-w*up*up;
   if(ball<0.){return none;}
   t=-(up*dy+sqrt(ball))/l;
 }
 if(t<=.001-shift-mid){return none;}
 let n:vec3f=vec3f((x+t*dx)*k.unit.x,(y+t*dy-k.reach*at)*k.unit.y,(z+t*dz)*k.unit.z);
 return Turned(shift+mid+t,turnedFrame(normalize(n),axis),1.);
}
// A hull: a box cut by planes, the body of a car, a seat, a boat. The code is a
// row of optics/hull.py. A cut keeps a*x+b*y+c*z<=k in the box from -1 to 1, for x
// of either sign.
fn hullHit(p:vec3f,d:vec3f,size:vec3f,code:f32)->Turned{
 let row:i32=i32(code);
 let shift:f32=-(p.x*d.x+p.y*d.y+p.z*d.z);
 let x:f32=(p.x+d.x*shift)/size.x;
 let y:f32=(p.y+d.y*shift)/size.y;
 let z:f32=(p.z+d.z*shift)/size.z;
 let dx:f32=d.x/size.x;
 let dy:f32=d.y/size.y;
 let dz:f32=d.z/size.z;
 let ix:f32=1./(dx+.000000000001);
 let iy:f32=1./(dy+.000000000001);
 let iz:f32=1./(dz+.000000000001);
 let nx:f32=-x*ix-abs(ix);
 let ny:f32=-y*iy-abs(iy);
 let nz:f32=-z*iz-abs(iz);
 // The last plane that the ray enters, the one before it, and the first that it
 // leaves. Where two of them meet is an edge.
 var first:f32=max(nx,max(ny,nz));
 var second:f32=max(min(nx,ny),min(max(nx,ny),nz));
 var last:f32=min(abs(ix)-x*ix,min(abs(iy)-y*iy,abs(iz)-z*iz));
 let none:Turned=Turned(1000000000.,vec3f(0.,1.,0.),0.);
 if(first>last){return none;}
 var n:vec3f=vec3f(select(0.,select(1.,-1.,dx>0.),first==nx),select(0.,select(1.,-1.,dy>0.),first==ny),select(0.,select(1.,-1.,dz>0.),first==nz));
 let cuts:i32=hullCuts(row);
 for(var i:i32=0;i<cuts;i++){
   let c:Cut=hullCut(row,i);
   let rate:f32=c.b*dy+c.c*dz;
   let room:f32=c.k-c.b*y-c.c*z;
   for(var s:i32=-1;s<2;s+=2){
     let a:f32=f32(s)*c.a;
     let r:f32=rate+a*dx+.000000000001;
     let t:f32=(room-a*x)/r;
     if(r>0.){last=min(last,t);}
     else if(t>first){second=first;first=t;n=vec3f(a,c.b,c.c);}
     else{second=max(second,t);}
     // A cut that runs straight across is only one plane.
     if(c.a==0.){break;}
   }
   if(first>last){return none;}
 }
 if(first<=.001-shift){return none;}
 return Turned(shift+first,normalize(vec3f(n.x/size.x,n.y/size.y,n.z/size.z)),min(first-second,last-first));
}
// The edges of a hull look round: near one, its two planes share the normal. All
// planes count by how close they are, so the look has no step where they meet. An
// end that goes on in another piece looks upright instead.
fn hullLook(p:vec3f,size:vec3f,code:f32)->vec3f{
 let row:i32=i32(code);
 let soft:f32=1./max(.0001,hullEdge(row)*min(size.x,min(size.y,size.z)));
 let near:vec3f=vec3f(max(0.,1.-(size.x-abs(p.x))*soft),max(0.,1.-(size.y-abs(p.y))*soft),max(0.,1.-(size.z-abs(p.z))*soft));
 var x:f32=near.x*near.x*select(-1.,1.,p.x>0.);
 let end:f32=select(hullFoot(row),hullTop(row),p.y>0.);
 var y:f32=near.y*near.y*select(-end,end,p.y>0.);
 var z:f32=near.z*near.z*select(-1.,1.,p.z>0.);
 let cuts:i32=hullCuts(row);
 for(var i:i32=0;i<cuts;i++){
   let c:Cut=hullCut(row,i);
   let a:f32=c.a/size.x;
   let b:f32=c.b/size.y;
   let e:f32=c.c/size.z;
   let g:f32=1./sqrt(a*a+b*b+e*e);
   let room:f32=c.k-b*p.y-e*p.z;
   for(var s:i32=-1;s<2;s+=2){
     let f:f32=f32(s)*a;
     let close:f32=min(1.,max(0.,1.-(room-f*p.x)*g*soft));
     let share:f32=close*close*g;
     x+=share*f;
     y+=share*b;
     z+=share*e;
     if(c.a==0.){break;}
   }
 }
 y=y*(1.-(1.-end)*near.y*near.y);
 // A panel bulges, so that what it mirrors runs over it as on pressed steel.
 let crown:f32=hullCrown(row);
 x+=crown*p.x/size.x;
 y+=crown*p.y/size.y;
 z+=crown*p.z/size.z;
 return normalize(vec3f(x,y,z+.000000000001));
}
// How far a place is from the rim of a rectangle with round corners.
fn roundBox(x:f32,y:f32,w:f32,h:f32,r:f32)->f32{
 let a:f32=abs(x)-w+r;
 let b:f32=abs(y)-h+r;
 let c:f32=max(a,0.);
 let d:f32=max(b,0.);
 return sqrt(c*c+d*d)+min(max(a,b),0.)-r;
}
// How far the nearest shut line of a body is: around the doors, of which the last
// one gives way to the wheel, the lid of the tank, the bonnet and the boot. n: the way
// that the panel faces.
fn shutLine(p:vec3f,n:vec3f,size:vec3f,code:f32)->f32{
 let row:i32=i32(code);
 let a:f32=hullSeam(row,0);
 if(a<=0.){return 9.;}
 let low:f32=hullSeam(row,4);
 if(abs(n.x)>.55){
   let b:f32=hullSeam(row,1);
   let c:f32=hullSeam(row,2);
   let wheel:f32=p.z-hullSeam(row,3);
   let axle:f32=p.y-hullSeam(row,5);
   let arch:f32=hullSeam(row,6);
   var gap:f32=abs(roundBox(p.z-.5*(a+b),p.y-low-1.,.5*(a-b),1.,.05));
   if(c<b){gap=min(gap,abs(max(roundBox(p.z-.5*(b+c),p.y-low-1.,.5*(b-c),1.,.05),arch-sqrt(wheel*wheel+axle*axle))));}
   if(p.x>0.){gap=min(gap,abs(roundBox(wheel,axle-arch-.1,.07,.065,.02)));}
   return gap;
 }
 if(n.z<-.5){return abs(roundBox(p.x,p.y-low-1.1,.78*size.x,1.,.06));}
 if(n.y<.4){return 9.;}
 if(p.z<0.){return abs(abs(p.x)-.78*size.x);}
 return abs(roundBox(p.x,p.z-size.z+2.17,.83*size.x,2.,.12));
}
// The part of a pixel that a line covers. reach: half of its width.
fn gapShare(gap:f32,reach:f32,px:f32)->f32{return max(0.,min(min(1.,2.*reach/px),(reach+.5*px-gap)/px));}
// Leaves that stand close: hedges, climbers on a wall, plants in a bed or a pot,
// and what the trees have dropped. A solid of type 9 with theme 130 is a box in
// metres. The walk goes through the cells of its outer layer, one leaf in each.
// Behind that layer a hedge is dark and lets nothing through. Its code holds
// kind + 16 * cover (31) + 512 * tint (63) + 32768 * share of flowers (63).
// 0 box 1 yew 2 privet 3 beech 4 ivy 5 creeper 6 bedding 7 geranium 8 bulbs
// 9 azalea 10 fallen leaves 11 weeds. dist/verdure.js writes them. Fallen leaves have
// their outline and their red in the place of the flowers.
fn thicketPitch(kind:i32)->f32{
 if(kind==0){return .027;}
 if(kind==1){return .034;}
 if(kind==2){return .046;}
 if(kind==3){return .068;}
 if(kind==4){return .076;}
 if(kind==5){return .098;}
 if(kind==6){return .046;}
 if(kind==7){return .058;}
 if(kind==8){return .064;}
 if(kind==9){return .034;}
 if(kind==10){return .088;}
 return .05;
}
// Two smooth octaves of a field on the wall: where a climber has come to.
fn thicketField(x:f32,y:f32,key:u32)->f32{
 let i:f32=floor(x);
 let j:f32=floor(y);
 let a:f32=x-i;
 let b:f32=y-j;
 let u:f32=a*a*(3.-2.*a);
 let w:f32=b*b*(3.-2.*b);
 let p:u32=u32(i32(i))*0x4c2688fbu;
 let q:u32=u32(i32(j))*0x8262a14bu;
 let A:f32=f32(hash32((p+q)^key)&65535u);
 let B:f32=f32(hash32((p+0x4c2688fbu+q)^key)&65535u);
 let C:f32=f32(hash32((p+q+0x8262a14bu)^key)&65535u);
 let D:f32=f32(hash32((p+0x4c2688fbu+q+0x8262a14bu)^key)&65535u);
 return ((A+(B-A)*u)*(1.-w)+(C+(D-C)*u)*w)*.0000152587890625;
}
// The outline of a leaf or a flower over its own length and width: inside below 1.
fn thicketShape(kind:i32,flower:bool,u:f32,w:f32,form:i32,grain:f32)->f32{
 let r:f32=u*u+w*w;
 if(flower){
   if(kind==8){return u*u*1.7+w*w;}
   let petal:f32=.62+.36*abs(cos(2.5*atan2(u,w)+grain));
   return r/(petal*petal);
 }
 if(kind==1){
   // A sprig: needles on both sides of a twig.
   let comb:f32=fract(5.5*w+1.3*abs(u));
   return select(r*1.05,9.,abs(u)>.09&&comb>.56);
 }
 if(kind==4||(kind==10&&form==1)){
   let lobe:f32=.73+.25*cos(5.*atan2(u,w));
   return r/(lobe*lobe);
 }
 if(kind==5){
   let lobe:f32=.72+.27*cos(3.*atan2(u,w));
   return r/(lobe*lobe);
 }
 if(kind==7){
   let lobe:f32=.93+.05*cos(9.*atan2(u,w));
   return r/(lobe*lobe);
 }
 if(kind==8||kind==11){return u*u*13.+w*w;}
 if(kind==10&&form==2){
   // The fan of a ginkgo.
   return select(r*1.02,9.,abs(u)>.16+.86*(w+.72));
 }
 return u*u*(1.75+.85*w)+w*w;
}
fn thicketQuery(o:vec3f,d:vec3f,ext:vec3f,k:f32,code:f32,sway:f32,limit:f32,shadow:bool)->TurfHit{
 var hit:TurfHit=TurfHit(-1.,vec3f(0.,1.,0.),vec3f(0.,0.,0.),vec3f(1.,1.,1.),0u);
 let ix:f32=1./(d.x+1e-12);
 let iy:f32=1./(d.y+1e-12);
 let iz:f32=1./(d.z+1e-12);
 let ex:f32=ext.x*abs(ix);
 let ey:f32=ext.y*abs(iy);
 let ez:f32=ext.z*abs(iz);
 var t:f32=max(.0011,max(-o.x*ix-ex,max(-o.y*iy-ey,-o.z*iz-ez)));
 var last:f32=min(limit,min(-o.x*ix+ex,min(-o.y*iy+ey,-o.z*iz+ez)));
 if(t>=last){return hit;}
 let bits:u32=u32(code);
 let kind:i32=i32(bits&15u);
 let cover:f32=f32((bits>>4u)&31u)*.0322580645;
 let bloom:f32=f32((bits>>15u)&63u)*.0158730159;
 let form:i32=i32((bits>>15u)&3u);
 let pitch:f32=thicketPitch(kind);
 let climber:bool=kind==4||kind==5;
 let fallen:bool=kind==10;
 let loose:bool=climber||fallen||kind==11;
 let low:bool=kind>=6&&kind<=8;
 // Behind the leaves stands the wood, and no light comes through.
 let shell:f32=pitch*select(2.7,1.9,low);
 var wood:f32=1e8;
 if(!loose&&ext.x>shell&&ext.z>shell&&ext.y>.5*shell){
   let cx:f32=(ext.x-shell)*abs(ix);
   let cz:f32=(ext.z-shell)*abs(iz);
   let cy:f32=(ext.y-.5*shell)*abs(iy);
   let my:f32=-(o.y+.5*shell)*iy;
   let enter:f32=max(-o.x*ix-cx,max(my-cy,-o.z*iz-cz));
   let leave:f32=min(-o.x*ix+cx,min(my+cy,-o.z*iz+cz));
   if(enter<leave&&leave>t&&enter<last){wood=max(t,enter);last=wood;}
 }
 let key:u32=u32(k*65535.)*0x9e3779b1u;
 let inv:f32=1./pitch;
 let sx:f32=select(-1.,1.,d.x>=0.);
 let sy:f32=select(-1.,1.,d.y>=0.);
 let sz:f32=select(-1.,1.,d.z>=0.);
 var i:f32=floor((o.x+t*d.x)*inv+.5);
 var j:f32=floor((o.y+t*d.y)*inv+.5);
 var l:f32=floor((o.z+t*d.z)*inv+.5);
 let tx:f32=pitch*abs(ix);
 let ty:f32=pitch*abs(iy);
 let tz:f32=pitch*abs(iz);
 var nx:f32=((i+.5*sx)*pitch-o.x)*ix;
 var ny:f32=((j+.5*sy)*pitch-o.y)*iy;
 var nz:f32=((l+.5*sz)*pitch-o.z)*iz;
 for(var walk:i32=0;walk<30&&t<last;walk++){
   let end:f32=min(last,min(nx,min(ny,nz)));
   let id:u32=hash32((u32(i32(i))*15391u+u32(i32(j))*26393u+u32(i32(l))*86561u)^key);
   let grain:f32=f32(id&255u)*.00390625;
   let X:f32=i*pitch;
   let Y:f32=j*pitch;
   let Z:f32=l*pitch;
   // How far this cell lies below the clipped face, in cells.
   let dx:f32=ext.x-abs(X);
   let dy:f32=ext.y-Y;
   let dz:f32=ext.z-abs(Z);
   let deep:f32=min(dx,min(dy,dz))*inv;
   var share:f32=cover;
   if(climber){
     // It starts at the foot of the wall and thins out above and beside.
     let high:f32=.5+.5*Y/ext.y;
     let side:f32=X/ext.x;
     let reach:f32=1.35*thicketField(X*.62,Y*.27,key)+.55*thicketField(X*2.3,Y*1.7,key);
     share=cover*smoothstep(-.06,.10,reach-.93*high-.42*side*side*side*side);
   }else if(fallen){
     let rx:f32=X/ext.x;
     let rz:f32=Z/ext.z;
     // The wind heaps them. At its edge a tile is like its neighbour.
     let e2:f32=max(rx*rx,rz*rz);
     let edge:f32=e2*e2*e2;
     share=cover*(1.+(1.5*thicketField(X*1.3,Z*1.3,key)-.75)*(1.-edge))*select(1.,.6,edge>.9);
   }else if(kind==11){
     share=cover*smoothstep(.42,.75,thicketField(X*3.1+Z*3.1,.5,key));
   }else if(deep<.5){share=cover*.55;}
   if(grain<share){
     let r0:f32=f32((id>>8u)&255u)*.0078431373-1.;
     let r1:f32=f32((id>>16u)&255u)*.0078431373-1.;
     let r2:f32=f32(id>>24u)*.0078431373-1.;
     let flower:bool=low&&deep<1.6&&abs(r1)<bloom;
     // A clipped face shows its leaves flat, the crown of a bed shows them the sky.
     var ax:f32=.8*r0;
     var ay:f32=.35+.6*r1;
     var az:f32=.8*r2;
     if(fallen){ax=.42*r0;ay=1.;az=.42*r2;}
     else if(climber){ax=.55*r0;ay=.34+.35*r1;az=1.;}
     else if(kind==11||(kind==8&&!flower)){ay=.12*r1;}
     else if(flower){ax=.5*r0+.4*X/ext.x;ay=1.;az=.5*r2+.4*Z/ext.z;}
     else if(dy<=dx&&dy<=dz){ay+=.9;}
     else if(dx<dz){ax+=select(-.9,.9,X>0.);}
     else{az+=select(-.9,.9,Z>0.);}
     ax+=sway*(1.+r2)*select(1.,0.,fallen);
     let nn:f32=1./sqrt(ax*ax+ay*ay+az*az+1e-9);
     ax*=nn;ay*=nn;az*=nn;
     // The tip hangs on a wall and stands in a bed.
     var bx:f32=r1;
     var by:f32=.4*r0;
     var bz:f32=.31+.69*r0;
     if(climber){bx=.6*r2;by=-1.;bz=0.;}
     else if(kind==8||kind==11){bx=.25*r2;by=1.;bz=.25*r1;}
     let along:f32=bx*ax+by*ay+bz*az;
     bx-=along*ax;by-=along*ay;bz-=along*az;
     let bn:f32=1./sqrt(bx*bx+by*by+bz*bz+1e-9);
     bx*=bn;by*=bn;bz*=bn;
     let fx:f32=ay*bz-az*by;
     let fy:f32=az*bx-ax*bz;
     let fz:f32=ax*by-ay*bx;
     let off:f32=select(.24,0.,fallen)*(2.*fract(grain*29.73)-1.)*pitch;
     let px:f32=X+off*ax-o.x;
     let py:f32=Y+off*ay-o.y;
     let pz:f32=Z+off*az-o.z;
     let facing:f32=ax*d.x+ay*d.y+az*d.z;
     let at:f32=(px*ax+py*ay+pz*az)/(facing+select(-1e-9,1e-9,facing>=0.));
     if(at>=t&&at<end){
       let qx:f32=at*d.x-px;
       let qy:f32=at*d.y-py;
       let qz:f32=at*d.z-pz;
       let size:f32=inv*select(1.62,1.38,flower)*(1.+.3*(fract(grain*12.223)-.3));
       let u:f32=(qx*fx+qy*fy+qz*fz)*size;
       let w:f32=(qx*bx+qy*by+qz*bz)*size;
       if(thicketShape(kind,flower,u,w,form,grain)<1.){
         let flip:f32=select(1.,-1.,facing>0.);
         // The two halves of a leaf rise from its midrib.
         let bend:f32=select(.34,.12,fallen)*u;
         let mx:f32=flip*ax+bend*fx;
         let my:f32=flip*ay+bend*fy;
         let mz:f32=flip*az+bend*fz;
         let mn:f32=1./sqrt(mx*mx+my*my+mz*mz);
         hit.t=at;
         hit.n=vec3f(mx*mn,my*mn,mz*mn);
         hit.uv=vec3f(u,w,grain/max(.01,share)*.98+select(0.,2.,flower));
         if(!shadow){return hit;}
         let thru:vec3f=hit.through;
         hit.through=vec3f(thru.x*.10,thru.y*.23,thru.z*.06);
         if(hit.through.y<.05){return hit;}
       }
     }
   }
   if(nx<=ny&&nx<=nz){t=nx;nx+=tx;i+=sx;}
   else if(ny<=nz){t=ny;ny+=ty;j+=sy;}
   else{t=nz;nz+=tz;l+=sz;}
 }
 if(wood<1e7&&t>=wood){
   // Twigs and shade. The third coordinate below zero names them.
   hit.t=max(.0011,wood);
   hit.n=vec3f(-d.x,-d.y,-d.z);
   hit.uv=vec3f(o.x+wood*d.x,o.y+wood*d.y,-1.);
   hit.through=vec3f(0.,0.,0.);
 }
 return hit;
}
fn thicketMix(a:vec3f,b:vec3f,t:f32)->vec3f{
 return vec3f(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t);
}
// The petals of one plant have one colour. A bed has two or three.
fn thicketPetal(kind:i32,k:f32,grain:f32)->vec3f{
 let pick:f32=fract(k*7.31+select(0.,.37,grain>.62)+select(0.,.21,grain>.9));
 if(kind==7){
   if(pick<.62){return vec3f(.62,.025,.022);}
   if(pick<.85){return vec3f(.72,.14,.24);}
   return vec3f(.78,.72,.7);
 }
 if(pick<.18){return vec3f(.78,.75,.68);}
 if(pick<.36){return vec3f(.80,.47,.022);}
 if(pick<.52){return vec3f(.60,.028,.03);}
 if(pick<.68){return vec3f(.68,.17,.30);}
 if(pick<.84){return vec3f(.20,.075,.42);}
 return vec3f(.78,.21,.025);
}
fn thicketTint(u:f32,w:f32,grain:f32,k:f32,code:f32,px:f32)->vec3f{
 let bits:u32=u32(code);
 let kind:i32=i32(bits&15u);
 let tint:f32=f32((bits>>9u)&63u)*.0158730159;
 if(grain<0.){
   let bare:f32=.6+.8*thicketField(u*31.,w*31.,7u);
   return vec3f(.021*bare,.019*bare,.011*bare);
 }
 if(grain>=2.){
   let petal:vec3f=thicketPetal(kind,k,grain-2.);
   let r:f32=sqrt(u*u+w*w);
   let eye:f32=select(1.-smoothstep(.16,.3,r),0.,kind!=6);
   let shade:f32=.62+.5*min(1.,r)+.12*cos(23.*atan2(u,w));
   return thicketMix(vec3f(petal.x*shade,petal.y*shade,petal.z*shade),vec3f(.55,.36,.03),eye);
 }
 // Dark and light of the year, and what a leaf turns to.
 var dark:vec3f=vec3f(.022,.053,.016);
 var fresh:vec3f=vec3f(.082,.155,.034);
 var old:vec3f=vec3f(.28,.16,.05);
 if(kind==1){dark=vec3f(.014,.036,.014);fresh=vec3f(.055,.105,.026);}
 if(kind==2){dark=vec3f(.04,.085,.024);fresh=vec3f(.11,.19,.04);}
 if(kind==3){dark=vec3f(.038,.09,.026);fresh=vec3f(.10,.185,.04);old=vec3f(.27,.115,.042);}
 if(kind==4){dark=vec3f(.02,.052,.019);fresh=vec3f(.06,.12,.034);}
 if(kind==5){dark=vec3f(.035,.088,.026);fresh=vec3f(.085,.17,.037);old=vec3f(.36,.026,.014);}
 if(kind==6||kind==8){dark=vec3f(.045,.11,.03);fresh=vec3f(.10,.20,.045);}
 if(kind==7){dark=vec3f(.06,.13,.035);fresh=vec3f(.12,.22,.05);}
 if(kind==9){dark=vec3f(.028,.068,.02);fresh=vec3f(.08,.16,.035);}
 if(kind==11){dark=vec3f(.05,.105,.026);fresh=vec3f(.13,.21,.05);}
 // What is green all year turns only from the pale green of its new shoots.
 if(kind<=2||kind==4||kind==9){old=vec3f(1.5*fresh.x,1.4*fresh.y,1.2*fresh.z);}
 var tone:vec3f=thicketMix(dark,fresh,.22+.5*fract(grain*5.17));
 if(kind==10){
   // The colour of the genus: how much red it throws back and how much green beside
   // that. Each leaf dries in its own time.
   let leaf:f32=fract(grain*9.71);
   let red:f32=.12+.04*f32((bits>>17u)&15u);
   let hue:vec3f=vec3f(red,red*tint,.045);
   tone=thicketMix(hue,vec3f(.15,.085,.038),smoothstep(.2,1.,leaf));
 }else{
   let age:f32=smoothstep(.0,1.,1.5*tint+.6*(fract(grain*3.31)-.5));
   tone=thicketMix(tone,old,select(age,0.,tint<=0.));
 }
 // The veins, as long as a pixel can show them.
 let size:f32=.62*thicketPitch(kind);
 let seen:f32=1.-smoothstep(.03,.3,px/size);
 var veins:f32=0.;
 if(seen>0.&&kind!=1&&kind!=8&&kind!=11){veins=seen*(leafNetwork(u,w,grain).x-.12)*select(.5,1.1,kind==4);}
 let shade:f32=max(.2,.82+.2*w+.25*(fract(grain*41.7)-.5)+veins);
 return vec3f(tone.x*shade,tone.y*shade,tone.z*shade);
}
// Between the blades of a lawn that is mown there is no bare soil but a mat of
// shoots and dry clippings. k is minus how green it is, less a hundredth.
fn lawnFloor(k:f32,cover:f32,fleck:f32,grit:f32,wet:f32)->vec3f{
 let green:f32=min(1.,max(0.,-k-.01));
 let live:f32=green*(.55+.45*cover)*(.72+.5*fleck);
 let dark:f32=(.62+.6*grit)*(1.-.2*wet);
 let mat:vec3f=thicketMix(vec3f(.15,.112,.052),vec3f(.047,.094,.02),min(1.,live*1.15));
 return vec3f(mat.x*dark,mat.y*dark,mat.z*dark);
}
// One independent light dimension in a motion sample. Sum per-source
// upper bounds on the RGB reaching the camera, including distance taper.
// Retain a slot with probability w / sum(w) and compensate by sum(w) / w.
// Occlusion and lamina transmission only reduce this contribution. Above
// the cap use every connection, as for all settled and recorded exposures.
// Return a negative address for all sources, zero for none.
fn lampChoice(pos:vec3f,n:vec3f,ignore:f32,leaf:bool,span:vec3u,count:u32,key:u32,front:vec3f,back:vec3f)->vec3f{
 var sum:f32=0.;
 var selected:u32=0u;
 var local:u32=0u;
 var kept:f32=1.;
 for(var i:u32=0u;i<count;i++){
   let j:u32=lampAt(span,i);
   if(u[j+7u]==ignore){continue;}
   let x:f32=u[j]-pos.x;
   let y:f32=u[j+1u]-pos.y;
   let z:f32=u[j+2u]-pos.z;
   let l2:f32=x*x+y*y+z*z;
   if(l2>=625.||l2<.0001){continue;}
   let nl:f32=x*n.x+y*n.y+z*n.z;
   if(!leaf&&nl<=0.){continue;}
   let r2:f32=u[j+3u]*u[j+3u];
   // A surface reached through a dark membrane or filter can respond
   // weakly to a bright emitter. Only apply this tighter bound to the
   // diffuse lobe. The key and both rig lights keep full visibility.
   var tint:vec3f=front;
   if(nl<0.){tint=back;}
   let energy:f32=max(tint.x*u[j+4u],max(tint.y*u[j+5u],tint.z*u[j+6u]));
   let w:f32=8.*r2*energy*abs(nl)*(1.-smoothstep(324.,625.,l2))/((l2+r2)*sqrt(l2));
   sum+=w;
   if(sum>.022){return vec3f(-1.,1.,0.);}
   // A fall in the number of shadow rays never consumes a Fresnel draw.
   let xi:f32=f32(hash32(key^(0x1f98c713u+j*0x9e3779b1u))>>8u)*.000000059604644775390625;
   if(xi*sum<w){kept=w;selected=j;local=i;}
 }
 // Preserve the local source index for its conservative shadow bounds.
 return vec3f(f32(selected),sum/kept,f32(local));
}
// A secondary connection on a moving, shared diffuse return. Use
// unoccluded irradiance as a proposal only. A small positive support
// covers finite emitters crossing a tangent and specular highlights.
// The chosen path still intersects every blocker. The returned gain is
// the reciprocal selection probability. No lens or BSDF draw is used.
fn returnLight(p:vec3f,pos:vec3f,n:vec3f,span:vec3u,count:u32,key:u32,sky:vec3f)->vec3f{
 var sum:f32=0.;
 var selected:u32=0u;
 var kept:f32=1.;
 for(var i:u32=0u;i<3u+count;i++){
   var j:u32=1888u+i*8u;
   if(i>=3u){j=lampAt(span,i-3u);}
   var x:f32=u[j];
   var y:f32=u[j+1u];
   var z:f32=u[j+2u];
   var energy:f32=max(u[j+4u],max(u[j+5u],u[j+6u]));
   if(energy<=0.){continue;}
   if(i>=3u){
     let dx:f32=x-pos.x;
     let dz:f32=z-pos.z;
     y-=pos.y;
     x=dx*u[1088u]-dz*u[1089u];
     z=dx*u[1089u]+dz*u[1088u];
   }else if(i>0u){
     x-=p.x;y-=p.y;z-=p.z;
   }else{
     energy=max(sky.x*u[j+4u],max(sky.y*u[j+5u],sky.z*u[j+6u]));
   }
   let l2:f32=x*x+y*y+z*z;
   if(i>=3u){
     let r2:f32=u[j+3u]*u[j+3u];
     energy*=8.*r2/max(l2+r2,.00001);
   }else if(i>0u){
     energy/=max(.012,l2);
   }
   let cosine:f32=abs(x*n.x+y*n.y+z*n.z)/sqrt(max(.000001,l2));
   let w:f32=energy*max(.064,cosine);
   sum+=w;
   let xi:f32=f32(hash32(key^(0xc869a167u+i*0x9e3779b1u))>>8u)*.000000059604644775390625;
   if(xi*sum<w){kept=w;selected=i;}
 }
 return vec3f(-2.,sum/kept,f32(selected));
}
// The dipped beam of one head lamp in candela. h and v: how far to the near side
// and how far up, each as 57.3 times the tangent, so degrees where it matters.
// It keeps the points of UN Regulation 112 (class B) and 149, table 8, for lamps
// of today (tests/beams.mjs has the table): an edge half a degree below the
// lamp that rises by 15 degrees on the near side, a hot spot just below it,
// a wide weak foreground, and a little stray light above for signs.
fn headlight(h:f32,v:f32)->f32{
 let near:f32=max(0.,h);
 let edge:f32=-.64+1.14*(1.-exp(-.235*near));
 let low:f32=max(0.,edge-v);
 let high:f32=max(0.,v-edge);
 let lit:f32=1./(1.+exp(min(40.,(v-edge)*12.)));
 let a:f32=(h-1.3)/6.6;
 let b:f32=(low-.45)/1.5;
 let c:f32=h/24.;
 let e:f32=low/8.;
 let hot:f32=9500./((1.+a*a)*(1.+a*a)*(1.+b*b));
 let wide:f32=3500./((1.+c*c)*(1.+c*c)*(1.+e*e));
 let f:f32=high/5.;
 let g:f32=h/15.;
 return lit*(hot+wide)+(1.-lit)*205./((1.+f*f)*(1.+g*g));
}
// The colour of a lamp with a luminance of 1: from a white diode (0) to a glowing
// wire (1). Below 0 it is one that warns of braking.
fn beamColour(tone:f32)->vec3f{
 if(tone<0.){return vec3f(3.1,.07,.02);}
 return vec3f(.96+.52*tone,1.01-.08*tone,1.05-.67*tone);
}
// What the pair of lamps of record j sends to one side of a surface, without
// shadows. The record (dist/beams.js): the middle between both, half of what is
// between them, the way they point (x and z of a unit vector) and the tangent it
// climbs by, which side is the near one, how fast it goes (x and z), light for
// one candela, tone. side: -1 or 1. shift: seconds since the middle of the picture.
fn beamFlux(j:u32,side:f32,pos:vec3f,n:vec3f,leaf:bool,depth:f32,shift:f32)->f32{
 let fx:f32=u[j+4u];
 let fz:f32=u[j+5u];
 let x:f32=pos.x-u[j]-u[j+8u]*shift-side*u[j+3u]*fz;
 let y:f32=pos.y-u[j+1u];
 let z:f32=pos.z-u[j+2u]-u[j+9u]*shift+side*u[j+3u]*fx;
 let ahead:f32=x*fx+z*fz;
 let l2:f32=x*x+y*y+z*z;
 if(ahead<.05||l2>8100.){return 0.;}
 var nl:f32=-(x*n.x+y*n.y+z*n.z)/sqrt(l2);
 if(nl<=0.){
   if(!leaf){return 0.;}
   nl=-nl*exp(-.45*depth/max(.35,-nl));
 }
 let h:f32=57.3*(x*fz-z*fx)*u[j+7u]/ahead;
 let v:f32=57.3*(y/ahead-u[j+6u]);
 var power:f32=0.;
 if(u[j+11u]>=0.){power=headlight(h,v);}
 else{power=1./((1.+h*h/900.)*(1.+v*v/200.));}
 // It ends without an edge, below what anybody would see.
 return max(0.,power*u[j+10u]*nl/(l2+.01)*(1.-smoothstep(3600.,8100.,l2))-.0002);
}
// One lamp of all of them, drawn by its share of the light: the record, all of
// the light, and which of the pair. The word 1951 of a street says where the records
// start, behind their number. It is 0 by day.
fn pickBeam(pos:vec3f,n:vec3f,leaf:bool,depth:f32,shift:f32,key:u32)->vec3f{
 let first:u32=u32(u[1951])+1u;
 let count:u32=u32(u[first-1u])*2u;
 var sum:f32=0.;
 var drawn:u32=0u;
 var side:f32=1.;
 for(var i:u32=0u;i<count;i++){
   let j:u32=first+12u*(i>>1u);
   let s:f32=f32(i&1u)*2.-1.;
   let w:f32=beamFlux(j,s,pos,n,leaf,depth,shift);
   if(w<=0.){continue;}
   sum+=w;
   let xi:f32=f32(hash32(key^(0x3c6ef372u+i*0x9e3779b1u))>>8u)*.000000059604644775390625;
   if(xi*sum<w){drawn=j;side=s;}
 }
 return vec3f(f32(drawn),sum,side);
}
fn beamRay(j:u32,side:f32,pos:vec3f,shift:f32)->vec3f{
 let s:f32=side*u[j+3u];
 return vec3f(u[j]+u[j+8u]*shift+s*u[j+5u]-pos.x,u[j+1u]-pos.y,u[j+2u]+u[j+9u]*shift-s*u[j+4u]-pos.z);
}
// How bright the glass of a lamp looks from somewhere: x to its right, y up and z
// ahead, and the area it shines from. 4 and 5 are dipped beams where people drive
// on the right and on the left, 6 is what a car shows by day. A unit of light at
// night is 239 cd/m2. By day the sun on a white wall is 2.5 units.
fn lampLook(theme:i32,x:f32,y:f32,z:f32,area:f32)->f32{
 let ahead:f32=max(z,.001);
 let h:f32=57.3*x/ahead;
 let v:f32=57.3*y/ahead;
 if(theme==6){return .25+3.6/((1.+h*h/900.)*(1.+v*v/200.));}
 let side:f32=1.-2.*f32(theme-4);
 return min(400.,(12.+headlight(h*side,v)*smoothstep(0.,.3,z))/(239.*area));
}
// The street's recent contacts in metres, shared by C, the integrator
// and the moving view. Each cell lists just the spans that can reach it.
// Full positions disambiguate cells whose wrapped addresses coincide.
struct SurfaceImprint{nx:f32,nz:f32,press:f32,drain:f32,froth:f32,film:f32,snow:f32,warm:f32,lift:f32,capX:f32,capZ:f32,capArea:f32,capDetail:f32}
// Stone receives the local rain, drops and meltwater. Its pores
// darken before a connected film covers them. Keep the irregular edge
// fixed to the ground when the district is rebased.
fn localDamp(film:f32,drain:f32,x:f32,z:f32)->f32{
 let fill:f32=film*(1.-.66*drain);
 let grain:f32=fieldValue(4.7*(x+u[55]),4.7*(z+u[56]));
 return smoothstep(.012,.82,fill*(.77+.46*grain));
}
// Pores darken above the thin band that can support a continuous
// film. Distance is in metres above the moving water surface. The
// material's low-frequency grain displaces both edges together.
fn shoreDamp(distance:f32,grain:f32,px:f32,rainfall:f32)->f32{
 let h:f32=distance-.024*grain;
 let width:f32=.006+min(.04,.72*px);
 let wet:f32=1.-smoothstep(.012-width,.022+width,h);
 let damp:f32=1.-smoothstep(.015-width,.078+width,h);
 let rain:f32=smoothstep(.04,.93,rainfall);
 let fill:f32=.62*wet+.38*damp;
 return fill+(1.-fill)*rain;
}
fn contactFrom(pos:vec3f,up:f32,water:bool,px:f32,ray:vec3f)->SurfaceImprint{
 var mark:SurfaceImprint=SurfaceImprint(0.,0.,0.,0.,0.,u[48],u[2202],0.,0.,0.,0.,0.,0.);
 let index:u32=u32(u[2212]);
 if(index==0u||up<.65){return mark;}
 var dose:f32=0.;var drops:f32=0.;var clear:f32=1.;
 let density:f32=u[index];
 let ix:u32=u32(i32(floor(density*pos.x)))&63u;
 let iz:u32=u32(i32(floor(density*pos.z)))&63u;
 let cell:u32=index+1u+ix+64u*iz;
 let begin:u32=u32(u[cell]);var next:u32=u32(u[cell+1u]);
 while(next>begin){
   next--;
   let k:u32=u32(u[next]);
   let kind:f32=u[k+11u];
   if((kind==2.||kind>=4.)!=water){continue;}
   let x:f32=pos.x-u[k];let z:f32=pos.z-u[k+2u];
   let halfWidth:f32=u[k+7u];let force:f32=u[k+10u];
   if(kind==3.){
     if(abs(pos.y-u[k+1u])>.22){continue;}
     let d2:f32=x*x+z*z;
     let taper:f32=max(0.,1.-d2/(halfWidth*halfWidth));
     let h2:f32=u[k+3u];let c:f32=h2/(h2+d2);
     let share:f32=c*sqrt(c)*taper*taper;
     dose+=u[k+4u]*share;drops+=u[k+6u]*share;
     mark.warm+=u[k+8u]*share;
     continue;
   }
   if(kind==8.){
     // A cluster of floating caps. Their radial slopes are optical.
     // A bubble does not displace the entire sheet of water below it.
     if(x*x+z*z>halfWidth*halfWidth||abs(pos.y-u[k+1u])>.12){continue;}
     let c:f32=u[k+3u];let s:f32=u[k+4u];
     let ax:f32=x*c+z*s;let az:f32=z*c-x*s;
     let count:u32=u32(u[k+8u]);let base:u32=u32(u[k+12u]);
     let step:f32=u[k+6u];
     let blur:f32=min(.016,.58*px);
     // The footprint of a dome at a shallow angle reaches beyond
     // the base circle. Limit foreshortening near the horizon.
     let eye:vec3f=normalize(vec3f(-ray.x,max(.20,-ray.y),-ray.z));
     let ex:f32=c*eye.x+s*eye.z;let ez:f32=c*eye.z-s*eye.x;
     let a:f32=.75*eye.y;
     for(var j:u32=0u;j<count;j++){
       let point:u32=u32(u[base+j]);
       let dx:f32=ax-step*(f32(point&4095u)-2048.);
       let dz:f32=az-step*(f32(point>>12u)-2048.);
       let radii:u32=u32(u[base+count+(j>>1u)]);
       let radius:f32=force*f32((radii>>((j&1u)*12u))&4095u)/1024.;
       let area:f32=radius*radius;
       let size:f32=max(.0000000001,max(area,blur*blur));
       // Sphere radius 5r/4, centre 3r/4 below the surface.
       // For a base point on the near side the base circle
       // bounds the profile. On the far side use the projected
       // outline of the sphere down to its tangent to the view.
       // Solve for the size r through this pixel, before filtering:
       // r² = dist - min(0,b+a*r)². Its contours are all similar, so
       // filtering in r² preserves projected area even at grazing.
       let b:f32=dx*ex+dz*ez;
       let dist:f32=dx*dx+dz*dz;
       var rho:f32=dist;
       if(b<0.&&b*b>a*a*dist){
         let k0:f32=(sqrt(max(0.,(1.+a*a)*dist-b*b))-a*b)/(1.+a*a);
         rho=k0*k0;
       }
       let d:f32=rho/size;
       if(d>=2.){continue;}
       // A narrow scattering rim and an almost transparent centre.
       // The smooth edge has unit mass in squared radius. Its sixth
       // moment is integral((1+w*x)^7 * .75*(1-x*x), -1, 1) / 7.
       // Divide the rim by this moment to keep its integrated light
       // unchanged when the cap becomes smaller than a pixel.
       let inv:f32=1./sqrt(size);
       let w:f32=max(.035,min(1.,2.*blur*inv));
       let cover:f32=(area/size)*(1.-smoothstep(1.-w,1.+w,d));
       let w2:f32=w*w;let d3:f32=d*d*d;
       let norm6:f32=1./7.+w2*(.6+w2*(3./7.+w2/21.));
       let white:f32=0.055*cover*(w+(1.-w)*d3*d3/norm6);
       let detail:f32=cover*(1.-w);
       if(detail>mark.capDetail){
         let h:f32=b+a*radius;
         let lift:f32=max(0.,sqrt(max(0.,h*h+area-dist))-h);
         let scale:f32=detail/(.75*radius+lift*eye.y);
         let sx:f32=-scale*(dx+lift*ex);let sz:f32=-scale*(dz+lift*ez);
         mark.capDetail=detail;
         mark.capX=c*sx-s*sz;mark.capZ=s*sx+c*sz;
       }
       clear*=1.-white;
       mark.capArea=min(1.,mark.capArea+cover);
     }
     continue;
   }
   if(kind==7.){
     // Stationary circular post, as in dist/runoff.js and postHead.
     let s:f32=x*x+z*z;let A:f32=u[k+5u];
     if(s>=halfWidth*halfWidth||abs(pos.y-u[k+1u])>.48){continue;}
     // A grid cell across the wetted rim needs a height at all
     // four corners. Continue the head under the solid only for
     // interpolation. Outside at the rim m=A/s. Inside use
     // m=u(1+2d+...+6d^5), u=s/A, d=1-u, matching five derivatives
     // while cancelling the division by s at the axis. No flow or
     // optical slope originates inside the post.
     if(s<A){
       let u2:f32=s/A;
       let d:f32=1.-u2;
       let v:f32=1.+d*(2.+d*(3.+d*(4.+d*(5.+6.*d))));
       let m:f32=u2*v;
       let l:f32=x*u[k+3u]+z*u[k+4u];
       mark.lift+=force*A/(A+px*px)*(4.*v*l*l/A-(2.+m)*m*u[k+8u]);
       continue;
     }
     let rate:f32=u[k+6u];let t:f32=max(0.,(s-2.25*A)*rate);
     let w:f32=1.-t*t*t*(10.+t*(6.*t-15.));
     let p:f32=t*(1.-t)*rate;let m:f32=A/s;
     let f:f32=1.-m*w;let b:f32=2.*m*(w/s+30.*p*t*(1.-t));
     let h:f32=f+b*s;let dd:f32=60.*p*(1.-2.*t)*rate;
     let vx:f32=u[k+3u];let vz:f32=u[k+4u];let speed2:f32=u[k+8u];
     let along:f32=x*vx+z*vz;let n:f32=along*along/s;let a:f32=h*h-f*f;
     let slope:f32=h*(b-4.*A*dd)*(speed2-n)-f*b*n-a*n/s;
     let q:f32=a*along/s;let gain:f32=force*A/(A+px*px);
     mark.lift+=gain*((1.-h*h)*speed2+a*n);
     mark.nx+=2.*gain*(slope*x+q*vx);mark.nz+=2.*gain*(slope*z+q*vz);
     continue;
   }
   if(kind==6.){
     // Bernoulli head of the translating hull. Project onto the same
     // confocal ellipse as bowAt in dist/bow-flow.js. Differentiating
     // the two invariants r=u²+v² and D keeps the two branches together.
     let d:f32=u[k+3u];let c:f32=u[k+4u];
     let along:f32=x*d+z*c;let across:f32=x*c-z*d;
     let r:f32=along*along+across*across;let L:f32=u[k+5u];
     if(r>=4.*L||abs(pos.y-u[k+1u])>.48){continue;}
     let C:f32=u[k+6u];
     let D:f32=sqrt((r-C)*(r-C)+4.*C*across*across);
     let S:f32=r+D;let gap:f32=S-2.*L+C;
     // Local elevation of a long gunwale. Integrating the sky it
     // hides gives half a hemisphere next to the hull, fading to zero.
     let f:f32=max(0.,(r-L)/(3.*L));let taper:f32=1.-f*f*(3.-2.*f);
     let d2:f32=gap*gap*D;
     mark.press=max(mark.press,.5*taper*(1.-sqrt(d2/(d2+u[k+9u]))));
     if(gap<0.||force<=0.){continue;}
     let G:f32=.5*sqrt((S-C)*(S+C));
     let A:f32=u[k+8u];let p:f32=((1.+A)*G-.5*A*r)/D;
     let kg:f32=(1.+A)*S/(4.*G);let j:f32=(kg-p)/D;
     let g:f32=2.*force*taper/D;
     let a:f32=g*(kg-.5*A)-4.*f*(1.-f)*force*(p-1.-.5*A)/L;
     let du:f32=along*(a+g*j*(r-C));
     let dv:f32=across*(a+g*j*(r+C));
     mark.lift+=force*taper*(p-1.-.5*A);
     mark.nx+=du*d+dv*c;mark.nz+=du*c-dv*d;
     continue;
   }
   if(kind==5.){
     // Radial pressure balance in an advected eddy (dist/eddies.js).
     let f:f32=1.-(x*x+z*z)/(halfWidth*halfWidth);
     if(f>0.&&abs(pos.y-u[k+1u])<.12){
       let slope:f32=force*f*f*f*f*(1.-smoothstep(.08,.9,px/halfWidth));
       mark.lift-=.1*halfWidth*halfWidth*f*slope;
       mark.nx+=slope*x;mark.nz+=slope*z;
     }
     continue;
   }
   if(kind==4.){
     // Horizontal section of a ball or a turned ellipsoid. One Newton
     // step gives the signed distance from the wet edge in metres.
     if(abs(pos.y-u[k+1u])>.12||x*x+z*z>halfWidth*halfWidth){continue;}
     let mx:f32=x*u[k+3u]+z*u[k+4u];let mz:f32=x*u[k+4u]+z*u[k+6u];
     let inv:f32=1./sqrt(mx*mx+mz*mz+.000001);
     let edge:f32=.5*abs(x*mx+z*mz-1.)*inv;
     // Linearised Young-Laplace meniscus at a neutral contact angle.
     // Broaden subpixel slopes while conserving their integral. The
     // approaching face also lifts a bow wave with head v²/(2g).
     let cap:f32=max(.00272,.7*px);let bow:f32=max(cap,.08*halfWidth);
     if(edge>6.*bow){continue;}
     let wet:f32=max(-.32,min(.32,(force+x*u[k+5u]+z*u[k+12u])*inv));
     let approach:f32=max(0.,(mx*u[k+8u]+mz*u[k+9u])*inv);
     let rise:f32=min(.32,approach*approach/(19.62*bow));
     let tension:f32=wet*.00272*exp(-edge/cap);
     let crest:f32=rise*exp(-edge/bow);
     mark.lift+=crest*bow-tension;
     let slope:f32=(tension/cap-crest)*inv;
     mark.nx+=mx*slope;mark.nz+=mz*slope;
     continue;
   }
   if(kind==2.){
     // A localised gravity wave. The phase runs twice as fast as the
     // envelope. Different passages add their signed slopes before the
     // water reflects or refracts the light. No texture moves with a boat.
     if(abs(pos.y-u[k+1u])>.48){continue;}
     let t:f32=u[k+8u];
     let wave:f32=2.4/halfWidth;
     let omega:f32=sqrt(9.81*wave);
     let signOfWave:f32=u[k+6u];
     let r:f32=sqrt(x*x+z*z+min(.0025,.0625*halfWidth*halfWidth));
     let front:f32=.5*t*omega/wave;
     let distance:f32=r-front;
     let width:f32=.75*halfWidth+.11*t;
     // A negative duration identifies falling spray. Its air
     // travels with the current, independently of the wave front.
     if(signOfWave>0.&&t<2.75&&u[k+9u]>=0.){
       // Bubbles entrained astern broaden and dissipate. Project onto
       // the swept transom, so even a sharp turn leaves a continuous line.
       let span:f32=u[k+5u];
       let along:f32=max(0.,min(span,x*u[k+3u]+z*u[k+4u]));
       let age:f32=t-u[k+9u]*along/max(.001,span);
       let side:f32=.57*halfWidth+.23*age;
       let ax:f32=x-along*u[k+3u];let az:f32=z-along*u[k+4u];
       let wash:f32=force*(1.-smoothstep(1.9,2.75,t))*exp(-.67*age-1.45*(ax*ax+az*az)/(side*side));
       mark.froth=max(mark.froth,.96*wash);
     }
     if(abs(distance)>2.5*width){continue;}
     let phase:f32=wave*r-omega*t;
     let shape:f32=distance/width;
     // Geometric spreading shares the energy around a growing ring.
     let envelope:f32=force*exp(-.86*shape*shape-.09*t)*smoothstep(0.,.19,t)*(1.-smoothstep(8.,9.75,t))/sqrt(1.+front/halfWidth);
     // Differentiate the height used for buoyancy (wakes.js).
     let scale:f32=signOfWave*envelope*(1.-smoothstep(.25,2.6,wave*px));
     let amplitude:f32=.067*halfWidth*scale;
     let height:f32=amplitude*cos(phase);
     mark.lift-=height;
     let slope:f32=(amplitude*wave*sin(phase)+1.72*shape*height/width)/r;
     mark.nx+=slope*x;mark.nz+=slope*z;
     continue;
   }
   let dx:f32=u[k+3u];let dz:f32=u[k+4u];let span:f32=u[k+5u];
   if(kind<0.){
     // Projected shadow of a sloping sheet. A tent along the free
     // edge returns exactly the water in a metre of its lower seam.
     if(abs(pos.y-u[k+1u])>.2){continue;}
     let across:f32=x*dz-z*dx;
     let a:f32=x*dx+z*dz;
     let edge:f32=min(.24*halfWidth,.068+px*.61);
     let v:f32=a-across*u[k+9u];
     let keep:f32=1.-force*smoothstep(-edge,edge,min(min(v,span-v),min(-across,halfWidth+across)));
     mark.snow*=keep;mark.film*=keep;
     let r:f32=.19+min(.23,.63*px);
     let u0:f32=a-u[k+12u];
     drops+=u[k+8u]*smoothstep(-edge,edge,min(u0,span-u0))*max(0.,r-abs(across-u[k+6u]))/(r*r);
     continue;
   }
   let along:f32=max(0.,min(span,x*dx+z*dz));
   let part:f32=along/span;
   if(abs(pos.y-u[k+1u]-u[k+6u]*part)>.2){continue;}
   let a:f32=x-along*dx;let b:f32=z-along*dz;
   let radius:f32=halfWidth+min(.16,.51*px);
   if(abs(a)>1.35*radius||abs(b)>1.35*radius){continue;}
   let age:f32=u[k+8u]+u[k+9u]*part;
   let r:f32=sqrt(a*a+b*b+.0000001);
   let q:f32=r/radius;
   let sole:bool=kind==1.;
   let load:f32=force*halfWidth/radius*(1.-smoothstep(.7,1.3,q));
   let strain:f32=1.-smoothstep(.68,1.,age/select(9.75,5.9,sole));
   let pressed:f32=strain*load;
   if(pressed>mark.press){
     // Slope into a shallow rut with rounded edges. The footprint of
     // the ray widens the depression and lowers its contrast together.
     let edge:f32=force*strain*smoothstep(.45,.94,q)*(1.-smoothstep(.94,1.3,q))*halfWidth/radius;
     mark.nx=-a*edge/r;mark.nz=-b*edge/r;mark.press=pressed;
   }
   mark.drain=max(mark.drain,load*exp(-age*u[2213]));
 }
 if(dose>0.||drops>0.){
   // kg/m². First melt the snow, then evaporate from the liquid film.
   // The simultaneous fluxes share one energy budget. See street-heat.js.
   let melted:f32=min(mark.snow*180.,dose/334000.);
   let extra:f32=max(0.,dose-melted*334000.);
   if(u[2168]!=1.&&u[2168]!=4.&&u[2168]!=5.&&u[2168]!=8.&&u[2168]!=9.){
     mark.film=max(0.,min(1.,mark.film+(drops+melted-extra/2450000.)/.2));
   }
   mark.snow=max(0.,mark.snow-melted/180.);
   mark.warm=min(180.,mark.warm*extra/max(1.,dose));
 }
 if(mark.froth>0.){
   // White water scatters light from many tiny surfaces. Keep its
   // average at distance and resolve the broken edges only up close.
   let eddy:f32=(fieldValue(3.5*pos.x+.24*u[38],3.5*pos.z)-.5)*(1.-smoothstep(.08,.35,px));
   let bubbles:f32=(fieldValue(23.*pos.x+16.*pos.z+2.*eddy,23.*pos.z-16.*pos.x-.8*u[38])-.5)*(1.-smoothstep(.01,.055,px));
   mark.froth=min(.74,mark.froth*max(0.,.68+1.78*bubbles+1.56*eddy));
   mark.nx+=.65*mark.froth*bubbles;mark.nz-=.58*mark.froth*eddy;
 }
 if(clear<1.){mark.froth=1.-clear*(1.-mark.froth);}
 return mark;
}
fn contactAtPoint(pos:vec3f,up:f32,water:bool,px:f32)->SurfaceImprint{
 return contactFrom(pos,up,water,px,vec3f(0.,-1.,0.));
}
// End analytic panes
fn shade(p:vec3f,d:vec3f,h:Hit,bounce:bool,indirect:bool,budget:i32,road:bool,topography:Relief,below:bool)->vec3f{
 let more=budget>0;
 let substrate=select(0.,floor(h.prop.w),h.kind==20&&h.prop.w>=4.&&h.prop.w<8.);
 mirror=0.;nextDiffuse=vec3f(0.);glazing=0.;glossWide=0.;glints=vec3f(0.);flakes=vec3f(0.);nextGloss=0.;let t=select(select(h.kind,5,substrate>0.),select(2,7,h.kind!=21&&h.kind!=26),h.kind>20);if(t<0){return skyMet;}
 var e=vec3f(0);var a=vec3f(.16);let k=h.prop.y;let c=i32(h.prop.z);
 let pos=skinPlace(p,d,h);var n=h.n;let angle=1.-clamp(-dot(d,n),0.,1.);var gloss=0.;var canvas=0.;
 let pile=h.kind==22;
 let bank=h.prop.w==16384.&&(h.kind==7||pile);
 let shore=t==9&&c==82&&h.tilt.x!=0.;
 let aboveMean=select(h.uv.y+h.sz.y-select(.354,.704,pile),pos.y,shore);
 let foot=(bank&&aboveMean<.5)||(shore&&pos.y<.17);
 var stoneFilm=0.;
 let surface=pos-vec3f(0.,select(0.,aboveMean,foot),0.);
 let imprint=contactFrom(surface,select(h.n.y,1.,foot),t==4||foot,streetFootprint(h.t),d);
 var wetMirror=road&&u[54]>=0.&&imprint.film>.015;
 wetGain=0.;
 let land=t==20;
 // A solid may name the substance that it is made of. The relief is a slope
 // on the surface and leaves its mean light alone, so n is not a unit vector.
 var made=madeOf(h.kind,h.prop,h.tilt);
 var ink=vec3f(0.);
 // A mapped wall also says how it is divided.
 let walled=t==1&&h.prop.w==5.&&abs(n.y)<.5;
 var terrainInk=vec4f(0.);
 var terrain=Ground();
 if(land||substrate>0.){
   let pixel=streetFootprint(h.t);
   let projected=abs(dot(n,d));
   let texel=pixel/select(sqrt(max(.17,projected)),max(.19,projected),land);
   let xy=abs(pos.xz+vec2f(u[55],u[56]));
   if(substrate!=7.||max(xy.x,xy.y)>250.){
     terrain=groundUnder(pos,texel,1.);
     if(h.prop.w!=3.){
       let stone=h.prop.w==2.||substrate==5.||(substrate==7.&&u[63]==2.);
       terrainInk=countryLook(pos,texel,pixel,select(smoothstep(-407.,-73.,pos.y+h.prop.z),0.,stone),terrain);
     }
   }
 }
 var bays:Front;
 if(walled){
   bays=frontAt(h.tilt.y,k,h.tilt.x,h.sz.xyz,pos.y-h.uv.y-h.sz.y,h.uv,intoSolid(h,n),intoSolid(h,d),intoSolid(h,directBeam.xyz),streetFootprint(h.t));
   made=bays.id;
 }
 // The side of a sheet that the ray sees, and the slopes it does not.
 let front=select(h.n,-h.n,made>=0&&t==2&&dot(d,h.n)>0.);
 // Sunlight on it, compared with a flat surface. For a wall, all that it gets.
 var frontal=1.;
 var lost=0.;var joint=0.;
 if(made>=0){
   n=front;
   // The edges of a hull look round, its chart stays that of its faces.
   if(h.kind==25){n=outOfSolid(h,hullLook(h.uv,h.sz.xyz,h.prop.w));}
   let id=u32(made);let loose=t==7||t==9;
   let framed=loose||(t==3&&laidOut(id));
   let px=streetFootprint(h.t);
   var at:Place;
   if(h.kind==26){at=skinPattern(h,d,px);}
   else if(walled){at=bays.at;}
   else if(framed){at=placeSolid(id,h.kind,i32(h.prop.w)&3,h.uv,h.sz.xyz,intoSolid(h,front),intoSolid(h,d),px);}
   else{at=placePlane(pos+vec3f(u[55],0.,u[56]),n,d,px);}
   let fall=sunFall(at,select(directBeam.xyz,intoSolid(h,directBeam.xyz),framed||walled),dot(n,directBeam.xyz));
   var finish:Finish;
   if(at.face==-26&&(id==70u||id==5u||id==63u)){
     let wood=hearthFinish(at,fract(h.prop.z),id==70u);
     e+=wood.light;finish=wood.surface;
   }else{
     finish=finishAt(id,at,select(select(0.,f32(u32(h.coat.x)%991u),loose&&h.coat.x>0.),floor(997.*k),walled),fall);
   }
   frontal=finish.sun;joint=finish.seam;
   var g=vec3f(at.tx,at.ty,at.tz)*finish.gu+vec3f(at.bx,at.by,at.bz)*finish.gv;
   if(walled){g*=bays.main;}
   if(framed||walled){g=outOfSolid(h,g);}
   n=reliefOn(n,g,directBeam.xyz);
   ink=finishInk(id,select(select(k,0.,t==3),select(h.tilt.x,bays.ink,walled),t==1),finish);
   if(bank){
     ink*=intertidal(select(at.u,at.v,pile),aboveMean,max(at.fu,at.fv),finish.seam,u[48],imprint.lift,pile);
   }
   // A pixel on something round sees many directions at once.
   lost=finish.lost+select(0.,.5*sq(px/least(h.sz.xyz)),t==9||(h.kind>=22&&h.kind<26));
   if(h.kind==25&&h.sz.z>1.6&&flakesOf(id)>0.){
     let dirt=roadDirt(h.uv.y+h.sz.y,h.uv.z,h.uv.y,fract(k*.0137),u[48]);
     let seam=gapShare(shutLine(h.uv,intoSolid(h,h.n),h.sz.xyz,h.prop.w),.0027,px);
     ink=mix(ink,vec3f(.2,.17,.13),.6*dirt)*(1.-.94*seam);lost+=.05*dirt+.3*seam;
   }
 }
 // The parts of a wall do not all face the same way.
 if(walled){
   ink=(ink*bays.main+bays.other)*bays.soil;
   frontal=dot(n,directBeam.xyz)*(1.+(frontal-1.)*min(1.,bays.main))*bays.lit+bays.aside;
   n+=outOfSolid(h,bays.n)-h.n;
 }
 let paving=made>=0&&(t==7||t==2)&&h.n.y>.9&&u[54]==0.&&pavedGround(u32(made))>.5;
 // Keep the relief samples for the film. The grain also colours a
 // dry road. A dry dressed stone already owns its entire surface.
 let bed=pos.xz+vec2f(u[55],u[56]);
 let cellSize=streetFootprint(h.t)/max(.24,abs(d.y));
 var pores=vec3f(.5,0.,0.);var fines=pores;
 if(road||(paving&&more&&imprint.film>.015)){
   pores=reliefNoise(bed*11.,cellSize*11.);
   fines=reliefNoise(bed*128.,cellSize*128.);
 }
 if(made>=0&&t!=3&&!walled){
   a=ink;
   // What feet have left on a pavement (optics/substance.wgsl).
   if(paving){
     let span=planeFootprint(d.xz,abs(d.y),streetFootprint(h.t));
     a*=walkWear(worn(u32(made)),pos.x+u[55],pos.z+u[56],span.x,span.y);
   }
 }else if(u[54]<0.&&t==9&&c>=140){
   let coord:vec3f=h.uv/h.sz.xyz;
   let footprint:f32=streetFootprint(h.t)/max(.001,most(h.sz.xyz));
   a=dropPigment(c,coord,k,footprint);
   let rim:f32=sq(angle);
   let luminous:f32=select(select(.28,.018,c==150||c==152),1.27,c==146||c==148);
   let glint:f32=pow(saturate(2.*dot(n,d)*dot(n,sun)-dot(d,sun)),48.);
   e=a*(luminous+.54*rim)+vec3f(.39,.85,1.)*(1.26*glint*day+rim*select(.082,.48,c<150));
 }else if(u[54]<0.&&t==0){
   let coord:vec2f=pos.xz+vec2f(u[55],u[56]);
   let texel:f32=streetFootprint(h.t)/max(.26,abs(d.y));
   let crag:vec3f=reliefNoise(4.*coord,texel*4.);
   let speck:vec3f=reliefNoise(41.*coord,texel*41.);
   n=rockNormal(n,.33*crag+.41*speck);
   let grit:f32=.62*crag.x+.38*speck.x;
   let tide:f32=dropBeam(coord.x,coord.y);
   a=mix(vec3f(.009,.024,.052),vec3f(.078,.281,.232),sq(grit))*(.36+.58*sq(tide));
 }else if(t==20){
   let world:vec3f=pos+vec3f(u[55],0.,u[56]);
   let ridge:vec2f=world.xz+pos.y*vec2f(.47,-.74);
   let texel:f32=streetFootprint(h.t)/max(.19,abs(dot(n,d)));
   let fault:vec3f=reliefNoise(ridge*.031,texel*.031);
   let chips:vec3f=reliefNoise(ridge*.158,texel*.158);
   let pebbles:vec3f=reliefNoise(ridge*.861,texel*.861);
   let grain:f32=fault.x*.43+noise(ridge*.009,2048u)*.32+chips.x*.16+pebbles.x*.09;
   let slope:f32=smoothstep(.45,.921,n.y+.23*(grain-.5));
   let seams:f32=noise(ridge*vec2f(.013,.0021)+vec2f(.0012,.009)*pos.y,1024u);
   let fracture:f32=1.-smoothstep(.012,.087,abs(seams-.49));
   let faceSlope:f32=1.-smoothstep(.49,.952,n.y);
   var contact:f32=1.-.55*fracture*faceSlope*(1.-smoothstep(13.,77.,texel));
   let strataScale:f32=pos.y+.021*world.x+7.*sin(.004*world.z)+8.2*(seams-.5);
   var rock:vec3f=vec3f(.16);
   // The country that satellites saw shows its rock where it is steep. On level ground
   // it is as even as their pictures.
   var even:f32=0.;let own:f32=.25+.75*faceSlope;let pixel:f32=streetFootprint(h.t);
   var snow:f32=0.;
   var extinction:f32=.000039+u[49]*.00029+u[48]*.000029;
   let high=smoothstep(-407.,-73.,pos.y+h.prop.z);
   if(h.prop.w==1.&&pos.y>160.){
     let beds=alpineBeds(world,min(2.6*pixel,sqrt(pixel*texel)),u32(u[0]));
     let rough=smoothstep(160.,830.,pos.y);
     let flank=normalize(n+rough*(n*dot(beds.xyz,n)-beds.xyz));
     let bare=1.-smoothstep(.54,.86,flank.y+.062*(grain-.5)-.056*beds.w);
     contact*=1.-rough*min(.58,.49*beds.w+.24*bare);
     n=normalize(mix(flank,n,.28*(1.-bare)));
     extinction*=1.-.585*rough;
   }
   let look=terrainInk;
   if(h.prop.w==3.){
     let highlands:f32=smoothstep(6.,160.,pos.y+84.*(fault.x-.5));
     rock=mix(vec3f(.105,.092,.093),vec3f(.327,.275,.253),.64*highlands+.36*faceSlope);
     extinction=.000003;
   }else if(h.prop.w==2.){
     rock=sandstone(world.x,world.z,pos.y,strataScale,slope,grain,seams,texel);
     if(look.w>0.){rock=mix(rock,likeSeen(rock,mix(vec3f(.378,.143,.086),vec3f(.471,.238,.149),slope),look.xyz,own),look.w);}
     even=look.w*(1.-own);
     contact*=.89+.21*grain;
     extinction=.000109+.00023*u[49];
   }else{
     let crag:f32=noise(world.xz*.005+pos.y*vec2f(.002,.003),4096u);
     let cut:f32=abs(.5-noise(world.xz*vec2f(.022,.015)+.003*world.yx,2048u));
     let face:f32=smoothstep(.54,.98,n.y+.27*(grain-.51)+.21*(crag-.56));
     snow=smoothstep(-128.,134.,pos.y+h.prop.z+530.*(crag-.43)+290.*(grain-.46)-340.*cut)*select(smoothstep(.39,.78,n.y+.24*(grain-.5)),smoothstep(.57,.873,n.y+.16*(grain-.5)),h.prop.w==1.);
     let strata:vec3f=mix(vec3f(.078,.073,.081),vec3f(.345,.309,.258),clamp(grain*1.46-cut,0.,1.));
     let crown:f32=chips.x*.55+pebbles.x*.45;
     let forest:f32=(1.-smoothstep(-510.,-186.,pos.y+h.prop.z+371.*(seams-.6)))*smoothstep(.18,.65,crown+.34*crag);
     let meadow:vec3f=mix(vec3f(.052,.084,.034),vec3f(.213,.205,.058),seams);
     let conifer:vec3f=vec3f(.026,.079,.043)*(.38+1.12*crown);
     let cover:vec3f=mix(meadow,conifer,forest);
     let white=vec3f(.885,.943,.999);
     rock=mix(mix(strata,cover,face*(1.-high)),white,snow);
     contact*=1.-.32*forest*(1.-crown);
     // Where satellites have seen the place they know what grows here and where the
     // snow lay on that day. Slot 1152 is how many metres lower it lies today.
     even=look.w*(1.-own);
     if(look.w>0.){
       let seen=look.xyz;let green=smoothstep(1.,1.2,seen.y/max(.003,seen.x));let woods=1.-smoothstep(.03,.08,dot(seen,vec3f(.2126,.7152,.0722)));let lay=seenSnow(seen);
       let mean=mix(mix(vec3f(.195,.177,.158),mix(vec3f(.123,.134,.043),vec3f(.019,.058,.032),woods),green),vec3f(.823,.877,.929),lay);
       let made=likeSeen(mix(mix(strata,mix(meadow,conifer,woods),green),white,lay),mean,seen,own);
       let share=look.w*(1.-lay*smoothstep(300.,900.,-u[1152]));
       let fresh=snow*smoothstep(50.,550.,u[1152]);
       rock=mix(rock,mix(made,white,max(0.,fresh-lay)/max(.0001,1.-lay)),share);
       snow=mix(snow,max(lay,fresh),share);
     }
     if(h.prop.w==0.){extinction=(.000017+u[49]*.00017+u[48]*.000029)*exp(-max(0.,pos.y)*.00021);}
   }
   var relief:vec3f=fault*.38+chips*.29+pebbles*.23;
   relief*=1.-.8*even;
   if(texel<4.&&!bounce){
     let lamina:f32=fieldValue(.21*strataScale+chips.x,.3*fault.x);
     rock*=1.+(1.-.8*even)*(.43*(chips.x-.5)+.33*faceSlope*(lamina-.5))*(1.-smoothstep(.45,4.,texel));
     relief+=reliefNoise(ridge*5.7,texel*5.7)*.15;
     let breaks:vec3f=seamRelief(chips,.158*texel);
     let edge:vec3f=seamRelief(pebbles,.861*texel);
     let exposed:f32=(.35+.65*faceSlope)*(1.-snow)*(1.-.8*even);
     rock*=1.+exposed*(.59*breaks.x+.46*edge.x);
     relief+=(.53*breaks+.39*edge)*exposed;
     if(texel<.071){
       let shards:vec3f=reliefNoise(ridge*21.,texel*21.);
       rock*=1.+.42*(shards.x-.5)*exposed;
       relief+=.19*shards*exposed;
     }
   }
   n=siteNormal(rockNormal(n,relief*(1.-.7*snow)*(.41+.74*faceSlope)),topography);
   if(h.prop.w!=2.&&h.prop.w!=3.){extinction+=.000121*exp(-max(0.,pos.y)*.00155);}
   // The air before a mountain belongs to its look: the eye receives a times the
   // light that falls on it, plus e. The low clouds are those of a street, and
   // from high above they give way to the ones that satellites saw.
   let clouds=lowerClouds(p,d,h.t,quick||bounce);
   let left=mountainAir(h.t,extinction);
   if(byBand()){rock=beyondInk(-1,rock,false);}
   a=clouds.w*left*mix(contact*(.41+1.13*grain),1.,even)*rock;
   var town=vec3f(0.);let air=airColour;
   if(u[1853]>0.){town=townUnder(pos,texel,terrain);}
   e=clouds.xyz+clouds.w*mix(air,town,left);
   if(byHeat()){a=rock;slopeVeil=vec2f(clouds.w*left.x,clouds.x+clouds.w*(1.-left.x)*.9);}
 }else if(t>=18){
   let j=propOffset(u32(k));let color=rgb(j+4u);
   a=color;
   if(u[j]==2.){e=color*u[j+3u];}
   if(u[j]==3.){e=color*u[j+3u]*(1.6+.8*(1.-angle));a*=.085;}
   if(indirect&&u[j+3u]>0.){e*=unsampledLamp(k,p,pathDepth);}
 }else if(t==1){
   // Glass in this pixel, and where to look into the room behind it.
   var cover=0.;var coat=0.;var kind=0.;var wallKey=0u;var bay=0.;var storey=0u;
   var view=vec4f(0.);var inset=0.;var look= -1.;var lamps=1.;var wall=ink;
   // The window in metres, the way of its glass, and the sun on what hangs behind it.
   var size=vec4f(1.,1.,0.,1.);var above=0.;var habit=vec3f(0.,.15,.12);var deep=.03;
   var bend=vec3f(0.);var span=vec2f(0.);var right=vec3f(n.z,0.,-n.x);
   let cosineG:f32=max(.025,1.-angle);
   let footprint=streetFootprint(h.t);
   var detail:f32=1.-smoothstep(.045,.163,footprint/cosineG);
   let code=i32(round(h.n.x*32.))*5617+i32(round(h.n.z*32.))*3671;
   if(walled){
     cover=bays.glass;coat=bays.coat;bay=bays.bay;inset=bays.inset;
     view=vec4f(bays.x,bays.y,bays.dx,bays.dy);
     let program=f32(c%64);
     kind=roomKind(program);look=roomLook(program);
     storey=u32(i32(bays.level))*781u;
     wallKey=u32(k*10007.)+u32(u[0])+u32(code)+u32(i32(16.*h.sz.x))*2371u;
     // The rest of its windows stays dark in the evening.
     lamps=(f32(c/64)+.5)/7.;
     size=vec4f(bays.half,bays.tall,bays.foot,bays.head);above=bays.foot*bays.tall;
     habit=paneRow(bays.row);deep=paneDeep(bays.row);span=vec2f(bays.at.fu,bays.at.fv);
     right=outOfSolid(h,vec3f(bays.at.tx,bays.at.ty,bays.at.tz));
     bend=paneBend(wallKey+storey+u32(i32(bay))*139u,bays.pane,bays.u,bays.v,bays.hu,bays.hv,span.x,span.y,habit.x);
     a=ink;
     if(cover<1.){wall=ink/(1.-cover);}
   }else{
   // Address bays along the world-space wall instead of the centre of
   // a temporary polygon or a distant box. Sample the same room in mirrors.
   let sx=(pos.x+u[55])*n.z-(pos.z+u[56])*n.x;
   let curtain:bool=k>.59&&h.prop.w!=2.;
   let pitchX:f32=select(1.92+.78*k,1.38+.38*k,curtain);
   let pitchY:f32=select(3.18+.55*k,3.78,curtain);
   let X=sx/pitchX+k*7.;let Y=pos.y/pitchY;
   let x=fract(X);let y=fract(Y);let shop=Y<1.;
   let b=select(select(select(.115,.022,curtain),.184,h.prop.w==2.),.039,shop);
   wallKey=u32(k*10007.)+u32(u[0])+u32(code);storey=u32(i32(floor(Y)))*781u;
   kind=select(select(0.,2.,curtain),1.,shop);
   a=mix(vec3f(.092,.127,.166),vec3f(.61,.49,.38),k);
   if(h.prop.w==2.){a=vec3f(.66,.56,.45);}
   let texels=planeFootprint(vec2f(dot(d,vec3f(n.z,0.,-n.x)),d.y),1.-angle,streetFootprint(h.t));
   if(h.t<108.&&abs(n.y)<.5){
     if(k<.38){
       let row=pos.y*7.;
       a*=.54+.18*noise(vec2f(sx*2.7,row),512u);
       a+=vec3f(.082,.036,.014);
       a*=1.-.42*max(lineShare(row-.072,.072,7.*texels.y),lineShare(sx*2.7+.5*floor(row)-.027,.027,2.7*texels.x));
     }else{
       a*=.88+.13*noise(vec2f(sx*2.,pos.y*.28),512u);
       a*=1.-.63*max(lineShare(X-.028,.028,texels.x/pitchX),lineShare(Y-.018,.018,texels.y/pitchY));
     }
   }
   if(curtain){
     a=mix(vec3f(.024,.049,.076),vec3f(.115,.193,.243),fract(k*24.));
     a*=1.-.55*lineShare(Y-.022,.102,texels.y/pitchY);
   }
   wall=a;
   // Project a pixel onto the facade for motion. Jittered photo samples
   // integrate the true edges instead.
   let dx=select(0.,min(.34,.52*footprint/(pitchX*max(.13,1.-angle))),quick||indirect);
   let dy=select(0.,min(.21,.52*footprint/pitchY),quick||indirect);
   if(h.prop.w==4.){
    a=vec3f(.75,.63,.52)*(.86+.13*noise(vec2f(pos.y,sx)*.7,512u))*select(1.,.64,fract(pos.y*.225)<.045);
    if(pos.y>32.&&pos.y<36.){a*=.55+.38*smoothstep(.15,.26,fract(sx*.65));}
    if(pos.y>42.){a*=.58+.31*smoothstep(.17,.20,fract(sx*.19));}
   }else if(abs(n.y)<.5){
     let sill:f32=select(select(.178,.076,curtain),.041,shop);
     let head:f32=select(select(.865,.943,curtain),.91,shop);
     let ex:f32=min(x,1.-x)-b;
     let ey:f32=min(y-sill,head-y);
     var coverage=smoothstep(-dx-.00001,dx+.00001,ex)*smoothstep(-dy-.00001,dy+.00001,ey);
     // A pixel can span several bays or storeys. Integrate all their
     // openings, including the pieces on either side of the nearest one.
     if(quick){coverage=saturate(between(x,b,1.-b,1.,texels.x/pitchX)*between(y,sill,head,1.,texels.y/pitchY));}
     if(select(ex> -dx&&ey> -dy,coverage>.00001,quick)){
       let tangent:f32=dot(d,vec3f(n.z,0.,-n.x));
       let run:f32=tangent/cosineG;
       let rise:f32=d.y/cosineG;
       let recess:f32=select(.124,.028,curtain||shop);
       let gx:f32=x+recess*run/pitchX;
       let gy:f32=y+recess*rise/pitchY;
       let trim:f32=min((min(gx,1.-gx)-b)*pitchX,min(gy-sill,head-gy)*pitchY);
       let border:bool=(abs(gy-.728)<.009&&(shop||!curtain))||(abs(gx-.5)<.012&&!curtain);
       if((trim<.036||border)&&detail>.35){
         a=mix(wall,select(vec3f(.026,.034,.042),wall*.56,trim<0.),coverage);
         if(trim>.023&&!border){a+=vec3f(.13,.14,.15);}
       }else{
         cover=coverage;coat=select(.008,.105,curtain);bay=floor(X);inset=b;
         view=vec4f((gx-b)/(1.-2.*b),(gy-sill)/(head-sill),run*2.65/(pitchX*(1.-2.*b)),rise*2.65/(pitchY*(head-sill)));
         size=vec4f(pitchX*(.5-b),pitchY*(head-sill),0.,1.);above=sill*pitchY;deep=recess;
         // A bar divides a window, and glass fronts have none.
         let wing=select(gx-.25-.5*floor(2.*gx),gx-.5,curtain);
         let half=select(.25-.5*b,.5-b,curtain);
         span=texels.xy;
         bend=paneBend(wallKey+storey+u32(i32(bay))*139u,floor(2.*gx),wing*pitchX,(gy-.5*(sill+head))*pitchY,half*pitchX,.5*size.y,span.x,span.y,select(.004,0.,curtain||shop));
       }
     }else{
       if(ey> -.052&&ey<=0.&&ex> -.035){a*=select(.44,1.34,y<sill);}
       if(y>.932){a*=.54;}
       if(shop&&y>.923&&y<.951){e=mix(vec3f(1.,.68,.35),tint(c),.22)*(night*1.7+.17);}
     }
   }
   }
   if(cover>0.){
     // An open deck has no glass to mirror anything.
     let reflectance:f32=paneFresnel(cosineG,u[43]);
     let F:f32=select(reflectance+(1.-reflectance)*coat,0.,coat<0.);
     let hue:f32=fract(k*32.);
     var glassColor:vec3f=mix(vec3f(.56,.82,.92),vec3f(.95,.89,.75),hue);
     // Soda lime glass is a little green. A coat keeps light out as well.
     if(walled){glassColor=vec3f(.86,.905,.88)*(1.-1.6*max(0.,coat));}
     glassFace=siteNormal(h.n-right*bend.x-vec3f(0.,bend.y,0.),topography);
     var pane=glassColor*(.028+.025*day);
     if(glassLives()<=0.){
       e=lifeBefore(view.x,view.y,view.z,view.w,kind,look,detail,bay,inset,wallKey+storey,u[57]+(tm-u[38])/3600.,u[59],u32(i32(u[58])),lamps)*glassColor*(1.-F)*cover;
     }else if(look>= -1.){
       let beam=directBeam.xyz;let facing=dot(h.n,beam);
       let room=wallKey+storey+u32(i32(floor(bay/select(4.,2.,kind==0.))))*6197u;
       let inside=lifeBehind(view.x,view.y,view.z,view.w,kind,look,detail,bay,inset,size.x,size.y,size.z,size.w,above,span.x,span.y,
         wallKey,wallKey+storey,room,wallKey+storey+u32(i32(bay))*139u,u[57]+(tm-u[38])/3600.,u[59],u32(i32(u[58])),lamps,habit.y,habit.z,deep,
         vec3f(facing,vec2f(dot(beam,right),beam.y)/max(.05,facing)));
       e=inside.light*glassColor*(1.-F)*cover;
       // Light goes through the glass twice before it comes back from a curtain.
       pane+=inside.ink*glassColor*glassColor*(1.-F);
       // What hangs there has its own share of the sun.
       let bright=glow(pane)*cover;let rest=glow(wall)*(1.-cover);
       frontal=(frontal*rest+inside.sun*select(1./max(.05,facing),1.,walled)*bright)/max(.0001,rest+bright);
     }
     a=mix(wall,pane,cover);
     gloss=F*cover;glazing=cover;
   }
 }else if(t==6){
   // Whoever stands before the sign has its x axis on the left.
   let orient=select(1.,-1.,dot(n,vec3f(h.prop.x,0,h.sz.w))>0.);
   let b=u32(h.prop.w)*32768u+u32(clamp(.5-.5*h.uv.y/h.sz.y,0.,1.)*255.)*128u+u32(clamp(.5+.5*orient*h.uv.x/h.sz.x,0.,1.)*127.);
   let mask=(glyph[b>>5u]&(1u<<(b&31u)))!=0u;
   // A lit sign has 1000 to 5000 cd/m2 and paper in the sun 25000. By day the
   // eye is set for the sun, so a sign is a tenth of what it is at night, and
   // one sees what it is made of: letters of coloured glass on a dark or a
   // white box.
   let byDay=1.-.9*day;
   let box=i32(h.prop.w)%3==0;
   e=tint(c)*(select(.058,2.9+2.4*k,mask)*byDay);
   if(box&&!mask){e=vec3f(1.55*byDay);}
   if(abs(h.uv.z)<h.sz.z-.001){e=tint(c)*(.25*byDay);}
   a=select(select(vec3f(.03)+.07*tint(c),vec3f(.6),box),vec3f(.065)+.4*tint(c),mask);
   if(k>=4.&&c>=0&&c<3){
     let j=2328u+u32(c)*10u;
     let x=fract(h.prop.w)+.5*orient*h.uv.x*(k-4.)/h.sz.x;
     let y=h.uv.y/h.sz.y;
     e=rgb(j+6u)*(byDay*displayWave(vec2f(x,y),u[j+9u],f32(c)));
     a=vec3f(.019,.029,.036);
     if(abs(h.uv.z)<h.sz.z-.001){e=vec3f(0.);}
   }
 }else if(t==4){
   if(quick&&bounce&&u[63]==4.){
     let change=hydroReturn(pos.x,pos.z,streetFootprint(h.t));
     n=facetRelief(n,Relief(change*n.y,0.),d,false);
   }
   a=select(vec3f(.0193,.1242,.1555),vec3f(.0101,.0396,.0442),scene[0].w>0.||u[63]==4.);
   boundaryLoss=vec3f(.50,.24,.18);
   // A water of the map was measured (dist/waters.js). What absorbs a colour
   // both darkens the water and hides what lies in it.
   let marine=u[63]==4.&&u[1853]>0.;
   if(k>=1.||marine){
     if(marine){a=rgb(1857u);}
     else{a=ownInk(k);boundaryLoss=min(vec3f(8.),most(a)/max(vec3f(.0001),a))*h.prop.w;}
     // A satellite saw what comes back out of this very water.
     let here=groundUnder(pos,streetFootprint(h.t),d.y);
     a=mix(a,here.sea,here.share*smoothstep(.3,.9,here.water));
   }
   // From the air a shore continues into the planet's own open water.
   else if(u[1827]>0.){a=mix(a,vec3f(.0027,.027,.063),smoothstep(400.,7000.,pathLength+h.t));}
   if(imprint.froth>0.||imprint.nx!=0.||imprint.nz!=0.){
     n=facetRelief(n,Relief(vec3f(imprint.nx+imprint.capX,0.,imprint.nz+imprint.capZ),0.),d,false);
     a=mix(a,vec3f(.58,.67,.66),imprint.froth);
   }
 }else if(t==0||t==3||t==16){
   let q=bed;let texel=cellSize;let grain=pores;let fine=fines;
   let texels=planeFootprint(d.xz,abs(d.y),streetFootprint(h.t));
   var marking=select(0.,1.,t==16);
   // The common surface inside a junction has no longitudinal lines.
   if(t==3&&h.prop.w!= -2.){
     let across=planeFootprint(turn(vec3f(d.x,0.,d.z),h.sz.w,h.prop.x).xz,abs(d.y),streetFootprint(h.t));
     marking=stripeShare(abs(h.uv.x)-h.sz.x+.2125,.145,across.x);
     if(h.prop.w>=0.&&h.prop.z>5.){
       marking=max(marking,stripeShare(h.uv.x,.13,across.x)*lineShare(h.uv.z*.147+select(0.,-k-1.,k<= -1.)-.46,.46,.147*across.y));
     }
   }
   // What wheels and years have left on a road (optics/substance.wgsl).
   var wear=vec3f(1.,1.,0.);
   if(t==3&&h.sz.x>1.2&&h.prop.w!= -2.&&u[54]==0.){
     let across=planeFootprint(turn(vec3f(d.x,0.,d.z),h.sz.w,h.prop.x).xz,abs(d.y),streetFootprint(h.t));
     var years=1.;var sealed=1.;if(made>=0){years=worn(u32(made));sealed=paintedGround(u32(made));}
     wear=roadWear(years,sealed,h.uv.x,h.uv.z,h.sz.x,across.x,across.y);
     marking*=wear.y;
   }
   let paint=marking>.5;
   a=mix(select(vec3f(.159,.17,.18),vec3f(.07,.085,.104),t==3),vec3f(.65),marking);
   if(t==0&&u[54]>0.){
     let dust:vec3f=reliefNoise(.78*q,.78*texel);
     a=vec3f(.213,.168,.146)*(.38+.82*noise(q*.09,4096u)+.48*dust.x);
     n=rockNormal(n,dust*.23+grain*.19+fine*.14);
   }
   if(t==0&&u[54]==0.&&u[63]==0.){a*=1.-.49*max(lineShare(q.x,.026,texels.x),lineShare(q.y,.026,texels.y));}
   a*=.47+.58*fine.x+.32*grain.x;
   // Millimetre-scale aggregate and pores. Attenuate both with the ray
   // footprint and let pooled water flatten the apparent roughness.
   if(made>=0){a=mix(ink,vec3f(.65),marking*paintedGround(u32(made)));}
   else if(u[54]==0.&&texel<.03){
     let grit:vec3f=reliefNoise(q*628.,texel*628.);
     let rough:f32=select(.27,.08,paint)*(1.-.73*imprint.film);
     n=rockNormal(n,(fine+.5*grit+.21*grain)*rough*(1.-smoothstep(.009,.03,texel)));
     a*=1.+rough*(grit.x-.5);
   }
   a*=wear.x;
 }else if(t==8){
   // A lamp switches a moment before the timetable says so (dist/junctions.js).
   // A place opens at time 0, and its shutter must not see both states.
   let shown=tm+.1;
   e=select(vec3f(9,5.3,2.53),select(vec3f(.03,6,2),vec3f(9,.04,.01),fract(shown/28.)<.5),k>.5);
   if(h.prop.w<= -9.){
     e=vec3f(14.,7.7,3.52)*saturate((.18-sunHeight())/.24);
   }
   if(h.prop.w<0.&&indirect){e*=unsampledLamp(h.prop.w,p,pathDepth);}
   if(k<0.&&c<0){e=tint(-1-c)*(-k*(1.-.9*day));}
   if(c>=4&&c<=6){
     // The Tokyo scramble. Motor lamps run horizontally. The
     // walking figure flashes during clearance, then goes dark.
     let phase=fract(tm/140.)*140.;
     let amber=select(95.,134.,c==5);
     let go=phase>=select(51.,101.,c==5)&&phase<amber;
     let wait=phase>=amber&&phase<amber+3.;
     a=vec3f(.012,.016,.02);
     e=vec3f(0.);
     if(c==6){
       let red=phase>=47.;
       let q=h.uv.xy-vec2f(0.,select(-.146,.146,red));
       let shape=abs(q.x-select(.14*q.y,0.,red));
       let stride=select(.71,.12,red);
       let limb=select(abs(shape-(.02-q.y*stride)),min(shape,abs(shape-(.036+(.043-q.y)*stride))),q.y>-.01);
       let body=max(limb-select(.013,.019,q.y>-.01&&shape<.03),abs(q.y+.025)-.082);
       let outside=min(body,length(q-vec2f(select(.014,0.,red),.085))-.023);
       let size=streetFootprint(h.t);
       let ink=1.-smoothstep(-.002-.42*size,.002+.42*size,outside);
       if(red||phase<37.||fract(phase*2.)<.5){
         e=select(vec3f(.11,16.,6.5),vec3f(23.,.14,.04),red)*mix(ink,.19,smoothstep(.018,.09,size))*select(0.,1.,abs(q.y)<.138);
       }
     }else{
       let bulb=select(select(-.38,.38,go),0.,wait);
       if(length(h.uv.xy-vec2f(bulb,0.))<.137){
         e=select(select(vec3f(13.,.07,.02),vec3f(.06,8.,4.),go),vec3f(13.,4.5,.08),wait);
       }
     }
   }else if(c>0){
     let phase:f32=fract(shown/40.)*40.;
     let elapsed:f32=phase-select(15.,28.,c==2);
     let go:bool=select(elapsed>=0.&&elapsed<9.,phase<14.,c==3);
     e=select(vec3f(9,.04,.01),vec3f(.03,6,2),go);
     var lampY:f32=select(.299,-.299,go);
     if(c!=3&&elapsed>=9.&&elapsed<11.){e=vec3f(10,3,.043);lampY=0.;}
     if(c!=3&&length(h.uv.xy-vec2f(0.,lampY))>.141){a=vec3f(.022);e=vec3f(0.);}
   }
 }
 else if(t==2){
   let roof=pos.xz+vec2f(u[55],u[56]);
   a=mix(vec3f(.122,.126,.139),vec3f(.36,.338,.304),k)*(.81+.31*noise(roof*1.9,4096u));
   if(h.t<210.){
     let texels=.28*planeFootprint(d.xz,abs(d.y),streetFootprint(h.t));
     a*=1.-.39*max(lineShare(.28*roof.x-.014,.014,texels.x),lineShare(.28*roof.y-.014,.014,texels.y));
   }
   let px=streetFootprint(h.t)/max(.2,abs(d.y));
   let grit=reliefNoise((pos.xz+vec2f(u[55],u[56]))*114.,114.*px);
   let joint=fract(roof*.28)-vec2f(.007);
   let edge=.43*(1.-smoothstep(.005,.04,px));
   let slope=edge*joint*186.*saturate(vec2f(1.)-156.*abs(joint))-.18*grit.yz;
   n=normalize(vec3f(slope.x,1.,slope.y));
   a*=1.+.29*(grit.x-.5);
   gloss=.044*u[48];
 }else if(t==7){
   a=vec3f(.073);
   if(c==90){a=vec3f(.66,.28,.085);gloss=.09;}
   if(c==91){a=vec3f(.34,.373,.391);gloss=.048;}
   if(c==92){
     a=vec3f(.021,.072,.135);gloss=.31+.4*angle;
     if(min(fract(h.uv.x*1.45),fract(h.uv.z*.83))<.054){a=vec3f(.4);gloss=.067;}
   }
   if(c==93){
     let axial=h.sz.x>h.sz.z;
     let px=streetFootprint(h.t)/max(.2,abs(dot(n,d)));
     let grain=sawnBoard(select(h.uv.z,h.uv.x,axial),select(h.uv.x,h.uv.z,axial),h.uv.y,h.coat.x,px);
     let raw=vec3f(grain.y,.71*grain.z,grain.z);
     var g=select(raw.zyx,raw,axial);
     if(h.tilt.x!=0.){g=leanOut(g,h.tilt);}
     g=turn(g,h.sz.w,-h.prop.x);
     let cover=smoothstep(.18,.94,u[48])*(.32+.68*saturate(n.y));
     n=normalize(n+(g-n*dot(g,n))*(.52*cover-1.));
     gloss=cover*wetFresnel(saturate(-dot(d,n)),u[43]);
     a=vec3f(.36,.23,.136)*(grain.x*(1.-.28*cover)*(1.-gloss));
   }
   if(c==94){
     a=vec3f(.42,.453,.47);
     if(length(h.uv.xz/h.sz.xz)<.84){a=vec3f(.078+.091*cos(atan2(h.uv.x,h.uv.z)*11.));}
   }
   if(c==95){
     a=vec3f(.48,.54,.62);gloss=.16;
     if(h.prop.w==1.||h.prop.w==2.){
       let px=streetFootprint(h.t)/max(.24,abs(dot(n,d)));
       var m:vec3f;var g:vec3f;
       if(h.prop.w==1.){
         m=strandFinish(h.uv.x,h.uv.y,h.uv.z,h.coat.x,px);
         g=vec3f(-h.uv.y*m.x/h.sz.x,h.uv.x*m.x/h.sz.x,m.y);
       }else{
         m=driveFinish(h.uv.x,h.uv.z,h.coat.x,px);
         g=vec3f(m.x,0.,m.y);
       }
       g=turn(g,h.sz.w,-h.prop.x);
       n=normalize(n+g*min(1.,.45*abs(dot(d,n))/sqrt(dot(g,g)+1e-9)));
       let rim=1.-saturate(-dot(d,n));
       gloss=m.z*(.49+.37*sq(sq(rim))*rim);
       a*=m.z*.41;
     }
   }
   if(c==97){
     let along:f32=select(h.uv.z,h.uv.x,h.sz.x>h.sz.z);
     let across:f32=select(h.uv.x,h.uv.z,h.sz.x>h.sz.z)+h.uv.y;
     let grain:f32=noise(vec2f(3.*along+31.*k,across*41.+1.2*sin(2.*along)),512u);
     let pores:f32=noise(vec2f(31.*along,across*258.+grain*7.),512u);
     a=mix(vec3f(.163,.056,.022),vec3f(.62,.326,.116),k)*(.72+.41*grain+.19*(pores-.5)*(1.-smoothstep(.002,.028,streetFootprint(h.t))));
     let px=streetFootprint(h.t)/max(.2,abs(dot(n,d)));
     let fibre=reliefNoise(vec2f(17.*along+31.*k,across*192.+grain*3.),px*192.);
     let localG=vec3f(.021*fibre.y,.15*fibre.z,.15*fibre.z);
     let g=turn(select(localG.zyx,localG,h.sz.x>h.sz.z),h.sz.w,-h.prop.x);
     n=normalize(n+n*dot(g,n)-g);
     gloss=.034;
   }
   if(c==98){a=mix(vec3f(.012,.048,.04),vec3f(.087,.245,.148),k);}
   if(c==99){a=vec3f(.88,.792,.637)*(.65+.33*k+.055*noise(vec2f(pos.x*47.+pos.z*42.,pos.y*36.),512u));}
   if(c==100){a=mix(vec3f(.198,.025,.012),vec3f(.86,.203,.051),k);gloss=.057;}
   if(c>=101&&c<119){
     let uv:vec2f=vec2f(.5+.5*h.uv.x/h.sz.x,.5-.5*h.uv.y/h.sz.y);
     e=printColor(uv,u32(c-101));a=vec3f(.009);gloss=.02+.24*angle*angle;
   }
 }
 else if(t==5){
   let meadowFloor=substrate==0.||h.prop.w==7.25;
   let sandy=select(k>1.,substrate==5.||(substrate==7.&&u[63]==2.),substrate>0.);
   let uv:vec2f=pos.xz+vec2f(u[55],u[56]);
   let texel:f32=streetFootprint(h.t)/sqrt(max(.17,abs(select(d.y,dot(d,n),substrate>0.))));
   let turf:vec3f=reliefNoise(uv*.163,texel*.163);
   let fleck:vec3f=reliefNoise(uv*2.1,texel*2.1);
   let pebble:vec3f=reliefNoise(uv*12.,texel*12.);
   let grit:vec3f=reliefNoise(uv*77.,texel*77.);
   let gravel:f32=select(mulch(pebble.x,grit.x,fleck.x),smoothstep(.638,.708,pebble.x+.17*(grit.x-.5)),sandy||!meadowFloor);
   let bank:f32=noise(uv*vec2f(.054,.033),4096u);
   let coverage:f32=smoothstep(.19,.82,turf.x*.5+.26*fleck.x+.24*bank);
   a=mix(vec3f(.022,.064,.028),vec3f(.2,.228,.062),coverage);
   if(sandy){
     let ripple:f32=fieldValue(uv.x*2.8+1.23*uv.y+1.85*turf.x,.23*uv.y+fleck.x*.52)-.5;
     a=mix(vec3f(.204,.058,.023),vec3f(.75,.393,.171),.43*coverage+.35*fleck.x+.22*bank);
     a*=1.+.13*ripple*(1.-smoothstep(.042,.211,texel));
   }else{
     let trail:f32=smoothstep(.55,.81,bank+.19*(fleck.x-.5));
     a=mix(a,vec3f(.212,.133,.067),.65*trail);
   }
   a=mix(a,vec3f(.314,.227,.15),gravel*.72);
   a*=.49+.42*fleck.x+.58*grit.x;
   if(!sandy&&meadowFloor){a=mix(forestFloor(coverage,bank,fleck.x,pebble.x,grit.x,u[48]),vec3f(.188,.128,.065),gravel*.69);}
   if(k<0.&&substrate==0.){a=lawnFloor(k,coverage,fleck.x,grit.x,u[48]);}
   var bump:vec3f=turf*.17+fleck*.18+pebble*(.21+gravel*.53)+grit*.18;
   if(texel<.063&&!bounce){
     let sand:vec3f=reliefNoise(uv*482.,482.*texel);
     let chips:vec3f=seamRelief(pebble,12.*texel);
     a*=1.+.67*(sand.x-.5)+.82*gravel*chips.x;
     bump+=.21*sand+.41*gravel*chips;
     if(texel<.00057){
       let dust=mineralScale(uv.x,uv.y,texel);
       a*=max(.16,1.+dust.x);
       bump+=dust;
     }
     if(!sandy){
       let broad:vec3f=grassStroke(8.*uv.x+5.*uv.y,8.*uv.y-5.*uv.x,9.434*texel);
       var slim:vec3f=grassStroke(23.*uv.x-17.*uv.y,23.*uv.y+17.*uv.x,28.6*texel);
       if(texel<.007){
         let cut:vec3f=grassStroke(65.*uv.x+21.*uv.y,65.*uv.y-21.*uv.x,68.31*texel);
         slim+=.77*vec3f(cut.x,.57*cut.y-.82*cut.z,.82*cut.y+.57*cut.z);
       }
       let meadow:f32=.48+.52*coverage;
       let leaves:f32=(1.-gravel)*meadow;
       if(!meadowFloor){
         a=mix(a,vec3f(.245,.406,.083),leaves*saturate(.89*broad.x+slim.x));
         a*=max(.25,1.+leaves*(.64*broad.x+.58*slim.x));
       }else{a*=thatch(broad.x,slim.x,leaves,texel);}
       bump.y+=leaves*(.85*broad.y-.53*broad.z+.8*slim.y+.59*slim.z);
       bump.z+=leaves*(.53*broad.y+.85*broad.z-.59*slim.y+.8*slim.z);
     }
   }
   if(!sandy&&substrate==0.){
     // Trees stand only on the map of the place itself. Farther out a park has
     // the colour that a satellite saw, crowns and all.
     let out=smoothstep(250.,330.,max(abs(uv.x),abs(uv.y)));
     let here=groundUnder(pos,select(0.,streetFootprint(h.t),out>0.),d.y);
     a=mix(a,here.land*min(1.7,.5+6.3*most(a)),out*here.share*(1.-here.water));
   }
   if(substrate>0.){
     a=landPalette(a.x,a.y,a.z,n.y,pos.y+h.prop.z,u[63],k,bank,fleck.x,turf.x,u[48]);
     // The open country under a pin has the colour that satellites saw, and so has a
     // forest from outside. Below its crowns nobody has looked.
     // The ground of a town is known as far as its map is drawn.
     var wild=select(1.,smoothstep(250.,330.,max(abs(uv.x),abs(uv.y))),substrate==7.);
     if(substrate==7.&&wild>0.){wild*=terrain.share;}
     if(wild>0.){
       var look=terrainInk;
       look.w*=wild;
       if(look.w>0.){
         let seen=look.xyz;let lay=seenSnow(seen);let woods=1.-smoothstep(.048,.085,seen.x);
         let made=patchLikeSeen(a,select(select(vec3f(.120,.138,.047),vec3f(.174,.168,.086),substrate==6.),vec3f(.470,.222,.095),sandy),seen,1.-.75*smoothstep(.02,.3,texel));
         a=mix(a,mix(made,seen*(.8+.4*fleck.x),lay),look.w*(1.-woods*(1.-smoothstep(250.,330.,max(abs(uv.x),abs(uv.y))))));
       }
     }
   }
   // The bank shares its grass with the adjoining meadow. In the
   // damp fringe fine material and exposed gravel replace the turf.
   if(substrate>0.&&h.prop.w==7.25){
     let height=pos.y+.135*(1.-k)+.103*(fleck.x-.5)+.059*(pebble.x-.5);
     let damp=(1.-smoothstep(.029,.147,height))*(1.-smoothstep(.38,.68,a.b));
     let earth=mix(vec3f(.047,.027,.013),vec3f(.182,.127,.078),pebble.x);
     a=mix(a,earth*(.29+.56*grit.x+.27*bank+.75*gravel),damp);
   }
   n=rockNormal(n,bump);
 }
 else if(t==9&&c==129){
   a=grassTint(h.uv.x,h.uv.y,h.uv.z,k,streetFootprint(h.t));
 }
 else if(t==9&&c==130){
   a=thicketTint(h.uv.x,h.uv.y,h.uv.z,k,h.prop.w,streetFootprint(h.t));
 }
 else if(t==9){
   a=select(select(vec3f(.08,.23,.064),vec3f(.034,.108,.059),c==81),vec3f(.57,.242,.091),k>1.)*(.54+noise(vec2f(pos.x,pos.z+pos.y*.75)*4.,512u));
   if(c==82){
     let p=pos+vec3f(u[55],0.,u[56]);
     let texel=streetFootprint(h.t)/max(.21,abs(dot(n,d)));
     let axis=mat3x3f(vec3f(.36,.48,-.8),vec3f(-.8,.6,0.),vec3f(.48,.64,.6));
     let loc=axis*p;
     var tone=1.;var slope=vec3f(0.);var vein=0.;
     let size=array<f32,4>(4.2,29.3,123.,413.);
     let contrast=array<f32,4>(.57,.33,.52,.89);
     let depth=array<f32,4>(.125,.082,.11,.155);
     for(var i=0;i<4;i++){
       let rate=size[i];let span=texel*rate;
       if(span>=1.5||(bounce&&i>=2)){break;}
       let mineral=stoneNoise(loc*rate,u32(u[0]));
       let q=(1.-smoothstep(.26,1.5,span))*vec4f(mineral.x-.5,mineral.yzw);
       tone+=contrast[i]*q.x;
       slope+=depth[i]*q.yzw;
       if(i==0){
         vein=q.x;
         let line=(q.x-.07)/(.019+.31*span);
         let seam=(1.-smoothstep(.095,.68,span))/(1.+line*line);
         tone+=.49*seam;
         slope-=.34*(line*seam/(1.+line*line))*q.yzw;
       }
     }
     var granite=mix(vec3f(.097,.094,.108),vec3f(.396,.323,.245),k);
     if(h.prop.w==2.){
       let bed=.5+.5*sin(17.*p.y+1.76*p.x+3.*vein);
       granite=mix(vec3f(.172,.042,.019),vec3f(.563,.236,.083),.34*bed+.66*k);
     }
     a=granite*max(.14,tone);
     if(shore){
       stoneFilm=shoreDamp(pos.y-imprint.lift,vein+.29*(tone-1.),texel,u[48]);
     }else{a*=.62+.38*smoothstep(0.,.29,pos.y/h.sz.y);}
     var g=slope*axis;
     if(texel<.00057&&!bounce){
       let crystal=mineralScale(h.uv.x+.47*h.uv.y,h.uv.z-.74*h.uv.y,texel);
       a*=max(.16,1.+crystal.x);
       g+=vec3f(crystal.y,.47*crystal.y-.74*crystal.z,crystal.z);
     }
     n=normalize(n*(1.+dot(g,n))-g);
   }
   if(c==83){
     a=mix(vec3f(.024,.096,.045),vec3f(.28,.439,.068),k)*(.69+.33*n.y);
     if(h.t<8.&&h.sz.x>.009){
       let U:f32=h.uv.x/h.sz.x;
       let W:f32=h.uv.z/h.sz.z;
       let px:f32=streetFootprint(h.t)/h.sz.x;
       let veins:vec3f=leafNetwork(U,W,k);
       let cells:vec3f=reliefNoise(vec2f(U*26.,W*71.),px*26.);
       let fade:f32=1.-smoothstep(.015,.13,px);
       let lace=leafLace(h.uv.x,h.uv.z,streetFootprint(h.t));
       a*=.96+.35*(cells.x-.5)+fade*veins.x+lace.x;
       let slope:vec3f=turn(vec3f(veins.y+.1*cells.y-lace.y,0.,veins.z+.1*cells.z-lace.z),h.sz.w,-h.prop.x);
       n=normalize(n+fade*slope);
       gloss=.038+.082*u[48];
     }
   }
   if(c==84){
     a=mix(vec3f(.94,.129,.086),vec3f(1.,.63,.051),k);
     let pixel:f32=streetFootprint(h.t)/max(.001,h.sz.x);
     if(pixel<.26&&h.sz.y<h.sz.x*.7){
       let st:vec2f=h.uv.xz/h.sz.xz;
       let fold:f32=cos(st.x*31./(1.3+.41*st.y)+.6*sin(st.y*5.));
       let cells:f32=reliefNoise(st*78.,pixel*78.).x;
       let crisp:f32=1.-smoothstep(.04,.26,pixel);
       a*=1.+crisp*(.116*fold+.37*(cells-.5)+.17*st.y);
     }
     a*=1.+.27*max(0.,-dot(n,sun))*day;
   }
   if(c==85){
     a=mix(vec3f(.024,.012,.006),vec3f(.95,.481,.036),k);
     e=vec3f(4.6,2.34,.33)*night*k;
   }
   if(c>=120&&c<=128){
     let pixel:f32=streetFootprint(h.t);
     if(c<=125){
       let tintAge:f32=fract(h.prop.w);let grain=fract(h.uv.z);
       // Solids that move keep no words of their own, h.coat is then not above 0.
       let code=select(0u,u32(h.coat.y),h.coat.x>0.);
       let pigment:f32=saturate(tintAge+.129*(k-.5)+.095*(grain-.5));
       var blade:f32=.79+.36*grain+.134*h.uv.y;
       if(code!=0u){
         // The green of the genus, and the colour of the leaves that have turned or are blossom.
         // Leaves turn one after the other.
         let wear=attire[(code>>8u)&127u];let state=(code>>15u)&3u;
         let green=select(leafRoot(wear.x)*(1.+vec3f(.5,.5,.05)*(f32(code>>17u)/7.)),.8*leafRoot(wear.w),state==2u);
         let late=leafRoot(select(select(wear.y,wear.z,state==1u),wear.w,state==2u));
         let turned=select(0.,smoothstep(0.,.17,1.17*tintAge-fract(7.31*grain+3.7*k)),tintAge>0.);
         a=mix(green*(.78+.44*grain),late*select(.72+.56*grain,.42+.7*grain,c==125),turned)*(.93+.14*k);
         blade=1.+.12*h.uv.y;
       }else{
         var green:vec3f=mix(vec3f(.075,.14,.043),vec3f(.043,.1,.029),smoothstep(.01,.247,pigment));
         if(c==122){
           green=mix(vec3f(.022,.052,.026),vec3f(.04,.078,.034),k);
           green+=smoothstep(.038,.11,pixel)*mix(vec3f(.003,.003,.002),vec3f(.024,.028,.001),k);
         }
         if(c==124){green=mix(vec3f(.095,.124,.069),vec3f(.261,.32,.18),k);}
         let gold:vec3f=mix(vec3f(.45,.09,.03),vec3f(.62,.41,.04),select(k,.94,c==121));
         a=mix(green,gold,smoothstep(.284,.745,pigment));
         if(c==123&&tintAge>.90){a=mix(vec3f(.91,.37,.47),vec3f(1.,.851,.776),grain);}
         if(c==125){a=mix(vec3f(.124,.052,.021),vec3f(.41,.132,.014),grain);}
       }
       let pitch=leafPitch(most(h.sz.xyz),c,code);
       let px:f32=pixel/(.33*pitch);
       if(px<.29){
         let veins:vec3f=leafNetwork(h.uv.x,h.uv.y,grain);
         let cells:vec3f=reliefNoise(vec2f(h.uv.x*62.+grain*17.,h.uv.y*71.),px*62.);
         let net:f32=noise(vec2f(h.uv.x*18.+grain*23.,h.uv.y*23.),1024u);
         blade+=(1.-smoothstep(.023,.29,px))*(.7*veins.x+.21*(net-.5)+.37*(cells.x-.5));
       }
       if(pixel<.00086){
         blade+=leafLace(h.uv.x*pitch/select(2.95,3.79,c==121&&code==0u),h.uv.y*pitch/2.107,pixel).x;
       }
       a*=max(.12,blade);
     }else{
       let ring:f32=atan2(h.uv.z,h.uv.x);
       let y:f32=h.uv.y+1.7*k;
       let U:f32=ring*max(.043,h.sz.x);
       let warp:f32=noise(vec2f(U*11.,y*3.),512u);
       let px:f32=pixel/max(.33,abs(dot(n,d)));
       let ridge=reliefNoise(vec2f(17.*U+warp,y*3.7),px*17.);
       var cleft=seamRelief(ridge,px*17.);
       let plate:vec3f=reliefNoise(vec2f(137.*U+warp*3.1,y*32.1),px*128.);
       let grain:vec3f=reliefNoise(vec2f(U*574.,y*192.),px*568.);
       let groove:vec3f=reliefNoise(vec2f(56.*U+warp*2.4+.611*plate.x,y*7.4+grain.x*.21),px*45.);
       let flake:vec3f=reliefNoise(vec2f(U*257.+grain.x,y*82.+warp),px*240.);
       let crack:vec3f=seamRelief(groove,px*45.);
       var depth:f32=(.612+.54*warp+.29*groove.x)*(1.+.56*(flake.x-.5)+.38*(grain.x-.5)+.48*(plate.x-.5)+crack.x);
       a=mix(vec3f(.112,.059,.031),vec3f(.211,.159,.103),k);
       if(c==127){a=mix(vec3f(.061,.035,.017),vec3f(.238,.097,.039),warp);}
       if(c==128){
         let pore=reliefNoise(vec2f(U*13.,y*95.),px*95.);
         a=vec3f(.712,.63,.529)*(1.-.859*smoothstep(.659,.824,pore.x));
         depth=.84+.32*plate.x;
         cleft=vec3f(0.,.056*pore.y,.86*pore.z);
       }else{depth*=1.+.75*cleft.x+.26*(ridge.x-.5);}
       let word=select(0u,u32(h.coat.y),h.coat.x>0.);let skin=i32(word&255u);
       if(skin!=0){
         var coat=leafRoot(attire[(word>>8u)&127u].w);
         var shade=.8+.4*warp;
         if(skin==2){
           // A plane sheds its bark in plates: cream where it fell this year, olive where it did
           // last year, grey brown where it still holds. Thin limbs are cream all over.
           let flakes=noise(vec2f(U*6.1+1.9*warp,y*4.3+k*31.),1024u);let chips=noise(vec2f(U*14.7+7.,y*9.1+1.3*warp),2048u);
           let old=.62*flakes+.38*chips+.9*smoothstep(.03,.3,h.sz.x)-.45;let soft=.03+px*3.;
           coat=mix(mix(coat,vec3f(.2,.205,.112),smoothstep(.34-soft,.34+soft,old)),vec3f(.125,.108,.08),smoothstep(.53-soft,.53+soft,old));
           depth=1.+.25*(plate.x-.5)+.2*(depth-.6);cleft*=.12;shade=.92+.16*warp;
         }else if(skin==3){depth=1.+.12*(plate.x-.5)+.1*(depth-.6);cleft*=.06;shade=.85+.3*warp;}
         else if(skin==4){
           let bands=reliefNoise(vec2f(U*7.+warp,y*61.),px*61.).x;
           depth=1.+.2*(plate.x-.5);cleft*=.08;shade=(.9+.2*warp)*(1.-.6*smoothstep(.62,.8,bands));
         }else if(skin==5){depth*=1.1;}
         a=coat*shade*select(1.,1.25,skin==1||skin==5);
       }
       let moss=select(1.,.25,skin==2||skin==3)*smoothstep(.046,.11,h.sz.x)*smoothstep(.528,.788,warp+.23*n.z-.16*(h.uv.y+h.sz.y)+.12*flake.x);
       a=mix(a,vec3f(.103,.154,.041),moss);
       let scales=barkScale(U,y,px,warp,c==128,moss);
       a*=max(.12,depth)*max(.21,1.+scales.x);
       let limb=outOfSolid(h,vec3f(0.,1.,0.));
       let tangent=cross(limb,n);
       let gradients=(.19*plate+.18*flake+.14*grain+.71*crack)*select(1.,.21,c==128)+.68*cleft;
       n=normalize(n+tangent*(gradients.y+scales.y)+cross(n,tangent)*(gradients.z*.28-scales.z));
     }
   }
   if(c==86){
     a=mix(vec3f(.012,.017,.024),vec3f(.784,.774,.687),k);
     if(abs(k-.44)<.005){
       let glint:f32=pow(saturate(dot(reflect(d,n),sun)),42.);
       e=sunlight*glint+.29*day*sq(angle)*vec3f(.36,.76,.97);
     }
   }
   if(k>1.){a*=.79+.33*noise(pos.xz*.6,1024u);}
 }
 else if(t==13){
   e=select(select(select(vec3f(9,8,6.8),vec3f(.12,.6,9),c==3),vec3f(4,2,.25),c==2),vec3f(12,.035,.008),c==1);
   if(c== -1){e=vec3f(6.5,1.1*k,.09*k*k)*k;}
   // Whoever stands in the beam is dazzled. What lights a surface comes from the records.
   if(c>3&&!indirect){let w=turn(-d,h.sz.w,h.prop.x);e=beamColour(k)*lampLook(c,w.x,w.y,w.z,4.*h.sz.x*h.sz.y);}
 }
 else if(t==10||t==11){
   a=select(enamel(k),vec3f(.99,.53,.034),h.prop.w==1.);
   if(t==11){
     a=mix(vec3f(.009,.019,.035),vec3f(.052,.108,.156),smoothstep(-.26,.19,h.uv.y));
     if(abs(h.uv.z)<.044||abs(h.uv.y)>.84*h.sz.y){a=vec3f(.019);}
   }else{
     a*=.68+.32*smoothstep(-.24,.15,h.uv.y);
     if(c==4){a=vec3f(.7,.711,.681);if(abs(h.uv.y)<.099){a=vec3f(.12,.265,.49);}}
     if(abs(h.uv.z)<.012&&abs(h.uv.y)<.225){a*=.43;}
   }
   gloss=select(.125,.256,t==11)+.46*angle*angle;
   e=tint(i32(k*24.))*night*select(.011,.066,n.y>.1);
 }else if(t==14||t==15){
   let clothing=cloth(select(k,1.-k,t==15||c==4));
   a=mix(vec3f(.021,.027,.039),vec3f(.068,.119,.207),fract(k*71.));
   if(c==1){
     a=clothing;
     if(h.t<30.){
       if(h.prop.w==2.&&fract(h.uv.y*9.)<.3){a=mix(a,vec3f(.855),.38);}
       if(h.prop.w==5.&&min(fract(h.uv.y*11.),fract(h.uv.x*11.))<.145){a*=.46;}
       if(h.sz.x>.17&&abs(h.uv.x)<.009&&h.uv.z>0.){a*=.37;}
       a*=.94+.06*cos(68.*h.uv.y+11.*h.uv.z);
     }
   }
   if(c==2){a=mix(vec3f(.172,.061,.032),vec3f(.85,.485,.298),fract(k*17.));}
   if(c==3){a=mix(vec3f(.012,.01,.014),vec3f(.29,.139,.055),sq(fract(k*43.)));}
   if(c==4){a=clothing;}
   if(c==5){a=vec3f(.072,.048,.037);}
   if(c==6){a=select(vec3f(.022,.023,.028),vec3f(.73),h.uv.y< -.024);}
   if(c==7){a=vec3f(.006);gloss=.06;}
   if(c==8){a=vec3f(.32,.061,.047);}
   if(t==14){e=tint(i32(k*13.))*night*.11*angle*angle;}
   if(t==15){
     let finish=parasol(h.uv,h.sz.y,k,streetFootprint(h.t)/max(.32,1.-angle),u[48]);
     a=mix(clothing*finish.gain,vec3f(.83,.79,.69),finish.piping);
     canvas=finish.depth;
     if(finish.gx!=0.||finish.gz!=0.){
       let slope=outOfSolid(h,vec3f(finish.gx,0.,finish.gz));
       n=normalize(n+(slope-n*dot(n,slope))*step(0.,dot(n,outOfSolid(h,h.uv))));
     }
   }
 }else if(t==12){
   a=vec3f(.012);
   if(c==1){
     let spoke=abs(cos(5.*atan2(h.uv.z,h.uv.y)));
     a=vec3f(select(.04,.49,spoke>.71||length(h.uv.yz)<.064||length(h.uv.yz)>.161));gloss=.105;
   }
 }else if(t==17){a=vec3f(.81);}
 // Light starts here. Everything above is the look of the surface itself, and
 // optics/sight.py evaluates the same lines at every output pixel. From here on
 // open country shares every line that asks the city for a shadow. The driver
 // copies the whole walk through the city to each place that asks, and a second
 // set of such places took a sixth of the time to compile this kernel.
 if(!land){n=siteNormal(n,topography);a*=1.+topography.tint;}
 // A road drains from its crown. On a footway the stone darkens
 // first, water collects in shallow hollows, and joints stay open.
 var patina=0.;
 if(paving&&imprint.film>.01){
   patina=localDamp(.83*imprint.film,imprint.drain,pos.x,pos.z);
   a*=1.-.53*patina;
 }
 if(more&&(wetMirror||patina>.075)){
   let broad=fieldValue(bed.x*.47,bed.y*.42);
   let path=select(0.,wheelPath(h.uv.x,h.sz.x),t==3&&h.prop.w!= -2.);
   let wet=dampness(broad,pores.x,imprint.film,path)*(1.-.62*imprint.drain);
   // Use a stable pattern of visible facets in motion.
   let grid=floor(bed/exp2(ceil(log2(max(.004,cellSize)))));let key=hash32((u32(i32(grid.x))*73856093u)^(u32(i32(grid.y))*19349663u));
   let r0=select(random(),unit(key),quick);let r1=select(random(),unit(key+1u),quick);let r2=select(random(),unit(key+2u),quick);
   var level=u[weatherAt]+.45*min(0.,imprint.film-u[48]);
   if(paving){level=max(level,.43*patina)-.27*joint;}
   let film=pooledFilm(bed.x,bed.y,broad,pores.x,fines.x,pores.y,pores.z,cellSize,select(wet,patina,paving),tm,level,u[weatherAt+1u],select(-1.,h.sz.x-abs(h.uv.x),t==3&&h.prop.w!= -2.));
   let rim=.09*imprint.drain;
   var m=siteNormal(normalize(vec3f(film.x+rim*imprint.nx,1.,film.z+rim*imprint.nz)),topography);
   var mss=film.mss;var coat=film.cover;
   if(paving){
     m=normalize(h.n+.25*(m-vec3f(0.,1.,0.))+.11*(n-h.n));
     mss=.0625*mss+.00014*(1.-coat);
     coat*=1.-.88*joint;
     wetMirror=true;gloss=0.;
   }else{a*=1.-.45*wet;}
   let reflected=roadMirror(m,h.n,d,mss,r0,r1,r2,u[43]);
   wetRay=reflected.xyz;
   wetGain=coat*reflected.w*(1.-.78*imprint.drain);
   a*=1.-wetGain;
 }
 // Other materials already account for rain. Add local runoff.
 let wetStone=imprint.film-u[48];
 if(stoneFilm>0.||(!paving&&(t==7||t==2||t==5)&&h.n.y>.7&&wetStone>.01)){
   var damp=stoneFilm;
   if(!shore){damp=localDamp(wetStone,imprint.drain,pos.x,pos.z);}
   a*=1.-.53*damp;
   if(more&&t!=5&&damp>.4){
     // Submerged stone sees water on both sides of the film.
     let cover=smoothstep(.4,1.,damp)*select(1.,smoothstep(-.009,.001,pos.y-imprint.lift),shore);
     let puddle=normalize(mix(n,h.n,.77*cover));
     wetGain=cover*wetFresnel(saturate(-dot(d,puddle)),u[43]);
     wetRay=reflect(d,puddle);
     a*=1.-wetGain;wetMirror=true;gloss=0.;
   }
 }
 // Snow lies on what looks up and has nothing above it. dist/weather.js says how deep.
 var lies=0.;var snow=vec3f(0.);
 if(imprint.snow>0.&&t!=4&&t!=6&&t!=8&&t!=12&&t!=13&&t!=17){
   let q=pos.xz+vec2f(u[55],u[56]);let deep=imprint.snow;let face=select(h.n.y,select(0.,abs(n.y),d.y<0.),t==9);
   lies=snowOn(face,deep,q.x,q.y)*select(1.,.35,t==14);
   if(lies>0.){
     let street=t==3||t==16||t==0;
     let busy=select(select(0.,u[weatherAt+5u],face>.99&&pos.y<.5),u[weatherAt+4u],street);
     // Old traffic soils the cover faintly. Deep ruts come from
     // the actual path of each axle, including at junctions.
     let worn=.13*snowWorn(busy,select(0.,wheelPath(h.uv.x,h.sz.x),t==3&&h.prop.w!= -2.),q.x,q.y);
     snow=mix(vec3f(.975,.995,1.02)*u[weatherAt+3u],mix(.8*a,vec3f(.3,.3,.31),.4),worn);
     if(t!=9&&t!=14){let soft=reliefNoise(q*2.3,2.3*streetFootprint(h.t));n=normalize(mix(n,h.n+.11*vec3f(soft.y,0.,soft.z),lies*min(1.,25.*deep)));}
     if(imprint.press>0.){
       n=normalize(n+lies*min(.72,14.*deep)*vec3f(imprint.nx,0.,imprint.nz));
       snow*=1.-.53*imprint.press;lies*=1.-imprint.press*(1.-smoothstep(.015,.06,deep));
     }
     gloss*=1.-lies;if(lies>.5){made=-1;}
     wetGain*=1.-lies;
   }
 }
 if(byHeat()&&lies>0.){a=mix(a,snow,lies);lies=0.;}
 let wiSun=directBeam.xyz;let heat=byHeat();let flash=byFlash();
 var around=openShare(pos,wiSun);let outside=around.a;
 if(heat){
   var warm=warmth(made,a,e,n,d,outside,(t==9&&made<0&&c!=82&&(c<126||c>128))||(land&&a.y>1.03*a.x),glazing,walled,h.coat.x<0.);
   warm.y+=imprint.warm/50.;
   if(t==4||below){warm=vec2f(0.,u[2174]);}
   if(land){warm=warm*slopeVeil.x+vec2f(0.,slopeVeil.y);}
   a=vec3f(warm.x);e=vec3f(warm.y);made=-1;gloss=0.;glazing=0.;
 }else if(t<18){e*=u[52];}
 // Lamps of today send out hardly any light beyond red.
 if(!heat&&h.kind==9&&c==289&&h.prop.w< -128.){
   let off=h.uv/h.sz.xyz;
   a=eyeFilm(off.x,off.y,off.z,ownInk(k),h.prop.w,streetFootprint(h.t)/h.sz.y);
 }
 if(byBand()&&!land){a=beyondInk(made,a,t==9&&made<0&&c!=82&&(c<126||c>128));if(t==4){a=vec3f(.004);}if(!land){e*=lampBand();}}
 if(flash){if(!bounce){flashFrom=-1.;}e=vec3f(0.);around=vec4f(0.,0.,0.,outside);}
 // The gloss takes its share of the light first. What is left goes to the
 // colour below it.
 var left=1.;
 // Panes, frames and doors have no substance that is drawn with its gloss.
 if(walled&&bays.main<.5){made=-1;}
 if(made>=0&&!wetMirror){
   let rest=underGloss(u32(made),a,lost,n,d,indirect);
   a=rest.ink;
   if(glossWide>0.){
     if(quick){
       if(more&&!bounce&&showsWorld(u32(made),glossWide)){nextGloss=1.;}
     }else if(more&&!indirect){
       // One ray goes on, in the gloss or from the colour below.
       let chance=clamp(most(rest.share)/(most(rest.share)+.5*most(a)),.25,1.);
       if(random()<chance){nextGloss=1./chance;}
       left=1.-chance;
       // A true mirror shows the lamps and the sun themselves.
       if(glossWide<.000032){glossWide=-glossWide;}
     }
   }
 }
 let sheet:bool=t==9&&leafSheet(h.prop.w,c);
 let lamina:bool=sheet||(t==9&&((c>=120&&c<=125)||c==129||(c==130&&h.uv.z>=0.)))||canvas>0.;
 var leafDepth:f32=0.;
 var cosine=dot(n,wiSun)*frontal;
 // What shines through a leaf is yellower than what it throws back, and the leaves above it
 // take their share of the sky.
 var leafGlow=vec3f(1.);var leafSky=1.;
 if(walled){cosine=frontal;}
 if(land){cosine=clamp(cosine,0.,1.)*smoothstep(-.12,.08,dot(h.n,wiSun));}
 if(lamina){
   let gleam:f32=pow(saturate(2.*dot(n,d)*cosine-dot(d,wiSun)),34.);
   if(canvas>0.){leafDepth=canvas;}
   else if(sheet){leafDepth=sheetDepth(h.uv.x/h.sz.x,h.uv.z/h.sz.z,c==84);}
   else{leafDepth=laminaDepth(h.uv.x,h.uv.y,h.uv.z);}
   let through:f32=exp(-.45*leafDepth/max(.35,abs(cosine)));
   if(!sheet&&canvas==0.&&c!=129){leafSky=floor(h.uv.z)/15.;if(cosine<0.){leafGlow=vec3f(1.,1.2,.5);}}
   cosine=max(0.,cosine)+through*max(0.,-cosine)+(select(.1,.34,sheet)+.41*u[48])*gleam;
 }
 // A cosine sample replaces a share of the analytic fill. Keep the
 // explicit solar and practical lights outside this split.
 var share=0.;
 // A filtered window can occupy only a sliver of a pixel. Keep the
 // measured diffuse return where the surface tag still names the wall.
 let wallFill=quick&&u[1033]>.5&&glazing>0.&&glazing<=.5;
 let matte=!heat&&!indirect&&(gloss<=0.||wallFill)&&!wetMirror&&t!=4&&!land;
 // A moving view knows what such samples bring on the average.
 let filled=quick&&u[1138]>.5&&u[1033]>.5&&matte&&!flash;
 if(filled&&gauging&&!bounce){nextDiffuse=vec3f(1.);nextGloss=0.;scatterNormal=normalize(n);gauged=fillKind(t);return vec3f(0.);}
 if(!quick&&more&&matte&&nextGloss==0.){
   // Compensate both terms of the correction on accepted rays.
   let probability:f32=clamp(1.5*max(most(a),lies*most(snow)),.5,1.);
   if(random()<probability){
     share=select(min(1.,.36/(probability*left)),1./probability,flash);
     nextDiffuse=clamp(a,vec3f(0.),vec3f(1.))*share;
   }
 }
 // A shadow ray keeps everything that is known before it out of the way of the
 // solids that it tries. What can wait is worked out after it.
 seenFrom=h.t;
 // The flash asks for its shadow at the same place as the sun.
 var beamWay=wiSun;var span=54000.;var shine=0.;var facing=n;
 if(flash){
   let to=rgb(2172u)-pos;let far=max(.05,length(to));beamWay=to/far;span=far-.04;
   facing=select(-h.n,h.n,dot(d,h.n)<0.);
   let own=normalize(n);let onto=select(dot(select(-own,own,dot(own,facing)>0.),beamWay)*step(0.,dot(facing,beamWay)),.6*abs(dot(own,beamWay)),lamina);
   let behind=select(pathLength+h.t-flashFrom,0.,flashFrom<0.);
   shine=max(0.,onto)*exp(-.5*sq((behind+far-u[2175])/u[2176]));
   cosine=select(0.,shine,shine>.003);
   shine*=u[2177]/(far*far+.03);
 }
 let except=select(1.e8,k,t>=18&&!land);
 let start=select(pos+select(select(select(n*select(.035,.003,t==9),front*.003,made>=0&&t!=3),wiSun*.002,lamina),vec3f(0.,.56,0.),land),pos+facing*.01,flash);
 let asks=Asks(start,select(0.,cosine,flash||(sunlit&&(land||sunOrMoon())&&wiSun.y>0.)),beamWay,span,leafGlow,shine,pos+.02*h.n,select(0u,h.triangle,land),land,lies>0.);
 let lights=practicalLight(pos,n,d,except,lamina,leafDepth,budget,h.triangle,asks);
 let direct=lights.sun;let lit=lights.lit;
 if(lies>0.){a=mix(a,snow,lies*lights.open);}
 if(lit>0.){
   if(t==4&&!below){glints+=direct*sunInWater(n,d,wiSun,cosine);}
   if(!bounce){firstSun=1.;}
 }
 let open=ambient;
 var l=select(around.rgb,vec3f(0.),heat)+open*((.46+.27*n.y+.14*n.x)*outside*select(1.,1.-imprint.press,t==4));
 if(lamina){l*=.84+.2*abs(n.y);l+=open*(.175*(1.-n.y)*outside);l*=leafSky;}
 if(filled){
   let known=fillFrom(towardsEye(normalize(n),h.n,d),u32(fillKind(t)));
   l=(1.-.36*known.a)*l+.36*known.rgb;
 }
 if(land){
   // A real slope sees the same sky as the streets, and the country below it.
   let real=u[1853]>0.;
   l=select(vec3f(.073,.096,.135)*(.17+day*1.8)*u[51]*(.84+.21*n.y+.28*n.x+.16*n.z),openFill*(.5+.5*n.y)+groundLight*country()*(.5-.5*n.y),real);
   // What the slopes around it send back.
   if(heat){}
   else if(h.prop.w==2.){e+=a*vec3f(.174,.076,.031)*day*(1.-.66*lit)*(1.-.63*smoothstep(.49,.952,h.n.y))*u[51];}
   else if(h.prop.w!=3.&&!real){e+=a*vec3f(.042,.063,.099)*day*u[51];}
 }
 if(flash&&indirect){l=vec3f(0.);}
 l=l*max(0.,1.-share)+direct;
 if((u[2331]+u[2341]+u[2351])>0.&&outside>0.&&!heat){
   l+=displayFlux(pos,n)*(outside*outside*(1.-.9*day));
 }
 // The glow of a street at night. On what names a substance it ends without an
 // edge, as houses are often light and higher than that. Its signs are seen from
 // few places of a room, and through its front.
 if(!land&&u[63]==0.&&u[54]>=0.&&night>.01&&pos.y<12.){
   let color=noise((pos.xz+vec2f(u[55],u[56]))*vec2f(.083,.078),2048u);
   // Large screens throw a cool light on the fronts, and shops a warm one.
   l+=mix(vec3f(.21,.34,.55),vec3f(.60,.36,.19),smoothstep(.34,.74,color))*night*(.14+.71*n.x*n.x)*(1.-.068*pos.y)*select(1.,1.-smoothstep(4.,12.,pos.y),made>=0)*outside*outside
     *select(1.,1.-smoothstep(250.,330.,max(abs(pos.x+u[55]),abs(pos.z+u[56]))),u[1863]>0.);
 }
 if(flakes.y>0.){e+=bandProduct(flakes,around.rgb+outside*aroundLook(d,normalize(n),front,flakeLobe(.09).a2));}
 // What a gloss shows of everything else, where no ray follows it. Where one
 // does, the look of the surface only has to be of the right size.
 var shown=vec3f(0.);
 if(glossWide>0.&&(quick||!more||indirect)){
   let lobe=lobeOf(glossOf,glossInk,glossWide);let facing=normalize(n);
   var field=aroundLook(d,facing,front,max(glossWide,.2*nextGloss));
   // Broad gloss samples a swath of the sky. Use the integrated daylight
   // from the same air table as the fill, keeping the fraction below the
   // horizon and the directional image of narrow highlights.
   if(quick&&u[1033]>.5&&u[2312]>0.&&nextGloss==0.){
     let open=skyShare(sentOut(d,facing,front),front,.05+.9*sqrt(glossWide));
     field=mix(field,mix(fieldStreet(),meanSky*u[51],open),smoothstep(.0005,.02,glossWide));
   }
   shown=bandProduct(lobeShare(lobe,max(.001,-dot(facing,d))),around.rgb+outside*field);
 }
 if(heat){glints=vec3f(0.);}
 let caught=glints;
 if(quick&&(land||!below)&&(!bounce||reflecting)){addLook(plainLook(a,e+shown,l+lampGlow(pos,n,d,except,lamina,leafDepth),n,select(select(0.,wetGain,wetMirror&&more),-1.,land),h,p,d),bounce);}
 glints=caught;
 if(nextGloss==0.){e+=shown;}
 l+=lights.lamps;glints+=lights.gleam;
 if(land){return a*l+e;}
 e+=glints;
 // Use the displaced normal for both direct illumination and the
 // continuation direction. Keep the launch offset on the geometry.
 scatterNormal=select(n,normalize(n),made>=0||walled);
 // Glass has a face of its own, whatever stands beside it in the pixel.
 if(t==1&&glazing>0.&&gloss>0.&&paneLean()>0.){scatterNormal=normalize(glassFace);}
 // Filter the window footprint above. Its reflected ray still sees
 // the district, including off-screen emitters and shadow casters.
 mirror=gloss;
 if(t==4||below){return bandProduct(a,l)+e;}
 if(u[54]<0.){return dropFog(bandProduct(a,l*vec3f(.54,.71,.79))+e,p,d,h.t);}
 return throughAir(bandProduct(a,l)+e);
}
// What water sends back of the sun that lights it. The boundary takes its own
// share off everything below, which this is not.
fn sunInWater(n:vec3f,d:vec3f,wi:vec3f,cosine:f32)->f32{
 return min(sunImage,sunOnWater(n,d,wi,fineRipples))*directBeam.w/max(.02,cosine)/(1.-min(.95,wetFresnel(max(0.,-dot(d,n)),u[43])));
}
fn skyMean()->vec3f{
 let l=sin(sunHeight());let k=4.9-2.1*u[49];let low=2./(k*k)*(1.-exp(-k)*(1.+k));
 var sky=mist*low+mix(vec3f(.005,.012,.033),vec3f(.026,.133,.355),day)*(1.-low);
 sky+=vec3f(.014,.034,.083)*(day*(1.-low)*(1.2365+.288*l*l));
 sky+=vec3f(1.,.348,.086)*(dusk*(.0244+.056*l-.042*l*l));
 return sky+sunlight*((.0042+.012*u[49])*(2.206+l*(5.+5.9*l-2.7*l*l)));
}
fn streetLighting()->f32{
 day=smoothstep(-.14,.23,sunHeight());night=1.-smoothstep(-.14,.06,sunHeight());
 dusk=smoothstep(-.21,.015,sunHeight())*(1.-smoothstep(.015,.48,sunHeight()));
 let open=mix(vec3f(.084,.10,.172),vec3f(.63,.75,.94),day);
 ambient=open*u[51];
 mist=mix(vec3f(.035,.074,.149),vec3f(.63,.76,.94),day)+vec3f(1,.37,.145)*dusk*.225;
 // A real place has the sunlight that comes through its own air (dist/air.js).
 sunlight=select(mix(vec3f(1,.285,.075),vec3f(1,.87,.68),smoothstep(.02,.67,sunHeight())),rgb(1860u),u[1853]>0.);
 sunlight*=smoothstep(-.035,.16,sunHeight())*2.55*u[6]*(1.-u[49]*.6);
 // Droplets take all colours alike, fine dust more of the blue.
 let dust=1000.*u[1853]-.0119;var up=max(0.,sin(sunHeight()));let weights=vec3f(.2126,.7152,.0722);
 airDust=mix(vec3f(.813,1.,1.283),vec3f(1.),smoothstep(.07,.4,dust))*dust;
 var sky=skyMean();
 // The sky one sees does not depend on how much of it fills the shadows.
 airGain=dot(open*.4672+sky*.36+sunlight*up,weights)/(.02+dot(planetSky(sin(sunHeight()))+sunAir(sin(sunHeight()),0.)*up,weights));
 // The air has its colours from the table, and the brightness of the house.
 if(u[2312]>0.){
   let all=rgb(u32(u[2312])+1036u);let mean=dot(all,weights);
   tableGain=3.14159*dot(sky,weights)/mean;
   sky=all*(dot(sky,weights)/mean);ambient=all*(dot(ambient,weights)/mean);
 }
 // A closed sheet of cloud lets a quarter of the light through, from everywhere and in
 // no colour. Eyes and cameras open up by some of what it takes.
 let veil=u[2306];
 if(veil>0.){
   let grey=vec3f(.96,1.,1.05);let under=.36*dot(open*.4672+sky*.36+sunlight*up,weights);
   sunlight*=1.-veil;sky=mix(sky,grey*under,veil);
   ambient=mix(ambient,grey*(under*u[51]/.73),veil);mist=mix(mist,grey*(.9*under),veil);
 }
 // Moonlight, for eyes that have waited for it.
 if(u[2314]>0.){sunlight=rgb(2316u)*((1.-veil)*u[6]);up=max(0.,sun.y);sky+=.05*sunlight;ambient+=sunlight*(.08*u[51]);}
 // A street is exposed for eyes that adapt to it. On the way up its light turns
 // into that of the planet, with everything that stands on it.
 if(u[1853]>0.&&u[1819]>9.){
   let far=smoothstep(9.,30.,u[1819]);let l=sin(sunHeight());
   streetUnit=mix(1.,1./airGain,far);
   ambient=mix(ambient,planetSky(l)/.73,far);sunlight=mix(sunlight,sunAir(l,0.),far);mist*=streetUnit;
   airGain=mix(airGain,1.,far);
 }
 meanSky=sky*streetUnit;openFill=ambient*.4672+meanSky*(.36*u[51]);
 groundLight=openFill+sunlight*up;
 // A flash is the only beam while it lasts (dist/lightning.js).
 let bolt=u[2206];
 if(bolt>0.){let blue=vec3f(.8,.88,1.05);sunlight=blue*bolt;ambient+=blue*(.2*bolt);mist+=blue*(.2*bolt);openFill+=blue*(.09*bolt);}
 // By warmth there is no night: the numbers are power, and in the dark they are 0.
 if(byHeat()){
   day=1.;night=0.;dusk=0.;ambient=vec3f(u[2180]);sunlight=vec3f(u[2179]);mist=vec3f(.9);
   openFill=.73*ambient;groundLight=vec3f(0.);meanSky=vec3f(0.);airGain=1.;streetUnit=1.;
 }
 if(byFlash()){
   day=1.;night=0.;dusk=0.;ambient=vec3f(.034,.042,.062);sunlight=vec3f(0.);mist=vec3f(0.);
   openFill=vec3f(0.);groundLight=vec3f(0.);meanSky=vec3f(0.);airGain=1.;streetUnit=1.;
 }
 return 0.;
}
// One segment only. The shared integrator owns throughput and continuation.
fn plantFilter(p:vec3f,d:vec3f,dist:f32,budget:i32)->vec3f{return vec3f(1);}
fn wetResponse(pos:vec3f,normal:vec3f,wi:vec3f,budget:i32,reach:f32,receiver:u32,lamp:u32,surface:WetReceiver)->vec3f{return vec3f(0);}
fn slabVisible()->bool{return true;}
fn paneSun(pos:vec3f,beam:vec3f,budget:i32,reach:f32,receiver:u32)->i32{return 0;}
fn paneLamp(pos:vec3f,ray:vec3f,lamp:u32,budget:i32)->vec4f{return vec4f(0);}
// The homogeneous source term is local to one camera path. See
// optics/street.h for the matching water and immersed glass states.
// The loss per metre is that of the water it entered.
var<private> columnLight:vec3f;
var<private> columnLoss:vec3f;
fn volumeEntry(point:vec3f,ray:vec3f,j:u32)->bool{
 if(u[j+3u]==0.){return false;}
 let id=1./(ray+vec3f(1e-16));
 let a=(rgb(j)-point)*id;let b=(rgb(j+4u)-point)*id;
 return max(0.,most(min(a,b)))<=least(max(a,b))+.0001;
}
// The box around a slanting wall or a slope would hold much more water than what it
// hides, so the ray has to meet the triangle itself.
fn columnCandidate(dyn:bool,p:vec3f,d:vec3f,j:u32)->bool{
 if(!volumeEntry(p,d,j)){return false;}
 let id=1./(d+vec3f(1e-12));
 let end=u32(load4(0u,dyn).x);
 var k=0u;
 while(k<end){
   let lo=load4(1u+2u*k,dyn);
   let hi=load4(2u+2u*k,dyn);
   let a=(lo.xyz-p)*id;
   let b=(hi.xyz-p)*id;
   if(max(.001,most(min(a,b)))>least(max(a,b))*1.000001){k=u32(lo.w);continue;}
   k++;
   if(hi.w==0.){continue;}
   let q=u32(hi.w)/4u;
   let first=load4(q,dyn);let kind=i32(first.w);
   if(kind==20||kind==21||kind==26){
     let c=load4(q+2u,dyn).x;let e=load4(q+3u,dyn);
     let at=flatHit(p-first.xyz,d,load4(q+1u,dyn).xyz-first.xyz,vec3f(c,e.xy)-first.xyz);
     if(least(at)<0.||at.x+at.y>1.||at.z>60.){continue;}
   }
   if(kind!=2&&kind!=4&&kind!=5&&!(kind==9&&load4(q+2u,dyn).z==129.)){return true;}
 }
 return false;
}
fn freeBoundary(point:vec3f,d:vec3f,normal:vec3f,m:vec3f,col:vec3f,tr:vec3f,below:bool,more:bool)->Event{
 let incident=select(m,-m,below);
 let side=select(normal,-normal,below);
 let ior=cauchyIndex(1.333,56.);
 let law=dielectric(select(1.,ior,below),select(ior,1.,below),-dot(d,incident));
 let f=select(mix(law.rp,law.rs,sq(cos(u[43]))),unpolarized(law),u[43]<0.);
 let fog=airColour*(1.-tr);
 if(!more){return finishPath(select(fog+tr*col*(1.-f),vec3f(0),below));}
 let rd=d+incident*(2.*law.ci);
 let reflectedStart=point+side*.00025;
 if(!below&&u[2155]==0.&&u[2163]==0.){
   return scatterPath(fog+tr*col*(1.-f),tr*f,reflectedStart,rd,-1);
 }
 let td=transmitRay(law,d,incident);
 let through=point-side*.00025;
 if(!below&&!columnCandidate(false,through,td,2152u)&&!columnCandidate(true,through,td,2160u)){
   return scatterPath(fog+tr*col*(1.-f),tr*f,reflectedStart,rd,-1);
 }
 // Either branch is only a part of this look. The painted one has to serve.
 if(reflecting){reflecting=false;firstLook=vec3f(0.);}
 // Follow both sides at the first water crossing in a district still.
 // The moving view and linked coordinate systems keep one stratum.
 if(pathDepth==0&&!below&&!quick&&!gauging&&u[1]==6.&&u[1084]<=0.&&u[2168]==0.&&law.ct>0.&&f>0.&&f<1.){
   retainReflection(f,reflectedStart,rd);
   columnLight=col;columnLoss=boundaryLoss;
   return scatterPath(fog,tr,through,td,-3);
 }
 var stratum=primaryPaneSample;
 if(pathDepth>0){stratum=random();}
 if(law.ct>0.&&stratum>=f){
   if(!below){columnLight=col;columnLoss=boundaryLoss;}
   return scatterPath(fog,tr,through,td,select(-3,-1,below));
 }
 return scatterPath(fog,tr,reflectedStart,rd,select(-1,-3,below));
}
fn submergedSegment(t:f32,input:Event,medium:i32,kind:i32)->Event{
 var e=input;
 if(medium!= -5){
   let tr=exp(-t*bandValue(columnLoss));
   e.light=tr*e.light+(1.-tr)*columnLight;
   e.weight*=tr;
 }
 if(kind!=4&&e.medium!= -5){e.medium=select(-3,-4,e.medium== -2);}
 return e;
}
// Exit normal across a moving film. Use the duals of the two edges to
// differentiate thickness and follow curvature during the crossing.
fn filmExit(h:Hit,n:vec3f,wet:vec3f)->vec3f{
 let k=h.triangle&0x7fffffffu;
 let mobile=h.triangle!=k;
 let p=load4(k,mobile).xyz;let b=load4(k+1u,mobile);
 let a=load4(k+2u,mobile);let e=load4(k+3u,mobile);
 let u1=b.xyz-p;let u2=vec3f(a.x,e.xy)-p;
 let face=cross(u1,u2);
 let inv=1./max(1.e-21,dot(face,face));
 let X=cross(u2,face)*inv;let Y=cross(face,u1)*inv;
 let path=vec3f((vec3u(u32(a.w))>>vec3u(0,8,16))&vec3u(255u))*(.006/255.);
 let h0=path.x;let dh=path.yz-h0;
 let width=h0+dot(dh,h.uv.xy);
 let drift=width*(wet/max(.5,-dot(n,wet))+n);
 let one=skinCorner(b.w);let two=skinCorner(e.z);let three=skinCorner(e.w);
 let v=one+(two-one)*h.uv.x+(three-one)*h.uv.y;
 let dv=(two-one)*dot(drift,X)+(three-one)*dot(drift,Y);
 let change=dh.x*X+dh.y*Y+(dv-n*dot(dv,n))*dot(n,v)/max(.05,dot(v,v));
 return normalize(n+change*min(1.,.096/max(.001,length(change))));
}
fn districtSurface(p:vec3f,d:vec3f,depth:i32,medium:i32,limit:i32,h:Hit)->Event{
 if(h.kind>=0){pathAir=streetAir(h.t,p.y,p.y+d.y*h.t,dot(d,sun));}
 pathDepth=depth;
 let more:bool=depth<limit;
 let indirect:bool=medium== -2||medium== -4;
 let below=medium<= -3;
 if(below&&h.kind<0){return finishPath(columnLight);}
 if(depth==0&&quick&&u[1033]>.5){
   glazing=0.;nextGloss=0.;
   motionGuide=vec4f(pathLength+h.t,surfaceName(nameOf(h)),h.velocity);
 }
 let prop=h.kind==18||h.kind==19;
 let tracked=h.kind==i32(u[1312])&&h.kind!=26&&(!prop||h.prop.y==u[1393]);
 let contact=p+d*h.t;
 var relative=contact+vec3f(u[55],0,u[56]);
 var angle=0.;
 var coat=vec2f(0);
 if(u[1402]>0.){
   if(prop){
     let m=select(1560u,1408u,h.prop.y<24.)+6u*u32(h.prop.y);
     angle=u[m+3u];coat=vec2f(u[m+4u],u[m+5u]);
   }else{
     switch h.kind{
       case 0:{coat=vec2f(u[1552],u[1553]);}
       case 2,21:{coat=select(vec2f(u[1554],u[1555]),h.coat,h.coat.x>0.);}
       case 4:{coat=vec2f(u[1556],u[1557]);}
       case 5:{coat=vec2f(u[1558],u[1559]);}
       case 20:{coat=vec2f(u[1560],u[1561]);}
       case 9:{coat=select(h.coat,vec2f(h.coat.x,0.),h.coat.x>0.&&h.prop.z>=120.&&h.prop.z<=128.);}
       default:{coat=h.coat;}
     }
   }
 }
 var right=vec3f(cos(angle),0,-sin(angle));var front=vec3f(-right.z,0,right.x);
 var up=vec3f(0,1,0);
 var rest=select(vec3f(dot(relative,right),relative.y,dot(relative,front)),h.uv,prop);
 if(coat.x<0.){
   let frame=load4(u32(-coat.x),true);
   coat=vec2f(0);
   if(frame.w!=0.){
     right=vec3f(h.sz.w,0,-h.prop.x);front=vec3f(h.prop.x,0,h.sz.w);
     rest=h.uv;
     if(frame.w<0.){
       right=outOfSolid(h,vec3f(1.,0.,0.));up=outOfSolid(h,vec3f(0.,1.,0.));front=outOfSolid(h,vec3f(0.,0.,1.));
     }else{
       rest=leanOut(rest,h.tilt)+frame.xyz;
     }
     coat=vec2f(abs(frame.w),select(2.,1.,h.kind==14||h.kind==15));
     if(h.prop.z>=200.){coat.y=aspect(u32(h.prop.z)-200u,62);}
     if(h.kind==9){
       coat.y=frame.z;
       if(u[54]<0.){up*=frame.y;rest.y*=frame.y;}
     }
   }
 }
 if(h.kind==9&&h.prop.z==129.){
   let shear=grassShear(tm,u[7]);
   right.y= -shear;front.y=.39*shear;
   rest.x-=shear*(rest.y-.002);rest.z+=.39*shear*(rest.y-.002);
 }
 let same=tracked&&(coat.x<=0.||coat.x==u[1290]);
 let topography=posedRelief(contact,h.n,d,h.t,depth>0,same,rest,right,up,front,coat.x,coat.y);
 // Where this path ends it looks at the sky: a ray that meets nothing, one that a thing
 // sends on, and what an open pane mirrors. They share the one call below.
 var eyes=array<vec3f,2>(p,p);var ways=array<vec3f,2>(d,d);
 var shares=array<vec3f,2>(vec3f(select(0.,1.,h.kind<0)),vec3f(0.));
 var sends=false;var air=vec3f(1.);var glow=vec3f(0.);var base=vec3f(0.);
 var launch=contact;var onward=d;var kept=vec3f(1.);var into=medium;var roofed=false;
 if((h.kind==7||h.kind==9||h.kind==25||h.kind==26)&&h.prop.z==96.&&!byHeat()){
   var normal=siteNormal(h.n,topography);
   // The windows of a car are bent, and rain stands on them in beads.
   var bead=vec3f(0.);
   if(h.kind==25){
     let bent=outOfSolid(h,hullLook(h.uv,h.sz.xyz,h.prop.w));
     if(dot(bent,d)<-.02){normal=bent;}
     bead=outOfSolid(h,beadSlope(h.uv,intoSolid(h,h.n),streetFootprint(h.t),u[48]));
     let wet=normalize(normal+bead);
     if(dot(wet,d)<-.02){normal=wet;}
   }
   let index=select(spectralGlass(1.52),cauchyIndex(1.333,56.),h.kind==26);
   let water=dielectric(1.,index,-dot(d,normal));
   var R=water.rs/(1.+water.rs)+water.rp/(1.+water.rp);
   let reflected:vec3f=reflect(d,normal);
   air=pathAir;glow=airColour;
   onward=normalize(d-.3*bead);
   if(h.kind==26){
     let wet=transmitRay(water,d,normal);
     let exit=filmExit(h,normal,wet);
     onward=refract(wet,exit,index);
     if(dot(onward,onward)<.1){R=1.;onward=d;}
   }
   // A hull of glass is a shell, met once on the way in: its tone is the share
   // of the light that it keeps.
   kept=select(vec3f(.976,.997,.986),vec3f(1.),h.kind==26)*select(1.,1.-h.prop.y,h.kind==25||h.kind==9);
   var paneSample:f32=primaryPaneSample;
   if(depth>0){paneSample=random();}
   // Moving views have few rays. The open sky in a pane is a formula, so that
   // no ray depends on chance there. Indoors a pane shows the room.
   let open=quick&&clearAbove(contact,reflected);
   let mirrored=!open&&paneSample<R;
   if(mirrored){onward=reflected;kept=vec3f(1.);}
   launch=contact+onward*.002;
   if(open){eyes[0]=contact;ways[0]=reflected;shares[0]=vec3f(R);kept*=1.-R;}
   // The last ray of a path ends here. Behind the window of a car is its dim
   // inside, and what a pane mirrors is the sky only above the roofs.
   if(!more&&h.kind==25){
     roofed=true;let facing=normalize(normal);
     base=kept*select(.4*fieldStreet(),aroundLook(d,facing,facing,.0025),mirrored);
   }
   sends=true;
 }
 if(prop){
   let j=propOffset(u32(h.prop.y));
   if(u[j]<2.&&!(byHeat()&&u[j]==0.)){
     let color=rgb(j+4u);let rough=u[j+2u];
     let leaving=dot(d,h.n)>0.;
     let normal=facetRelief(h.n,topography,d,u[j]==0.);
     let facet=materialFacet(select(normal,-normal,leaving),d,u[j]==1.,rough,atan2(h.prop.x,h.sz.w));
     let face=facet.xyz;
     onward=reflect(d,face);kept=conductor(color,-dot(d,face),facet.w);into= -1;
     if(u[j]==0.){
       let ior=spectralGlass(u[j+1u]);
       let outer=select(1.,cauchyIndex(1.333,56.),below);
       let wave=dielectric(select(outer,ior,leaving),select(ior,outer,leaving),-dot(d,face));
       let through=wave.ct>0.&&(quick||random()>=unpolarized(wave));
       if(through){onward=transmitRay(wave,d,face);}
       if(below){into=select(-5,-3,through==leaving);}
       kept=select(vec3f(1),exp(-h.t*bandValue(color)),leaving);
     }
     launch=contact+onward*.002;
     air=select(pathAir,vec3f(1.),below);glow=airColour;
     if(u[j+3u]>0.&&!leaving){
       base=select(color,exp(-color),u[j]==0.)*u[j+3u];
       if(indirect){base*=unsampledLamp(h.prop.y,p,depth);}
     }
     sends=true;
   }
 }
 if(sends&&!more&&!roofed&&!(prop&&below)){eyes[1]=launch;ways[1]=onward;shares[1]=kept;}
 for(var i=0;i<2;i++){
   if(most(shares[i])>0.){base+=shares[i]*sky(eyes[i],ways[i],indirect&&!sends);}
 }
 if(sends){
   var value:vec3f=mix(glow,base,air);
   if(prop&&u[54]<0.){value=dropFog(base,p,d,h.t);}
   if(!more){return finishPath(value);}
   return scatterPath(value,air*kept,launch,onward,into);
 }
 skyMet=base;
 let road:bool=h.kind==0||h.kind==3||h.kind==16;
 let light:vec3f=shade(p,d,h,depth>0,indirect,limit-depth,road,topography,below);
 if(depth==0&&quick&&u[1033]>.5){
   if(h.kind<0){firstLook=light;}
   if(glazing>.5||nextGloss>0.){motionGuide.y=surfaceName(nameOf(h));}
 }
 let first=gauging&&depth==0;
 if(first&&gauged<0.){return finishPath(vec3f(0.));}
 let weight:vec3f=select(pathAir,vec3f(1.),below||first);
 if(h.kind==4){return freeBoundary(p+h.t*d,d,h.n,scatterNormal,light,weight,below,more);}
 if(!more||h.kind<0){return finishPath(light);}
 if(wetGain>0.){
   return scatterPath(light,weight*wetGain,p+h.t*d+h.n*.002,wetRay,-1);
 }
 let point:vec3f=skinPlace(p,d,h);
 if(nextGloss>0.){return glossPath(light,weight,point,h.n,scatterNormal,d);}
 if(mirror>0.){
   return scatterPath(light,weight*mirror,point+h.n*.012,reflect(d,scatterNormal),-1);
 }
 if(most(nextDiffuse)>0.){
   let face:vec3f=select(-h.n,h.n,dot(d,h.n)<0.);
   let normal=select(-scatterNormal,scatterNormal,dot(face,scatterNormal)>0.);
   if(first){gaugedWay=normal;}
   if(flashFrom<0.){flashFrom=pathLength+h.t;}
   let bounce=diffusePath(light,weight*nextDiffuse,point+face*.003,normal,-2);
   if(dot(bounce.direction,face)>0.){return bounce;}
 }
 return finishPath(light);
}
// The point at the same slant coordinate on a sloping canopy.
// t is time since crossing that plane along the falling direction.
fn shelteredDrop(p:vec3f,velocity:f32)->bool{
 let at=u32(abs(u[2214]));
 if(at<2u){return false;}
 let wind=vec2f(1.,-.36)*u[61];
 for(var k=at+1u;k<u32(u[at]);k+=8u){
   let x=p-vec3f(u[k],u[k+1u],u[k+2u]);
   let n=vec2f(u[k+3u],u[k+4u]);
   let g=u[k+7u];
   // A negative reach marks a travelling umbrella. Solve
   // the drop path in the frame of the person holding it.
   let extent=u[k+5u];
   if(extent<0.){
     if(x.y> -extent){continue;}
     let d=vec3f(u[k+6u]-wind.x,velocity,g-wind.y);
     if(rainOnCanopy(x,d,n.x,n.y,-extent)){return true;}
     continue;
   }
   let t=-(x.y+g*dot(n,x.xz))/(velocity-g*dot(n,wind));
   let r=x.xz-t*wind;
   let v=-dot(n,r);
   if(t>=0.&&v>=0.&&v<=extent&&abs(dot(n,vec2f(r.y,-r.x)))<=u[k+6u]){return true;}
 }
 return false;
}
// Advected precipitation, matched to optics/street.h.
// Sixteen candidate cells per cubic metre. Integration over the
// sampled terminal speeds gives <v R^3> = 8.288 m/s mm^3 (Atlas
// diameter law). Each occupied cell represents the cross section
// of enough drops to carry the requested mm/h. See drop-light.mjs.
fn rainArea(v:f32,k:f32)->f32{
 let radius=log(10.3/(9.65-v))/1200.;
 let count=14.495*k*k*max(k,.69*k*k);
 return count*radius*radius;
}
// A photograph already integrates pupil and time over individual
// lens samples. Motion takes the mean here instead of retaining wet
// pixels in screen history. Limit the length to the local sheet.
fn rainStop(d:vec3f)->vec3f{
 if(!quick){return vec3f(0.);}
 let toward=max(1e-3,dot(rgb(1040u),d));
 let f=min(u[33],950.*u[35]);
 return vec3f(min(.018,.5*u[36]),.0005*f/u[34],toward/max(.001,u[35]));
}
// The distribution across the apparent disk is parabolic. Integrate
// it over the section of the moving drop that actually sweeps a pixel.
fn streak(offset:vec3f,relative:vec3f,span:f32,area:f32,spread:f32)->f32{
 let w2=1.5*area+spread;
 let r2=dot(offset,offset);
 if(span<.015*sqrt(w2)){return max(0.,1.-r2/w2)*(2.*area/w2);}
 let y=dot(offset,relative);
 let h2=w2-r2+y*y;
 if(h2<=0.||y*y>(h2+span*span)*2.){return 0.;}
 let h=sqrt(h2);
 let a=max(-h,y-span);let b=min(h,y+span);
 return (area/(w2*w2))*max(0.,b-a)/span*max(0.,h2-(a*a+a*b+b*b)/3.);
}
// Solid angle of a spherical drop (index 4/3). If the net
// deflection is theta, cos(theta/2)=a, sin(i)^2=16(1-a*a)/(25-24a).
// Differentiate the captured area over 2*pi*dcos(theta), times pi
// since the street lamp tables describe the return from white paper.
fn dropPhase(c:f32)->f32{
 let a=sqrt(.5+.5*clamp(c,.125,1.));
 let den=25.-24.*a;
 return .02+.92*4.*(4.-3.*a)*(4.-3./a)/(den*den);
}
// The projected areas of an unoriented plate along the light and
// camera directions l and d are |n.l| and |n.d|. Average their
// product over a sphere of normals, sharing diffuse flux equally
// between the two faces. As for rain, twice the integral over the
// cosine of the scattering angle is one.
fn fallPhase(c:f32)->f32{
 if(u[60]>=0.){return dropPhase(c);}
 let x=min(1.,abs(c));
 return .212206590789*(sqrt(max(0.,1.-x*x))+x*asin(x));
}
// In snow each packet carries the water in a 0.55 mm layer on its
// effective disk. With 16 cells/m³, occupancy min(1,.69 k), mean
// speed .83*1.02 and mean squared size 1+.8²/12, the mean flux
// is 5 k³ mm/h. Return the area divided by pi, as for rain.
fn flakeArea(unitSize:f32,k:f32)->f32{
 let r=(.6+.8*unitSize)*k;
 return .00008164729*r*r*max(1.,.69*k);
}
// An unresolved mist uses the angular mean in this convention.
// Its sky and sunlight have already been counted in plumes().
fn particlePhase(c:f32,fall:bool)->f32{
 if(!fall){return .25;}
 return fallPhase(c);
}
fn particleLight(pos:vec3f,d:vec3f,fall:bool)->vec3f{
 var shine=vec3f(0.);
 if(fall){shine=sunlight*fallPhase(dot(d,sun));}
 if(u[53]>0.){
   let span=lightsAt(pos);
   for(var i=0u;i<span.z;i++){
     let j=lampAt(span,i);
     let ray=rgb(j)-pos;let r2=dot(ray,ray);let a=sq(u[j+3u]);
     if(r2<625.&&r2>1e-6){
       let phase=particlePhase(dot(d,ray)*inverseSqrt(r2),fall);
       shine+=rgb(j+4u)*(phase*8.*a/(r2+a)*(1.-smoothstep(324.,625.,r2)));
     }
   }
 }
 if(u[1951]>0.){
   let base=u32(u[1951]);let shift=tm-u[38];
   for(var i=0u;i<u32(u[base])*2u;i++){
     let j=base+1u+(i>>1u)*12u;
     let side=2.*f32(i&1u)-1.;
     let ray=beamRay(j,side,pos,shift);
     let imp=ray*inverseSqrt(max(.000001,dot(ray,ray)));
     let f=beamFlux(j,side,pos,imp,false,0.,shift);
     if(f>0.){shine+=beamColour(u[j+11u])*(f*particlePhase(dot(d,imp),fall));}
   }
 }
 return shine;
}
// One address for the projected film, the physical shutter and
// the camera under glass. Each .375 by .375 m column contains one
// candidate per 4/9 m, or sixteen per cubic metre. The speed and
// vertical phase belong to the column. Occupancy and size belong
// to a level. A particle keeps its address as it falls.
struct FallColumn{
 gap:vec2f, base:f32, velocity:f32, id:u32,
}
struct AirParticle{
 // Offset from the eye, velocity, area divided by pi.
 centre:vec3f, speed:vec3f, area:f32,
}
fn fallOrigin(p:vec3f)->vec2f{
 let drift=u[62]+(tm-u[38])*u[61];
 return p.xz+vec2f(u[55],u[56])-vec2f(1.,-.36)*drift;
}
fn fallTurn()->vec2f{
 let spin=1.83*tm;
 return vec2f(cos(spin),sin(spin));
}
fn fallColumn(ij:vec2i,gap:vec2f,y:f32)->FallColumn{
 let id=u32(ij.x)*1640531513u+u32(ij.y)*70423u+u32(u[0]);
 let velocity=select(6.2,.83,u[60]<0.)*(.74+.56*unit(id));
 let base=y+velocity*tm+unit(id+1u)*(4./9.);
 return FallColumn(gap,base,velocity,id);
}
fn fallCell(col:FallColumn,level:i32,turn:vec2f)->AirParticle{
 let k=col.id+u32(level)*83839u+4u;
 let random=units(vec4u(k)+vec4u(0u,1u,2u,4u));
 let amount=abs(u[60]);
 if(random.x>.69*amount){return AirParticle();}
 let snow=u[60]<0.;
 let delta=select(.14,.12,snow)*(random.yz-.5);
 var jitter=vec2f(delta.x+delta.y,delta.x-delta.y);
 var v=vec2f(1.,-.36)*u[61];
 var area:f32;
 if(snow){
   // Differentiate the same displacement for the shutter.
   jitter=vec2f(dot(jitter,vec2f(turn.x,-turn.y)),dot(jitter,turn.yx));
   v+=1.83*vec2f(jitter.y,-jitter.x);
   area=flakeArea(unit(k+3u),amount);
 }else{area=rainArea(col.velocity,amount);}
 let a=col.gap+jitter;
 let z=vec3f(a.x,col.base-f32(level)*(4./9.)+.184*(random.w-.5),a.y);
 return AirParticle(-z,vec3f(v.x,-col.velocity,v.y),area);
}
fn fallMask(particle:AirParticle,d:vec3f,t:f32,exposure:vec3f)->f32{
 let o=t*d-particle.centre;
 let cell=streetFootprint(t);
 let blur=exposure.y*(1.-t*exposure.z);
 var spread=1.5*blur*blur+.5*cell*cell;
 // An in-focus flake has 95% peak coverage before the shutter.
 if(u[60]<0.){spread+=(2./.95-1.5)*particle.area;}
 let r=particle.speed-dot(d,particle.speed)*d;
 let len=max(.0001,length(r));
 let mask=streak(o,r/len,exposure.x*len,particle.area,spread);
 return mask*smoothstep(.23,.7,t)*(1.-smoothstep(6.,10.,t));
}
fn precipitation(p:vec3f,d:vec3f,reach:f32)->vec2f{
 let end=min(10.,reach);
 if(end<=.23){return vec2f(0.);}
 let snow=u[60]<0.;
 let wind=vec2f(1.,-.36)*u[61];
 let origin=fallOrigin(p);
 let exposure=rainStop(d);
 let major=abs(d.x)>abs(d.z);
 let A=select(origin.yx,origin,major);
 let D=select(d.zx,d.xz,major);
 let h=length(D);
 let slope=D.y/select(1.,D.x,h>0.);
 let flat=select(vec2f(0.,1.),d.xz/select(1.,h,h>0.),h>0.);
 let right=vec2f(flat.y,-flat.x);
 let turn=fallTurn();
 let k0=abs(u[60]);
 let areaBound=select(1.5*rainArea(8.06,k0),(2./.95)*flakeArea(1.,k0),snow);
 let defocus=exposure.y*max(1.,abs(1.-end*exposure.z));
 let disk=sqrt(areaBound+1.5*defocus*defocus+.5*sq(streetFootprint(end)));
 let wiggle=select(0.,.22,snow);
 let width=select(.14,.12,snow);
 let wide=width+disk+exposure.x*(abs(dot(wind,right))+wiggle);
 // Bound the projected disk along the longer horizontal axis, then
 // across the horizontal sightline. A long exposure can cover parts
 // of two neighbouring cells. Include both, even near the endpoints.
 let extent=width+disk+exposure.x*(length(wind)+wiggle+h*abs(d.y)*select(8.061,1.08,snow));
 let first=i32(ceil((A.x+min(.23*D.x,end*D.x)-extent)/.375-.5));
 let last=i32(floor((A.x+max(.23*D.x,end*D.x)+extent)/.375-.5));
 let across=wide*sqrt(1.+slope*slope);
 var cover=0.;var moment=0.;
 for(var i=first;i<=last;i++){
   let line=A.y+((f32(i)+.5)*.375-A.x)*slope;
   let left=i32(ceil((line-across)/.375-.5));
   let rightmost=i32(floor((line+across)/.375-.5));
   for(var j=left;j<=rightmost;j++){
     let ij=select(vec2i(j,i),vec2i(i,j),major);
     let gap=origin-(vec2f(ij)+.5)*.375;
     let col=fallColumn(ij,gap,p.y);
     let base=col.base;
     let velocity=col.velocity;
     // In the vertical plane containing the sightline, the projected
     // spacing is h*4/9. Look up all levels touched by the footprint,
     // including a whole column when the camera points straight up.
     let swept=disk+exposure.x*(h*velocity+abs(d.y)*(abs(dot(wind,flat))+wiggle));
     let bound=.092*h+width*abs(d.y)+swept;
     let y=base*h-d.y*dot(gap,flat);
     let pad=.092+disk+exposure.x*(velocity+.5*(abs(dot(wind,flat))+wiggle));
     var lo=base+min(d.y*.23,d.y*end)-pad;
     var hi=base+max(d.y*.23,d.y*end)+pad;
     if(h>.00001){
       lo=max(lo,(y-bound)/h);
       hi=min(hi,(y+bound)/h);
     }
     let stop=i32(floor(hi*2.25));
     for(var level=i32(ceil(lo*2.25));level<=stop;level++){
       let particle=fallCell(col,level,turn);
       if(particle.area<=0.){continue;}
       let t=dot(particle.centre,d);
       if(t<.23||t>=end){continue;}
       let mask=fallMask(particle,d,t,exposure);
       if(mask<=0.||shelteredDrop(p+particle.centre,velocity)){continue;}
       moment+=t*mask;cover+=mask;
     }
   }
 }
 return vec2f(min(.93,cover),moment/max(1e-10,cover));
}
fn rainBeam(p:vec3f,d:vec3f,reach:f32)->vec4f{
 let rain=precipitation(p,d,reach);
 var tint=mist+vec3f(.19+.29*day);
 if(rain.x>0.){tint+=particleLight(p+rain.y*d,d,true);}
 return vec4f(tint,rain.x);
}
// Steam, smoke, breath, fire and fountains, matched to optics/street.h. Alpha is what is left
// of the light behind them.
fn plumes(p:vec3f,d:vec3f,reach:f32)->vec4f{
 var balance=vec2f(0.);
 var sum=vec3f(0.);var open=1.;let wx=u[2210];let wz=u[2211];
 let white=mist+vec3f(.19+.29*day)+sunlight*(.16*max(0.,sun.y));
 for(var i=0u;i<u32(u[2215]);i++){
   let q=2216u+8u*i;
   let rise=u[q+3u];let size=u[q+4u];let thick=u[q+5u];let kind=i32(u[q+6u]);let key=u[q+7u];
   let o=p-rgb(q);
   let far=1.2*rise+2.6*size;let s=dot(vec3f(0.,.5*rise,0.)-o,d);
   let m=o+d*s-vec3f(0.,.5*rise,0.);
   if(dot(m,m)>far*far||s< -far){continue;}
   if(kind==2||kind==4){
     if(kind==2){
       let light=flameLight(o,d,reach,rise,size,wx,wz,key,tm,thick);
       sum+=open*vec3f(light.red,light.green,light.blue);open*=light.left;
     }else{
       let f=1.-exp(-jetDepth(o,d,reach,rise,size,wx,u[q+6u],key,tm,thick));
       let gain=1.25*open*f;
       balance+=gain*vec2f(1.,clamp(s,0.,reach));
       sum+=white*gain;open*=1.-f;
     }
     continue;
   }
   var thickness=0.;
   if(kind==3){
     thickness=breathDepth(o,d,reach,rise,size,key);
   }else{
     let span=rise/select(1.05,1.5,kind==1);
     for(var j=0;j<6;j++){
       let beat=tm/span+f32(j)/6.+.01*key;let now=floor(beat);
       thickness+=puffDepth(o.x,o.y,o.z,d,reach,beat-now,now+f32(j)*31.,rise,size,wx,wz,key);
     }
   }
   let f=1.-exp(-thick*thickness);
   let gain=open*f*select(1.05,.2,kind==1);
   balance+=gain*vec2f(1.,clamp(s,0.,reach));
   sum+=white*gain;open*=1.-f;
 }
 // Integrate an affine local light field from its zeroth and first
 // moments. Each cloud contributes at its projected centre, weighted
 // by the fraction visible through the nearer clouds. This costs one
 // light list even when the spray overlaps steam or exhaust.
 if(balance.x>0.&&(u[53]>0.||u[1951]>0.)){
   let at=p+d*(balance.y/balance.x);
   sum+=balance.x*particleLight(at,d,false);
 }
 return vec4f(sum,open);
}
fn streetStepHit(p:vec3f,d:vec3f,depth:i32,medium:i32,limit:i32,h:Hit)->Event{
 var e=districtSurface(p,d,depth,medium,limit,h);
 if(medium<= -3){return submergedSegment(h.t,e,medium,h.kind);}
 // A moving view keeps falling drops out of its memory. optics/motion.py
 // draws them in front of it at the full output resolution.
 if(depth==0&&u[2215]>0.&&!(quick&&u[1033]>.5)){
   let seen=plumes(p,d,h.t);e.light=e.light*seen.a+seen.rgb;e.weight*=seen.a;
 }
 if(depth==0&&u[60]!=0.&&!(quick&&u[1033]>.5)){
   let rain=rainBeam(p,d,h.t);
   e.light=mix(e.light,rain.rgb,rain.w);
   e.weight*=1.-rain.w;
 }
 return e;
}
// Spherical atmosphere and intersection queries. World coordinates here
// are east, north and up in kilometres relative to the tangent point.
// streetStepHit always receives east, up and north in metres.
const earthR=6371.;
const baseKm=3.3;
const topKm=7.5;
const layerLo=baseKm*(2.*earthR+baseKm);
const layerHi=topKm*(2.*earthR+topKm);
const sitePath=1024;
fn orb(index:u32)->f32{return u[1804u+index];}
fn polarStar()->vec3f{return normalize(rgb(1804u));}
fn planetBasis(n:vec3f)->vec3f{return n.x*rgb(1807u)+n.y*rgb(1810u)+n.z*rgb(1813u);}
fn planetNormal(p:vec3f)->vec3f{return normalize(p+vec3f(0.,0.,earthR));}
fn focalPixels()->f32{return orb(14u)*u[1021]/(u[1802]*footprintStretch);}
fn coastByte(i:u32)->f32{return f32((glyph[coastAt+(i>>2u)]>>((i&3u)*8u))&255u);}
fn coastBit(start:u32,i:u32)->f32{return f32((glyph[coastAt+start+(i>>5u)]>>(i&31u))&1u);}
// The coast is a map of single bits. A cubic curve between them makes bays of its
// steps, and the line in the middle is as sharp as a pixel. pixel: its width in cells.
fn cubic(t:f32)->vec4f{
 return vec4f(t*(-.5+t*(1.-.5*t)),1.+t*t*(-2.5+1.5*t),t*(.5+t*(2.-1.5*t)),.5*t*t*(t-1.));
}
fn planetMask(start:u32,w:u32,h:u32,uv:vec2f,pixel:f32)->f32{
 let p=uv*vec2f(f32(w),f32(h))-.5;let f=floor(p);
 let a=cubic(p.x-f.x);let b=cubic(p.y-f.y);
 let x=(vec4u(vec4i(i32(f.x+f32(w)))+vec4i(-1,0,1,2)))&vec4u(w-1u);
 var land=0.;
 for(var r=0;r<4;r++){
   let row=w*u32(clamp(i32(f.y)-1+r,0,i32(h)-1));
   land+=b[r]*dot(a,vec4f(coastBit(start,row+x.x),coastBit(start,row+x.y),coastBit(start,row+x.z),coastBit(start,row+x.w)));
 }
 let soft=clamp(.5*pixel,.01,.5);
 return smoothstep(.5-soft,.5+soft,land);
}
// The ground around one point, packed by surroundings.js. The address follows
// the largest survey chart in the same storage. The first word is the number of
// squares and 256 times the cells along a side. Then follow sine and cosine of
// latitude and longitude, the width of the finest cell, that of what the satellite
// told apart, and how far from the middle the pictures show the light and shade of
// the relief themselves, all in metres. Beyond that the slopes of the globe do it.
const groundAddress=coastAt+1851392u;
// Land and sea each have the mean colour of their own cells, so that a bank is
// a line and no mixture of both. bank: 0 on land and 1 on the water, water: how much
// of the pixel is. cell: the width of what the picture tells apart, in metres.
struct Ground{land:vec3f,sea:vec3f,water:f32,bank:f32,lamp:f32,share:f32,shaded:f32,cell:f32}
fn noGround()->Ground{return Ground(vec3f(0.),vec3f(0.),0.,0.,0.,0.,0.,1.);}
fn hasGround()->bool{return arrayLength(&glyph)>groundAddress+8u&&glyph[groundAddress]>0u;}
fn groundHead(i:u32)->f32{return bitcast<f32>(glyph[groundAddress+i]);}
struct Square{land:vec3f,deep:f32,sea:vec3f,water:f32,lamp:f32}
// lines: each cell shows land or water, whichever covers more of it.
fn groundSquare(side:u32,level:u32,at:vec2f,cell:f32,lines:bool)->Square{
 let h=f32(side)*.5-.5;
 let xy=clamp(vec2f(h+at.x/cell,h-at.y/cell),vec2f(0.),vec2f(f32(side)-1.001));
 let ij=vec2u(xy);let f=xy-vec2f(ij);
 let first=groundAddress+8u+(level*side+ij.y)*side+ij.x;
 let words=vec4u(glyph[first],glyph[first+1u],glyph[first+side],glyph[first+side+1u]);
 let part=vec4f((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y);
 let light=vec4f((words>>vec4u(24u))&vec4u(15u))/15.;
 let r=vec4f(words&vec4u(255u))/255.;let g=vec4f((words>>vec4u(8u))&vec4u(255u))/255.;let b=vec4f((words>>vec4u(16u))&vec4u(255u))/255.;
 let wet=part*vec4f(words>>vec4u(28u))/15.;let deep=select(wet,part*vec4f(words>>vec4u(31u)),lines);let dry=part-deep;
 return Square(vec3f(dot(r,dry),dot(g,dry),dot(b,dry)),dot(deep,vec4f(1.)),vec3f(dot(r,deep),dot(g,deep),dot(b,deep)),dot(wet,vec4f(1.)),
   dot(light*light,part));
}
// What a satellite saw this many metres east and north of its centre. share
// fades to zero towards the edge of the widest square. A pixel that covers many
// metres gets wide cells.
fn groundLook(at:vec2f,footprint:f32)->Ground{
 if(!hasGround()){return noGround();}
 let first=glyph[groundAddress];let squares=first&255u;let side=first>>8u;
 let cell=groundHead(5u);let whole=groundHead(6u);let shady=groundHead(7u);let lines=whole>cell;
 let far=max(abs(at.x),abs(at.y));let r=far/(cell*f32(side)*.5);let widest=f32(1u<<(squares-1u));
 if(!(r<.98*widest)){return noGround();}
 var inner=1.;var level=0u;
 while(r>.97*inner&&level<squares-1u){inner*=2.;level++;}
 var lod=f32(level)+smoothstep(.78,.97,r/inner);
 lod=min(f32(squares-1u),max(lod,log2(max(1.,footprint/cell))));
 level=u32(lod);
 var a=groundSquare(side,level,at,cell*f32(1u<<level),lines);
 let t=lod-f32(level);
 if(t>.002){
   let b=groundSquare(side,level+1u,at,cell*f32(2u<<level),lines);
   a.land=mix(a.land,b.land,t);a.sea=mix(a.sea,b.sea,t);
   a.deep=mix(a.deep,b.deep,t);a.water=mix(a.water,b.water,t);
   a.lamp=mix(a.lamp,b.lamp,t);
 }
 let width=cell*exp2(lod);
 // The bank lies where half is water. It is as sharp as the pixel.
 let soft=clamp(.5*footprint/width,.01,.5);let bank=smoothstep(.5-soft,.5+soft,a.water);
 let land=a.land/max(.0001,1.-a.deep);let sea=a.sea/max(.0001,a.deep);
 return Ground(land*land,sea*sea,select(a.water,bank,lines),bank,4.*a.lamp,
   1.-smoothstep(.80*widest,.98*widest,r),select(0.,1.-smoothstep(.78*shady,.97*shady,far),shady>0.),max(whole,width));
}
// The same from the coordinates of a street, for a line of sight that falls by
// fall and a pixel that is so many metres wide.
fn groundUnder(pos:vec3f,footprint:f32,fall:f32)->Ground{
 if(u[1863]<=0.){return noGround();}
 return groundLook(pos.xz+vec2f(u[1162],u[1163]),footprint/sqrt(max(.03,abs(fall))));
}
// What satellites saw at a point of the country, and how far to trust it. The
// squares around a place show every meadow. Everywhere else there is the map of
// the globe, whose cells are 10 to 20 km wide. They know nothing of the bare rock
// and the snow above the trees: high says how far up it is. On an ice sheet the
// whole cell is white, and so is every height in it. What is smaller than their
// cells varies as on the globe itself (landGrain()). texel: the width of a pixel on
// the slope, pixel: across the line of sight, in metres.
fn countryLook(pos:vec3f,texel:f32,pixel:f32,high:f32,here:Ground)->vec4f{
 var seen=select(here.land,here.sea,here.water>.95);var share=here.share;
 // A coarse slope rises out of its lake before the shore does. It is that shore, and
 // wider cells know its colour.
 if(here.water>.5&&share>0.){
   let around=groundUnder(pos,max(texel,7.*here.cell),1.).land;
   if(around.x+around.y+around.z>.0003){seen=around;}
 }
 if(share<1.&&u[1853]>0.&&u[1800]==12.&&hasSurvey()){
   let wide=surveyColour(surveyUnder(planetBasis(planetNormal(orbitPoint(pos)))),vec3f(.1),vec3f(0.)).land;
   let rest=(1.-here.share)*(1.-high*(1.-seenSnow(wide)));share+=rest;
   seen=(seen*here.share+wide*rest)/max(.0001,share);
 }
 if(share<=0.){return vec4f(0.);}
 let grain=countryGrain(pos,pixel,here.share,here.cell)*grainOf(seen);
 return vec4f(seen*exp(grain*vec3f(1.,1.,1.2)),share);
}
// Sand is more even than soil, and snow far more than both.
fn grainOf(c:vec3f)->f32{let sum=c.x+c.y+c.z;return 1.-.6*smoothstep(.35,1.1,sum)-.3*smoothstep(1.2,1.9,sum);}
fn countryGrain(pos:vec3f,pixel:f32,seen:f32,cell:f32)->f32{
 if(!(u[1853]>0.&&u[1800]==12.)){return 0.;}
 let p=orbitPoint(pos);
 return landGrain(rgb(1828u)+planetBasis(p),planetBasis(planetNormal(p)),.001*pixel,seen,cell,select(0.,1.,hasSurvey()));
}
// How much of what they saw is snow. A bright desert is red, and granite, limestone, plaster and
// concrete are still a little yellow (optics/measured/reflectance.csv). Old snow has dust on it:
// the brighter it is, the less blue it needs.
fn seenSnow(seen:vec3f)->f32{
 let light=dot(seen,vec3f(.2126,.7152,.0722));
 return smoothstep(.25,.5,light)*smoothstep(.9,1.,seen.z/max(.003,seen.x)+.12*smoothstep(.5,.75,light));
}
// A material with another colour on average. own: how much of its structure it keeps.
fn likeSeen(made:vec3f,mean:vec3f,seen:vec3f,own:f32)->vec3f{return mix(seen,made*min(vec3f(5.),seen/mean),own);}
// The same where grass, soil and gravel lie side by side. Above a grey town it is the bare patches
// that make the average grey. Channel by channel they would become violet, so only the brightness
// follows all the way, and the hue half of it. Snow of today is white, whatever lay there when
// the picture was taken.
fn patchLikeSeen(made:vec3f,mean:vec3f,seen:vec3f,own:f32)->vec3f{
 let y=vec3f(.2126,.7152,.0722);let m=dot(made,y);let a=dot(mean,y);let b=dot(seen,y);
 return mix(mix(seen,mix(made*min(5.,b/a),seen*min(5.,m/a),.5),own),made,smoothstep(.45,.65,min(made.x,min(made.y,made.z))));
}
// The same for a point of the globe, or of a scene that knows its place.
fn groundAt(g:vec3f,p:vec3f,footprint:f32)->Ground{
 if(u[1863]>0.){return groundLook(sitePoint(p).xz+vec2f(u[1162],u[1163]),1000.*footprint);}
 if(!hasGround()){return noGround();}
 let phi=vec2f(groundHead(1u),groundHead(2u));let lambda=vec2f(groundHead(3u),groundHead(4u));
 let flat=lambda.y*g.x+lambda.x*g.z;
 if(phi.x*g.y+phi.y*flat<.5){return noGround();}
 return groundLook(1000.*earthR*vec2f(lambda.y*g.z-lambda.x*g.x,phi.y*g.y-phi.x*flat),1000.*footprint);
}
// Measured surface, cloud, light and slope, packed by earth-survey.js, come last.
const surveyAt=coastAt+6045704u;
fn hasSurvey()->bool{return orb(23u)>0.&&arrayLength(&glyph)>surveyAt+1u;}
struct SurveyCell{i:vec4u,f:vec2f}
fn surveyCell(uv:vec2f)->SurveyCell{
 let w=i32(glyph[surveyAt]);let h=w/2;
 let x=fract(uv.x)*f32(w)-.5;
 let y=clamp(uv.y*f32(h)-.5,0.,f32(h)-1.001);
 let a=i32(floor(x));let j=i32(y);
 let l=(a+w)%w;let q=(a+1)%w;
 return SurveyCell(vec4u(vec4i(l+j*w,q+j*w,l+(j+1)*w,q+(j+1)*w))+surveyAt+1u,vec2f(x-f32(a),y-f32(j)));
}
fn surveyWord(c:SurveyCell,plane:u32)->vec4u{
 let start=plane*glyph[surveyAt]*glyph[surveyAt]/2u;
 return vec4u(glyph[c.i.x+start],glyph[c.i.y+start],glyph[c.i.z+start],glyph[c.i.w+start]);
}
fn surveyMix(q:vec4u,f:vec2f,shift:u32)->f32{
 let b=vec4f((q>>vec4u(shift))&vec4u(255u));
 return mix(mix(b.x,b.y,f.x),mix(b.z,b.w,f.x),f.y)/255.;
}
fn surveySlope(q:vec4u,f:vec2f,shift:u32)->f32{
 let k=(surveyMix(q,f,shift)*255.-128.)/127.;
 return .25*k*abs(k);
}
fn planetInset(p:vec2f)->f32{return smoothstep(0.,.08,min(min(p.x,1.-p.x),min(p.y,1.-p.y)));}
fn planetLand(x:f32,y:f32,pixel:f32)->f32{
 var land=planetMask(0u,4096u,2048u,vec2f((180.+x)/360.,(90.-y)/180.),pixel/9.77);
 let nw=vec2f((x+132.)/16.,(54.-y)/12.);
 if(planetInset(nw)>0.){
   land=mix(land,planetMask(262144u,2048u,1536u,nw,pixel/.869),planetInset(nw));
   let sound=vec2f(x+123.,48.-y);
   if(planetInset(sound)>0.){land=mix(land,planetMask(360448u,1024u,1536u,sound,pixel/.0724),planetInset(sound));}
 }
 return land;
}
// The three periodic noise octaves are packed RGBA bytes in the same
// integer atlas as WASM. Always filter in the ray's local coordinates.
// Each aligned word holds all four fields. Sample a pair of warp
// coordinates together, with one address calculation per corner.
fn planetTexels(p:vec2f)->vec4f{
 let f=fract(p-.5);
 let b=(vec2u(vec2i(floor(p-.5))).xyxy+vec4u(0,0,1,1))&vec4u(511);
 let i=coastAt+540672u+b.xzxz+512u*b.yyww;
 return mix(mix(unpack4x8unorm(glyph[i.x]),unpack4x8unorm(glyph[i.y]),f.x),
            mix(unpack4x8unorm(glyph[i.z]),unpack4x8unorm(glyph[i.w]),f.x),f.y);
}
fn planetField(p:vec2f,k:u32)->f32{return planetTexels(p)[k];}
fn planetFbm(p:vec2f)->f32{
 let q=vec2f(.8*p.x-.6*p.y,.6*p.x+.8*p.y);
 return .74*planetField(p*32.,2u)+.26*planetField(q*59.904,2u);
}
fn planetCloud(p:vec2f)->f32{
 let phase=orb(16u);let weather=orb(17u);
 let s=p*.27+phase;
 let a=p+.82*(planetTexels(s).xy-.5);
 let f=planetFbm(a*.68+phase);
 let b=p*1.6+vec2f(-2.,2.6)*f+.48*planetTexels(a*5.).xy;
 let front=.48*f+.30*planetFbm(b*4.)+.22*planetField(b*.47,0u);
 return smoothstep(.47-.09*weather,.69-.05*weather,front+.105*(planetField(76.*b,0u)-.5));
}
fn cloudVolume(p:vec3f)->f32{
 let base=floor(p.z);
 let uv=p.xy+vec2f(59.,127.)*(base-512.*floor(base/512.));
 return mix(planetField(uv,0u),planetField(uv+vec2f(59.,127.),0u),smoothstep(0.,1.,p.z-base));
}
// Scaled optical depth of the measured deck, as a density of the layer.
// Below the resolution of the satellite the procedural octaves erode and
// thicken the same cloud. See surveyCover in planet-path.h.
fn surveyCover(q:vec3f,radius:f32,footprint:f32)->f32{
 var uv=vec2f(.5+atan2(q.z,q.x)/tau+orb(23u),.5-asin(clamp(q.y,-1.,1.))*2./tau);
 let p=q*radius;
 let w=cloudGrains(p,footprint,true);
 if(footprint<34.){uv+=vec2f(.00016*(w.y-.5),.00032*(w.x-.5));}
 let c=surveyCell(uv);
 let code=surveyMix(surveyWord(c,0u),c.f,24u);
 let weather=orb(17u);let more=max(0.,weather-.3);
 var depth=4.*code*code*min(3.4,weather*4.244);
 if(more>0.){
   depth+=5.*more*smoothstep(.62-.5*more,.95-.4*more,.6*cloudVolume(7.*q+vec3f(31.,0.,0.))+.4*cloudVolume(23.*q));
 }
 let shape=.9*(w.x-.5)+1.3*(w.y-.5)+1.1*(w.z-.5)+.7*(w.w-.5);
 return .315*max(0.,depth*(1.+shape)+.35*shape*smoothstep(.02,.5,depth));
}
// The grain of a cloud at four sizes, each bent by the one before. The widest only
// belongs to measured weather. What is finer than a pixel is its mean.
fn cloudGrains(p:vec3f,footprint:f32,measured:bool)->vec4f{
 var w=vec4f(.5);
 let first=select(vec4f(12.,6.,.7,.15),vec4f(12.,4.,.7,.15),measured);
 let gone=select(vec4f(34.,26.,3.,.63),vec4f(34.,14.,3.,.63),measured);
 for(var i=select(1,0,measured);i<4;i++){
   if(footprint>=gone[i]){break;}
   var at=.031*p;
   if(i==1){at=.117*p+vec3f(2.,-1.,0.)*select(0.,w.x,measured);}
   if(i==2){at=.96*p.yzx+vec3f(3.,-1.,0.)*w.y;}
   if(i==3){at=4.7*p.zxy+vec3f(w.z,-w.z,0.);}
   w[i]=mix(cloudVolume(at),.5,smoothstep(first[i],gone[i],footprint));
 }
 return w;
}
fn planetCover(n:vec3f,radius:f32,footprint:f32)->f32{
 let q=planetBasis(n);
 if(hasSurvey()){return surveyCover(q,radius,footprint);}
 let m=q*q*q*q*abs(q);
 var deck=0.;
 // A driver copies a function into every place that calls it, and these are called from
 // many. So a map of three sides is one call in a loop, here and further down.
 for(var side=0;side<3;side++){
   if(m[side]<=.002){continue;}
   var at=q.xy*26.16;
   if(side==0){at=q.zy*24.24;}
   if(side==1){at=q.xz*24.;}
   deck+=m[side]*planetCloud(at);
 }
 let w=cloudGrains(q*radius+vec3f(4.,3.,0.)*orb(16u),footprint,false);
 let density=.45*(deck/(m.x+m.y+m.z))+.25*w.y+.18*w.z+.12*w.w;
 return smoothstep(.57-.185*orb(17u),.82-.16*orb(17u),density);
}
fn surveyCoverage(q:vec2f)->f32{
 let edge=(planetField(.007*q,0u)-.5)*62.;
 return 1.-smoothstep(284.,447.,length(q)+edge);
}
struct PlanetMaterial{albedo:vec3f,ocean:f32,urban:f32,relief:vec3f}
fn surveyUnder(g:vec3f)->SurveyCell{return surveyCell(vec2f(.5+atan2(g.z,g.x)/tau,.5-asin(clamp(g.y,-1.,1.))*2./tau));}
// The normal n on the slope of the measured terrain. g is n in the axes of the Earth.
fn surveyTilt(c:SurveyCell,n:vec3f,g:vec3f)->vec3f{
 // Minus the gradient, with east (-z, 0, x) and north towards the pole.
 let b=surveyWord(c,1u);let flat=sqrt(max(1.e-9,g.x*g.x+g.z*g.z));
 let east=surveySlope(b,c.f,8u)/flat;let north=surveySlope(b,c.f,16u);
 let lean=g.y*north/flat;
 let tilt=vec3f(g.z*east+g.x*lean,-flat*north,g.z*lean-g.x*east);
 return normalize(n+vec3f(dot(tilt,rgb(1807u)),dot(tilt,rgb(1810u)),dot(tilt,rgb(1813u))));
}
// Each cell has the colour of land or that of water, whichever covers more of
// it. Both go on to the coast, which is sharper than a cell. lake: how much of
// this point is water. land and sea come in as what stands in for neither.
struct SurveyColour{land:vec3f,sea:vec3f,lake:f32,lamp:f32}
fn surveyColour(c:SurveyCell,land:vec3f,sea:vec3f)->SurveyColour{
 let a=surveyWord(c,0u);let b=surveyWord(c,1u);let lakes=vec4f((b>>vec4u(24u))&vec4u(127u))/127.;
 let part=vec4f((1.-c.f.x)*(1.-c.f.y),c.f.x*(1.-c.f.y),(1.-c.f.x)*c.f.y,c.f.x*c.f.y);
 let deep=part*vec4f(b>>vec4u(31u));let dry=part-deep;let most=dot(deep,vec4f(1.));
 let r=vec4f(a&vec4u(255u))/255.;let g=vec4f((a>>vec4u(8u))&vec4u(255u))/255.;let q=vec4f((a>>vec4u(16u))&vec4u(255u))/255.;
 let soil=vec3f(dot(r,dry),dot(g,dry),dot(q,dry))/max(.0001,1.-most);
 let water=vec3f(dot(r,deep),dot(g,deep),dot(q,deep))/max(.0001,most);
 return SurveyColour(mix(land,soil*soil,smoothstep(0.,.05,1.-most)),mix(sea,water*water,smoothstep(0.,.05,most)),
   smoothstep(.45,.55,dot(part,lakes)),surveyMix(b,c.f,0u));
}
// The country as it comes, land and water, for the light that it sends up. All water
// mirrors a twentieth of the sky and the sun as well.
fn surveyWide(c:SurveyCell)->vec3f{
 let a=surveyWord(c,0u);let water=vec4f(surveyWord(c,1u)>>vec4u(31u));
 let part=vec4f((1.-c.f.x)*(1.-c.f.y),c.f.x*(1.-c.f.y),(1.-c.f.x)*c.f.y,c.f.x*c.f.y);
 let r=vec4f(a&vec4u(255u))/255.;let g=vec4f((a>>vec4u(8u))&vec4u(255u))/255.;let q=vec4f((a>>vec4u(16u))&vec4u(255u))/255.;
 return vec3f(dot(r*r,part),dot(g*g,part),dot(q*q,part))+.05*dot(water,part);
}
// Land is as varied at ten metres as at a kilometre: from one width to the next,
// twice as large, the logarithm of its brightness has a standard deviation of .11
// (nine places in Sentinel-2, 10 to 320 m). The fourth channel of the noise has three
// such octaves in cells of 4, 8 and 16 texels. The mean stays what satellites saw.
fn landOctaves(q:vec3f,w:vec3f,near:f32)->f32{
 if(near<=0.){return 0.;}
 var s=0.;
 if(w.x>0.){s+=w.x*(planetField(q.yz,3u)-.5);}
 if(w.y>0.){s+=w.y*(planetField(q.zx,3u)-.5);}
 if(w.z>0.){s+=w.z*(planetField(q.xy,3u)-.5);}
 return (1.6*s-.025*near)*near;
}
// A map fades while a pixel grows from .7 to 6 of its smallest cells, so that land
// is as varied for a wide pixel as for a narrow one. q: the place within 16 km, g: the
// direction from the middle of the Earth. seen: the share of a picture whose cells are
// so many metres wide. It has all that is wider. far: 1 where nothing else gives the
// land its hills and woods.
//
// How much of a map is left: a pixel of 2^l km takes what is narrower, a picture with
// cells of 2^c km has what is wider. The squares of both and of the rest add up to one.
fn lacking(seen:f32,l:f32,c:f32,finest:f32,end:f32)->f32{
 let p=1.-smoothstep(finest-.5,finest+end,l);let q=smoothstep(finest,finest+3.,c);
 return (1.-seen)*p+seen*sqrt(max(0.,p*p+q*q-1.));
}
fn landGrain(q:vec3f,g:vec3f,footprint:f32,seen:f32,cell:f32,far:f32)->f32{
 // Three maps, one along each axis of the Earth, share the slopes between them.
 let e=max(abs(g)-.45,vec3f(0.));let w=normalize(e*e);
 let l=log2(footprint);let c=log2(.001*cell);
 var sum=0.;
 for(var i=0;i<5;i++){
   let near=lacking(seen,l,c,1.-3.*f32(i),select(2.6,1.3,i==0));
   if(i<2){sum+=landOctaves(g*(earthR*select(16.,2.,i==0)),w,far*near);}
   else{sum+=landOctaves(q*f32(1u<<u32(3*i+1)),w,near);}
 }
 return sum;
}
// Ice on it is white and does not mirror.
fn openWater(sea:vec3f)->f32{return 1.-smoothstep(.35,1.1,sea.x+sea.y+sea.z);}
fn planetWide(p:vec3f,n:vec3f,g:vec3f,footprint:f32)->PlanetMaterial{
 let x=atan2(g.z,g.x)*(360./tau);
 let y=asin(clamp(g.y,-1.,1.))*(360./tau);
 let land=planetLand(x,y,footprint/sqrt(max(.03,planetFall)));
 let uv=vec2f(x*77.,y*111.)+orb(18u);
 let lat=abs(y);
 if(hasSurvey()){
   // The satellites supply the colour. The vector coast stays sharper than a
   // cell of 10 km. An island that no cell knows is green, or white by the poles.
   let seen=surveyColour(surveyUnder(g),mix(vec3f(.050,.057,.028),vec3f(.80,.83,.84),smoothstep(61.,77.,lat)),vec3f(.0003,.0050,.0180));
   let lake=seen.lake*land;let lamp=seen.lamp*seen.lamp*(.25+.75*land);
   return PlanetMaterial(mix(seen.sea,mix(seen.land,seen.sea,lake),land),max(1.-land,lake)*openWater(seen.sea),
     lamp*mix(1.,.10+3.*sq(planetField(uv*.075,0u)),1.-smoothstep(4.,14.,footprint)),n);
 }
 let ab=uv+11.*(planetTexels(uv*.005).xy-.5);
 let detail=planetFbm(ab*.52);
 let ridges=1.-abs(2.*planetFbm(.038*ab)-1.);
 let peak=planetFbm(.006*ab+33.)*.5+.5*ridges;
 let dx=(x+122.34)*75.;let dy=(y-47.6)*111.;
 let nw=1.-smoothstep(400.,1250.,sqrt(dx*dx+dy*dy));
 let cascades=exp(-sq((dx-72.+(peak-.6)*130.)/49.));
 let olympic=exp(-(sq(dx+95.)+sq(dy-14.))/1750.);
 let rockies=exp(-sq((x+103.+y*.22+(peak-.6)*11.)/5.));
 let relief=mix(peak,peak*.64+.27*rockies+.32*max(cascades,olympic),nw);
 var snow=max(smoothstep(.80,.92,relief+(lat-44.)*.006),smoothstep(61.,77.,lat+5.*(peak-.5)));
 var dry=.83*(1.-smoothstep(3.,15.,abs(lat-28.)))+.36*planetFbm(ab*.001);
 dry+=nw*.55*smoothstep(-8.,218.,dx+310.*(peak-.64)+53.*sin(.01*dy));
 // Woods, deserts and snow as MODIS measures them, and seas with little and
 // with much plankton (optics/sea.py).
 var rock=mix(vec3f(.045,.054,.026),vec3f(.39,.27,.15),smoothstep(.29,.94,dry));
 rock=mix(rock,vec3f(.80,.83,.84),snow);
 rock*=.32+detail*.89+ridges*.33+.30*planetField(uv*.17,0u);
 let water=mix(vec3f(0.,.0040,.0270),vec3f(.0010,.0085,.0098),planetFbm(.004*ab));
 let color=mix(water,rock,land);
 let i=u32(min(1023.,saturate((x+180.)/360.)*1024.));
 let j=u32(min(511.,saturate((90.-y)/180.)*512.));
 let urban=land*(coastByte(1638400u+i+j*1024u)/255.)*(.04+1.4*sq(planetField(uv*.075,0u)));
 return PlanetMaterial(color,1.-land,urban,n);
}
// --- Towns at night ---
// A satellite tells no street from the next: it knows the light of cells of half a
// kilometre and more. Seen from closer up that light comes from lines. In North America
// they are section roads a mile apart with streets between them, elsewhere a net that
// is bent and turns from quarter to quarter. Out in the country single villages send
// it. Busy roads are brighter than others, and that changes along their way. The mean
// of all of it is 1.
// The square of the noise with a mean of 1.
fn unevenLight(p:vec2f,k:u32)->f32{return 3.48*sq(planetField(p,k));}
// Roads so many metres apart, x metres across them and y along. width is the standard
// deviation of what a pixel sees of one.
fn roadLight(p:vec2f,apart:f32,width:f32,seed:f32)->f32{
 let s=width/apart;let i=floor(p.x/apart+.5);let a=p.x/apart-i;
 if(s>.3){return 1.+2.*exp(-19.7392*s*s)*cos(6.283185*a);}
 let off=vec2f(a,1.-abs(a))/s;var both=exp(-.5*off*off);let uneven=1.-smoothstep(.12,.3,s);
 if(uneven>0.){
   both*=mix(vec2f(1.),vec2f(unevenLight(vec2f(7.31*i+seed,p.y/1900.),1u),unevenLight(vec2f(7.31*(i+select(-1.,1.,a>0.))+seed,p.y/1900.),1u)),uneven);
 }
 return (both.x+both.y)*.398942/s;
}
// A random number from 0 to 1 for a cell of a grid.
fn cellChance(ij:vec2f,seed:f32)->f32{return fract(41.*planetField(ij*vec2f(21.5,33.5)+vec2f(seed,.5),0u));}
fn townStreets(g:vec3f,footprint:f32,lamp:f32)->f32{
 if(footprint>=2000.){return 1.;}
 let north=6371000.*asin(clamp(g.y,-1.,1.));let lon=atan2(g.z,g.x);let blur=sq(.42*footprint);
 // Meridians draw together towards the pole. At a correction line, every 24 miles,
 // the roads that follow them start anew.
 let band=(floor(north/38624.)+.5)*38624.;let at=vec2f(6371000.*cos(band/6371000.)*lon,north);
 var streets=1.;var villages=1.;let town=smoothstep(.015,.16,lamp);
 if(town>0.){
   var q=at;var apart=1609.;
   if(lon> -.9||north<2700000.){
     let bend=vec2f(planetField(at/2600.,0u),planetField(at.yx/2600.+vec2f(41.,17.),0u))-.5;
     let ij=floor((at+2400.*bend)/4100.);let turn=6.283185*cellChance(ij,.5);
     let c=cos(turn);let s=sin(turn);let r=at-4100.*ij+700.*bend;
     q=vec2f(c*r.x-s*r.y,s*r.x+c*r.y)+40000.*vec2f(cellChance(ij,5.5),cellChance(ij,6.5));apart=1180.;
   }
   let a=sqrt(324.+blur);let b=sqrt(196.+blur);let e=sqrt(81.+blur);
   let h=vec2f(.5*apart,0.);
   streets=.2+.17*(roadLight(q,apart,a,.5)+roadLight(q.yx,apart,a,3.5))+.11*(roadLight(q+h,apart,b,5.5)+roadLight(q.yx+h,apart,b,8.5))
     +.12*(roadLight(q,.125*apart,e,1.5)+roadLight(q.yx,.125*apart,e,6.5));
   streets*=mix(unevenLight(at/900.,0u),1.,smoothstep(300.,1100.,footprint));
 }
 if(town<1.){
   let ij=floor(at/2400.);let q=at/2400.-ij-.3-.4*vec2f(cellChance(ij,1.5),cellChance(ij,2.5));let wide=(32400.+blur)/5760000.;
   villages=mix(2.*cellChance(ij,3.5)*exp(-.5*dot(q,q)/wide)*.159155/wide,1.,smoothstep(.015,.06,wide));
 }
 return mix(mix(villages,streets,town),1.,smoothstep(900.,2000.,footprint));
}
// The squares of the nine places know their streets.
fn townShape(g:vec3f,footprint:f32,lamp:f32)->f32{
 if(hasGround()&&groundHead(6u)<=groundHead(5u)){return 1.;}
 return townStreets(g,footprint,lamp);
}
// Near the ground the lamps of a town send up what the mapped streets do. From far
// above a camera opens up for the night, as on the pictures from orbit. l: sine of
// the height of the sun.
fn townLight(urban:f32,l:f32)->vec3f{
 let opened=.085*pow(clamp(orb(15u)/9.,1.,90.),.79);
 if(!hasSurvey()){return vec3f(1.,.46,.10)*(urban*1.4*opened*(1.-smoothstep(-.17,.10,l)));}
 return mix(vec3f(1.,.56,.20),vec3f(1.,.78,.44),saturate(.5*urban))*(urban*opened*(1.-smoothstep(-.14,.06,l)));
}
fn townUnder(pos:vec3f,texel:f32,here:Ground)->vec3f{
 if(!(u[1853]>0.&&u[1800]==12.)||!hasSurvey()){return vec3f(0.);}
 let n=planetNormal(orbitPoint(pos));let l=dot(n,polarStar());
 if(l>=.06){return vec3f(0.);}
 let g=planetBasis(n);var lamp=here.lamp;
 if(here.share<1.){let c=surveyUnder(g);lamp=mix(sq(surveyMix(surveyWord(c,1u),c.f,0u)),lamp,here.share);}
 if(lamp<=0.){return vec3f(0.);}
 var shape=1.;
 if(here.share>0.){shape=mix(1.,townShape(g,texel,lamp),here.share);}
 return townLight(lamp*shape,l);
}
// --- The sea in the sun ---
// The share of facets that mirror the sun into the lens follows from the variance of
// their slopes (Cox and Munk). Wind comes in patches of 30 to 150 km. Where it is
// light, films lie on the water in lines, wound up by eddies, and take the small waves
// off it. A pixel that is narrower than the swell sees that lean the water: xyz. w is
// the variance. at: the place in km from the middle of the Earth. footprint: km as well.
fn seaSlopes(at:vec3f,footprint:f32)->vec4f{
 let wind=.6*cloudVolume(.0061*at)+.4*cloudVolume(.037*at.xzy);
 var mss=.005+.055*wind*wind;var film=.2;let near=1.-smoothstep(.15,1.1,footprint);
 if(near>0.){
   let bend=vec3f(cloudVolume(.047*at.yzx),cloudVolume(.047*at.zxy+vec3f(7.,0.,0.)),cloudVolume(.047*at+vec3f(3.,5.,0.)))-.5;
   let q=.13*at+5.5*bend;let a=cloudVolume(q);let b=cloudVolume(2.7*q+a*vec3f(4.,0.,-3.));
   film=mix(film,.62*(1.-smoothstep(0.,.085,abs(a-.5)))*(.3+1.4*b)+.5*(1.-smoothstep(0.,.11,abs(b-.47)))*(.2+.9*a),near);
 }
 mss*=1.-.32*film*(1.-smoothstep(.45,.62,wind));
 let swell=1.-smoothstep(.015,.07,footprint);var lean=vec2f(0.);
 if(swell>0.){lean=.22*swell*(vec2f(cloudVolume(6.7*at.zxy),cloudVolume(6.7*at.yzx+vec3f(9.,0.,0.)))-.5);}
 return vec4f(lean,0.,mss);
}
// What the sea mirrors (optics/material.h).
fn slopeAt(y:f32)->f32{
 let l=log(max(1.e-7,1.-y*y));let h=4.33075+.5*l;let x=sqrt(max(0.,sqrt(h*h-6.802721*l)-h));
 return select(x,-x,y<0.);
}
fn waveShade(q:f32)->f32{let c=max(q,.0001);return select(0.,(1.-1.259*c+.396*c*c)/(3.535*c+2.181*c*c),c<1.6);}
const waveFaces=8;
struct SeaWaves{n:vec3f,ahead:vec3f,side:vec3f,a:f32,seen:f32,bend:f32,own:f32}
fn wavesFrom(n:vec3f,d:vec3f,mss:f32)->SeaWaves{
 let a=sqrt(mss);let mu=clamp(-dot(d,n),.0005,1.);let flat=sqrt(max(1.e-7,1.-mu*mu));let c=mu/(a*flat);
 var ahead=(-d-n*mu)/flat;
 if(flat<=.001){ahead=normalize(cross(n,select(vec3f(0.,1.,0.),vec3f(1.,0.,0.),abs(n.y)>.9)));}
 let side=cross(n,ahead);
 // The quantile in closed form, after the first guess of a numerical one.
 let c2=c*c;let seen=sqrt(1.-exp(-c2*(1.27324+.147*c2)/(1.+.147*c2)));let lean=atan2(1.,c);
 let bend=1.+lean*(-.876+lean*(.4265-.0594*lean));let own=1.+waveShade(c);
 return SeaWaves(n,ahead,side,a,seen,bend,own);
}
fn waveNormal(w:SeaWaves,at:f32,turn:f32)->vec3f{
 let y=w.seen-(1.+w.seen)*pow(1.-at,w.bend);
 let along=-w.a*slopeAt(clamp(y,-.9999,.9999));let across=w.a*slopeAt(1.9998*fract(turn)-.9999);
 return normalize(w.n+w.ahead*along+w.side*across);
}
fn waveEscape(w:SeaWaves,up:f32)->f32{
 return w.own/(w.own+waveShade(up/(w.a*sqrt(max(1.e-7,1.-up*up)))));
}
// Thin water over stone. The substrate keeps light masked by roughness.
// Sample four visible facets but follow one ray, drawn by its return.
fn roadMirror(n:vec3f,side:vec3f,d:vec3f,mss:f32,at:f32,turn:f32,choice:f32,polar:f32)->vec4f{
 if(dot(d,n)>=0.){return vec4f(side,0.);}
 let w=wavesFrom(n,d,mss);
 var ray=side;var draw=choice;var sum=0.;
 for(var i=0;i<4;i++){
   let face=waveNormal(w,(at+f32(i))*.25,turn+f32(i)*.618034);
   let mu=-dot(d,face);let back=d+face*(2.*mu);let up=dot(back,n);
   if(mu<=0.||up<=0.||dot(back,side)<=0.){continue;}
   let part=wetFresnel(mu,polar)*waveEscape(w,up);
   if(part<=0.){continue;}
   sum+=part;
   let p=part/sum;
   if(draw<p){draw/=p;ray=back;}else{draw=(draw-p)/(1.-p);}
 }
 return vec4f(ray,.25*sum);
}
struct WaveFace{back:vec3f,up:f32,part:f32}
fn waveFace(w:SeaWaves,d:vec3f,at:f32,turn:f32)->WaveFace{
 let face=waveNormal(w,at,turn);
 let k=max(.0005,-dot(d,face));var part=waterReflectance(k);var back=d+face*(2.*k);var up=dot(back,w.n);
 if(up>0.){part*=waveEscape(w,up);}
 else{part*=part;back=normalize(back+w.n*(2.*(w.a-up)));up=dot(back,w.n);}
 return WaveFace(back,up,part);
}
struct SeaRay{ray:vec3f,weight:f32,share:f32}
fn seaRay(n:vec3f,d:vec3f,mss:f32)->SeaRay{
 let w=wavesFrom(n,d,mss);
 let begin=random();let turn=random();var choice=random();var sum=0.;var all=0.;var high=0.;var out=n;
 for(var i=0;i<waveFaces;i++){
   let f=waveFace(w,d,(f32(i)+begin)/f32(waveFaces),turn+f32(i)*.618034);
   let likely=f.part/(f.up+.1);sum+=likely;all+=f.part;
   let p=likely/sum;
   if(choice<p){choice/=p;out=f.back;high=f.up;}else{choice=(choice-p)/(1.-p);}
 }
 return SeaRay(normalize(out),(high+.1)*sum/f32(waveFaces),all/f32(waveFaces));
}
// Around a place the water is as calm as in its harbour. The open sea begins outside.
fn sheltered(q:vec3f)->f32{return 1.-smoothstep(320.,3200.,length(q.xz));}
// How steeply the ray comes down and how far it came, in km.
var<private> planetFall:f32=1.;var<private> planetReach:f32;
fn planetDiffuse(p:vec3f,n:vec3f)->PlanetMaterial{
 let g=planetBasis(n);
 let footprint=planetReach/focalPixels();
 let here=groundAt(g,p,footprint/sqrt(max(.03,planetFall)));
 var color=mix(here.land,here.sea,here.bank);var ocean=here.water*openWater(here.sea);var urban=here.lamp;var tilted=n;
 if(urban>0.){urban*=townShape(g,1000.*footprint/sqrt(max(.03,planetFall)),urban);}
 if(here.shaded<1.&&hasSurvey()){tilted=mix(surveyTilt(surveyUnder(g),n,g),n,here.shaded);}
 if(here.share<1.){
   let wide=planetWide(p,n,g,footprint);
   color=mix(wide.albedo,color,here.share);
   ocean=mix(wide.ocean,ocean,here.share);urban=mix(wide.urban,urban,here.share);
 }
 // Where there are no squares the coast around a place has the water that its map
 // has. From higher up the satellites see more of the sea than one place knows.
 if(u[1853]>0.&&here.share<1.&&ocean>0.){color=mix(color,rgb(1857u),ocean*(1.-here.share)*(1.-smoothstep(8.,80.,length(sitePoint(p).xz)*.001))*(1.-smoothstep(5000.,60000.,u[31])));}
 let t=rgb(1828u)+planetBasis(p);
 if(footprint<5.&&ocean<1.){
   let grain=landGrain(t,g,footprint,here.share,here.cell,select(0.,1.,hasSurvey()))*grainOf(color)*(1.-ocean);
   // Brighter land is a little less yellow.
   color*=exp(grain*vec3f(1.,1.,1.2));
 }
 if(orb(19u)>1.5&&here.share<1.){
   let s=sitePoint(p).xz*.001;let fill=surveyCoverage(s*1000.)*(1.-here.share);
   if(fill>0.){
     let addr=vec2u((.5+s*vec2f(1.,-1.)/.96)*1024.);
     let chart=unpack4x8unorm(glyph[coastAt+802816u+addr.x+1024u*addr.y]).rgb;
     color=mix(color,chart*chart*.85,fill);
     urban=mix(urban,select(0.,chart.x*smoothstep(.44,.70,planetField(t.xz*450.,2u)),orb(19u)<2.5),fill);
     ocean=mix(ocean,smoothstep(.15,.24,chart.z-chart.x),fill);
   }
 }
 return PlanetMaterial(color,ocean,urban,tilted);
}
fn planetCloudLight(l:f32)->vec3f{
 // The last light reaches the tops of the deck after the ground is dark. White
 // clouds send back about two thirds of it.
 return vec3f(.0035,.0055,.0105)+.28*planetSky(l)+sunAir(l,6.5)*(.63*(.16+.84*smoothstep(-.03,.62,l)));
}
// Evaluate the same three-dimensional cloud deck on the primary,
// transmitter, reflected and direct visibility segments.
var<private> cloudWay:f32; // how far away what one sees of it is, on average
fn cloudOpacity(p:vec3f,d:vec3f,start:f32,end:f32,footprint:f32,direct:bool)->f32{
 cloudWay=.5*(start+end);
 if(end<=start){return 0.;}
 let count=select(select(select(7,4,direct),2,footprint>=.7),1,footprint>=4.);
 let stepKm=(end-start)/f32(count);
 var depth=0.;var open=1.;var way=0.;
 for(var i=0;i<count;i++){
   let s=start+stepKm*(f32(i)+.5);
   let pos=p+d*s+vec3f(0.,0.,earthR);
   let radius=length(pos);
   let height=(radius-earthR-baseKm)/(topKm-baseKm);
   let envelope=smoothstep(0.,.17,height)*(1.-smoothstep(.65,1.,height));
   depth+=planetCover(pos/radius,radius,footprint)*envelope;
   let left=exp(-depth*stepKm);
   way+=(open-left)*s;open=left;
   if(depth*stepKm>11.){break;}
 }
 if(open<.999){cloudWay=way/(1.-open);}
 return select(1.-exp(-depth*stepKm*select(.979,.755,count==1)),1.,depth*stepKm>11.);
}
// Height of the deck against the sun. Thicker cloud stands taller, so
// one step towards the sun gives its slope and a second one its shadow.
fn cloudRelief(n:vec3f,radius:f32,footprint:f32,l:f32)->f32{
 var s=polarStar()-n*l;
 let flat=length(s);
 if(flat<.03||l< -.06){return 1.;}
 s/=flat;
 let grain=max(1.5*footprint,9.);let a=max(11.,1.4*footprint);let b=3.1*a;let rise=max(.045,l+.045);
 // Here, a little towards the star, and further on.
 var over=vec3f(0.);
 for(var i=0;i<3;i++){
   var at=n;
   if(i>0){at=normalize(n+s*(select(a,b,i==2)/radius));}
   over[i]=1.-exp(-3.2*planetCover(at,radius,grain));
 }
 let facing=(rise-7.5*(over.y-over.x)/a*flat)/rise;
 let shade=smoothstep(-.4,2.4,7.5*(over.z-over.x)-b*rise/flat);
 return clamp(facing,.34,1.35)*(1.-.45*shade);
}
fn risingOpacity(p:vec3f,n:vec3f,d:vec3f,path:f32,cone:f32)->f32{
 let b=earthR*dot(n,d);
 let start=layerLo/(b+sqrt(b*b+layerLo));
 let end=layerHi/(b+sqrt(b*b+layerHi));
 let mid=(start+end)*.5;
 return cloudOpacity(p,d,start,end,(path+mid)/focalPixels()+mid*cone,true);
}
fn orbitVector(d:vec3f)->vec3f{
 if(u[1803]==0.){return d.xzy;}
 return rgb(1837u)*d.x+rgb(1840u)*d.y+rgb(1843u)*d.z;
}
fn streetVector(d:vec3f)->vec3f{
 if(u[1803]==0.){return d.xzy;}
 return vec3f(dot(d,rgb(1837u)),dot(d,rgb(1840u)),dot(d,rgb(1843u)));
}
// The streets of a town lie higher than the sea or the lake beside it. The sphere
// of the planet is that water: u[1156] metres below the streets, and so many more
// for a lake at another height that a ray has met.
var<private> deeper:f32=0.;
fn sitePoint(p:vec3f)->vec3f{
 let down=vec3f(0.,u[1156]+deeper,0.);
 if(u[1803]!=0.){return rgb(1846u)+streetVector(p-rgb(1849u))*1000.-down;}
 return vec3f(orb(20u)+p.x,p.z,orb(21u)+p.y)*1000.-down;
}
fn orbitPoint(at:vec3f)->vec3f{
 let p=at+vec3f(0.,u[1156]+deeper,0.);
 if(u[1803]!=0.){return rgb(1849u)+orbitVector(p-rgb(1846u))*.001;}
 return p.xzy*.001-vec3f(orb(20u),orb(21u),0.);
}
fn overSphere(p:vec3f)->f32{let o=orbitPoint(p);return 1000.*(o.z+dot(o,o)/(2.*earthR));}
// Water on the slopes of a real place, where satellites saw it. The facets of its
// mesh are coarse, and only their corners lie as high as the land does: the lowest
// one of them is the level of the sea or the lake beside it. The water is where the
// ray comes down to that level, and what rises above it on the way is the shore. A
// lake that the mesh has missed lies on the slope that it hides in.
const lakeName=1728.;
// All else that the planet shows. Nothing of it waits for a ray.
const planetName=1856.;
// A mountain or a house of the place may hide what this water mirrors.
var<private> besidePlace:bool;
fn overWater(q:vec3f,r:vec3f,h:Hit)->bool{
 if(h.kind!=20||h.triangle==0u||u[1853]<=0.){return false;}
 let p=q+r*h.t;let pixel=streetFootprint(h.t);
 let b=load4(h.triangle+2u,false);let c=load4(h.triangle+3u,false);
 let high=vec3f(overSphere(load4(h.triangle,false).xyz),overSphere(load4(h.triangle+1u,false).xyz),overSphere(vec3f(b.x,c.xy)));
 let here=groundUnder(p,pixel,r.y);let seen=here.share>.5;let mark=fract(b.w);
 // Without the pictures of a satellite there is what the map has marked, and beside a
 // sea all that lies as low. On a quay the map is always right.
 if(mark>.6||select(mark<.25&&(u[1157]<=0.||most(high)>.4),here.water<=.5,seen)){return false;}
 let up=overSphere(q);let own=overSphere(p);
 deeper= -least(high);
 if(up>0.){
   let o=orbitPoint(q);let v=orbitVector(r);
   let b0=dot(o,v)+earthR*v.z;let c0=dot(o,o)+2.*earthR*o.z;let disc=b0*b0-c0;
   if(disc>=0.&&b0<0.){
     let there=groundUnder(q+r*(1000.*max(0.,c0)/(-b0+sqrt(disc))),pixel,r.y);
     if(there.share<=.5||there.water>.5){return true;}
   }
 }
 deeper=0.;
 if(r.y> -.35){return false;}
 deeper= -own;
 return true;
}
// From orbit the measured cloud and one planetary atmosphere are all
// there is. The deck and the haze of the district take over during the
// descent, for the whole picture at once: what lies far away under a low
// eye is seen through the same air as what lies near.
fn approachShare()->f32{
 return select(1.,1.-smoothstep(9.,30.,orb(15u)),hasSurvey()||u[1853]>0.);
}
fn lowerShare(q:vec3f)->f32{return select(1.,districtAir(q)*approachShare(),hasSurvey()||u[1853]>0.);}
fn lowerClouds(q:vec3f,r:vec3f,reach:f32,coarse:bool)->vec4f{
 let share=lowerShare(q);
 if(share<=0.){return vec4f(0.,0.,0.,1.);}
 return mix(vec4f(0.,0.,0.,1.),cloudSegment(q,r,reach,coarse),share);
}
fn behindClouds(layer:vec4f,eventIn:Event)->Event{
 var e=eventIn;
 e.light=layer.xyz+layer.w*e.light;
 e.weight*=layer.w;
 return e;
}
fn paved(p:vec3f)->bool{
 let xz=p.xz+vec2f(u[55],u[56]);
 let span=max(abs(xz.x),abs(xz.y));
 if(span<312.){return true;}
 if(span>2400.||u[1863]>0.){return false;}
 let ij=floor(xz/81.);
 let radius=length((ij+.5)*81.);
 let parcels=.63*cellSeed(ij.x,ij.y)+.37*noise(ij*.17,2048u);
 return parcels>smoothstep(405.,select(595.,2320.,u[1388]>0.),radius);
}
// What a ray meets is part of the place, or of the planet around it. A pin at sea has
// waves of its own, but no land in them, and from high above there is one sea.
fn ofPlace(kind:i32,p:vec3f)->bool{
 if(kind==4&&u[63]==4.){
   if(placeShare()<.5){return false;}
   let here=groundUnder(p,1.,1.);
   return here.share*(1.-here.bank)<.5;
 }
 return kind>0||(kind==0&&paved(p));
}
fn districtAir(p:vec3f)->f32{
 let xz=p.xz+vec2f(u[55],u[56]);
 let r2=dot(xz,xz);
 if(r2>=sq(53000.)){return 0.;}
 let envelope=.72+.28*noise(.000129*xz,2048u);
 return 1.-smoothstep(5100.,53000.*envelope,sqrt(r2));
}
// The air of a real place does not end at the edge of its map.
fn airFraction(q:vec3f,r:vec3f,reach:f32)->f32{
 if(u[1853]>0.){return 1.;}
 if(reach<1.){return districtAir(q);}
 let xz=q.xz+vec2f(u[55],u[56]);
 if(length(xz)<5100.&&length(xz+reach*r.xz)<5100.){return 1.;}
 let a=dot(r.xz,r.xz);
 if(a<1.e-8){return districtAir(q);}
 let t= -dot(xz,r.xz)/a;
 let line=xz+t*r.xz;let d2=dot(line,line);
 if(d2>=sq(53000.)){return 0.;}
 let span=sqrt((sq(53000.)-d2)/a);
 let start=max(0.,t-span);let end=min(reach,t+span);
 if(end<=start){return 0.;}
 let m=.5*(start+end);let d=.387298335*(end-start);
 return (end-start)/(18.*reach)*(5.*districtAir(q+r*(m-d))+8.*districtAir(q+r*m)+5.*districtAir(q+r*(m+d)));
}
// The high clouds that a ray meets before it leaves the globe: near ones on its
// way down, and far ones on its way up or around its lowest point. How much of
// what is behind them they hide (x near, y far), and how far away they are.
fn escapeCloud(p:vec3f,d:vec3f,b:f32,disc:f32)->vec4f{
 if(disc+layerHi<=0.){return vec4f(0.);}
 let radius=sqrt(disc+layerHi);let t= -b;
 let start=max(0.,t-radius);let end=t+radius;
 if(end<=start){return vec4f(0.);}
 let footprint=.5*(start+end)/focalPixels();
 // A ray that dips below the clouds goes through them twice.
 let dips=disc+layerLo>0.;let chord=sqrt(max(0.,disc+layerLo));
 var seen=vec4f(0.);
 for(var i=select(1,0,dips);i<2;i++){
   var enter=start;var leave=end;
   if(i==0){leave=t-chord;}else if(dips){enter=max(0.,t+chord);}
   seen[i]=cloudOpacity(p,d,enter,leave,footprint,false);seen[i+2]=cloudWay;
 }
 return seen;
}
// How much of the light on the open ground is that of the place below. One
// picture has one exposure, for the houses and for the country around them.
fn placeShare()->f32{return select(0.,1.-smoothstep(9.,30.,orb(15u)),orb(29u)>0.||u[1801]>0.);}
// The light that the wide country below that place sends up.
fn landGlow(n:vec3f,l:f32)->vec3f{
 var land=vec3f(.15);
 if(hasSurvey()){land=surveyWide(surveyUnder(planetBasis(n)));}
 return (planetSky(l)+sunAir(l,0.)*max(0.,l))*land;
}
// The light of both, behind the air in front of them, times what they hide.
fn highDeck(k:vec4f,n:vec3f,lit:vec3f,b:f32,c:f32,turn:f32,around:f32,light:f32,eye:f32,high:f32)->vec3f{
 var sum=vec3f(0.);
 if(high<=0.||k.x+k.y<=0.){return sum;}
 let glow=landGlow(n,light);
 if(k.x>0.){
   alongAir(b,c,turn,around,k.z,1.,orb(15u));let open=overLand(glow);
   sum=(airAdds+open*lit*((.65+.38*k.x)*(.58+.42*smoothstep(baseKm,topKm,eye))))*k.x;
 }
 if(k.y>0.){
   alongAir(b,c,turn,around,k.w,1.,orb(15u));let open=overLand(glow);
   sum+=(airAdds+open*lit*(.32+.47*k.y))*((1.-k.x)*k.y);
 }
 return sum;
}
// The open sky: from the street the one of the place, from above its roofs that of
// the planet. bright: how much more a camera at the place takes in. airAdds and
// airLeft are those of the whole ray.
fn openAir(d:vec3f,n:vec3f,column:f32,b:f32,c:f32,turn:f32,around:f32,light:f32,bright:f32,high:f32)->vec3f{
 airAdds=vec3f(0.);airLeft=vec3f(1.);var light0=vec3f(0.);
 if(high<1.){light0=clearSky(streetVector(d),true,column)*(1.-high);}
 if(high>0.){alongAir(b,c,turn,around,1e6,1.,orb(15u));airAdds=(airAdds+airGlow*landGlow(n,light))*bright;}
 return light0+airAdds*high;
}
// The sky over a point of the ground, in the direction d. l: sine of the height of the
// sun there. ours: how much of the light is that of the place below the eye.
fn clearOver(n:vec3f,d:vec3f,l:f32,ours:f32)->vec3f{
 var light=planetSky(l)*(.47+.48*sq(1.-saturate(dot(n,d))));
 if(ours>0.){
   // The one that the water of a town mirrors as well (planetStep).
   let up=streetVector(d);var own=townGlow(up.y)+vec3f(.0011,.0016,.0024)*exp(-18.*day);
   if(u[2312]>0.){own+=airAt(up);}else{own+=clearSky(up,true,1.);}
   light=mix(light,own,ours);
 }
 return light;
}
// The same behind the high clouds, from which the light of their underside comes, and
// behind those of the place. a: what the high ones hide (risingOpacity).
fn cloudedOver(p:vec3f,n:vec3f,d:vec3f,l:f32,clear:vec3f,a:f32)->vec3f{
 var light=mix(clear,planetCloudLight(l)*(.077+.37*smoothstep(-.17,.31,l)),a);
 if(orb(29u)>0.){
   let spot=sitePoint(p);
   light=mix(light,cloudLight(overIce(light,spot,streetVector(d)),spot,streetVector(d),cloudReach,true),districtAir(spot));
 }
 return light;
}
// What the sea mirrors of an open sky: the mean of all that seaRay() can draw. A moving
// picture has one look at each point, and no chance may be left in it. way: where most
// of it comes from. share: the part of all light that is mirrored.
struct SeaSky{light:vec3f,share:f32,way:vec3f}
// Eight faces are enough for that: where each stands among all (at, turn) and its weight,
// as tests/reference/faces.c finds them. They are off by .6 % on average.
const seaFaces=array<vec3f,8>(vec3f(.0210,.0803,.0416),vec3f(.0865,.7772,.1319),vec3f(.3133,.3143,.2505),vec3f(.8071,.5770,.2399),vec3f(.4847,.9246,.1506),vec3f(.5689,.0310,.0895),vec3f(.9416,.1421,.0650),vec3f(.9828,.9634,.0305));
fn seaSky(level:vec3f,n:vec3f,d:vec3f,mss:f32,l:f32,ours:f32)->SeaSky{
 let w=wavesFrom(level,d,mss);var sum=vec3f(0.);var way=vec3f(0.);var all=0.;
 for(var i=0;i<8;i++){
   let f=waveFace(w,d,seaFaces[i].x,seaFaces[i].y);let part=f.part*seaFaces[i].z;
   sum+=clearOver(n,f.back,l,ours)*part;way+=f.back*part;all+=part;
 }
 return SeaSky(sum/all,all,normalize(way));
}
// What a ray brings that meets nothing on its way from the sea to the sky. Near a real
// place there may be a mountain or a house in it. One that goes to the sun, sunward,
// brings nothing else.
var<private> awaited:vec3f;
var<private> awaiting=false;
var<private> sunward=false;
// The high clouds, and the air down to their foot, that lie in front of all that an eye
// above them sees below: their light, what they leave of the rest, and where they end.
struct UpperAir{light:vec3f,left:vec3f,end:f32}
fn upperAir(p:vec3f,d:vec3f,b:f32,c:f32,disc:f32,bright:f32)->UpperAir{
 let polar=polarStar();
 let start=max(0.,(c-layerHi)/(-b+sqrt(disc+layerHi)));
 let end=(c-layerLo)/(-b+sqrt(disc+layerLo));
 let n=planetNormal(p+d*end);let l=dot(n,polar);let footprint=(start+end)*.5/focalPixels();
 let opacity=cloudOpacity(p,d,start,end,footprint,false);
 if(byHeat()){return UpperAir(vec3f(.1*opacity),vec3f(1.-opacity),end);}
 alongAir(b,c,dot(d,polar),dot(p,polar)+earthR*polar.z,end,1.,orb(15u));
 var cloud=planetCloudLight(l)*(opacity*(.65+.38*opacity)*(.58+.42*smoothstep(baseKm,topKm,p.z)));
 if(hasSurvey()&&opacity>.004){cloud*=cloudRelief(n,earthR+baseKm,footprint,l);}
 // What is on a detour here comes from the clouds and the country below. The air
 // under the clouds has all of its own light already, so none is added to that.
 return UpperAir((airAdds+airGlow*(cloud+landGlow(n,l)*(1.-opacity))+airLeft*cloud)*bright,airLeft*(1.-opacity),end);
}
// The Milky Way of optics/milkyway.py: galactic longitude to the right, falling, and 32 degrees of
// latitude to both sides. e: equatorial, J2000 (Hipparcos catalogue, volume 1, 1.5.11).
fn milkyWay(e:vec3f)->vec3f{
 let at=u32(u[2324]);
 let up=dot(e,vec3f(-.8676661,-.1980764,.4559838));
 if(at==0u||abs(up)>=.5299){return vec3f(0.);}
 let q=vec2f((.5-atan2(dot(e,vec3f(.4941094,-.4448296,.7469822)),dot(e,vec3f(-.0548756,-.8734371,-.4838350)))*.15915494)*256.,(.5-asin(up)*(57.29578/64.))*64.)-.5;
 let i=vec2i(i32(floor(q.x)),clamp(i32(floor(q.y)),0,62));let f=saturate(q-vec2f(i));
 var sum=vec3f(0.);
 for(var k=0;k<4;k++){
   let w=u32(u[at+u32((i.y+(k>>1u))*256+((i.x+(k&1))&255))]);
   let c=vec3f(vec3u(w,w>>8u,w>>16u)&vec3u(255u));
   sum+=c*c*(select(1.-f.x,f.x,(k&1)>0)*select(1.-f.y,f.y,k>1));
 }
 return sum*(u[2313]*u[2326]);
}
// A shooting star: from the first direction to the second, brightest near its head.
fn meteor(d:vec3f)->vec3f{
 let at=u32(u[2325]);
 if(at==0u){return vec3f(0.);}
 let a=rgb(at);let way=rgb(at+3u)-a;let off=d-a;
 let k=saturate(dot(off,way)/dot(way,way));let wide=max(.8/focalPixels(),.0005);
 let gap=off-way*k;
 return mix(vec3f(.75,1.15,.95),vec3f(1.1,1.,.85),k)*(u[at+6u]*k*k*exp(-min(40.,.5*dot(gap,gap)/sq(wide)))/wide);
}
// The northern lights: five curtains of electrons that fall along the field of the Earth, green
// from 100 km up, red above 200, violet at the hem of a strong one. dist/night.js says how strong
// and how far away. A ray meets each curtain once, so there is nothing to step through.
fn aurora(d:vec3f)->vec3f{
 let at=u32(u[2327]);
 if(at==0u||d.y<.015){return vec3f(0.);}
 let k=u[at];let time=u[at+4u];let red=u[at+5u];let away=d.x*u[at+1u]+d.z*u[at+2u];let side=d.x*u[at+2u]-d.z*u[at+1u];
 let steep=abs(away);let square=smoothstep(.03,.3,steep);
 var sum=vec3f(.5,1.,.55)*(.05*exp(-sq((160./max(d.y,.05)*away-u[at+3u])/420.)));
 for(var i=0;i<5;i++){
   let own=f32(i)*37.7;let far=u[at+3u]+(f32(i)-1.6)*85.;var t=far/away;
   for(var j=0;j<2;j++){let e=t*side;t=(far+34.*sin(e/95.+own+.021*time)+13.*sin(e/38.-own-.05*time))/select(max(away,.02),min(away,-.02),away<0.);}
   if(t<=0.||t>2400.){continue;}
   let e=t*side;let h=t*d.y+t*t/12742.;
   if(h<92.||h>420.){continue;}
   // Folds and rays that wander along the curtain.
   let rays=.35+.65*noise(vec2f(e/7.+.9*time+own,own+.11*time),512u);let fold=smoothstep(.25,.75,noise(vec2f(e/160.+own-.03*time,.05*time+3.*own),1024u));
   let foot=smoothstep(97.,107.,h);let green=foot*exp(-max(0.,h-112.)/34.);let high=smoothstep(150.,240.,h)*exp(-max(0.,h-240.)/80.);let hem=smoothstep(93.,99.,h)*exp(-max(0.,h-99.)/6.);
   let glow=vec3f(.18,1.,.30)*green+vec3f(1.,.10,.16)*(high*(.10+.6*red))+vec3f(.75,.22,1.)*(hem*.35+.25*red*green);
   sum+=glow*(rays*fold*square*(1.-smoothstep(1300.,2400.,t))/max(.25,steep));
 }
 return sum*k;
}
// Space with its stars. dist/heavens.js says how its table is read: a cube of cells, each
// with the stars whose light can reach it. A star is a point, so its light goes to the
// pixels around it in the same amounts whatever the lens. What a lens scatters of a bright one
// is wider.
fn starlight(d:vec3f)->vec3f{
 var sum=vec3f(.0011,.0016,.0024);
 let at=u32(u[2310]);
 if(at==0u){return sum;}
 var e=streetVector(d);let streak=meteor(e)+aurora(e);
 // The air lifts what stands low: by half a degree at the horizon.
 if(e.y>-.03){e.y-=.000297/(max(0.,e.y)+.028)*saturate(1.-u[1819]/60.);e=normalize(e);}
 e=vec3f(dot(rgb(at),e),dot(rgb(at+3u),e),dot(rgb(at+6u),e));
 sum+=streak+milkyWay(e);
 let s=abs(e);let a=select(select(2u,1u,s.y>=s.z),0u,s.x>=s.y&&s.x>=s.z);
 let q=vec2f(e[(a+1u)%3u],e[(a+2u)%3u])/s[a];let far=1.+dot(q,q);
 let cell=min(vec2f(23.),floor((q+1.)*12.));let table=at+9u;
 let head=u32(u[table+(2u*a+u32(e[a]<0.))*576u+u32(cell.y)*24u+u32(cell.x)]);
 let first=table+3456u+2u*(head&65535u);
 let pixel=max(1./focalPixels(),.00004);let tight=.5/sq(.62*pixel);let wide=.5/sq(2.6*pixel+.00045);
 for(var i=0u;i<(head>>16u);i++){
   let w=u32(u[first+2u*i]);let look=u32(u[first+2u*i+1u]);
   let gap=(cell-.25+vec2f(f32(w&4095u),f32(w>>12u))*(1.5/4096.))/12.-1.-q;
   // The square of the angle between them, from the plane of the face.
   let r=(dot(gap,gap)-sq(dot(gap,q))/far)/far;
   let flux=u[2313]*exp(-.921034*(f32(look&255u)*(13./255.)-5.));let bv=f32((look>>8u)&255u)*(3.5/255.)-.5;
   let glow=flux*.3183*(.93*tight*exp(-min(40.,r*tight))+.07*wide*exp(-min(40.,r*wide)));
   sum+=vec3f(.8+.3*bv,.99-.05*bv,1.2-.44*min(bv,2.))*glow;
 }
 return sum;
}
fn warmVault(p:vec3f,d:vec3f)->vec3f{
 let way=streetVector(d);let clear=vec3f(warmSky(way.y));
 if(orb(29u)>0.||u[1801]>0.){return cloudLight(clear,sitePoint(p),way,22000.,quick);}
 return clear;
}
// Near the ground the table knows the air better than the integral over the planet.
fn tableShare(p:vec3f)->f32{return select(0.,1.-smoothstep(.03,.3,p.z),u[2312]>0.);}
fn nearAir(d:vec3f,p:vec3f)->vec3f{let k=tableShare(p);if(k<=0.){return vec3f(0.);}return airAt(streetVector(d))*k;}
fn planetStep(p:vec3f,d:vec3f,depth:i32,medium:i32,limit:i32)->Event{
 let polar=polarStar();let ours=placeShare();let bright=select(1.,airGain,ours>0.);
 if(medium==2){
   if(awaiting){return finishPath(awaited);}
   let n=planetNormal(p);let l=dot(n,polar);
   return finishPath(cloudedOver(p,n,d,l,clearOver(n,d,l,ours),risingOpacity(p,n,d,pathLength,diffuseCone)));
 }
 let b=dot(p,d)+earthR*d.z;
 let c=dot(p,p)+2.*earthR*p.z;
 let disc=b*b-c;
 if(disc<0.||b>=0.){
   if(byHeat()){return finishPath(warmVault(p,d));}
   let edge=select(sqrt(max(0.,earthR*earthR-disc))-earthR,max(0.,p.z),b>=0.);
   let moon=moonSeen(streetVector(d))*vec4f(vec3f(select(1.,0.,medium== -2)),1.);let space=starlight(d)*(1.-moon.a);
   // Outside the air nothing takes light from the sun.
   if(edge>310.||medium==1){return finishPath(space+moon.rgb+vec3f(1.826,1.858,1.926)*(bright*select(0.,sunDisc(streetVector(d),0.),medium== -1)));}
   let n=planetNormal(p+d*max(0.,-b));
   let turn=dot(d,polar);let sunny=dot(n,polar);let around=dot(p,polar)+earthR*polar.z;
   // Slant optical depth of the air of an invented world is finite at the limb.
   let high=aloft(p.z);let rho=exp(-max(0.,p.z)/8.);
   let tauAir=(.147+.21*u[49])/sqrt(.0016+sq(max(0.,d.z)));
   let gone=1.-exp(-tauAir*rho);let tr=mix(1.-gone,1.,high);
   // From above most of the air its edge is thin.
   let fine=smoothstep(8.,22.,p.z);
   let daylight=openAir(d,n,gone/(1.-exp(-tauAir)),b,c,turn,around,sunny,bright,high)*(1.-tableShare(p))+nearAir(d,p)+townGlow(d.z)*(1.-high);
   let left=airLeft;
   let clouds=escapeCloud(p,d,b,disc);
   let cloud=1.-(1.-clouds.x)*(1.-clouds.y);
   // From the street the high cloud is behind the local column.
   let layer=mix(planetCloudLight(sunny)*((.32+.47*cloud)*cloud),highDeck(clouds,n,planetCloudLight(sunny),b,c,turn,around,sunny,max(0.,p.z),high)*bright-daylight*cloud,high);
   // Airglow is a thin shell near 95 km that is visible against the night.
   let beyond=mix(vec3f(1.),left,high)*space*exp(-day*18.*rho-150./bright*high*dot(daylight,vec3f(.2126,.7152,.0722)))+vec3f(.0032,.0068,.0030)*(exp(-sq((edge-95.)/7.))*(1.-exp(-max(0.,-b)/194.))*fine);
   // Above most of the air the sun is white.
   let solar=mix(sunlight,sunAir(sunny,max(0.,p.z))*bright,high)*select(sunDisc(streetVector(d),select(1.-high,0.,u[2312]>0.)),0.,medium== -2)+moon.rgb*tr;
   var background=daylight+(solar+tr*beyond)*(1.-cloud)+tr*layer;
   if(orb(29u)>0.||u[1801]>0.){
     background=overIce(background,sitePoint(p),streetVector(d));
     background=cloudLight(background,sitePoint(p),streetVector(d),cloudReach,quick);
     background+=bowLight(streetVector(d));
     background+=boltLight(streetVector(d));
   }
   return finishPath(background*select(1.,u[51],medium== -2));
 }
 let t=max(0.,c)/(-b+sqrt(disc));
 if(medium== -1&&p.z>baseKm){
   let above=upperAir(p,d,b,c,disc,bright);
   return passSegment(above.light,above.left,p+d*above.end,d,1);
 }
 let parent=planetGround(p,d,b,c,disc,t,depth,limit);
 let q=sitePoint(p);
 if((orb(29u)>0.||u[1801]>0.)&&districtAir(q)>0.){return behindClouds(lowerClouds(q,streetVector(d),t*1000.,false),parent);}
 return parent;
}
// The ground that a ray p, d meets after t km, through the air in front of it.
fn planetGround(p:vec3f,d:vec3f,b:f32,c:f32,disc:f32,t:f32,depth:i32,limit:i32)->Event{
 let polar=polarStar();let ours=placeShare();let bright=select(1.,airGain,ours>0.);
 let ground=p+d*t;
 let n=planetNormal(ground);
 let mu=min(1.,sqrt(disc)/earthR);let l=dot(n,polar);let view=dot(d,polar);let around=dot(p,polar)+earthR*polar.z;
 // Air is the same everywhere. Only the dust of a place lies over its own country.
 let q=sitePoint(p);
 let reach=t*1000.;
 let low=orb(29u)>0.||u[1801]>0.;
 var near=0.;var same=0.;var dust=1.;
 if(low){
   near=airFraction(q,streetVector(d),reach)*approachShare();same=airShare(reach,max(0.,q.y),0.);
   if(near*same>0.){dust=mix(1.,dusty(),near);}
 }
 alongAir(b,c,view,around,t,dust,orb(15u));var tr=overLand(landGlow(n,l));var scatter=airAdds*bright;
 planetFall=mu;planetReach=pathLength+t;besidePlace=false;
 var surface=planetDiffuse(ground,n);
 if(byBand()){surface.albedo=mix(beyondInk(-1,surface.albedo,false),vec3f(.004),surface.ocean);surface.urban=0.;}
 if(byHeat()){
   let warm=warmth(-1,surface.albedo,vec3f(0.),vec3f(0.,1.,0.),d,1.,surface.albedo.y>1.03*surface.albedo.x,0.,false,false);
   let land=mix(warm.y+warm.x*(max(0.,l)*u[2179]+.73*u[2180]),u[2174],surface.ocean);
   return finishPath(vec3f(mix(.9,land,exp(-1000.*u[2196]*min(t,8./max(.02,mu))))));
 }
 let lamps=townLight(surface.urban,l);
 let daylight=smoothstep(-.19,.28,l);
 var solar=sunAir(l,0.);
 var beam=select(0.,max(0.,dot(surface.relief,polar))*smoothstep(-.02,.02,l),l> -.02);
 // The waves of the sea, and what a moving view needs of the sky: on water from where
 // most of its light comes, on land the mean, for which slanted rays have a longer way
 // through the clouds (Elsasser).
 let wet=surface.ocean>.5;let far=1.-saturate(4.*ours);
 var level=n;var rough=.018;var mss=0.;var open:SeaSky;var above=n;var cone=1.2;
 if(wet){
   if(hasSurvey()){
     let slopes=seaSlopes(planetBasis(n)*earthR,(pathLength+t)/focalPixels());mss=slopes.w;rough=mss;var lean=slopes.xyz;
     // The waves around a place are its own (dist/water.js).
     let trains=u[waterIndex+1912u];
     if(ours>0.&&trains>0.){
       let calm=ours*sheltered(sitePoint(ground));let own=sq(u[waterIndex+1915u])/(8.*trains);
       mss=mix(mss,fineRipples+own,calm);rough=mix(rough,own,calm);lean*=1.-calm;
     }
     level=normalize(n+lean);
   }
   diffuseCone=max(diffuseCone,1.4*sqrt(rough));
   if(quick){open=seaSky(level,n,d,rough,l,ours);above=open.way;cone=diffuseCone;}
 }
 // The clouds before the sun and before that sky.
 var hides=vec2f(0.);
 for(var i=0;i<2;i++){
   if((i==0&&beam<=0.)||(i==1&&!(quick&&(wet||far>0.)))){continue;}
   hides[i]=risingOpacity(ground,n,select(polar,above,i==1),pathLength+t,select(0.,cone,i==1));
 }
 if(beam>0.){
   beam*=1.-hides.x;
   if(orb(29u)>0.){
     let spot=sitePoint(ground);
     beam*=mix(1.,cloudShadow(spot),districtAir(spot));
   }
 }
 // The continuation brings a part of the sky, and at night a trace of light is left.
 let later=.66+.24*daylight;
 var fill=planetSky(l)*(1.-.55*later)+vec3f(.017,.022,.036)*(1.-daylight);
 if(ours>0.){
   // As on a level street. A still samples a part of the sky on land. A moving view
   // takes the mean of it.
   // Its light is that of the planet for eyes far above (streetLighting).
   let own=saturate(4.*ours);
   fill=mix(fill,select(select(ambient*.4672,openFill,quick),ambient*.73,surface.ocean>.5),own);
   solar=mix(solar,sunlight,own);
 }
 let incident=fill+solar*beam;
 var direct=incident*surface.albedo+lamps;
 var continuation=n;var weight=vec3f(0.);var held=vec3f(0.);
 if(wet){
   var glint:f32;
   if(hasSurvey()){
     glint=min(sunImage,sunOnWater(level,d,polar,mss))*select(0.,beam/max(l,.02),l>0.);
   }else{glint=38.*waterReflectance(mu)*beam*pow(saturate(dot(d+n*(2.*mu),polar)),86.);}
   // From high above nobody can tell what hides the sun from a wave.
   besidePlace=ours>0.&&u[1853]>0.&&districtAir(sitePoint(ground))>0.;
   let apart=select(0.,ours,besidePlace&&depth<limit&&(!quick||depth==0));
   let luma=vec3f(.2126,.7152,.0722);
   if(quick){
     let mirror=cloudedOver(ground,n,open.way,l,open.light,hides.y)*open.share;let image=solar*glint;
     direct=mirror+image+direct*(1.-open.share);
     if(apart>0.){
       // One ray looks whether there is something in the way, to the sky or to the sun.
       // If it finds nothing it brings back just what was taken off here.
       let own=dot(image,luma);let share=min(.9,own/(own+dot(mirror,luma)+1.e-6));
       held=image*(apart/share);var brought=1.;sunward=random()<share;
       if(sunward){continuation=polar;}
       else{
         // The sky of that wave face, behind the same clouds as all of it.
         let drawn=seaRay(level,d,rough);continuation=drawn.ray;brought=drawn.weight*apart/(1.-share);
         held=clearOver(n,continuation,l,ours)*mirror/max(vec3f(1.e-9),open.light*open.share)*brought;
       }
       weight=vec3f(brought);awaiting=true;
     }
   }else{
     let mirrored=seaRay(level,d,rough);
     direct*=1.-mirrored.share;
     continuation=mirrored.ray;
     weight=vec3f(mirrored.weight);
     direct+=solar*(glint*(1.-apart));
     if(apart>0.){
       // One ray goes to the sky or to the sun, each as often as it brings light. As long
       // as nothing stands in their way all of them bring the same.
       let image=solar*(glint*apart);let own=dot(image,luma);
       let share=min(.5,own/(own+mirrored.weight*dot(clearSky(streetVector(continuation),true,1.),luma)+1.e-6));
       if(random()<share){continuation=polar;weight=vec3f(1.);awaited=image/share;awaiting=true;sunward=true;}
       else{weight/=1.-share;}
     }
   }
 }else if(quick){
   // The mean of all rays to the sky. Around a place this light is in the fill already.
   if(far>0.){
     let mean=mix(planetSky(l)*.55,meanSky,ours);
     let a=1.-pow(1.-hides.y,1.66);
     direct+=surface.albedo*mix(mean,planetCloudLight(l)*(.077+.37*smoothstep(-.17,.31,l)),a)*(later*far);
   }
 }else{
   continuation=cosineRay(n);
   weight=surface.albedo*mix(later,.36,saturate(4.*ours));
 }
 if(near>0.&&same<1.){
   // From a street all of it looks like the horizon of the place, as its sky does.
   // Both columns share the ray. In a power of what one leaves its depths add.
   let through=pow(max(vec3f(1.e-25),streetTransmittance(reach,max(0.,q.y),0.)),vec3f(near));
   let remote=pow(tr,vec3f(1.-near));
   scatter=mix(mix(mist,scatter*(1.-remote)/max(vec3f(1e-6),1.-tr),through),scatter,same);
   tr=mix(remote*through,tr,same);
 }
 if(quick&&awaiting){
   // No more than there is, with the light of the water itself and of the air.
   held=min(held,direct+scatter/max(vec3f(1.e-6),tr));direct-=held;awaited=held/weight.x;
 }
 return scatterPath(scatter+tr*direct,tr*weight,ground,continuation,2);
}
// Route one query to the nearest available material. The local survey
// uses district metres, including its lens, clocks and ray offsets. The
// atmosphere uses kilometres. Conversion consumes no path vertices.
fn worldStepHit(q:vec3f,r:vec3f,depth:i32,medium:i32,limit:i32,h:Hit)->Event{
 shiny=false;
 var event=worldMatter(q,r,depth,medium,limit,h);
 if(u[2168]==10.){event=polarised(event,r,depth,h.kind<0);}
 // A mirror that shows the sky, or glass, which has no look of its own.
 if(reflecting&&depth==1){firstLook+=pathWeight*select(mist,event.light,h.kind<=0&&most(event.weight)<=0.);reflecting=false;}
 return event;
}
fn worldMatter(q:vec3f,r:vec3f,depth:i32,medium:i32,limit:i32,h:Hit)->Event{
 let region=select(medium,medium-sitePath,medium>=sitePath);
 let spot=q+r*h.t;
 let aimed=sunward&&depth>0;let known=awaiting&&depth>0;
 sunward=false;awaiting=false;
 let wet=depth==0&&hasPlanet()&&overWater(q,r,h);
 let local=!wet&&ofPlace(h.kind,spot);
 if(medium<= -3||!hasPlanet()||(local&&(region!=2||h.kind>0))){
   if(aimed){return finishPath(vec3f(0.));}
   let mat=select(region,-1,medium==sitePath+1);
   let event=streetStepHit(q,r,depth,mat,limit,h);
   // A slope has drawn them already.
   if(hasPlanet()&&h.kind!=20&&(q.y>cloudBase()||q.y+r.y*h.t>cloudBase())){
     let layer=lowerClouds(q,r,h.t,false);
     // A ray that drew one of two ways has marked its look with 0.
     if(depth==0&&most(firstLook)>0.){firstLook=passed+pathWeight*layer.xyz+layer.w*(firstLook-passed);}
     return behindClouds(layer,event);
   }
   return event;
 }
 let p=orbitPoint(q);
 let d=orbitVector(r);
 let previous=pathLength;
 pathLength*=.001;
 awaiting=known;
 var result=planetStep(p,d,depth,region,limit);
 if(region==2){awaiting=false;}
 pathLength=previous;
 // The sky and all that the planet shows are formulas, which optics/sight.py paints
 // like a wall. What a ray may still find is something that stands before the sky.
 if(depth==0&&quick&&u[1033]>.5&&!result.transfer){
   let whole=result.light+result.weight*select(vec3f(0.),awaited,awaiting);
   firstLook=max(passed+pathWeight*whole,vec3f(.0001));motionGuide=vec4f(0.);
   if(result.medium==2){motionGuide=vec4f(previous+1000.*length(result.origin-p),select(planetName,lakeName,besidePlace),0.,0.);}
 }
 if(any(result.weight>vec3f(0.))){
   // The mirrored ray starts above the facet that the water shines through.
   result.origin=select(sitePoint(result.origin),spot+vec3f(0.,.3,0.),wet);
   result.direction=streetVector(result.direction);
   result.medium+=sitePath;
 }
 deeper=0.;
 return result;
}
// An eye above the high clouds looks through them and most of the air before the place
// begins: how far, in km, on a ray that comes down to the ground. A summit that stands
// above the horizon up there is seen without them.
fn upperWay(p:vec3f,d:vec3f)->f32{
 if(p.z<=baseKm){return 0.;}
 let b=dot(p,d)+earthR*d.z;let c=dot(p,p)+2.*earthR*p.z;let disc=b*b-c;
 if(disc<0.||b>=0.){return 0.;}
 return (c-layerLo)/(-b+sqrt(disc+layerLo));
}
fn upperTransfer(q:vec3f,r:vec3f,depth:i32,medium:i32)->bool{
 return hasPlanet()&&depth==0&&medium== -1&&upperWay(orbitPoint(q),orbitVector(r))>0.;
}
fn distantHit()->Hit{
 return Hit(54000.,-1,vec3f(0,1,0),vec3f(0),vec4f(1),vec4f(0),vec2f(0),0u,vec2f(0,1),vec2f(0));
}
// A shutter proposal is independent of occlusion. Use the same swept
// actor hierarchy for the primary ray in either expression of the pupil.
fn shutterInterval(origin:vec3f,d:vec3f)->vec3f{
 let p=origin+select(select(vec3f(0),rgb(30u),mapPupil()),rgb(552u),linkedLaunch());
 let id=1./(d+vec3f(1e-16));
 var best=vec3f(0);var j=0u;
 let end=u32(actors[0].x);
 while(j<end){
   let a=actors[1u+2u*j];let b=actors[2u+2u*j];
   let l=(a.xyz-p)*id;let r=(b.xyz-p)*id;
   if(max(.001,most(min(l,r)))>least(max(l,r))*1.000001){j=u32(a.w);continue;}
   j++;if(b.w==0.){continue;}
   let k=u32(b.w)/4u;
   let v=actors[k];let z=actors[k+1u];let prop=actors[k+2u];let m=actors[k+3u];
   let typeID=i32(v.w);
   if((typeID!=9&&typeID!=12&&typeID!=14&&typeID!=15&&typeID!=18)||
      (typeID==9&&prop.z>=120.&&prop.z<=128.)||all(m.xy==vec2f(0))){continue;}
   let tilt=select(vec2f(0,1),m.zw,(typeID==9||typeID==14||typeID==15)&&m.z!=0.);
   // What tumbles is met by chance alone.
   if(dot(tilt,tilt)>2.){continue;}
   let t=sweepSpan(p-v.xyz,d,z.xyz,vec3f(m.x,0,m.y)*u[36],z.w,prop.x,tilt.x,tilt.y);
   if(t.z>best.z||(t.z==best.z&&(t.x<best.x||(t.x==best.x&&t.y<best.y)))){best=t;}
 }
 return best;
}
// The X-ray view: nothing stops a ray but the ground. What it meets takes its part of it
// by Beer and Lambert's law, exp(-(mu/rho) * mass per square metre), so the masses on the
// way add up. The tube is as hard as that of a scanner for lorries, 6 MeV. NIST gives for
// it .00277 m2/kg in water and flesh, .00268 in concrete and glass, .00306 in iron. The
// three are kept apart, as a scanner at an airport tells them apart by two voltages.
//
// The scene knows surfaces. What stands behind them is taken from how such things are
// built: a house has floors of a quarter of a metre at the height of its storeys and walls
// between its rooms, a limb has a bone, a car body and a post are sheets round a hollow.
fn byRay()->bool{return u[2168]==5.;}
// Metres that a ray spends in slabs of the width w, one at every pitch from 0 up.
fn inSlabs(start:f32,along:f32,way:f32,pitch:f32,w:f32)->f32{
 let a=start/pitch;let b=(start+along*way)/pitch;
 if(abs(along)<.0005){return select(0.,way,fract(a)*pitch<w);}
 let F=floor(a)*w+min(fract(a)*pitch,w);let G=floor(b)*w+min(fract(b)*pitch,w);
 return abs(G-F)/abs(along);
}
// Of one thing: flesh, wood and cloth, then stone and glass, then metal, as optical depth.
fn rayMass(h:Hit,d:vec3f)->vec3f{
 let kind=h.kind;let code=i32(h.prop.w);let mapped=kind==1&&code==5;let word=i32(h.tilt.y);
 let made=select(select(-1,i32(h.prop.z)-200,kind==2||kind==7||kind==9||kind>20),word%128,mapped);
 let metal=(made>=25&&made<=39&&made!=29)||made==51||made==96||made==104||made==109;
 let soft=(made>=70&&made<=101)||made==21||made==22||made==24||made==48||made==49||(made>=52&&made<=54)||(made>=66&&made<=68)||made==106||made==108||made==111;
 let facing=max(.12,abs(dot(h.n,d)));var wood=0.;var stone=0.;var iron=0.;
 let D=intoSolid(h,d);let l=h.uv;var e=h.sz.xyz;
 if((kind==22||kind==24)&&(code&3)!=0){e=select(e.xzy,e.yxz,(code&3)==1);}
 var way=max(0.,least((e-l*select(vec3f(1.),vec3f(-1.),D<vec3f(0.)))/max(vec3f(.00001),abs(D))));
 if(kind==21){wood=30./facing;stone=60./facing;}
 else if(kind==2){if(metal){iron=12./facing;}else if(soft){wood=15./facing;}else{stone=60./facing;}}
 else if(kind==1){
   if(min(e.x,e.z)>.7&&e.y>1.2){
     var rise=select(0.,f32((word/4096)%128)/16.,mapped);if(rise<2.2){rise=3.2;}
     let floors=inSlabs(l.y+e.y,D.y,way,rise,.26);
     let rooms=inSlabs(l.x+e.x+.06,D.x,way,4.4,.12)+inSlabs(l.z+e.z+.06,D.z,way,5.2,.12);
     stone=2200.*(floors+.6*rooms+min(way,.5/facing));
     iron=150.*floors;wood=12.*way;
   }else{stone=2200.*way;}
 }else{
   let turned=kind==22||kind==24;let theme=h.prop.z;
   let r=select(least(e),min(h.sz.x,h.sz.z),turned);
   if(turned||kind==9||kind==12||kind==14||kind==15||kind==18){way=min(way,2.*r*facing);}
   if(kind==9&&(theme<126.||theme==129.||leafSheet(h.prop.w,i32(theme)))&&made<0){wood=.25/facing;}
   else if(kind==14||kind==15||(made>=79&&made<=87)||made==97||made==98||made==106){
     wood=1000.*way;
     // The bone lies in the axis of a limb.
     let off=r*r-.25*way*way;let bone=.09*r*r-off;
     if((kind==24||kind==14)&&r>.02&&bone>0.){stone=1700.*sqrt(bone);}
   }else if(kind==12){iron=900.*way;wood=500.*way;}
   else if(made==96||kind==10||kind==11){iron=15./facing+18.*way;wood=45.*way;}
   else if(metal||(kind==7&&made<0&&(theme==91.||theme==94.||theme==95.))||kind==19){iron=15600.*min(.5*way,.003/facing)+90.*way;wood=40.*way;}
   else if((made>=40&&made<=42)||theme==96.){stone=2500.*min(way,.006/facing);}
   else if(soft||kind==9||theme==93.){wood=select(560.,160.,made>=88&&made<=95)*way;}
   else{stone=2300.*min(way,.4+.3*way);}
 }
 return vec3f(.00277*wood,.00268*stone,.00306*iron);
}
// Two more ways that ask only where a ray ends, not what light is there: the call of a bat,
// and the strength of wifi and phones. optics/waves.h says what they mean and where the
// numbers are from.
fn echoOf(h:Hit,d:vec3f)->vec3f{
 let kind=h.kind;let made=select(-1,i32(h.prop.z)-200,kind==2||kind==7||kind==9||kind>20);
 let facing=abs(dot(h.n,d));var rough=.05;
 if(kind==9||kind==5||kind==16||kind==20){rough=.6;}
 else if(kind==14||kind==15||kind==24||(made>=79&&made<=106)){rough=.35;}
 else if(kind==0||kind==3){rough=.12;}
 else if(kind==4){rough=.004;}
 let back=rough*facing+(1.-rough)*exp(-(1.-facing*facing)/.03);let r=max(.1,h.t);
 let level=saturate((100.-6.0205999*log2(r)-2.*u[2172]*r+3.0103*log2(max(1e-9,back)))/100.);
 return vec3f(level,level*min(1.,r/25.),0.);
}
fn senderPlace(word:f32)->vec3f{
 let n=i32(abs(word))-1;
 return vec3f(u[2169],u[2170],u[2172])+.5*vec3f(f32(n&511),f32(n>>18),f32((n>>9)&511))-vec3f(128.,8.,128.);
}
fn senderPower(word:f32,at:vec3f)->f32{
 let place=senderPlace(word);let to=place-at;
 let wave=select(.123,.171,word<0.);let far=max(.3,length(to));
 let low=place.y+at.y-2.*u[2173];let image=sqrt(max(far*far,to.x*to.x+to.z*to.z+low*low));
 let angle=6.2831853*fract((image-far)/wave);let part=.5*far/image;let spread=wave/(12.5663706*far);
 return select(100.,50.,word<0.)*spread*spread*(1.+part*part-2.*part*cos(angle));
}
// Decibels that a thing takes.
fn radioLoss(h:Hit)->f32{
 let kind=h.kind;let made=select(-1,i32(h.prop.z)-200,kind==2||kind==7||kind==9||kind>20);
 if(kind==0||(kind>=3&&kind<=5)||kind==16||kind==20){return 28.;}
 if(kind==21||(kind==1&&h.sz.y>1.2)){return 14.2;}
 if(kind==9&&made<0){return .35;}
 if(kind==14||kind==15||kind==24||(made>=79&&made<=95)||made==97||made==98){return 2.;}
 if((kind>=10&&kind<=12)||kind==19||made==96||(made>=25&&made<=39&&made!=29)){return 4.;}
 return 3.;
}
// All senders of one sort together, and one of them by its share, to follow the way to it.
fn radioSum(at:vec3f,phones:bool)->vec2f{
 var all=0.;var chosen=0.;
 for(var i=2174;i<2198;i++){
   let word=u[i];
   if(word==0.||(word<0.)!=phones){continue;}
   let power=senderPower(word,at);
   all+=power;
   if(random()*all<power){chosen=word;}
 }
 return vec2f(all,chosen);
}
fn radioLevel(all:f32,loss:f32)->f32{return saturate((3.0103*log2(max(1e-12,all))-min(28.,loss)+95.)/75.);}
fn surfaceStep(q:vec3f,r:vec3f,depth:i32,medium:i32,limit:i32)->Event{
 var h=distantHit();
 // The X-ray goes on behind everything that it meets, and the radio goes on to its
 // sender. They use the one search of the district that all rays share.
 var at=q;var way=r;var reach=54000.;var mass=vec3f(0.);let through=byRay();let asks=u[2168]==8.||u[2168]==9.;
 var place=q;var stage=0;var steps=0;var all=0.;var loss=0.;
 for(var i=0;i<72;i++){
   h=distantHit();
   if(!hasPlanet()||(u[1801]>0.&&(through||asks||!upperTransfer(q,r,depth,medium)))){
     h=closestBounded(at,way,false,depth==0&&!through&&stage==0,reach,medium<= -3);
   }
   if(asks){
     if(stage==0){
       if(h.kind<0){break;}
       if(u[2168]==8.){mass=echoOf(h,r);break;}
       let n=select(-h.n,h.n,dot(r,h.n)<0.);
       place=q+r*h.t+n*.03;mass.z=.3+.7*max(0.,-dot(n,r));
     }else{
       if(h.kind>=0&&h.t<reach){
         loss+=radioLoss(h);at+=way*(h.t+.02);reach-=h.t+.02;steps++;
         if(steps<10&&reach>.05&&loss<28.){continue;}
       }
       if(stage==1){mass.x=radioLevel(all,loss);}else{mass.y=radioLevel(all,loss);break;}
     }
     // First to a sender of wifi, then to a phone.
     stage++;
     var sent=radioSum(place,stage==2);
     if(sent.x<=0.&&stage==1){stage=2;sent=radioSum(place,true);}
     if(sent.x<=0.){break;}
     all=sent.x;loss=0.;steps=0;at=place;way=senderPlace(sent.y)-place;reach=max(.01,length(way));way/=reach;
     continue;
   }
   if(!through||h.kind<0||h.kind==0||(h.kind>=3&&h.kind<=5)||h.kind==16||h.kind==20){break;}
   mass+=rayMass(h,r);
   if(most(mass)>40.){break;}
   at+=r*(h.t+.002);
 }
 if(through||asks){
   if(depth==0&&quick&&u[1033]>.5){firstLook=max(mass,vec3f(.0001));motionGuide=vec4f(0.);}
   return finishPath(mass);
 }
 return worldStepHit(q,r,depth,medium,limit,h);
}
fn preparePath(channel:i32){streetLighting();}
fn splitChannels()->bool{return false;}
