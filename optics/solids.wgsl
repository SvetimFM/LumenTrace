// A solid turned around its long axis: a pipe, a column, a cone, a chimney pot.
// Half extents: one radius, half the length, the other radius. The code says
// where the axis lies, how much narrower the far end is and how wide the hole:
// axis (0 y, 1 x, 2 z) + 4*round(63*taper) + 256*round(63*hole).
// brim: how close the next face is along the ray, 0 on an edge of a hull.
struct Turned{t:f32,n:vec3f,brim:f32}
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
