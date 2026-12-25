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
fn laidOut(id:u32)->bool{return aspect(id,@pu)>0.;}
// Lane lines are painted on asphalt and concrete only.
fn paintedGround(id:u32)->f32{return aspect(id,@lines);}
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
 let wood:bool=aspect(id,@ring)>0.;
 let block:bool=wood||aspect(id,@vein)>0.;
 let pv:f32=aspect(id,@pv);
 // Not bricks and small tiles, the beams of a frame, or tiles that overlap.
 let cut:bool=pv>.15&&aspect(id,@jv)<.02&&aspect(id,@lap)==0.;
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
   let unit:f32=max(aspect(id,@pu),aspect(id,@wave));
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
     ends=select(0.,1.,2.*axisOf(size,a)>1.25*aspect(id,@pu));
   }
   if(face==a){return placeOn(C,B,0.,1.,A,B,C,2,axisUnit(c,1.),axisUnit(b,1.),d,cosine,px);}
   if(face==b){return placeOn(A,C,ends,0.,A,B,C,1,axisUnit(a,1.),axisUnit(c,1.),d,cosine,px);}
   return placeOn(A,B,ends,1.,A,B,C,0,axisUnit(a,1.),axisUnit(b,1.),d,cosine,px);
 }
 if(face==1){
   return placeOn(axisOf(p,wide),axisOf(p,2-wide),jointed(cut,aspect(id,@pu),2.*axisOf(size,wide)),jointed(cut,pv,2.*axisOf(size,2-wide)),0.,0.,0.,0,axisUnit(wide,1.),axisUnit(2-wide,1.),d,cosine,px);
 }
 let side:f32=select(-1.,1.,axisOf(n,face)>=0.);
 let half:f32=size.x+size.z;
 let u:f32=select(select(3.*half,half,side>0.)-side*p.z,select(2.*half,0.,side>0.)+side*p.x,face==2);
 return placeOn(u,p.y+size.y-.5*pv,jointed(cut,aspect(id,@pu),2.*axisOf(size,2-face)),jointed(cut,pv,2.*size.y),0.,0.,0.,0,axisUnit(2-face,select(-side,side,face==2)),axisUnit(1,1.),d,cosine,px);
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
 let ring:f32=aspect(id,@ring);
 let pu:f32=aspect(id,@pu);
 let pv:f32=aspect(id,@pv);
 // The edge of a table top shows the board that lies there.
 var row:f32=0.;
 // The lap of a rolled tile follows its wave.
 var swell:f32=0.;
 let wave:f32=aspect(id,@wave);
 // Below 1: how round the backs of loose stones are. Above: crystals in a metre
 // of granite. A seventh of them are black mica, two sevenths grey quartz and
 // the rest feldspar.
 let stone:f32=aspect(id,@stone);
 if(stone>1.){
   let near:f32=1.-smoothstep(.3,1.3,stone*max(wu,wv));
   if(near>0.){
     let r:f32=plateProfile(at.u*stone+key,at.v*stone,0.,.00001,.00006,0.).x;
     tone+=near*select(.315,select(-.21,-.84,r<-.189),r<-.038);
   }
 }
 if(wave>0.){
   let near:f32=1.-smoothstep(.25,1.,wu/wave);
   let crest:f32=aspect(id,@crest);
   let skew:f32=aspect(id,@skew);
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
   let ju:f32=aspect(id,@ju)/pu;
   let jv:f32=aspect(id,@jv)/pv;
   let bond:f32=aspect(id,@bond);
   let vary:f32=aspect(id,@vary);
   let slope:f32=aspect(id,@slope);
   let weave:f32=aspect(id,@weave);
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
   }else if(aspect(id,@dome)>0.){
     let radius:f32=aspect(id,@dome);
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
     let split:f32=aspect(id,@split);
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
     let edge:f32=aspect(id,@edge);
     if(edge>0.){
       let cu:f32=1.-smoothstep(.3,1.2,wu/edge);
       let cv:f32=1.-smoothstep(.3,1.2,wv/edge);
       if(du>0.&&du<edge){gu+=cu*slope*(1.-du/edge)*select(-1.,1.,left<right);}
       if(dv>0.&&dv<edge){gv+=cv*slope*(1.-dv/edge)*select(-1.,1.,low<high);}
       lost+=.67*slope*slope*edge*((1.-cu*cu)/pu+(1.-cv*cv)/pv);
     }
     let lay:f32=2.*aspect(id,@lay);
     gu+=near*lay*(fract(r*173.1)-.5);
     gv+=near*lay*(fract(r*71.44)-.5);
     lost+=.083*lay*lay*(1.-near*near);
     // Every course leans out over the one below it. A sun from above lights
     // the boards a little more and leaves a shadow under each of them, a sun
     // from below lights their edges. Together they receive what a flat wall
     // does. The gap is dark for the light of the sky, and in the shadow anyway,
     // so it must not count twice where a pixel is wider.
     let lap:f32=aspect(id,@lap);
     if(lap>0.&&at.cv>0.){
       let lean:f32=max(-jv,min(8.,lap*fall));
       let above:f32=max(0.,lean);
       let gap:f32=1.-aspect(id,@jtone);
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
   tone-=aspect(id,@ringtone)*near*(late-.375);
   // Rays run from the heart outwards: lines on the end of a log, flecks on
   // the face of a board.
   let ray:f32=aspect(id,@ray);
   if(ray>0.){
     let around:f32=atan2(y,z)*190.;
     tone+=ray*(fieldRelief(around+31.*r,38.*at.a,max(190.*px*fan,select(38.*wu,0.,at.face==2))).x-.5);
   }
 }
 let vein:f32=aspect(id,@vein);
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
   tone+=aspect(id,@veintone)*(.018/(width*(1.+sq(field/width)))-.0843/sqrt(1.+2.15*blur+20.4*blur*blur));
 }
 let sharp:f32=aspect(id,@sharp);
 for(var i:i32=0;i<3;i++){
   let along:f32=aspect(id,@g1.u+4*i);
   if(along==0.){break;}
   let across:f32=aspect(id,@g1.v+4*i);
   // Fibres that run along the grain are pores on its cut end.
   let u:f32=select(along,across,at.face==2&&ring>0.);
   let px:f32=max(wu*u,wv*across);
   // Every size has a lattice of its own, turned by another angle. Otherwise
   // rows and squares show.
   let c:f32=select(.8,.28,i==1);
   let s:f32=select(.6,.96,i==1);
   let grit:vec3f=fieldRelief(c*at.u*u-s*at.v*across+13.*f32(i)+key,s*at.u*u+c*at.v*across,px);
   tone+=aspect(id,@g1.tone+4*i)*select(grit.x-.5,max(-.5,min(.5,sharp*(grit.x-.5))),i<2);
   let steep:f32=aspect(id,@g1.slope+4*i);
   gu+=steep*(c*grit.y+s*grit.z);
   gv+=steep*(c*grit.z-s*grit.y);
   lost+=.3*steep*steep*(1.-sq(1.-smoothstep(.26,1.5,px)));
 }
 // Years of rain and dust.
 let age:f32=aspect(id,@age);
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
fn worn(id:u32)->f32{return aspect(id,@age)/.18;}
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
   let band:f32=aspect(id,@band0+i32(max(0.,min(11.,(wavelength-397.)*.04))));
   return vec3f(band,band,band);
 }
 return vec3f(aspect(id,@red),aspect(id,@green),aspect(id,@blue));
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
 let swing:vec3f=bandValue(vec3f(1.+(tone-1.)*aspect(id,@tint.r),1.+(tone-1.)*aspect(id,@tint.g),1.+(tone-1.)*aspect(id,@tint.b)));
 var gap:vec3f=ink;
 let joint:f32=aspect(id,@joint);
 if(joint>0.){gap=rowInk(u32(joint));}
 let unit:f32=1.-f.seam;
 let seam:f32=f.seam*aspect(id,@jtone);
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
 let rough:f32=aspect(id,@rough);
 return select(0.,min(.5,sq(rough*rough)+lost),rough<.7);
}
fn lobeOf(id:u32,ink:vec3f,a2:f32)->Lobe{
 let f:f32=aspect(id,@f0);
 let a:f32=aspect(id,@a);
 let b:f32=aspect(id,@b);
 if(f<1.){return Lobe(vec3f(f,f,f),vec3f(a,a,a),vec3f(b,b,b),a2);}
 // A metal keeps both in rows of their own, one for each colour and band.
 return Lobe(ink,rowInk(u32(f)),rowInk(u32(f)+1u),a2);
}
// Metals and smooth surfaces show what stands around them. Where a rough one
// mirrors a few percent of it, the sky and the street stand in for the rest.
fn showsWorld(id:u32,a2:f32)->bool{return a2<.0005||aspect(id,@f0)>1.;}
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
fn flakesOf(id:u32)->f32{return max(0.,-aspect(id,@skew));}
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
