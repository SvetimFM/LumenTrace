// Below the reach of a scanned surface image. optics/charge.h lays out the
// positions and constants in one table, and both kernels read that table:
//  0 atoms  1 cell w  2 cell h  3 bins  4 rows  5 mean column  6 1/(2 s^2)
//  7 means of wider and wider squares  32 share of the columns in a wide view
// 33 how early a pixel is too wide for the columns  34 35 middle of the film
//  8 cloud rows  9 clouds  10 profiles  11 1/floor of the cloud's display
// 12 its span  13 gain of the nucleus  14 resolution nm  15 its span
// 16 c or oscillator length, fm  17 a  18 oscillator alpha  19 disc share
// 20 nucleon rows  21 nucleon bins  22 nucleon share  23 cloud decay 1/fm
// 24 cloud level  25 parton rows  26 partons  27 resolution fm
// 28 gluon field  29 span of the parton display  30 proton cloud
// 36 scale of the nucleon profile  37 its core, fm2  38 width of a point
// 39 one over the whole parton display
fn wrapHalf(x:f32,size:f32)->f32{return x-size*floor(x/size+.5);}
// Offset from the nearest highlighted site, in nm along the lattice.
fn latticePoint(su:f32,sv:f32)->vec3f{
 let nm:f32=u[1280]*1e9;
 let a:f32=u[1566]+nm*(su*u[1286]+sv*u[1288]);
 let b:f32=u[1567]+nm*(su*u[1287]+sv*u[1289]);
 let s:f32=a*u[1568]+b*u[1570];
 let t:f32=a*u[1569]+b*u[1571];
 return vec3f((s-floor(s+.5))*model[1],(t-floor(t+.5))*model[2],0.);
}
// The mean over a square of the cell: 64, 32 ... 1 to a side, from 128 on in
// a foil.
fn columnMean(x:f32,y:f32,level:i32)->f32{
 let whole:i32=select(64,128,model[33]>.5);
 let n:i32=whole>>u32(level);
 let a:f32=x/model[1]*f32(n)-.5;
 let b:f32=y/model[2]*f32(n)-.5;
 let i:i32=i32(floor(a));
 let j:i32=i32(floor(b));
 let row:i32=i32(model[7])+(4*whole*whole-((4*whole*whole)>>u32(2*level)))/3;
 let near:i32=row+(j&(n-1))*n;
 let next:i32=row+((j+1)&(n-1))*n;
 let left:i32=i&(n-1);
 let right:i32=(i+1)&(n-1);
 let f:f32=a-floor(a);
 return mix(mix(model[near+left],model[near+right],f),mix(model[next+left],model[next+right],f),b-floor(b));
}
// Z-weighted columns under a round probe, divided by their mean. Only the
// columns within three widths of the probe can add to the signal. A film
// that is too coarse for them reads the mean over its own pixel, so the
// same field looks alike on every film.
fn columnSignal(x:f32,y:f32,px:f32)->f32{
 let film:f32=px*model[33];
 let far:f32=smoothstep(.06,.14,film);
 var mean:f32=1.;
 if(far>0.){
   let l:f32=min(5.999,max(0.,log2(film/select(.1,.0577,model[33]>.5))));
   let k:i32=i32(floor(l));
   mean=mix(columnMean(x,y,k),columnMean(x,y,k+1),l-f32(k));
   if(far>=1.){return 1.+(mean-1.)*model[32];}
 }
 let i:i32=i32(floor(fract(x/model[1])*64.))&63;
 let j:i32=i32(floor(fract(y/model[2])*64.))&63;
 let bin:i32=i32(model[3])+i+64*j;
 let rows:i32=i32(model[4]);
 let stop:i32=i32(model[bin+1]);
 var sum:f32=0.;
 for(var k:i32=i32(model[bin]);k<stop;k++){
   let c:i32=rows+4*i32(model[k]);
   let dx:f32=wrapHalf(x-model[c],model[1]);
   let dy:f32=wrapHalf(y-model[c+1],model[2]);
   let q:f32=(dx*dx+dy*dy)*model[6];
   if(q<4.5){sum+=model[c+3]*(exp(-q)-.011108997);}
 }
 return 1.+(mix(sum/model[5],mean,far)-1.)*model[32];
}
// A density against the square of the distance, from 2^-28 to 1/4. The bits
// of a float count the 32 steps of each factor of two, so this inner loop
// needs neither a logarithm nor an exponential.
fn profile(r2:f32,row:i32)->f32{
 let b:u32=bitcast<u32>(max(r2,3.7252903e-9));
 let k:i32=i32(model[10])+833*row+i32(b>>18u)-3168;
 return mix(model[k],model[k+1],f32(b&262143u)*.0000038146973);
}
fn nucleonCloud(x:f32,y:f32)->f32{
 if(max(abs(x),abs(y))>=11.99){return 0.;}
 let bin:i32=i32(model[21])+i32(floor(x+12.))+24*i32(floor(y+12.));
 let stop:i32=i32(model[bin+1]);
 var sum:f32=0.;
 for(var k:i32=i32(model[bin]);k<stop;k++){
   let c:i32=i32(model[20])+4*i32(model[k]);
   let r2:f32=(sq(x-model[c])+sq(y-model[c+1])+model[37])*model[36];
   if(r2<.25){sum+=model[c+3]*profile(r2,0);}
 }
 return sum*model[24];
}
// The charge that scattering finds. The cloud of electrons has its own
// logarithmic display, which ends in black at the edge of the frame. The
// nucleus is up to a million times denser and lies over it on a second one.
fn chargeSignal(x:f32,y:f32)->f32{
 let r2:f32=x*x+y*y;
 let mx:f32=wrapHalf(x-model[34],model[1]);
 let my:f32=wrapHalf(y-model[35],model[2]);
 let blur:f32=sq(.35*model[14]);
 var cloud:f32=0.;
 var others:f32=0.;
 let first:i32=i32(model[8]);
 let count:i32=i32(model[9]);
 for(var k:i32=0;k<count;k++){
   let c:i32=first+4*k;
   let d2:f32=sq(mx-model[c])+sq(my-model[c+1])+sq(model[c+2])+blur;
   let kind:i32=i32(model[c+3]);
   if(d2<.25){cloud+=profile(d2,1+(kind&15));}
   let q:f32=(d2-blur)*model[38];
   if(kind>15&&q<16.){others+=exp(-q);}
 }
 let point:f32=r2*model[38];
 if(point<16.){others+=exp(-point);}
 var core:f32=(1.-model[19])*others;
 if(model[19]>.0001){
   let f:f32=sqrt(r2)*1e6;
   var disc:f32=0.;
   if(model[18]>0.){
     let q:f32=sq(f/model[16]);
     disc=(1.+model[18]*q)*exp(-min(q,60.))/model[31];
   }else{disc=1./(1.+exp(min((f-model[16])/model[17],60.)));}
   if(model[22]>0.){disc=mix(disc,nucleonCloud(x*1e6,y*1e6),model[22]);}
   core+=model[19]*disc;
 }
 let electrons:f32=.8*log2(1.+cloud*model[11])*model[12];
 if(core*model[13]<.0001){return electrons;}
 return mix(electrons,1.,min(1.,log2(1.+core*model[13])*model[15]));
}
// Partons inside one proton at resolution d. Quarks stay points of the
// probe's own width. The glow is the colour field each charge carries.
fn partonSignal(x:f32,y:f32)->f32{
 let d:f32=model[27];
 let first:i32=i32(model[25]);
 let count:i32=i32(model[26]);
 let fine:f32=1./(d*d);
 var points:f32=0.;
 var field:f32=0.;
 for(var k:i32=0;k<count;k++){
   let c:i32=first+5*k;
   let r2:f32=sq(x-model[c])+sq(y-model[c+1]);
   let q:f32=r2*fine;
   if(model[c+2]>0.&&q<16.){points+=model[c+2]*exp(-2.7725887*q);}
   field+=model[c+3]/((1.+q)*(1.+r2*model[c+4]));
 }
 var light:f32=points+model[28]*field;
 if(model[30]>0.){light+=model[30]*exp(-4.124*sqrt(x*x+y*y+d*d));}
 return log2(1.+model[29]*light)*model[39];
}
// The opaque part of the zoom: no light forms any of this picture. The
// caller supplies the relief under the scanned spot.
fn probeImage(sx:f32,sy:f32,su:f32,sv:f32,side:f32,relief:vec3f)->f32{
 let px:f32=u[1280]*1e9/side;
 let columns:f32=u[1375];
 let partons:f32=u[1376];
 let elastic:f32=1.-u[1373]-u[1374]-columns-partons;
 var signal:f32=0.;
 if(u[1374]+columns>0.){
   let form:Topo=formAt(sx,sy,su,sv,px);
   if(u[1374]>0.){signal+=u[1374]*scanFilm(relief,form);}
   if(columns>0.){
     let p:vec3f=latticePoint(su,sv);
     signal+=columns*.36*form.mass*columnSignal(p.x,p.y,px);
   }
 }
 if(elastic>.000001){
   let p:vec3f=latticePoint(su,sv);
   signal+=elastic*(.02+1.6*chargeSignal(p.x,p.y));
 }
 if(partons>0.){
   let p:vec3f=latticePoint(su,sv);
   signal+=partons*(.02+1.6*partonSignal(p.x*1e6,p.y*1e6));
 }
 return signal;
}
