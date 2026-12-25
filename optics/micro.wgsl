// What a substance is made of, one level inside the other. dist/ladder.js says
// what the levels are and dist/micro.js sends those within reach of the film.
// Light and electrons draw them with the same code, so nothing changes its
// shape where one hands over to the other. u[1314] is where the records
// begin, u[1315] their number. One record, 28 words:
//  0 form  1 pitch, um  2 height of a cell over its width  3,4 turn
//  5,6 the picked place in its cell  7,8 that cell  9 key
//  10..13 numbers of the form  14 relief  15 weight of slopes  16 of colour
//  17..19 colour of the body  20..22 colour of the rest  23 lies over what is below
//  24 inside the body of this record, or outside if negative  25 spread of colour  26 echo of electrons  27 mass
struct Matter{gx:f32,gy:f32,r:f32,g:f32,b:f32,open:f32,mass:f32,rough:f32}
struct Rung{part:f32,gx:f32,gy:f32,inner:f32,shade:f32,code:u32}
struct Cleft{edge:f32,ex:f32,ey:f32,cx:f32,cy:f32,code:u32}
// Value noise and its slope on whole cells. The next cell continues the same
// field, so there is no seam to hide.
fn groundNoise(x:f32,y:f32,ox:u32,oy:u32,key:u32)->vec3f{
 let i:f32=floor(x);
 let j:f32=floor(y);
 let a:f32=x-i;
 let b:f32=y-j;
 let h:u32=key+(ox+u32(i32(i)))*0x68753931u+(oy+u32(i32(j)))*0xbc1aa2d7u;
 let p:f32=unit(h);
 let q:f32=unit(h+0x68753931u)-p;
 let r:f32=unit(h+0xbc1aa2d7u)-p;
 let k:f32=unit(h+0x248fdc08u)-p-q-r;
 let s:f32=a*a*(3.-2.*a);
 let t:f32=b*b*(3.-2.*b);
 return vec3f(p+q*s+r*t+k*s*t-.5,6.*a*(1.-a)*(q+k*t),6.*b*(1.-b)*(r+k*s));
}
// The nearest grain, the distance to its boundary and the way into it.
fn facetCell(x:f32,y:f32,ox:u32,oy:u32,key:u32,jitter:f32)->Cleft{
 let ix:f32=floor(x+.5);
 let iy:f32=floor(y+.5);
 var a:f32=9.;
 var b:f32=9.;
 var ax:f32=0.;
 var ay:f32=0.;
 var bx:f32=0.;
 var by:f32=0.;
 var code:u32=0u;
 for(var j:i32=-1;j<=1;j++){
   for(var i:i32=-1;i<=1;i++){
     let h:u32=hash32(key+(ox+u32(i32(ix)+i))*0x2ab2643bu+(oy+u32(i32(iy)+j))*0xc2b2ae35u);
     let dx:f32=x-ix-f32(i)-jitter*(f32(h&2047u)*.00048828125-.5);
     let dy:f32=y-iy-f32(j)-jitter*(f32((h>>11u)&2047u)*.00048828125-.5);
     let d:f32=dx*dx+dy*dy;
     if(d<a){
       b=a;bx=ax;by=ay;a=d;ax=dx;ay=dy;code=h;
     }else if(d<b){b=d;bx=dx;by=dy;}
   }
 }
 let r:f32=1./sqrt(sq(ax-bx)+sq(ay-by)+.0000001);
 return Cleft(.5*r*(b-a),(bx-ax)*r,(by-ay)*r,ax,ay,hash32(code));
}
fn dice(code:u32,k:u32)->f32{return f32((code>>k)&255u)/255.;}
// Grains, plates and cells: a wall between neighbours, a round or tilted face.
fn rungCells(r:u32,x:f32,y:f32,ox:u32,oy:u32,key:u32,s:f32)->Rung{
 let c:Cleft=facetCell(x,y,ox,oy,key,u[r+13u]);
 let wall:f32=u[r+10u];
 let soft:f32=max(s,.25*wall);
 let part:f32=1.-smoothstep(.5*wall-.5*soft,.5*wall+soft,c.edge);
 let groove:f32=exp(-c.edge/(wall+.03+.5*s));
 let tilt:f32=u[r+12u];
 return Rung(part,groove*c.ex-u[r+11u]*c.cx+tilt*(dice(c.code,0u)-.5),groove*c.ey-u[r+11u]*c.cy+tilt*(dice(c.code,8u)-.5),1.-part,1.-.55*part,c.code);
}
// One round body in a cell of its parent, or in some cells of its own.
fn rungCore(r:u32,x:f32,y:f32,ox:u32,oy:u32,key:u32,s:f32)->Rung{
 let c:Cleft=facetCell(x,y,ox,oy,key,u[r+13u]);
 if(dice(c.code,16u)>u[r+11u]){return Rung(1.,0.,0.,0.,1.,c.code);}
 let size:f32=u[r+10u]*(.82+.36*dice(c.code,24u));
 let d:f32=sqrt(c.cx*c.cx+c.cy*c.cy);
 // No body reaches over the border of its cell.
 let edge:f32=min(size-d,c.edge);
 let soft:f32=.5*max(s,.06*size);
 let inside:f32=smoothstep(-soft,soft,edge);
 let dome:f32=u[r+12u]*inside/sqrt(max(.12*size*size,1.1*size*size-d*d));
 // Less of a round body lies in the way of a ray near its rim.
 let rim:f32=min(1.,sq(d/size));
 return Rung(1.-inside,-dome*c.cx,-dome*c.cy,inside,(1.-.18*inside*rim)*(1.-.35*(1.-inside)*exp(min(0.,edge)/(.25*size))),c.code);
}
// Strands side by side, each on its own winding way. Beds of them lie crosswise.
fn rungStrand(r:u32,x:f32,y:f32,ox:u32,oy:u32,key:u32,s:f32)->Rung{
 let i:f32=floor(x);
 let line:u32=ox+u32(i32(i));
 let code:u32=hash32(key+line*0x9e3779b1u);
 if(dice(code,0u)>u[r+11u]){return Rung(1.,0.,0.,0.,1.,code);}
 let way:vec3f=groundNoise(y,.5,oy,line,key+417u);
 let wide:f32=u[r+10u]*(.7+.6*dice(code,8u));
 let room:f32=max(0.,1.-2.*wide);
 let d:f32=x-i-.5-room*(.3*(dice(code,16u)-.5)+.7*way.x);
 let soft:f32=.5*max(s,.05*wide);
 let inside:f32=1.-smoothstep(wide-soft,wide+soft,abs(d));
 let q:f32=max(.06,1.-sq(d/wide));
 var gx:f32=-inside*d/(wide*sqrt(q));
 var gy:f32=0.;
 var part:f32=1.-inside;
 // Rings along a fibril, as collagen has them.
 if(u[r+12u]>0.){
   let bands:f32=u[r+12u];
   let turn:f32=6.2831853*fract(y*bands);
   let fade:f32=1.-smoothstep(.15,.5,s*bands/max(.05,u[r+2u]));
   gy=.35*fade*inside*sin(turn);
   gx=gx*(1.+.2*fade*cos(turn));
 }
 let shade:f32=1.-.5*(1.-inside)*exp(-max(0.,abs(d)-wide)/(.45*wide));
 return Rung(part,gx,gy,inside,shade*(1.-.4*inside*sq(d/wide)),code);
}
// Rows and columns: wood in its long cells, dots of a screen, lines of a chip.
fn rungGrid(r:u32,x:f32,y:f32,ox:u32,oy:u32,key:u32,s:f32)->Rung{
 let i:f32=floor(x);
 let column:u32=ox+u32(i32(i));
 let shift:f32=u[r+11u]*unit(key+column*0x68753931u);
 let j:f32=floor(y+shift);
 let a:f32=x-i-.5;
 let b:f32=y+shift-j-.5;
 let code:u32=hash32(key+column*0x2ab2643bu+(oy+u32(i32(j)))*0xc2b2ae35u);
 let tall:f32=u[r+2u];
 // Rounded corners, measured in widths of a cell.
 let corner:f32=u[r+13u];
 let wall:f32=.5*u[r+10u];
 let ex:f32=abs(a)-(.5-wall-corner);
 let ey:f32=(abs(b)-.5)*tall+wall+corner;
 let far:f32=sqrt(sq(max(0.,ex))+sq(max(0.,ey)))+min(0.,max(ex,ey))-corner;
 let soft:f32=.5*max(s,.15*wall);
 let inside:f32=1.-smoothstep(-soft,soft,far);
 var tag:u32=code;
 if(u[r+12u]>0.){tag=(column%3u)*0x01010101u;}
 let lip:f32=exp(-abs(far)/(.6*wall+.5*s+.01));
 var gx:f32=lip*select(-1.,1.,a<0.);
 var gy:f32=lip*select(-1.,1.,b<0.);
 if(ex>ey){gy=0.;}else{gx=0.;}
 return Rung(1.-inside,gx,gy,inside,1.-.35*lip,tag);
}
// Lumps and hollows. Every octave leaves when the film cannot hold it.
fn rungWave(r:u32,x:f32,y:f32,ox:u32,oy:u32,key:u32,s:f32)->Rung{
 var sum:vec3f=vec3f(0.,0.,0.);
 var size:f32=1.;
 var stride:u32=1u;
 for(var i:i32=0;i<i32(u[r+12u]);i++){
   let seen:f32=1.-smoothstep(.25,.9,s*size);
   if(seen>0.){
     let n:vec3f=groundNoise(x*size,y*size,ox*stride,oy*stride,key+u32(i)*977u);
     sum.x+=seen*n.x/size;
     sum.y+=seen*n.y;
     sum.z+=seen*n.z;
   }
   size=size*2.;
   stride=stride*2u;
 }
 let part:f32=saturate(.5+u[r+11u]*(sum.x-u[r+10u]));
 return Rung(part,sum.y,sum.z,1.-part,1.,hash32(key));
}
// Sheets seen from the side: lamellae, membranes, growth rings and terraces.
fn rungLayer(r:u32,x:f32,y:f32,ox:u32,oy:u32,key:u32,s:f32)->Rung{
 let bend:vec3f=groundNoise(.125*x+.125*f32(ox&7u),y,ox>>3u,oy,key+59u);
 let t:f32=x+u[r+11u]*bend.x;
 let i:f32=floor(t);
 let code:u32=hash32(key+(ox+u32(i32(i)))*0x9e3779b1u);
 let a:f32=t-i;
 let duty:f32=u[r+10u];
 let soft:f32=.5*max(s,.04);
 // The second sheet lies in the middle of its period.
 let d:f32=abs(a-.5)-.5*duty;
 let part:f32=1.-smoothstep(-soft,soft,d);
 let rim:f32=exp(-abs(d)/(.06+.5*s))*select(-1.,1.,a<.5);
 return Rung(part,rim,rim*u[r+11u]*bend.z,1.-part,1.-.25*exp(-abs(d)/(.05+.5*s)),code);
}
fn rungBetween(a:f32,p:f32,q:f32)->f32{return select(0.,1.,(a-p)*(a-q)<0.);}
// Two strands that wind around each other, with rungs between them.
fn rungHelix(r:u32,x:f32,y:f32,ox:u32,oy:u32,key:u32,s:f32)->Rung{
 let i:f32=floor(x);
 let line:u32=ox+u32(i32(i));
 let way:vec3f=groundNoise(.125*y+.125*f32(oy&7u),.5,oy>>3u,line,key+83u);
 let a:f32=x-i-.5-.25*way.x;
 let turn:f32=6.2831853*(y-floor(y))+6.2831853*unit(key+line*0x9e3779b1u);
 let reach:f32=u[r+10u];
 let p:f32=reach*cos(turn);
 let q:f32=reach*cos(turn+2.4);
 let thick:f32=.2*reach;
 let soft:f32=.5*max(s,.3*thick);
 let one:f32=1.-smoothstep(thick-soft,thick+soft,abs(a-p));
 let two:f32=1.-smoothstep(thick-soft,thick+soft,abs(a-q));
 let rib:f32=abs(fract((y-floor(y))*10.5)-.5);
 let bar:f32=.7*(1.-smoothstep(.16,.3,rib))*rungBetween(a,p,q)*(1.-smoothstep(.02,.09,s/max(.1,u[r+2u])));
 let inside:f32=max(max(one,two),bar);
 var d:f32=a-p;
 if(two>one){d=a-q;}
 return Rung(1.-inside,-inside*d/thick,0.,inside,1.-.3*(1.-inside)*exp(-abs(d)/thick),hash32(key));
}
fn ladderRung(r:u32,x:f32,y:f32,ox:u32,oy:u32,key:u32,s:f32)->Rung{
 let form:i32=i32(u[r]);
 if(form==1){return rungCells(r,x,y,ox,oy,key,s);}
 if(form==2){return rungCore(r,x,y,ox,oy,key,s);}
 if(form==3){return rungStrand(r,x,y,ox,oy,key,s);}
 if(form==4){return rungGrid(r,x,y,ox,oy,key,s);}
 if(form==5){return rungWave(r,x,y,ox,oy,key,s);}
 if(form==6){return rungLayer(r,x,y,ox,oy,key,s);}
 return rungHelix(r,x,y,ox,oy,key,s);
}
// The substance at dx, dy um from the picked place, on a film with px um a pixel.
fn ladderForm(dx:f32,dy:f32,px:f32)->Matter{
 var o:Matter=Matter(0.,0.,1.,1.,1.,1.,1.,0.);
 var bodies:array<vec3f,20>;
 let first:u32=u32(u[1314]);
 let count:i32=i32(u[1315]);
 for(var i:i32=0;i<count;i++){
   let r:u32=first+28u*u32(i);
   let pitch:f32=u[r+1u];
   let s:f32=px/pitch;
   let seen:f32=1.-smoothstep(.22,.8,s);
   var held:f32=1.;
   if(u[r+24u]>0.){held=bodies[i32(u[r+24u])-1].x;}
   if(u[r+24u]<0.){held=1.-bodies[i32(-u[r+24u])-1].x;}
   bodies[i]=vec3f(0.,0.,0.);
   let slopes:f32=u[r+15u]*held;
   if(seen<1.){o.rough+=slopes*(1.-seen*seen)*.25*sq(u[r+14u]);}
   if(seen>0.&&held>0.){
     let co:f32=u[r+3u];
     let si:f32=u[r+4u];
     let x:f32=u[r+5u]+(co*dx+si*dy)/pitch;
     let y:f32=u[r+6u]+(co*dy-si*dx)/(pitch*u[r+2u]);
     let f:Rung=ladderRung(r,x,y,u32(u[r+7u]),u32(u[r+8u]),u32(u[r+9u]),s);
     bodies[i]=vec3f(f.inner*held,0.,0.);
     let steep:f32=u[r+14u]*slopes*seen;
     let sx:f32=steep*f.gx;
     let sy:f32=steep*f.gy/u[r+2u];
     let tone:f32=u[r+16u]*seen*held;
     let own:f32=1.+u[r+25u]*(dice(f.code,8u)-.5);
     var red:f32=mix(u[r+17u]*own,u[r+20u],f.part);
     var green:f32=mix(u[r+18u]*own,u[r+21u],f.part);
     var blue:f32=mix(u[r+19u]*own,u[r+22u],f.part);
     if(u[r+12u]>0.&&u[r]==4.){
       // The three colours of a screen, side by side.
       let k:u32=f.code&3u;
       let lit:f32=1.-f.part;
       red=mix(red,select(.06,2.7,k==0u),lit);
       green=mix(green,select(.06,2.7,k==1u),lit);
       blue=mix(blue,select(.06,2.7,k==2u),lit);
     }
     let echo:f32=u[r+26u];
     let mass:f32=u[r+27u];
     if(u[r+23u]>0.){
       // A body on top hides the slopes and the colour of what is below.
       let cover:f32=f.inner*tone;
       o.gx=mix(o.gx,0.,cover);
       o.gy=mix(o.gy,0.,cover);
       o.r=mix(o.r*mix(1.,f.shade,tone),red*f.shade,cover);
       o.g=mix(o.g*mix(1.,f.shade,tone),green*f.shade,cover);
       o.b=mix(o.b*mix(1.,f.shade,tone),blue*f.shade,cover);
       o.open=mix(o.open*mix(1.,f.shade,tone),f.shade*(1.+echo),cover);
       o.mass+=mass*cover*max(.1,1.-2.2*(1.-f.shade));
     }else{
       o.r=o.r*mix(1.,red*f.shade,tone);
       o.g=o.g*mix(1.,green*f.shade,tone);
       o.b=o.b*mix(1.,blue*f.shade,tone);
       o.open=o.open*mix(1.,f.shade*(1.+echo*f.part)*(1.+.35*(own-1.)),tone);
       o.mass+=tone*mass*(.5-f.part);
     }
     o.gx+=co*sx-si*sy;
     o.gy+=si*sx+co*sy;
   }
 }
 o.mass=max(.05,o.mass);
 return o;
}
