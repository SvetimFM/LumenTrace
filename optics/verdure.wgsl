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
