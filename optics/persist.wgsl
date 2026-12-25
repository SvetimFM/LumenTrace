// The picture that the screen keeps.
//
// A frame paints fewer pixels than it shows, and each time at slightly other
// places. Which surface a point shows is known exactly, and so is how that
// surface has moved since the last frame. So the picture of the last frame,
// moved along, still holds, and a frame only adds what its own points have
// seen. After a few frames every shown pixel has been sampled in many places.
// That is what a sensor does with everything finer than its pixels, too.
@group(0) @binding(1) var light:texture_2d<f32>;
@group(0) @binding(2) var tags:texture_2d<f32>;
@group(0) @binding(3) var look:texture_2d<f32>;
@group(0) @binding(4) var sight:texture_2d<f32>;
@group(0) @binding(5) var points:texture_2d<f32>;
@group(0) @binding(6) var past:texture_2d<f32>;
@group(0) @binding(7) var smoothly:sampler;
@group(0) @binding(8) var witness:texture_2d<f32>;
@group(0) @binding(9) var lastTags:texture_2d<f32>;
fn shownSize()->vec2f{return vec2f(u[1104],u[1105]);}
fn peak(c:vec3f)->f32{return max(c.x,max(c.y,c.z));}
// The points of this frame: light times look, and the distance. All means are
// taken as the print shows them. Else one lamp would outweigh all that lies
// around it, and its outline would stay ragged.
// The weights of six pixels in a row for a place between the third and the
// fourth: Lagrange's polynomial. The simpler cubic through four would cost a
// long pan twice as much detail.
fn six(f:vec2f)->array<vec2f,6>{
 let a=f+2.;let b=f+1.;let d=f-1.;let e=f-2.;let g=f-3.;
 let ab=a*b;let eg=e*g;let cd=f*d;
 return array<vec2f,6>(b*cd*eg/-120.,a*cd*eg/24.,ab*d*eg/-12.,ab*f*eg/12.,ab*cd*g/-24.,ab*cd*e/120.);
}
fn near(at:vec2f)->vec3f{return textureSampleLevel(past,smoothly,at,0.).rgb;}
// The kept picture between its pixels, in thirteen bilinear reads. The
// products of two outer weights are too small to count.
fn pictureAt(at:vec2f)->vec3f{
 let c=floor(at-.5)+.5;let f=at-c;
 if(all(abs(f-.5)>vec2f(.499))){return textureLoad(past,vec2i(at),0).rgb;}
 let size=shownSize();let w=six(f);
 let m=w[2]+w[3];let o=(c+w[3]/m)/size;
 let a=(c-1.)/size;let b=(c+2.)/size;let l=(c-2.)/size;let r=(c+3.)/size;
 let middle=near(o);
 let e0=near(vec2f(a.x,o.y));let e1=near(vec2f(b.x,o.y));let e2=near(vec2f(o.x,a.y));let e3=near(vec2f(o.x,b.y));
 let out=w[0]+w[5];let side=w[1]+w[4];
 var sum=middle*m.x*m.y+(e0*w[1].x+e1*w[4].x)*m.y+(e2*w[1].y+e3*w[4].y)*m.x;
 sum+=(near(vec2f(l.x,o.y))*w[0].x+near(vec2f(r.x,o.y))*w[5].x)*m.y+(near(vec2f(o.x,l.y))*w[0].y+near(vec2f(o.x,r.y))*w[5].y)*m.x;
 sum+=near(a)*w[1].x*w[1].y+near(b)*w[4].x*w[4].y+near(vec2f(b.x,a.y))*w[4].x*w[1].y+near(vec2f(a.x,b.y))*w[1].x*w[4].y;
 return max(vec3f(0.),sum/(1.-out.x*(out.y+side.y)-side.x*out.y));
}
// How much of a pattern four pixels long comes through that.
fn passes(at:vec2f)->vec2f{
 let f=fract(at-.5);let g=4.*f*(1.-f);
 return 1.-.05*g*g;
}
// Three numbers between 0 and 1 that no pattern of pixels or frames repeats.
fn chances(at:vec2f)->vec3f{
 let p=at+5.588238*f32(u32(u[1018])%64u);
 return fract(52.9829189*fract(vec3f(dot(p,vec2f(.06711056,.00583715)),dot(p,vec2f(.00583715,.06711056)),dot(p+19.7,vec2f(.0494,.0331)))));
}
// A small world costs little per ray: some glass above water, one flower. There
// a frame traces a coarse but complete grid instead of a list, and its points
// are all that is known of the surfaces.
@group(0) @binding(10) var<storage,read> exposure:array<vec4f>;
@group(0) @binding(12) var<storage,read> guides:array<vec2u>;
// What came by another surface is known from few rays. Points of the same
// surface close by share it (optics/motion.py does the same without a grid).
fn returned(f:vec4f)->vec3f{
 let part=unpack4x8unorm(u32(max(0.,-1.-f.a))).rgb;
 return min(f.rgb,.125*part/max(vec3f(1./255.),1.-part));
}
// Light as the print shows it and how far away the image is that a mirror or a
// lens shows (0 for none), then distance and surface. A distance below zero:
// the outline pass has painted this, and the ray holds the difference. Rays
// start at the front glass of a measured lens, but they aim at its entrance
// pupil further back.
fn pupil()->f32{return select(0.,u[1015],u[47]>.5);}
struct Traced{@location(0) light:vec4f,@location(1) tag:vec2f}
// Every surface of a mesh is painted, and rays only bring how much of the
// painted light arrives there (dist/outline-subject.wgsl).
fn glazed(name:f32)->bool{
 return u[1]>=7.&&u[1]<10.&&name>=64.;
}
@fragment fn unroll(@builtin(position) at:vec4f)->Traced{
 let p=vec2i(at.xy);let row=i32(u[1036]);let g=half4(guides[p.y*row+p.x]);
 var c=exposure[p.y*row+p.x];
 if(c.a==2.){return Traced(vec4f(c.rgb,g.z),vec2f(-max(g.x,.0001),g.y));}
 if(c.a<0.){
   let plant=u[1]==7.&&g.y>=64.;
   let slack=select(.021,.006,plant)*g.x+select(select(.0012,.000025,u[1]==9.),.000003,plant);
   var sum=vec4f(0.);var others=vec4f(0.);
   for(var i=0;i<25;i++){
     let o=vec2i(i%5-2,i/5-2);let q=p+o;
     if(any(q<vec2i(0))||any(q>=vec2i(size2()))){continue;}
     let f=exposure[q.y*row+q.x];
     if(f.a>-.99){continue;}
     let h=half4(guides[q.y*row+q.x]);
     let given=vec4f(returned(f),1.)/(1.+.16*f32(o.x*o.x+o.y*o.y));
     if(glazed(h.y)){others+=given;}
     if(h.y!=g.y||abs(h.x-g.x)>slack){continue;}
     sum+=given;
   }
   // Not every ray follows what a surface returns. A stem may have none.
   if(sum.a==0.&&glazed(g.y)){sum=others;}
   c=vec4f(c.rgb-returned(c)+sum.rgb/max(.0001,sum.a),1.);
 }
 if(glazed(g.y)){return Traced(vec4f(c.rgb,0.),g.xy);}
 return Traced(vec4f(c.rgb/(1.+u[1027]*peak(c.rgb)),select(g.z,0.,u[1]==7.)),
   g.xy);
}
// The surface at every pixel is known without any ray, and so is all that a
// formula can tell (dist/outline.wgsl). A pixel only listens to points on its
// own surface.
@group(0) @binding(13) var shape:texture_2d<f32>;
@group(0) @binding(14) var lastShape:texture_2d<f32>;
@group(0) @binding(15) var coat:texture_2d<f32>;
@group(0) @binding(16) var coatPlace:texture_2d<f32>;
fn shake()->vec2f{return vec2f(u[1114],u[1115]);}
// Solids, the water and the sky go by their names. The folds of one mesh are
// told apart by their distance. pitch: between two neighbours, at one metre.
fn same(a:vec2f,b:vec2f,pitch:f32)->bool{
 return a.y==b.y&&(u[1]<6.||a.y==0.||a.y==320.||abs(a.x-b.x)<=8.*pitch*min(a.x,b.x));
}
// The heads of flowers move, each by a known step (dist/temporal.js).
fn placed(p:vec2f)->Surface{
 let head=125+3*(i32(abs(p.y))%64);
 let moves=u[1]==7.&&p.y>=64.&&head>125&&head<=176;
 return surface(vec4f(p,select(vec2f(0.),vec2f(u[head],u[head+1]),moves)));
}
fn screenOf(now:bool)->Frame{
 var c=frame(select(1049,1040,now));
 c.scale/=select(u[1107],u[1106],now);c.size=shownSize();c.shift=vec2f(0.);
 return c;
}
// Where a point of the screen's plane was in the last frame, and its distance
// then. w: 0 for the sky, below 0 if something else was there.
// image: what a surface mirrors moves like something further away.
fn earlier(pos:vec2f,p:vec2f,image:f32)->vec3f{
 let s=placed(p);let far=p.x==0.;
 let now=screenOf(true);let last=screenOf(false);let d=sightline(pos,now);
 let depth=p.x+pupil()/dot(d,now.f);let at=select(select(depth,image,image!=0.),60000.,far);
 let shift=s.shift-pupil()*(now.f-last.f);
 // The image of a strong lens can lie behind the eye.
 var q=project(sign(at)*(d*at+shift),last);
 if(windowed()){q=vec3f(windowPast(pos,select(depth,0.,far),d,now,last),1.);}
 if(s.deformed||q.z<=0.||any(q.xy<vec2f(.5))||any(q.xy>shownSize()-.5)){return vec3f(q.xy,-1.);}
 let v=d*depth+shift;let away=length(v);
 let then=vec2f(select(away-pupil()*away/dot(v,last.f),0.,far),p.y);
 let base=clamp(floor(q.xy-vec2f(u[1116],u[1117])-.5)+1.,vec2f(1.),shownSize()-1.)/shownSize();
 let distances=textureGather(0,lastShape,smoothly,base);let names=textureGather(1,lastShape,smoothly,base);
 for(var i=0;i<4;i++){
   if(same(vec2f(distances[i],names[i]),then,2.*u[1107]/u[1112])){return vec3f(q.xy,then.x);}
 }
 return vec3f(q.xy,-1.);
}
// What the kept picture says at the places where the rays of this frame met
// the same surfaces.
@fragment fn confront(@builtin(position) at:vec4f)->@location(0) vec4f{
 let tag=textureLoad(tags,vec2i(at.xy),0).xy;
 if(!flag(64u)||u[1039]<.5||tag.x<0.||glazed(tag.y)){return vec4f(0.);}
 let q=earlier((at.xy+vec2f(u[1034],u[1035])-.5*size2())/u[1106]+.5*shownSize(),tag,textureLoad(light,vec2i(at.xy),0).a);
 if(q.z<0.){return vec4f(0.);}
 return vec4f(near((q.xy-vec2f(u[1116],u[1117]))/shownSize()),1.);
}
// Around every point: the range of colours on its surface, and whether the
// kept picture may leave it. What the points do not show has gone, or they
// have missed it: a thin line falls between them in most frames. So ask what
// the kept picture says at the very places where they did look. It is out of
// date if the step between the two is larger than its own scatter allows, or
// if it tells the points apart much worse than their mean.
struct Survey{@location(0) least:vec4f,@location(1) greatest:vec4f}
@fragment fn survey(@builtin(position) at:vec4f)->Survey{
 let p=vec2i(at.xy);let last=vec2i(size2())-1;let own=textureLoad(tags,p,0).xy;
 var low=vec3f(1.e9);var high=vec3f(-1.e9);var mean=vec3f(0.);var square=vec3f(0.);var count=0.;
 var told=vec4f(0.);var fresh=vec3f(0.);var pair=0.;var spreadThere=0.;var spreadHere=0.;
 for(var i=0;i<9;i++){
   let q=p+vec2i(i%3-1,i/3-1);
   if(any(q<vec2i(0))||any(q>last)||!same(textureLoad(tags,q,0).xy,own,1.4/u[1061])){continue;}
   let c=textureLoad(light,q,0).rgb;let o=textureLoad(witness,q,0);
   low=min(low,c);high=max(high,c);mean+=c;square+=c*c;count+=1.;
   told+=o;fresh+=o.a*c;pair+=dot(o.rgb,c);spreadThere+=dot(o.rgb,o.rgb);spreadHere+=o.a*dot(c,c);
 }
 mean/=count;
 let spread=1.25*sqrt(max(vec3f(0.),square/count-mean*mean));
 var holds=0.;
 if(told.a>3.5){
   let step=(fresh-told.rgb)/told.a;
   let off=max(0.,spreadHere-2.*pair+spreadThere);
   let scatter=max(0.,off/told.a-dot(step,step));
   let sure=sqrt(dot(step,step)/(scatter/told.a+.000012));
   let own=max(0.,spreadHere-dot(fresh,fresh)/told.a);
   holds=(1.-smoothstep(3.,5.,sure))*(1.-smoothstep(1.8,3.,(off+.00008)/(own+.00008)));
 }
 return Survey(vec4f(max(low,mean-spread),holds),vec4f(min(high,mean+spread),count));
}
@group(0) @binding(12) var least:texture_2d<f32>;
@group(0) @binding(11) var greatest:texture_2d<f32>;
// Water that mirrors a ball goes by the name of the ball. It is all one surface.
fn alike(a:f32,b:f32)->bool{return a==b||(a>=320.&&a<384.&&b>=320.&&b<384.);}
// The lens spreads what lies there over so many pixels that nobody can tell
// how sharp it was.
fn spreadOut(z:f32)->bool{
 return u[1126]*u[1061]/u[1106]*abs(1.-select(u[35]/max(.02,z),0.,z==0.))>4.;
}
@fragment fn restore(@builtin(position) at:vec4f)->@location(0) vec4f{
 let p=vec2i(at.xy);let edge=vec2i(shownSize())-1;let fine=1.5*u[1106]/u[1061];
 let own=textureLoad(shape,p,0).xy;let spot=at.xy+shake()-.5*shownSize();
 // The painted points around. There is paint for the sky, for water, and for
 // all that stands in a studio or grows in a garden.
 var share=u[1120];let sheet=vec2f(u[1118],u[1119]);
 var here=spot*share+.5*sheet-vec2f(u[1121],u[1122])-.5;
 var base=clamp(vec2i(floor(here)),vec2i(0),vec2i(sheet)-2);
 // In the order in which the four come.
 let corner=array<vec2i,4>(vec2i(0,1),vec2i(1,1),vec2i(1,0),vec2i(0,0));
 var kin=array<bool,4>();var image=0.;let painted=u[1]<10.||u[1]==13.||own.y==0.||own.y==320.;
 var images=vec4f(0.);var alone=true;
 if(painted){
   let middle=(vec2f(base)+1.)/sheet;
   images=textureGather(0,coatPlace,smoothly,middle);let names=textureGather(1,coatPlace,smoothly,middle);
   for(var i=0;i<4;i++){
     let body=glazed(names[i]);let g=vec2f(images[i],names[i]);
     if(body){kin[i]=same(g,own,fine);images[i]=0.;}else{kin[i]=alike(g.y,own.y);}
     alone=alone&&kin[i];
   }
 }
 // At an outline a pixel holds a bit of both sides. It moves with the one in
 // front, and what it has seen so far may lie anywhere between the two.
 var front=own;var mixed=false;
 if(!painted||!alone){
   for(var i=0;i<4;i++){
     let q=clamp(p+vec2i(select(i-1,0,(i&1)==1),select(0,i-2,(i&1)==1)),vec2i(0),edge);
     let o=textureLoad(shape,q,0).xy;
     if(!same(o,own,fine)){mixed=true;if(o.x!=0.&&(front.x==0.||o.x<front.x)){front=o;}}
   }
 }
 // Their colours, and how far from here they looked, in pixels.
 var color:array<vec3f,4>;var gaps=vec4f(1.e9);var best=1.e9;var worth=0.;
 var low=vec3f(1.e9);var high=vec3f(-1.e9);
 var spare=vec4f(0.);var close=1.e9;var trust=1.;
 if(painted){
   for(var i=0;i<4;i++){
     if(!kin[i]&&!mixed){continue;}
     let q=base+corner[i];let c=textureLoad(coat,q,0);if(c.a<.2){continue;}
     let gap=(vec2f(q)-here)/share;let d=dot(gap,gap);let v=c.rgb*c.rgb/u[1027];
     low=min(low,v);high=max(high,v);
     if(d<close){close=d;spare=vec4f(v,1.);}
     if(kin[i]){
       color[i]=v;gaps[i]=d;worth=max(worth,c.a);
       if(d<best){best=d;image=images[i];}
     }
   }
   // A light without any pattern needs no memory.
   if(worth>.9&&!mixed&&!glazed(own.y)&&u[1027]*peak(high-low)<.006){return vec4f(.5*(low+high),alphaOf(Ledger(6.,vec2f(1.)),vec3f(.5)));}
   // How much light arrives is known from few rays. In a soft shadow they
   // disagree, and only many frames together tell.
   if(glazed(own.y)&&low.x<=high.x){
     let doubt=select(select(.1,.3,worth>.5),.8,worth>.9);
     low*=1.-doubt;high=min(high*(1.+doubt),vec3f(.999/u[1027]));
   }
   // The first rays around a wet pane do not know it better than a picture.
   if(u[1]==13.&&worth<.5&&worth>0.){trust=.15;low*=.4;high=min(2.5*high,vec3f(.999/u[1027]));}
 }
 var holds=0.;
 if(best==1.e9){
   // What the rays brought. In paint they only hold a difference.
   share=u[1106];worth=0.;
   let size=size2();here=spot*share+.5*size-vec2f(u[1034],u[1035])-.5;
   base=vec2i(floor(here));let last=vec2i(size)-1;var mine=base;
   for(var i=0;i<4;i++){
     let q=clamp(base+vec2i(i&1,i>>1),vec2i(0),last);
     let g=textureLoad(tags,q,0).xy;if(g.x<0.||glazed(g.y)){continue;}
     let v=(vec2f(q)-here)/share;let d=dot(v,v);let kin=same(g,own,1.4/u[1061]);
     if(!kin&&!mixed&&d>=close){continue;}
     let c=textureLoad(light,q,0);if(d<close){close=d;spare=vec4f(c.rgb,1.);}
     if(kin){color[i]=c.rgb;gaps[i]=d;if(d<best){best=d;mine=q;image=c.a;}}
     if(mixed){low=min(low,textureLoad(least,q,0).rgb);high=max(high,textureLoad(greatest,q,0).rgb);}
   }
   if(!mixed&&best<1.e9){let a=textureLoad(least,mine,0);low=a.rgb;high=textureLoad(greatest,mine,0).rgb;holds=a.a;}
 }
 var n=0.;var old=vec3f(0.);var left=vec2f(1.);
 if(flag(64u)&&u[1039]>.5){
   let q=earlier(at.xy+shake(),front,select(0.,image,best<1.e9&&alike(front.y,own.y)));
   if(q.z>=0.){
     let was=q.xy-shake();
     let book=ledgerOf(textureLoad(past,clamp(vec2i(was),vec2i(0),edge),0).a);
     n=min(book.n,min(6.,2.*placed(front).life));left=book.left;
     // No detail to keep: the paint hardly changes, or the lens blurs it.
     if((worth>0.&&!mixed&&u[1027]*peak(high-low)<.02)||spreadOut(front.x)){old=near(was/shownSize());}
     else{old=pictureAt(was);left*=passes(was);}
     if(high.x>=low.x){
       let middle=.5*(low+high);let over=peak(abs(old-middle)/(.5*(high-low)+.0005));
       if(over>1.){old=mix(middle+(old-middle)/over,old,holds);n*=select(.3+.7*holds,.7,worth>0.);}
     }
   }
 }
 // As long as little is known, a point speaks for all pixels around it. The
 // more a pixel has seen, the closer a point must come to count.
 let reach=5.8*mix(share*share,1.,n/(n+3.));
 var sum=vec4f(0.);
 for(var i=0;i<4;i++){if(gaps[i]<1.e9){sum+=trust*(exp2(-reach*gaps[i])+1.e-6)*vec4f(color[i],1.);}}
 // Both sides of an outline count for as much as they cover.
 if(mixed&&sum.a>0.){sum/=sum.a;}
 // Too thin for the points of this frame. Until one meets it, it stays as it was.
 if(sum.a+n<=0.){sum=.02*select(vec4f(select(.5*(low+high),vec3f(0.),low.x>high.x),1.),spare,spare.a>0.);}
 let all=n+sum.a;
 let book=Ledger(min(6.,all),(left*n+exp(-.89/reach)*sum.a)/all);
 let chance=chances(at.xy);
 return vec4f(asHalf((old*n+sum.rgb)/all,chance.z),alphaOf(book,chance));
}
// The clouds of a place seen from above (fore in optics/sight.wgsl), and what they leave
// of the light from below. How far away they are at a point, or nothing if there are none.
@group(0) @binding(10) var fore:texture_2d<f32>;
fn clearing(p:vec2i)->f32{
 let size=vec2f(textureDimensions(fore));
 return textureSampleLevel(fore,smoothly,(vec2f(p)+.5)/(round(size2().x/size.x)*size),0.).a;
}
fn cloudsAt(p:vec2i,z:f32)->f32{
 // One sees them move by their outlines, and they are widest at about a quarter of their
 // height (cloudSegment in dist/viewfinder.wgsl).
 let drop=u[31]-u[29]*u[1041]-(1485.-598.*u[49]);
 if(textureDimensions(fore).x<2u||z<=0.||drop<=0.){return 0.;}
 let way=drop/(metres()*max(1.e-6,-sightline(vec2f(p)+.5,frame(1040)).y));
 return select(0.,way,way<z);
}
// They move past the eye faster than what lies under them: that goes with one over the
// distance. share: how much of a pixel goes with them.
fn between(z:f32,way:f32,share:f32)->f32{return 1./mix(1./z,1./way,share);}
// The planet's own ground and water (planetName, lakeName in dist/viewfinder.wgsl).
fn worldly(name:f32)->bool{return name==1856.||name==1728.;}
struct Point{@location(0) seen:vec4f,@location(1) kept:vec4f}
@fragment fn develop(@builtin(position) at:vec4f)->Point{
 let p=vec2i(at.xy);let tag=textureLoad(tags,p,0).xy;
 var c=textureLoad(light,p,0).rgb;
 if(flag(2u)&&!bare(tag.y)){c*=lookFrom(textureLoad(look,p,0).rgb*1023.);}
 var old=vec4f(0.);
 if(flag(64u)&&u[1039]>.5){
   let ground=textureLoad(sight,p,0);
   let s=surface(vec4f(abs(tag.x),tag.y,select(vec2f(0.),ground.zw,ground.y==tag.y)));
   var z=abs(tag.x);let way=cloudsAt(p,z);
   if(way>0.){z=between(z,way,1.-clearing(p));}
   let q=before(at.xy,z,s);
   let spot=(q.xy+vec2f(u[1110],u[1111])-.5*size1())/u[1107]+.5*shownSize();
   if(!s.deformed&&q.z>0.&&all(spot>vec2f(0.))&&all(spot<shownSize())){
     // It was hidden if all points around that place met something nearer. A
     // thin bar may simply have fallen between them. The planet hides no part of
     // itself: a cloud over it, which looks closer, belongs to the same picture.
     let base=vec2i(floor(q.xy-.5));var far=0.;
     for(var i=0;i<4;i++){
       let o=textureLoad(lastTags,texelIn(base+vec2i(i&1,i>>1)),0).xy;let z=abs(o.x);
       far=max(far,select(z,1.e9,z==0.||(worldly(tag.y)&&worldly(o.y))));
     }
     if(far>=select(q.w*(1.-s.band)-s.bias,1.e8,q.w==0.)){old=vec4f(near(spot/shownSize()),1.);}
   }
 }
 return Point(vec4f(c/(1.+u[1027]*peak(c)),select(abs(tag.x),60000.,tag.x==0.)),old);
}
@fragment fn fragment(@builtin(position) at:vec4f)->@location(0) vec4f{
 let ratio=u[1106];
 let here=(at.xy-.5*shownSize())*ratio+.5*size2()-vec2f(u[1034],u[1035]);
 let last=vec2i(size2())-vec2i(1);
 let p=clamp(vec2i(floor(here)),vec2i(0),last);
 var seen=array<vec4f,9>();
 var mean=vec3f(0.);var square=vec3f(0.);var low=vec3f(1.e9);var high=vec3f(0.);
 var near=1.e9;var front=p;
 var told=vec4f(0.);var same=vec3f(0.);var pair=0.;var spreadThere=0.;var spreadHere=0.;
 for(var i=0;i<9;i++){
   let q=clamp(p+vec2i(i%3-1,i/3-1),vec2i(0),last);
   let c=textureLoad(points,q,0);
   let gap=(vec2f(q)+.5-here)/ratio;
   seen[i]=vec4f(c.rgb,dot(gap,gap));
   mean+=c.rgb;square+=c.rgb*c.rgb;low=min(low,c.rgb);high=max(high,c.rgb);
   let o=textureLoad(witness,q,0);
   told+=o;same+=o.a*c.rgb;pair+=dot(o.rgb,c.rgb);spreadThere+=dot(o.rgb,o.rgb);spreadHere+=o.a*dot(c.rgb,c.rgb);
   if(c.a<near&&max(abs(gap.x),abs(gap.y))<.5/ratio+.5){near=c.a;front=q;}
 }
 // An outline moves with what stands in front, as far as the pixel reaches into its
 // area. What lies beside it does not. Within one surface there is no outline, and
 // every pixel goes where its own place goes: near the edge of the Earth, or on a road
 // that runs away from the eye, its closest neighbour moves faster.
 if(textureLoad(tags,p,0).y==textureLoad(tags,front,0).y){front=p;}
 var n=0.;var old=vec3f(0.);var left=vec2f(1.);
 if(flag(64u)&&u[1039]>.5){
   let tag=textureLoad(tags,front,0).xy;let ground=textureLoad(sight,front,0);
   let s=surface(vec4f(abs(tag.x),tag.y,select(vec2f(0.),ground.zw,ground.y==tag.y)));
   var z=abs(tag.x);let way=cloudsAt(front,z);
   if(way>0.){
     // A thin cloud over a town: does what one sees here follow the one or the other?
     // Ask how much of the pattern around this pixel the cloud alone explains.
     var a=vec4f(0.);
     for(var i=0;i<9;i++){
       let l=dot(seen[i].rgb,vec3f(1.));let c=clearing(clamp(p+vec2i(i%3-1,i/3-1),vec2i(0),last));
       a+=vec4f(c,c*c,l*c,l*l);
     }
     let light=dot(mean,vec3f(1.))/9.;a/=9.;let both=a.z-a.x*light;
     let known=both*both/((a.y-a.x*a.x+.00001)*(a.w-light*light+.00001));
     z=between(z,way,smoothstep(.5,.9,known));
   }
   let q=before(here,z,s);
   let spot=(q.xy+vec2f(u[1110],u[1111])-.5*size1())/u[1107]+.5*shownSize();
   if(!s.deformed&&q.z>0.&&all(spot>vec2f(0.))&&all(spot<shownSize())){
     let book=ledgerOf(textureLoad(past,vec2i(spot),0).a);
     old=pictureAt(spot);n=min(book.n,min(6.,2.*s.life))*textureLoad(witness,front,0).a;left=book.left*passes(spot);
     mean/=9.;
     let spread=1.25*sqrt(max(vec3f(0.),square/9.-mean*mean));
     let least=max(low,mean-spread);let greatest=min(high,mean+spread);
     let middle=.5*(least+greatest);let extent=.5*(greatest-least)+.0005;
     let over=peak(abs(old-middle)/extent);
     if(over>1.&&n>0.){
       // What the points around do not show has gone, or they have missed it: a
       // thin line falls between them in most frames. So ask what the kept
       // picture says at the very places where they did look. It is out of
       // date if the step between the two is larger than its own scatter
       // allows, or if it tells the points apart much worse than their mean.
       var holds=0.;
       if(told.a>3.5){
         let step=(same-told.rgb)/told.a;
         let off=max(0.,spreadHere-2.*pair+spreadThere);
         let scatter=max(0.,off/told.a-dot(step,step));
         let sure=sqrt(dot(step,step)/(scatter/told.a+.000012));
         let own=max(0.,spreadHere-dot(same,same)/told.a);
         holds=(1.-smoothstep(3.,5.,sure))*(1.-smoothstep(1.8,3.,(off+.00008)/(own+.00008)));
       }
       old=mix(middle+(old-middle)/over,old,holds);
       n*=.3+.7*holds;
     }
   }
 }
 // As long as little is known, a point speaks for all pixels around it. The
 // more a pixel has seen, the closer a point must come to count. So a new
 // outline starts soft and grows sharp, and never breaks into dots.
 let reach=5.8*mix(ratio*ratio,1.,n/(n+3.));
 var sum=vec4f(1.e-6*mean/9.,1.e-6);
 for(var i=0;i<9;i++){let w=exp2(-reach*seen[i].w);sum+=w*vec4f(seen[i].rgb,1.);}
 let all=n+sum.a;
 let book=Ledger(min(6.,all),(left*n+exp(-.89/reach)*sum.a)/all);
 let chance=chances(at.xy);
 return vec4f(asHalf((old*n+sum.rgb)/all,chance.z),alphaOf(book,chance));
}

// A beam puts an even grid of readings on the film, alone or with some light.
// Nothing moves in its picture but the window onto the place, so all of the
// last picture still holds, and every reading counts as much as the others.
// Only a fast zoom outgrows the pixels in which the old ones were taken.
const readings=16.;
fn lasting()->f32{
 let scale=sqrt(abs(u[1140]*u[1143]-u[1141]*u[1142]));
 return min(readings,.3/max(.0001,-log(max(.0001,scale))));
}
@fragment fn scan(@builtin(position) at:vec4f)->@location(0) vec4f{
 let share=u[1106];let size=size2();
 var n=0.;var old=vec3f(0.);var left=vec2f(1.);
 if(flag(64u)&&u[1039]>.5&&windowed()){
   let side=max(shownSize().x,shownSize().y);
   let was=.5*shownSize()+side*through((at.xy-.5*shownSize())/side,u[1146]);
   if(all(was>=vec2f(.5))&&all(was<=shownSize()-.5)){
     let book=ledgerOf(textureLoad(past,vec2i(was),0).a);
     n=min(book.n,lasting());left=book.left*passes(was);
     let c=pictureAt(was);old=c/max(.0004,1.-u[1027]*peak(c));
   }
 }
 let here=(at.xy-.5*shownSize())*share+.5*size-vec2f(u[1034],u[1035])-.5;
 let base=vec2i(floor(here));let reach=5.8*mix(share*share,1.,n/(n+3.));
 var sum=vec4f(0.);
 for(var i=0;i<4;i++){
   let q=clamp(base+vec2i(i&1,i>>1),vec2i(0),vec2i(size)-1);let gap=(vec2f(q)-here)/share;
   sum+=(exp2(-reach*dot(gap,gap))+1.e-6)*vec4f(exposure[q.y*i32(size.x)+q.x].rgb,1.);
 }
 let all=n+sum.a;let c=(old*n+sum.rgb)/all;
 let chance=chances(at.xy);
 return vec4f(asHalf(c/(1.+u[1027]*peak(c)),chance.z),alphaOf(Ledger(min(readings,all),(left*n+exp(-.89/reach)*sum.a)/all),chance));
}

// A finished still exposure is the best picture of the view it shows, so the
// next move starts from it. Where the iris blurs, the still holds the blur
// already, and what the screen keeps is sharp: there the kept picture stays.
struct Finished{samples:f32,adaptive:f32,width:f32,height:f32}
@group(0) @binding(11) var<uniform> finished:Finished;
@fragment fn take(@builtin(position) at:vec4f)->@location(0) vec4f{
 let p=vec2u(at.xy);let old=textureLoad(past,p,0);
 let sum=exposure[p.y*u32(finished.width)+p.x];
 let n=select(finished.samples,sum.w,finished.adaptive>.5);
 let aside=at.xy-.5*shownSize();
 let whole=flag(256u);let here=select(vec2i(floor(aside*u[1107]+.5*size1()-vec2f(u[1110],u[1111]))),vec2i(at.xy),whole);
 let scale=u[1112]/u[1107];var blur=0.;
 for(var i=0;i<9;i++){
   let q=here+vec2i(i%3-1,i/3-1);
   let far=metres()*abs(textureLoad(lastTags,select(texelIn(q),clamp(q,vec2i(0),vec2i(shownSize())-1),whole),0).x);
   let z=far/sqrt(1.+dot(aside,aside)/sq(scale));
   blur=max(blur,abs(select(1./max(.02,z),0.,far==0.)-1./u[35]));
 }
 if(n<4.||.0005*min(u[33],950.*u[35])*scale/u[34]*blur>.6){return old;}
 let c=sum.rgb/n;
 return vec4f(c/(1.+u[1027]*peak(c)),alphaOf(Ledger(select(6.,readings,u[1373]<1.&&u[1372]>0.),vec2f(1.)),vec3f(.5)));
}
