// False-colour sections in nanometres. The head of this file is also
// compiled into the C ray query by detail.py. The thin vector adapters
// let the scalar kernel use its existing math and checked vector types.
struct NanoGrain{a:f32,b:f32,x:f32,y:f32,k:f32,normal:vec3f}

// BEGIN shared section materials
fn nanoRand(i:i32,j:i32,key:u32)->f32{
 return unit(key+u32(i)*0x68753931u+u32(j)*0xbc1aa2d7u);
}
fn nanoField(x:f32,y:f32,key:u32)->f32{
 let i:i32=i32(floor(x));
 let j:i32=i32(floor(y));
 let u:f32=smoothstep(0.,1.,fract(x));
 let t:f32=smoothstep(0.,1.,fract(y));
 return mix(mix(nanoRand(i,j,key),nanoRand(i+1,j,key),u),
            mix(nanoRand(i,j+1,key),nanoRand(i+1,j+1,key),u),t)-.5;
}
// Two nearest sites determine a fracture or contact. Keep the direction
// of the bisector for glints on the sides of each grain.
fn nanoGrain(x:f32,y:f32,k:u32,jitter:f32)->NanoGrain{
 let ix:i32=i32(floor(x+.5));
 let iy:i32=i32(floor(y+.5));
 var a:f32=8.;var b:f32=8.;
 var ax:f32=0.;var ay:f32=0.;
 var bx:f32=0.;var by:f32=0.;
 var t:f32=0.;
 for(var j:i32=iy-1;j<=iy+1;j++){
   for(var i:i32=ix-1;i<=ix+1;i++){
     let h:u32=hash32(k+u32(i)*0x2ab2643bu+u32(j)*0xc2b2ae35u);
     let dx:f32=x-f32(i)-jitter*(f32(h&2047u)*.00048828125-.5);
     let dy:f32=y-f32(j)-jitter*(f32((h>>11u)&2047u)*.00048828125-.5);
     let d:f32=dx*dx+dy*dy;
     if(d<a){
       b=a;bx=ax;by=ay;a=d;ax=dx;ay=dy;t=f32(h>>22u)*.0009765625;
     }else if(d<b){b=d;bx=dx;by=dy;}
   }
 }
 let r:f32=1./sqrt(sq(ax-bx)+sq(ay-by)+.0000001);
 return NanoGrain(sqrt(a),.5*r*(b-a),ax,ay,t,vec3f((ax-bx)*r,(ay-by)*r,0.));
}
fn nanoShine(n:vec3f,l:vec3f)->f32{
 let q:f32=sq(saturate(dot(n,normalize(vec3f(l.x,l.y,1.+l.z)))));
 return sq(sq(sq(q)));
}
fn nanoCord(x:f32,pitch:f32,phase:f32,k:u32)->vec3f{
 // A bundle can illuminate a neighbouring bundle even below one pixel.
 // Keep the strand index on every ray, including the twist of a ply.
 let v:f32=x/pitch;let i:f32=floor(v+.5);let id:f32=unit(k+u32(i32(i)));
 // Each primary sample chooses an actual face. Averaging slopes
 // before the specular response would discard bright grazing faces.
 let a:f32=2.*fract(v+.5+phase)-1.;
 let t:f32=1.-sq(a);
 let trough:f32=.28+.72*(1.-smoothstep(.03,.66,t));
 return vec3f(a/sqrt(.095+t),trough,id);
}
fn nanoStrands(xx:f32,yy:f32,px:f32,mat:i32,key:u32,lamp:vec3f)->vec3f{
 var x:f32=xx;var y:f32=yy;var l:vec3f=lamp;
 let silk:bool=mat==1;let chitin:bool=mat==4;
 let m:f32=nanoField(x*.0012,y*.00092,key);
 let n:f32=nanoField(x*.0051,y*.0022,key+89u);
 let size:f32=select(select(350.,485.,silk),275.,chitin);
 var w:f32=x+size*.083+182.*m+41.*n;
 let s0:f32=w/size;
 let bark:f32=nanoField(w*.0041,y*.00081,key+253u);
 var layer:f32=1.;let phase:f32=y*.0068+2.5*m;var slant:f32=0.;
 if(silk){w+=55.*sin(phase);slant=.374*cos(phase);}
 var bed:f32=1.;
 if(chitin){
   bed=smoothstep(.02,.13,fract(s0+.36));
   if(bed<.54){
     let a:f32=x;x=.54*x+.842*y;y=.54*y-.842*a;
     l=vec3f(.54*l.x+.842*l.y,.54*l.y-.842*l.x,l.z);
     w=x+93.*n;bed=.41;
   }
 }
 if(!silk&&!chitin){
   let gap:f32=fract(s0+.44+.17*bark);
   let opening:f32=1.-smoothstep(.015,.14,max(0.,gap-.26*(bark-.08)));
   if(gap<.26*(bark-.08)){
     let a:f32=x;x=.867*x-.498*y;y=.867*y+.498*a;
     l=vec3f(.867*l.x-.498*l.y,.867*l.y+.498*l.x,l.z);
     w=x+77.*n;layer=.27;
   }else{layer=1.-opening*.5;}
 }
 let outer:vec3f=nanoCord(w,size,0.,key+72u);
 let thin:f32=nanoField(w*.024,y*.006,key+82u);
 var r:f32=w+23.*thin+size*.061*n+size*.091*bark;
 if(silk){r+=y*.25;}
 let ropePitch:f32=select(select(39.,24.,chitin),69.,silk);
 let rope:vec3f=nanoCord(r,ropePitch,0.,key+31u);
 var f:f32=r+3.8*nanoField(r*.090,y*.021,key+38u)+.44;
 var ply:f32=0.;
 if(silk){
   let arc:f32=2.*fract(r/69.+.5)-1.;
   let twist:f32=(arc+.22*arc*arc*arc)+y*.033+1.57*rope.z;
   ply=2.*fract(twist)-1.;f=21.*twist+2.3*thin;slant+=.51*ply;
 }
 let diameter:f32=select(select(4.1,3.4,chitin),8.6,silk);
 let chainPitch:f32=select(.52,.85,silk);
 let thinNoise:f32=nanoField(f*.53,y*.32,key+53u);
 let chainBase:f32=f+.35*thinNoise;
 let chain:vec3f=nanoCord(chainBase,chainPitch,0.,key+133u);
 let t:f32=y*select(1.94,2.3,silk)+chain.z+.64*thinNoise;
 let g:f32=2.*fract(t)-1.;
 let rough:f32=thinNoise+(.4-sq(g))*select(.3,.19,mat==0)+.39*nanoField(f*2.95,y*2.83,key+33u);
 let grain:f32=g*(1.-sq(g))*select(1.,.57,mat==0);
 // Carry the mean pore coverage into the unresolved bundle.
 // The section brightness is relative to the average inner fibre.
 var amount:f32=(1.-.83*outer.y)*layer/(1.-.68*.42077048);
 if(silk){amount*=1.-.62*smoothstep(.66,1.,abs(ply));}
 amount*=bed;
 let tint:f32=saturate(.35+.51*outer.z+.46*thin+.27*n);
 var col:vec3f=nMix(vec3f(.12,.066,.028),vec3f(.79,.58,.24),tint);
 if(chitin){
   col=nMix(vec3f(.054,.15,.26),vec3f(.16,.69,.56),tint);
   col=nMix(col,vec3f(.73,.35,.12),.76*smoothstep(.65,.95,rope.z+.29*n));
 }
 if(silk){
   col=nMix(vec3f(.24,.043,.12),vec3f(.91,.38,.28),tint);
   col=nMix(col,vec3f(.99,.66,.39),.56*sq(1.-sq(ply)));
 }
 // Integrate angular variation within each unresolved cylinder. Each
 // phase shift preserves the uniform measure on its own circumference.
 // Sample normals and local transmission together before averaging.
 let fine:f32=smoothstep(.88,1.67,px/chainPitch);
 let middle:f32=smoothstep(.75,1.35,px/diameter);
 let wide:f32=smoothstep(.24,1.,px/ropePitch);
 var taps:i32=1;
 if(fine>0.){taps=4;}
 var light:vec3f=vec3f(0.,0.,0.);
 for(var i:i32=0;i<taps;i++){
   let phase0:f32=f32(i)*.25;
   let thread:vec3f=nanoCord(r,ropePitch,wide*phase0,key+31u);
   let fiber:vec3f=nanoCord(f,diameter,middle*fract(phase0*3.),key+51u);
   let link:vec3f=nanoCord(chainBase,chainPitch,fine*phase0,key+133u);
   let groove:f32=saturate(fiber.y+select(.53,.21,mat==0)*(link.y-.42077048));
   let loss:f32=(1.-.78*thread.y)*(1.-.68*groove);
   // Within a cellulose bundle the inner chains share a common surface.
   // The deep grooves are between entire microfibrils, with shallower
   // relief between chains along a single fibril.
   let wall:bool=mat==0;
   let face:f32=.29*outer.x+.52*thread.x+.61*(fiber.x+select(.67,.24,wall)*link.x)+.35*rough;
   let normal:vec3f=normalize(vec3f(face,face*slant+.31*n+.24*thin+.39*rough+grain,1));
   let hl:f32=nanoShine(normal,l);
   let direct:f32=max(0.,dot(l,normal));
   let pigment:f32=.46+.49*rope.z+.47*rough+.22*thin+.22*n+.25*fiber.z;
   let base:f32=pigment*(.20+direct*1.07)*select(1.,1.53-.77*fiber.y,wall);
   let rim:f32=.24*sq(1.-normal.z);
   let flash:f32=.49*sq(hl)+.095*hl;
   light=nMad(light,col,loss*base);
   light=nMad(light,vec3f(.34,.72,.86),loss*rim);
   light=nMad(light,vec3f(1,.96,.86),loss*flash);
 }
 return nMad(vec3f(.007,.009,.015),light,amount/f32(taps));
}
fn nanoRock(x:f32,y:f32,px:f32,material:i32,key:u32,l:vec3f)->vec3f{
 let m:f32=nanoField(x*.0031,y*.0031,key);
 let t:f32=nanoField(x*.037,y*.037,key+31u);
 let a0:f32=x+57.*m+3.7*t;let w:f32=y+42.*nanoField(x*.0021,y*.0021,key+92u)+t*5.;
 let g:NanoGrain=nanoGrain(a0/487.,w/487.,key+229u,.74);
 let q:NanoGrain=nanoGrain(a0/62.,w/62.,key+354u,.79);
 let lip:f32=1.-smoothstep(.003,.065,g.b);
 let line:f32=1.-smoothstep(.002,.067,q.b);
 let cut:f32=smoothstep(.003,.04,g.b)*.8+.2;
 var col:vec3f=vec3f(0.,0.,0.);var n:vec3f=vec3f(0.,0.,0.);
 if(drawingOf(material)==5){
   let slope:f32=1.57+g.k*3.49;let a:f32=cos(slope);let b:f32=sin(slope);
   let k:f32=x*a+y*b;let j:f32=y*a-x*b;
   let h:f32=k*.039+1.42*m+t*.23;
   let riser:f32=fract(h);
   let ledge:f32=(1.-smoothstep(0.,.098,riser))*(1.-smoothstep(1.4,5.,px));
   var grain:f32=0.;
   n=nMad(vec3f(.64*a,.64*b,1),g.normal,lip*.76);
   n=nMad(n,q.normal,(.24*line));
   n=nMad(n,vec3f(a,b,0),(ledge*.7+.36*t+.28*m));
   if(px<1.4){
     grain=(1.-smoothstep(.35,1.4,px))*nanoField(x*.57,y*.64,key+34u);
     n.x+=.36*grain;n.y+=.23*grain;
   }
   {
     // Integrate the microfacet distribution with the ray samples.
     // Prefiltering the normal before a specular response removes glints
     // from unresolved terraces and biases the entire crystallite.
     let spacing:vec3f=metalStep(material);
     let Y:f32=j/select(spacing.y,.25,material==5)+.5*floor(h);let J:f32=floor(Y+.5);
     let X:f32=fract(k/select(spacing.x,.289,material==5)+select(.5*(J+1.),.5,bodyCentred(material)==1))-.5;
     let d:f32=Y-J;let fade:f32=1.-smoothstep(.035,.18,px);
     n=nMad(n,vec3f(a*X-b*d,b*X+a*d,0),1.16);
     // Centred square lattice. E[X² + d²] is 1/6.
     grain+=fade*(.35-2.1*(X*X+d*d));
   }
   n=normalize(n);let shine:f32=nanoShine(n,l);
   let band:f32=max(.16,.32+.32*q.k+.16*m+.56*grain+.22*riser-.37*ledge);
   let glint:f32=saturate(1.02*dot(n,l));
   var tint:vec3f=metalColour(material);
   var light:vec3f=vec3f(.91,.97,1.);
   if(material==5){tint=vec3f(1,.431,.072);light=vec3f(1,.83,.52);}
   if(material==8){light=vec3f(1.,.81,.69);}
   col=nMul(tint,(band*(.15+.90*sq(glint))+.10*shine));
   col=nMad(col,light,(.54*sq(shine)));
 }else{
   let tilt:f32=tau*g.k;
   n=nMad(vec3f(.36*sin(tilt),.36*cos(tilt),1),g.normal,lip);
   n=nMad(n,q.normal,(.74*line));
   var grit:f32=0.;
   if(px<40.){
     let fade:f32=1.-smoothstep(8.,40.,px);
     let b:NanoGrain=nanoGrain(x*.147+.44*t,y*.147+.26*t,key+413u,.83);
     n=nMad(n,vec3f(b.x,b.y,0),(1.36*fade));
     grit=fade*(.27*b.k+.42*(1.-b.a)-.257-.31*(1.-smoothstep(.01,.13,b.b)));
     if(px<20.){
       let f:f32=1.-smoothstep(5.,20.,px);
       let dust:NanoGrain=nanoGrain(1.56*x,1.56*y,key+341u,.77);
       n=nMad(n,vec3f(dust.x,dust.y,0),(.84*f));
       grit+=f*(.13*dust.k+.24*(.38-dust.a)-.05);
     }
   }
   n=normalize(n);let shine:f32=nanoShine(n,l);
   let tint:f32=.18+.41*g.k+.22*q.k+.27*m+.17*t;
   col=nMix(vec3f(.023,.046,.11),vec3f(.31,.59,.82),tint);
   col=nMix(col,vec3f(.78,.39,.13),smoothstep(.68,.92,q.k+.41*t+.32*m)*.82);
   col=nMul(col,max(.07,.59+.34*q.k+.3*t+grit-.31*line)*(.26+.82*saturate(dot(n,l))));
   col=nMad(col,vec3f(.92,1,1),(.56*sq(shine)+.12*shine));
 }
 return nMad(vec3f(.005,.009,.018),col,cut);
}
fn nanoVesicles(x:f32,y:f32,px:f32,key:u32,l:vec3f)->vec3f{
 var ball:NanoGrain=nanoGrain(x/749.,y/749.,key+18u,.32);
 var size:f32=.271+.064*ball.k;
 var q:f32=ball.a/size;
 let bg:f32=nanoField(x*.002,y*.002,key+22u);
 var water:vec3f=nMix(vec3f(.002,.013,.042),vec3f(.012,.17,.16),bg+.52);
 // Local scattering in the liquid between vesicles. Preserve the
 // field in the solvent instead of returning a flat background.
 let solute:f32=nanoField(x*.29,y*.23,key+728u);
 let cluster:f32=nanoField(x*1.35+solute,y*1.7,key+729u);
 water=nMul(water,1.+.29*solute+.16*cluster);
 if(q>=1.){
   let s:NanoGrain=nanoGrain(x/136.,y/136.,key+73u,.72);
   if(s.a>.076+.176*s.k){return water;}
   size=.076+.176*s.k;q=s.a/size;ball=s;
 }
 let z:f32=sqrt(max(0.,1.-sq(q)));
 var n:vec3f=vec3f(ball.x/size,ball.y/size,z);
 let ripple:f32=nanoField(x*.021,y*.021,key+91u);
 let inside:f32=nanoField(x*.011,y*.011,key+109u);
 water=nMul(water,1.+.79*inside);
 let rim:f32=sq(1.-z);var tone:f32=.57+.44*ripple+.28*inside;var detail:f32=0.;
 if(px<7.){
   let fade:f32=1.-smoothstep(1.5,7.,px);
   let pore:NanoGrain=nanoGrain(x*.052+.32*ripple,y*.052+.34*ripple,key+89u,.899);
   let depth:f32=1.-smoothstep(.115,.17,pore.a);
   let ring:f32=1.-smoothstep(.0,.085,abs(pore.a-.17));
   let beads:f32=1.-smoothstep(.006,.021,abs(pore.a-.19));
   let protein:f32=fade*smoothstep(.47,.68,pore.k);
   detail=protein*(.69*ring+.31*beads);
   tone*=1.-.76*depth*protein;
   n=nMad(n,vec3f(pore.x,pore.y,0),(protein*ring*5.));
   n=nMad(n,vec3f(.26*inside,.37*ripple,0),fade);
   if(px<.6){
     let f:f32=1.-smoothstep(.10,.60,px);
     let head:NanoGrain=nanoGrain(x*1.24+.29*ripple,y*1.24+.42*ripple,key+36u,.69);
     n=nMad(n,vec3f(head.x,head.y,0),(f*(1.79+.69*(1.-smoothstep(.01,.10,head.b)))));
     tone+=f*(.25*head.k+.51*(1.-head.a)-.31-.31*(1.-smoothstep(.00,.12,head.b)));
   }
 }
 n=normalize(n);
 let fresnel:f32=.59*rim+.11*sq(1.-z);
 let direct:f32=saturate(dot(n,l));let shine:f32=nanoShine(n,l);
 var film:vec3f=nMix(vec3f(.035,.21,.46),vec3f(.038,.53,.44),.26+.53*ball.k+.29*ripple);
 film=nMix(film,vec3f(.99,.49,.19),detail);
 var bright:vec3f=nMul(film,(tone*(.33+.67*direct)));
 bright=nMad(bright,vec3f(.46,.88,.92),(.47*fresnel+.35*shine+.56*sq(shine)));
 return nMad(bright,water,.22);
}
// Unit-cell scatter integrates balls, bonds and shadow rays over the
// projected footprint (tests/molecule-energy.c). The overlayer varies
// spatially even where a single bond is finer than the detector.
fn nanoGain(base:vec3f,material:i32)->f32{
 let incident:f32=(base.x+base.y+base.z)/3.;
 let kind:i32=drawingOf(material);
 // Cellulose has a dark interstitial medium. Most of its response
 // comes from light scattered along the fibre rather than a uniform
 // backing. Apply the same coefficients to the unit-cell integral.
 if(kind==0){return .195+3.97*incident;}
 if(kind==5){return .22+.76*incident;}
 if(kind==2){return .29+.94*incident;}
 return .55+2.04*incident;
}
// Integrated excess over the light that would reach the sensor
// through the interstitial medium. Resolve occlusion *before* filtering.
fn atomMean(veil:vec3f,gain:f32,material:i32)->vec3f{
 if(material==0){return nMad(nMul(vec3f(0.092823,0.062889,0.066977),gain),veil,-0.494511);}
 if(material==1){return nMad(nMul(vec3f(0.050512,0.060707,0.087078),gain),veil,-0.434914);}
 if(material==2){return nMad(nMul(vec3f(0.201511,0.099291,0.057212),gain),veil,-0.484795);}
 if(material==3){return nMad(nMul(vec3f(0.095265,0.055739,0.055091),gain),veil,-0.293047);}
 if(material==4){return nMad(nMul(vec3f(0.084928,0.066024,0.077347),gain),veil,-0.521276);}
 if(material==9){return nMad(nMul(vec3f(0.148058,0.125768,0.098247),gain),veil,-0.595594);}
 if(material==10){return nMad(nMul(vec3f(0.139633,0.095470,0.070176),gain),veil,-0.454197);}
 if(material==11){return nMad(nMul(vec3f(0.467458,0.479683,0.467854),gain),veil,-0.954967);}
 if(material==12){return nMad(nMul(vec3f(0.333535,0.380600,0.407518),gain),veil,-0.954538);}
 if(material==13){return nMad(nMul(vec3f(0.352402,0.343174,0.317931),gain),veil,-0.948132);}
 if(material==14){return nMad(nMul(vec3f(0.185785,0.067977,0.052176),gain),veil,-0.495226);}
 if(material==15){return nMad(nMul(vec3f(0.132252,0.086938,0.095792),gain),veil,-0.321011);}
 if(material==16){return nMad(nMul(vec3f(0.154415,0.103316,0.045957),gain),veil,-0.289049);}
 if(material==17){return nMad(nMul(vec3f(0.039954,0.056811,0.059153),gain),veil,-0.167213);}
 if(material==18){return nMad(nMul(vec3f(0.032971,0.064198,0.068075),gain),veil,-0.308462);}
 if(material==19){return nMad(nMul(vec3f(0.443759,0.407254,0.325599),gain),veil,-0.952358);}
 if(material==20){return nMad(nMul(vec3f(0.560714,0.550878,0.502289),gain),veil,-0.953455);}
 if(material==21){return nMad(nMul(vec3f(0.223309,0.254579,0.287629),gain),veil,-0.955751);}
 // The measured moments belong to the element. Use atomic number so
 // importing a different saved material order cannot exchange two cells.
 let charge:i32=elementNumber(material);
 if(charge==26){return nMad(nMul(vec3f(0.256029,0.310118,0.328726),gain),veil,-0.844995);}
 if(charge==24){return nMad(nMul(vec3f(0.313659,0.369677,0.428655),gain),veil,-0.845785);}
 if(charge==29){return nMad(nMul(vec3f(0.572479,0.248308,0.152292),gain),veil,-0.951138);}
 return nMad(nMul(vec3f(0.581080,0.315486,0.104455),gain),veil,-0.949585);
}
fn bondMean(veil:vec3f,gain:f32,material:i32)->vec3f{
 if(material==0){return nMad(nMul(vec3f(0.007792,0.012223,0.013776),gain),veil,-0.074320);}
 if(material==1){return nMad(nMul(vec3f(0.004544,0.007282,0.008266),gain),veil,-0.050636);}
 if(material==2){return nMad(nMul(vec3f(0.007087,0.011136,0.012525),gain),veil,-0.055689);}
 if(material==3){return nMad(nMul(vec3f(0.002025,0.003196,0.003637),gain),veil,-0.024448);}
 if(material==4){return nMad(nMul(vec3f(0.007266,0.011424,0.012900),gain),veil,-0.070309);}
 if(material==9){return nMad(nMul(vec3f(0.011991,0.019413,0.022491),gain),veil,-0.153412);}
 if(material==10){return nMad(nMul(vec3f(0.008206,0.013217,0.015222),gain),veil,-0.106493);}
 if(material==14){return nMad(nMul(vec3f(0.016546,0.026685,0.030532),gain),veil,-0.179415);}
 if(material==15){return nMad(nMul(vec3f(0.007565,0.012176,0.013642),gain),veil,-0.062042);}
 if(material==16){return nMad(nMul(vec3f(0.008205,0.013304,0.014927),gain),veil,-0.070841);}
 if(material==17){return nMad(nMul(vec3f(0.002628,0.004129,0.004601),gain),veil,-0.021343);}
 if(material==18){return nMad(nMul(vec3f(0.005700,0.008983,0.010040),gain),veil,-0.048498);}
 return vec3f(0.,0.,0.);
}
// Projected molecular diameter in pixels. The C preparation pass and
// both ray kernels must agree on the last non-zero detector response.
fn bondSupport(px:f32)->f32{return .18/max(px,1e-9);}
fn nanoProjection(base:vec3f,material:i32,px:f32,kind:i32,surface:vec3f)->vec3f{
 let gain:f32=nanoGain(base,material);
 let look:i32=drawingOf(material);
 let wall:bool=look==0;
 let veil:vec3f=nMix(base,vec3f(.003,.009,.018),select(.58,.976,wall));
 // The teaching model distinguishes translucent protein and chitin from
 // denser mineral and metal deposits. These are display opacities.
 var opacity:f32=select(.85,.976,wall);
 if(look==1){opacity=.61;}
 if(look==4){opacity=.72;}
 var atom:vec3f=atomMean(veil,gain,material);
 var bond:vec3f=bondMean(veil,gain,material);
 let pitch:f32=bondSupport(px);
 if(pitch>1.){
   // A molecule spans a range of projected frequencies. Transfer its
   // unresolved moment to local sphere and bond samples a band at a
   // time. Each octave carries the same fraction of the contrast. At
   // the limit the cell mean already includes its occluded background.
   let bands:f32=log2(pitch);
   let fine:f32=saturate((bands-.4)/6.1);
   let body:f32=saturate(bands/6.1);
   var sphere:vec3f=vec3f(0.,0.,0.);var cylinder:vec3f=vec3f(0.,0.,0.);
   if(kind==6){cylinder=nMad(nMul(surface,gain),veil,-1.);}
   else if(kind>=0){sphere=nMad(nMul(surface,gain),veil,-1.);}
   atom=nMix(atom,sphere,.55*body+.45*fine);
   bond=nMix(bond,cylinder,fine);
 }
 let result:vec3f=nMad(nMad(veil,atom,opacity),bond,opacity);
 if(wall){return vec3f(result.x*1.14,result.y*1.06,result.z*.79);}
 return result;
}
fn nanoBulk(base:vec3f,material:i32)->vec3f{
 return nanoProjection(base,material,1.,-1,vec3f(0.,0.,0.));
}
// END shared section materials
fn nanoLamp()->vec3f{return normalize(vec3f(.846*u[1293],.846*u[1294],.533));}
fn nanoFacet(sensor:vec2f,nm:f32)->vec3f{
 let material=i32(u[1283]);let px=nm*footprintStretch/max(u[1020],u[1021]);
 let look=drawingOf(material);
 let xy=vec2f(u[1317],u[1320])+nm*(sensor.x*vec2f(u[1286],u[1287])+sensor.y*vec2f(u[1288],u[1289]));
 let t=floor(xy/4096.);
 let local=xy-t*4096.;
 let base=vec2u(u32(u[1318])|(u32(u[1319])<<16u),u32(u[1321])|(u32(u[1322])<<16u))+vec2u(vec2i(t));
 let span=vec2u(1)+vec2u(local<vec2f(272.));
 let weight=smoothstep(vec2f(0),vec2f(272.),local);
 let lamp=nanoLamp();var color=vec3f(0);
 for(var j=0u;j<span.y;j++){
   for(var i=0u;i<span.x;i++){
     let m=base-vec2u(i,j);
     let key=hash32(u32(u[1290])^(m.x*0x62cda735u)^(m.y*0xac3b95d7u));
     let q=local+vec2f(f32(i),f32(j))*4096.;
     var shade=vec3f(0);
     if(look==2||look==5){shade=nanoRock(q.x,q.y,px,material,key,lamp);}
     else if(look==3){shade=nanoVesicles(q.x,q.y,px,key,lamp);}
     else{shade=nanoStrands(q.x,q.y,px,look,key,lamp);}
     color+=shade*mineralTint(material)*(select(weight.x,1.-weight.x,i==1u)*select(weight.y,1.-weight.y,j==1u));
   }
 }
 return saturate(color);
}
// Integrate a quartet of subpixel positions without softening a facet
// normal before lighting. Their offsets wrap inside the same detector.
fn nanoSurface(nm:f32)->vec3f{
 let a=nanoFacet(sensorUV,nm);
 let side=max(u[1020],u[1021]);let px=nm/side;
 let signal=smoothstep(.104,.32,px)*(1.-smoothstep(4.,8.,px));
 if(signal<=0.||quick){return a;}
 let delta=tapUV/side;
 let b=nanoFacet(sensorUV+vec2f(delta.x,0),nm);
 let c=nanoFacet(sensorUV+vec2f(0,delta.y),nm);
 let d=nanoFacet(sensorUV+delta,nm);
 return mix(a,((a+b)+(c+d))*.25,signal);
}
