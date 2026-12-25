// How each probe forms its picture. One source for both kernels: detail.py
// compiles this scalar subset to C. Everything that depends on the field
// width arrives in the packet, computed once by dist/probe.js:
//  1372 probe on      1373 light     1374 scanned     1375 transmitted
//  1376 partons (the rest is elastic scattering)      1377 scan probe, nm
//  1378 Airy radius / field  1379 pupil slope  1380 track / escape depth
//  1381 secondary level  1382 back-scattered level  1383 escape depth, nm
//  1384 counts per unit of signal              1385 column width, nm

// Secondary electrons start evenly along the track and leave only from a
// thin skin. The yield grows as 1/cos(tilt) and ends at track / escape.
fn secondaryYield(c:f32,track:f32)->f32{
 let x:f32=max(c,.0005);
 return (1.-exp(-track*x))/x;
}
// rx and ry are the slopes of the relief that light also saw, fx and fy
// those of the finer forms on it. A flank that looks away from the beam
// hides behind its neighbour, so over the area that the beam does meet, a
// form raises the yield by the same factor at any tilt of its face. rough
// is the mean square slope of forms too fine for this film, open the free
// sky above.
fn scanSignal(rx:f32,ry:f32,fx:f32,fy:f32,rough:f32,open:f32)->f32{
 let face:f32=max(.3*u[1308],u[1308]+rx*u[1309]+ry*u[1310])/sqrt(1.+rx*rx+ry*ry);
 let c:f32=face/sqrt(1.+fx*fx+fy*fy+rough);
 let gx:f32=rx+fx;
 let gy:f32=ry+fy;
 let side:f32=1.-.5*(gx*u[1293]+gy*u[1294])/sqrt(1.+gx*gx+gy*gy+rough);
 return open*(u[1381]*secondaryYield(c,u[1380])*side+u[1382]);
}

fn octave(k:i32)->f32{
 if(k<0){return 1./f32(1u<<u32(-k));}
 return f32(1u<<u32(k));
}
// An address in cells of 2^k tiles, or of a tile over 2^-k. The whole
// part is exact at any distance and the fraction stays short.
fn cellPart(x:f32,t:u32,k:i32)->f32{
 if(k<=0){return x/4096./octave(k);}
 return (x/4096.+f32(t&((1u<<u32(k))-1u)))/octave(k);
}
fn cellWhole(t:u32,k:i32)->u32{
 if(k<=0){return t<<u32(-k);}
 return u32(i32(t)>>u32(k));
}
fn levelNoise(x:f32,y:f32,tx:u32,ty:u32,k:i32,key:u32)->vec3f{
 return groundNoise(cellPart(x,tx,k),cellPart(y,ty,k),cellWhole(tx,k),cellWhole(ty,k),key);
}
struct Topo{gx:f32,gy:f32,top:f32,open:f32,mass:f32,rough:f32}
// The chains of the registered lattice (lattice.js) set the direction of
// the fibres: u, p and the scale that gives a bed close to 25 nm.
fn grainAxis(seed:u32)->vec3f{
 let k:u32=(seed>>2u)&7u;
 var a:vec3f=vec3f(4.,3.,-5.);
 if(k==1u){a=vec3f(12.,5.,-4.);}
 if(k==2u){a=vec3f(15.,8.,-3.);}
 if(k==3u){a=vec3f(21.,20.,-3.);}
 if(k==4u){a=vec3f(24.,7.,-3.);}
 if(k==5u){a=vec3f(35.,12.,-2.);}
 if(k==6u){a=vec3f(40.,9.,-2.);}
 if(k==7u){a=vec3f(45.,28.,-2.);}
 if((seed&1u)==1u){a.y=-a.y;}
 return a;
}
// A strand is a bundle of elementary fibrils about 3 nm wide. Only a beam
// that passes through it can tell them apart. d is the distance from the
// middle of the strand in nm, and the mean over the strand is one.
fn fibrils(d:f32,key:u32)->f32{
 let t:f32=(d+64.)/3.1;
 let n:f32=floor(t);
 let e:f32=2.*(t-n)-1.;
 return sqrt(max(0.,1.-.92*e*e))*(.78+.92*f32((hash32(key+u32(i32(n))*0x9e3779b1u)>>8u)&255u)/255.);
}
// One bed of a mat over the beds below it. a and b are whole numbers, so
// a strand keeps its number across every tile. 2^k tiles hold one strand
// per unit of (a, b). fine is how much of the fibrils the film can hold.
fn fibreBed(under:Topo,x:f32,y:f32,tx:u32,ty:u32,key:u32,a:f32,b:f32,k:i32,warp:vec3f,wave:vec3f,level:f32,fine:f32)->Topo{
 var s:Topo=under;
 let size:f32=4096.*octave(k);
 let row:u32=u32(i32(a))*tx+u32(i32(b))*ty;
 let t:f32=cellPart(a*x+b*y,row,k)+warp.x;
 let gx:f32=a/size+warp.y;
 let gy:f32=b/size+warp.z;
 let pitch:f32=1./sqrt(gx*gx+gy*gy);
 let cell:f32=floor(t);
 let h:u32=hash32(key+(cellWhole(row,k)+u32(i32(cell)))*0x9e3779b1u);
 if((h&15u)<3u){return s;}
 let wide:f32=.27+.21*f32((h>>4u)&255u)/255.;
 let centre:f32=.5+(1.-2.*wide)*(f32((h>>12u)&255u)/255.-.5);
 let r:f32=wide*pitch;
 let d:f32=(t-cell-centre)*pitch;
 let z:f32=level+wave.x*(f32((h>>20u)&63u)/31.5-1.)+wave.y*(f32(h>>26u)/31.5-1.);
 let q:f32=r*r-d*d;
 if(q>0.){
   let rise:f32=sqrt(q);
   if(fine>0.){s.mass+=2.*rise*mix(1.,fibrils(d,h),fine);}else{s.mass+=2.*rise;}
   if(z+rise>s.top){
     let slope:f32=-d*pitch/sqrt(q+r*u[1383]);
     s.gx=gx*slope;
     s.gy=gy*slope;
     s.top=z+rise;
     s.open=1.;
   }
 }else if(z+r>s.top){s.open*=1.-.62*exp((r-abs(d))/(.7*r));}
 return s;
}
// Four beds of one mat. size is the power of two over the finest one. The
// turns are whole-number vectors, wider with the spread.
fn fibreMat(x:f32,y:f32,tx:u32,ty:u32,key:u32,axis:vec3f,size:i32,spread:f32,fine:f32)->Topo{
 let far:vec3f=levelNoise(x,y,tx,ty,size-3,key+11u);
 let mid:vec3f=levelNoise(x,y,tx,ty,size-3,key+83u);
 let near:vec3f=levelNoise(x,y,tx,ty,size-4,key+29u);
 let grow:f32=octave(size);
 let bed:f32=26.*grow;
 let reach:f32=1./(512.*grow);
 let k:i32=i32(axis.z)+size;
 var s:Topo=Topo(0.,0.,-3.6*bed,.3,0.,0.);
 for(var i:i32=0;i<4;i++){
   var m:f32=1.;
   var n:f32=0.;
   var l:i32=k;
   if(i==0){if(spread>.4){m=0.;n=1.;}else{m=3.;n=1.;l=k+2;}}
   if(i==1){if(spread>.7){m=-1.;n=2.;l=k+1;}else if(spread>.4){m=1.;n=-1.;}}
   if(i==2){if(spread>.7){m=1.;n=1.;}else if(spread<.4){m=3.;n=-1.;l=k+2;}}
   if(i==3&&spread>.7){m=2.;n=-1.;l=k+1;}
   // Each bed bends by its own mixture of the two waves: 3.2 at 2.4 i.
   var c:f32=3.2;
   var e:f32=0.;
   if(i==1){c=-2.35966;e=2.16148;}
   if(i==2){c=.279997;e=-3.187727;}
   if(i==3){c=1.946724;e=2.539737;}
   let warp:vec3f=vec3f(c*far.x+e*mid.x,(c*far.y+e*mid.y)*reach,(c*far.z+e*mid.z)*reach);
   s=fibreBed(s,x,y,tx,ty,key+101u*u32(i),m*axis.y+n*axis.x,m*axis.x-n*axis.y,l,warp,vec3f(1.9*bed*near.x,1.9*bed*mid.x,0.),(.8*f32(i)-2.4)*bed,fine);
 }
 s.open*=.34+.66*smoothstep(-3.*bed,-.2*bed,s.top);
 s.mass=.2+.8*s.mass/(1.32*bed);
 return s;
}
// One generation of grains, 2^k tiles wide. Faces lean, grooves part them,
// domes round them as in a plated film, and ledges cross a crystal that
// grew face by face. Widths follow the grain, not below the escape depth.
fn grainLevel(under:Topo,x:f32,y:f32,tx:u32,ty:u32,k:i32,key:u32,far:vec3f,form:vec3f,weight:f32)->Topo{
 var s:Topo=under;
 let p:f32=4096.*octave(k);
 let c:Cleft=facetCell(cellPart(x,tx,k)+.8*far.x,cellPart(y,ty,k)-.7*far.x,cellWhole(tx,k),cellWhole(ty,k),key,.86);
 let ka:f32=f32(c.code&255u)/255.-.5;
 let kb:f32=f32((c.code>>8u)&255u)/255.-.5;
 let e:f32=c.edge*p;
 let g:f32=form.x*1.3*exp(-e/(.018*p+u[1383]));
 let ball:f32=1.2*form.y/sqrt(max(.1,.76-c.cx*c.cx-c.cy*c.cy)+.5*u[1383]/p);
 s.gx+=weight*(form.x*.7*ka+g*c.ex-ball*c.cx);
 s.gy+=weight*(form.x*.7*kb+g*c.ey-ball*c.cy);
 s.open*=1.-weight*min(.8,.5*form.x+.62*form.y)*exp(-e/(.02*p+.8*u[1383]));
 // Crystals of different aspect send back different shares of the beam.
 s.open*=1.+weight*form.x*.24*ka;
 if(u[1375]>0.){
   // A beam that passes through sees a crystal bright or dark by its
   // aspect, a dome thicker in the middle and a boundary less dense. Each
   // part has the mean zero, so the level does not depend on the film.
   let seam:f32=2.5/p;
   s.mass+=min(1.,2.5*weight)*(.75*ka+.9*form.y*(.2084-c.cx*c.cx-c.cy*c.cy)-.45*(exp(-c.edge/seam)-4.*seam/(1.+3.3*seam)));
 }
 if(form.z>0.){
   let turn:f32=6.2831853*f32(c.code>>16u)/65536.;
   let a:f32=cos(turn);
   let b:f32=sin(turn);
   let t:f32=11.*(a*c.cx+b*c.cy)+2.3*far.x;
   let f:f32=t-floor(t)-.5;
   let ledge:f32=weight*form.z*1.5*exp(-sq(f*p/11./(.004*p+u[1383])));
   s.gx+=a*ledge;
   s.gy+=b*ledge;
 }
 return s;
}
// Liquid water has no place in the vacuum of a column. The probe sees it
// frozen: a fracture face with the caps of cut vesicles, hollow or round.
fn iceFace(under:Topo,x:f32,y:f32,tx:u32,ty:u32,key:u32,px:f32)->Topo{
 var s:Topo=under;
 var k:i32=-2;
 for(var i:i32=0;i<2;i++){
   let p:f32=4096.*octave(k);
   let a:f32=cellPart(x,tx,k);
   let b:f32=cellPart(y,ty,k);
   let cx:f32=floor(a);
   let cy:f32=floor(b);
   let h:u32=hash32(key+(cellWhole(tx,k)+u32(i32(cx)))*0x2ab2643bu+(cellWhole(ty,k)+u32(i32(cy)))*0xc2b2ae35u+u32(i)*977u);
   if((h&7u)<3u){
     // Any place where the cap still fits into its cell.
     let size:f32=f32((h>>3u)&255u)/255.;
     let part:f32=.09+.24*size*size;
     let r:f32=p*part;
     let dx:f32=p*(a-cx-part-(1.-2.*part)*f32((h>>11u)&255u)/255.);
     let dy:f32=p*(b-cy-part-(1.-2.*part)*f32((h>>19u)&255u)/255.);
     let d2:f32=dx*dx+dy*dy;
     let ring:f32=sqrt(d2)-r;
     let seen:f32=1.-smoothstep(.15,.5,px/r);
     if(ring<0.){
       let bulge:f32=seen*select(-1.,1.,(h&0x08000000u)!=0u)/sqrt(1.7*r*r-d2);
       s.gx-=bulge*dx;
       s.gy-=bulge*dy;
       s.open*=select(.78,1.,bulge>0.);
       // Proteins stand on the cut membrane as 8 nm grains.
       if(px<9.){
         let grain:Cleft=facetCell(x/24.,y/24.,tx*173u,ty*179u,key+413u,.8);
         let lump:f32=grain.cx*grain.cx+grain.cy*grain.cy;
         if((grain.code&3u)==1u&&lump<.06){
           let g:f32=(1.-smoothstep(3.,9.,px))*2.4/sqrt(.07-lump);
           s.gx-=g*grain.cx;
           s.gy-=g*grain.cy;
         }
       }
     }
     let lip:f32=seen*exp(-sq(ring/(3.+u[1383])));
     s.open*=1.-.3*lip;
     s.mass+=.22*lip+.08*(1.-smoothstep(-4.,4.,ring));
   }
   k-=2;
 }
 return s;
}
// A slide has a height field of its own, down to about a micrometre. The
// coarsest generation waits until the film is closer than that.
fn formStart(nm:f32,pitch:f32)->f32{
 if((u[1324]!=11.&&u[1366]<=0.)||pitch<450.){return 1.;}
 return 1.-smoothstep(6000.,18000.,nm);
}
// The nominal form of a material below 70 um, slopes and thickness. px is
// the footprint in nm. A generation that the film cannot hold leaves its
// mean slope and shade, so the grey level does not depend on the film.
fn matterForm(x:f32,y:f32,tx:u32,ty:u32,px:f32,material:i32)->Topo{
 let key:u32=u32(u[1291])|(u32(u[1292])<<16u);
 let nm:f32=u[1280]*1e9;
 let form:vec3f=probeForm(material);
 let kind:i32=probeProgram(material);
 var s:Topo=Topo(0.,0.,0.,1.,1.,0.);
 if(kind==0){
   // Ropes, bundles and fibrils: each eight times finer.
   let axis:vec3f=grainAxis(key);
   let wide:i32=i32(form.x);
   for(var i:i32=0;i<3;i++){
     let size:i32=wide+6-3*i;
     let pitch:f32=25.*octave(size);
     let seen:f32=1.-smoothstep(1.,3.2,px/pitch);
     let near:f32=smoothstep(.6,4.,nm/pitch)*formStart(nm,pitch);
     // The thickness still counts where the frame is narrower than a strand.
     var thick:f32=0.;
     if(i==2&&u[1375]>0.){thick=smoothstep(.06,.7,nm/pitch);}
     if(seen>0.&&near+thick>0.){
       var fine:f32=0.;
       if(i==2&&u[1375]>0.){fine=1.-smoothstep(1.8,4.4,px);}
       let q:Topo=fibreMat(x,y,tx,ty,key+u32(i)*7919u,axis,size,form.y,fine);
       let w:f32=seen*near;
       s.gx+=w*q.gx;
       s.gy+=w*q.gy;
       s.open*=mix(1.,q.open,w);
       if(thick>0.){s.mass=mix(1.,q.mass,seen*thick);}
     }
     if(seen<1.){
       let rest:vec3f=probeRest(material,i);
       s.rough+=near*rest.x*(1.-seen*seen);
       s.open*=1.-near*(1.-seen)*(1.-rest.y);
     }
   }
 }else{
   let far:vec3f=levelNoise(x,y,tx,ty,1,key+11u);
   for(var i:i32=0;i<4;i++){
     // Generations of 8 um, 1 um, 128 nm and 32 nm.
     var k:i32=1-3*i;
     if(i==3){k=-7;}
     let p:f32=4096.*octave(k);
     let seen:f32=1.-smoothstep(.28,1.,px/p);
     let near:f32=smoothstep(.12,.6,nm/p)*formStart(nm,.25*p);
     let share:f32=probeLevel(material,i);
     if(share>0.){
       if(seen>0.&&near>0.){
         let bend:vec3f=levelNoise(x,y,tx,ty,k,key+u32(i)*389u+83u);
         s=grainLevel(s,x,y,tx,ty,k,key+229u+u32(i)*125u,bend,form,seen*near*share);
       }
       if(seen<1.){
         let rest:vec3f=probeRest(material,i);
         s.rough+=near*rest.x*(1.-seen*seen);
         s.open*=1.-near*(1.-seen)*(1.-rest.y);
       }
     }
   }
   if(kind==2){
     s.gx+=.5*far.y*smoothstep(1000.,20000.,nm);
     s.gy+=.5*far.z*smoothstep(1000.,20000.,nm);
     s=iceFace(s,x,y,tx,ty,key,px);
   if(u[1375]>0.){
     // A little frost settles on every cold film.
     let c:Cleft=facetCell(x/64.,y/64.,tx*64u,ty*64u,key+733u,.6);
     let r:f32=.07+.17*f32((c.code>>8u)&255u)/255.;
     let q:f32=1.-(c.cx*c.cx+c.cy*c.cy)/(r*r);
     if((c.code&3u)==0u&&q>0.){s.mass+=2.6*r*sqrt(q);}
   }
   }
 }
 if(u[1375]>0.&&kind!=0){
   // No foil is thinned evenly and no film of ice is flat.
   let wide:vec3f=levelNoise(x,y,tx,ty,-4,key+641u);
   let fine:vec3f=levelNoise(x,y,tx,ty,-6,key+643u);
   s.mass*=1.+.6*wide.x+.25*fine.x;
 }
 if(px<6.){
   // Every real surface is rough at a few nanometres.
   let skin:vec3f=levelNoise(x,y,tx,ty,-9,key+577u);
   let f:f32=.075*(1.-smoothstep(2.,6.,px));
   s.gx+=f*skin.y;
   s.gy+=f*skin.z;
 }
 return s;
}
// One band of the relief in detail.wgsl with its exact slopes: the same
// corners and the same fade, value, d/dx and d/dy in micrometres.
fn fieldWave(x:f32,y:f32,px:f32,pitch:f32,key:f32,elong:f32)->vec3f{
 let f:f32=1.-smoothstep(.18,.86,px/pitch);
 if(f<=0.){return vec3f(0.,0.,0.);}
 let nx:f32=128./pitch;
 let ny:f32=nx/elong;
 let abscissa:f32=x/pitch;
 let ordinate:f32=y/(pitch*elong);
 let i:f32=floor(abscissa);
 let j:f32=floor(ordinate);
 let a:u32=poreAxis(i,nx,grainX,grainPageX)*0x9e3779b9u;
 let b:u32=poreAxis(i+1.,nx,grainX,grainPageX)*0x9e3779b9u;
 let base:u32=u32(key*65536.)^hash32(u32(grainSeed));
 let c:u32=(poreAxis(j,ny,grainY,grainPageY)*0x85ebca6bu)^base;
 let d:u32=(poreAxis(j+1.,ny,grainY,grainPageY)*0x85ebca6bu)^base;
 let p:f32=f32(hash32(a^c)>>8u)/16777216.;
 let q:f32=f32(hash32(b^c)>>8u)/16777216.;
 let r:f32=f32(hash32(a^d)>>8u)/16777216.;
 let s:f32=f32(hash32(b^d)>>8u)/16777216.;
 let fx:f32=abscissa-i;
 let fy:f32=ordinate-j;
 let ty:f32=fy*fy*(3.-2.*fy);
 let top:f32=mix(p,q,fx*fx*(3.-2.*fx));
 let bottom:f32=mix(r,s,fx*fx*(3.-2.*fx));
 return vec3f(f*(mix(top,bottom,ty)-.5),f*6.*fx*(1.-fx)*mix(q-p,s-r,ty)/pitch,f*6.*fy*(1.-fy)*(bottom-top)/(pitch*elong));
}
// The relief of reliefHeight and both its slopes by the chain rule. Light
// takes six heights for the same answer, and electrons would pay for them
// at every spot.
fn reliefWave(x:f32,y:f32,px:f32,seed:f32,material:f32)->vec3f{
 let k:f32=fract(seed/65536.);
 let sheet:vec3f=fieldWave(x,y,px,64.,k,2.);
 let warp:vec3f=fieldWave(x,y,px,32.,k+.11,1.);
 let pores:vec3f=fieldWave(x,y,px,.5,k+.78,1.);
 let u:f32=x+6.*warp.x;
 let w:f32=y+4.*sheet.x;
 let ux:f32=1.+6.*warp.y;
 let uy:f32=6.*warp.z;
 let wx:f32=4.*sheet.y;
 let wy:f32=1.+4.*sheet.z;
 let g:vec3f=fieldWave(u,w,px,8.,k+.37,2.);
 let grain:vec3f=vec3f(g.x,g.y*ux+g.z*wx,g.y*uy+g.z*wy);
 let e:vec3f=fieldWave(u+1.7*g.x,w,px,2.,k+.13,4.);
 let fibres:vec3f=vec3f(e.x,e.y*(ux+1.7*grain.y)+e.z*wx,e.y*(uy+1.7*grain.z)+e.z*wy);
 let gate:f32=1.-smoothstep(7.,21.,px);
 let t:f32=min(1.,max(0.,(abs(warp.x)-.004)/.131));
 var rise:f32=6.*t*(1.-t)/.131*gate;
 if(warp.x>0.){rise=-rise;}
 let wall:vec3f=vec3f((1.-t*t*(3.-2.*t))*gate,rise*warp.y,rise*warp.z);
 // Shares of sheet, warp, grain, fibres, pores and wall, as in reliefHeight.
 var a:vec3f=vec3f(1.2,.61,.84);
 var b:vec3f=vec3f(.34,.099,.72);
 let kind:i32=reliefOf(i32(material));
 if(kind==5){a=vec3f(2.,0.,1.5);b=vec3f(.42,.1,0.);}
 if(kind==2){a=vec3f(4.,3.,1.72);b=vec3f(.21,.15,-1.);}
 if(kind==3){a=vec3f(1.12,.49,.17);b=vec3f(.057,.018,0.);}
 if(kind==1){a=vec3f(2.,0.,0.);b=vec3f(.32,.11,0.);}
 if(kind==4){a=vec3f(.85,.51,.32);b=vec3f(.094,.043,0.);}
 var sum:vec3f=nAdd(nMul(sheet,a.x),nAdd(nMul(warp,a.y),nMul(grain,a.z)));
 sum=nAdd(sum,nAdd(nMul(fibres,b.x),nAdd(nMul(pores,b.y),nMul(wall,b.z))));
 if(kind==1){
   let cu:f32=cos(u*.3926990817);
   let cw:f32=cos(w*.3926990817);
   let su:f32=-.3926990817*sin(u*.3926990817)*cw;
   let sw:f32=-.3926990817*sin(w*.3926990817)*cu;
   sum=nAdd(sum,nMul(vec3f(cu*cw,su*ux+sw*wx,su*uy+sw*wy),1.75*gate));
 }
 return sum;
}
// The micrometre relief of the picked chart, the one that light also saw,
// where the beam meets it.
fn chartScan(su:f32,sv:f32,px:f32)->vec3f{
 if(u[1314]>0.){return vec3f(0.,0.,0.);}
 grainSeed=u[1290];
 grainX=u[1389];
 grainPageX=u[1390];
 grainY=u[1391];
 grainPageY=u[1392];
 let um:f32=u[1280]*1e6;
 var x:f32=u[1284]+um*(su*u[1286]+sv*u[1288]);
 var y:f32=u[1285]+um*(su*u[1287]+sv*u[1289]);
 let wide:f32=px*.001;
 if(wide>=56.){return vec3f(0.,0.,0.);}
 let du:f32=u[1309]/u[1308];
 let dv:f32=u[1310]/u[1308];
 if(abs(du)+abs(dv)>.0005){
   let z:f32=reliefHeight(x,y,wide,grainSeed,u[1283]);
   x-=du*z;
   y-=dv*z;
 }
 let s:vec3f=reliefWave(x,y,wide,grainSeed,u[1283]);
 return vec3f(s.y,s.z,max(-.75,min(.75,.109*s.x-min(.56,.51*(s.y*s.y+s.z*s.z)))));
}
// The finer form at a place on the film, from its 4096 nm tile. A substance
// with a ladder shows the levels that light also saw (micro.wgsl).
fn formAt(sx:f32,sy:f32,su:f32,sv:f32,px:f32)->Topo{
 let nm:f32=u[1280]*1e9;
 if(u[1314]>0.){
   let um:f32=.001*nm;
   let m:Matter=ladderForm(um*(su*u[1286]+sv*u[1288]),um*(su*u[1287]+sv*u[1289]),.001*px);
   return Topo(m.gx,m.gy,0.,m.open,m.mass,m.rough);
 }
 let x:f32=u[1317]+nm*(sx*u[1286]+sy*u[1288]);
 let y:f32=u[1320]+nm*(sx*u[1287]+sy*u[1289]);
 let i:f32=floor(x/4096.);
 let j:f32=floor(y/4096.);
 let tx:u32=(u32(u[1318])|(u32(u[1319])<<16u))+u32(i32(i));
 let ty:u32=(u32(u[1321])|(u32(u[1322])<<16u))+u32(i32(j));
 return matterForm(x-4096.*i,y-4096.*j,tx,ty,px,i32(u[1283]));
}
// Electrons meet the relief that light saw and every finer form on it.
fn scanFilm(relief:vec3f,form:Topo)->f32{
 let gain:f32=select(select(probeRelief(i32(u[1283])),1.,u[1366]>0.),2.4,u[1324]==11.);
 if(relief.z< -9.){return 0.;}
 let open:f32=min(1.2,max(.35,1.+.6*gain*relief.z));
 return scanSignal(gain*relief.x,gain*relief.y,form.gx,form.gy,form.rough,open*form.open);
}
