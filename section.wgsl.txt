// Non-optical observations use the same jitter, shutter, light, path
// termination and film as the parent. All model geometry comes from
// sectionData in optics/sections.h. The device resolves visibility.
@group(0) @binding(0) var<storage,read> model:array<f32>;
fn model3(i:u32)->vec3f{return vec3f(model[i],model[i+1u],model[i+2u]);}
fn molCell(p:vec2f)->u32{
 let ij=vec2u(vec2i(floor(p*64./vec2f(model[4],model[5]))))&vec2u(63);
 return ij.x+64u*ij.y;
}
fn molDelta(d:vec2f)->vec2f{
 let size=vec2f(model[4],model[5]);
 return select(select(d,d+size,d< -.5*size),d-size,d>.5*size);
}
fn molLit(p:vec3f,l:vec3f)->f32{
 let cell=u32(model[13])+molCell(p.xy-p.z*l.xy/l.z);
 var sunlight=1.;
 let stop=u32(model[cell+1u]);
 for(var i=u32(model[cell]);i<stop;i++){
   let b=16u+10u*u32(model[i]);
   let delta=model3(b)-p;
   let d=vec3f(molDelta(delta.xy),delta.z);
   let t=dot(d,l);
   if(t<=.003){continue;}
   let r2=sq(model[b+6u]);let margin=r2-dot(d,d)+t*t;
   if(margin>0.){sunlight*=1.-.87*smoothstep(0.,r2*min(1.,3.*t+.12),margin);}
 }
 return sunlight;
}
struct MolContact{value:vec3f,kind:i32}
fn moleculePlate(xy:vec2f,nm:f32,material:i32)->MolContact{
 let p=xy*nm;
 let c=model[6];let s=model[7];let size=vec2f(model[4],model[5]);
 let rotated=vec2f(c*p.x-s*p.y,s*p.x+c*p.y);
 let uv=rotated-size*floor(rotated/size+.5);
 let bin=u32(model[12])+molCell(uv);
 let stop=u32(model[bin+1u]);
 var n=vec3f(0);var top= -9.;var cap=1.;var kind= -1;var focus=false;
 let r2=dot(p,p);
 for(var j=u32(model[bin]);j<stop;j++){
   let b=16u+10u*u32(model[j]);
   let a=model3(b);let d=model3(b+3u);let r=model[b+6u];var z=a.z;
   if(z+r+max(0.,d.z)<top){continue;}
   let delta=molDelta(uv-a.xy);
   let typeID=i32(model[b+9u]);
   var normal=vec3f(0);var contact=1.;
   if(typeID==6){
     let inv=model[b+7u];let d2=model[b+8u];
     var t=dot(delta,d.xy)*inv;
     let v=delta-d.xy*t;let gap=r*r-dot(v,v);
     if(gap<=0.){continue;}
     let dz=sqrt(gap*d2*inv);z+=t*d.z+dz;t+=dz*d.z/d2;
     if(t<=0.||t>=1.||z<=top){continue;}
     normal=vec3f(delta-d.xy*t,dz/(d2*inv));
     contact=.4+.6*smoothstep(.16,.51,min(t,1.-t));
   }else{
     let gap=r*r-dot(delta,delta);
     if(gap<=0.){continue;}
     let dz=sqrt(gap);z+=dz;
     if(z<=top){continue;}
     normal=vec3f(delta,dz);
   }
   n=normal/r;kind=typeID;top=z;cap=contact;focus=kind!=6&&dot(a,a)==0.&&r2<.023;
 }
 let metal=plateOf(material)==5;
 let cue=1./(1.+r2/select(.0044,.023,metal));
 let ground=vec3f(.003,.008,.018)+vec3f(.112,.052,.019)*sq(cue);
 let spot=.815;
 if(kind<0){return MolContact(ground*(.48+.92*spot),kind);}
 let pigments=array<vec3f,8>(vec3f(.081,.254,.282),vec3f(.89,.115,.064),vec3f(.84,.88,.89),
   vec3f(.064,.31,.91),vec3f(.94,.542,.156),vec3f(.94,.48,.087),vec3f(.24,.36,.404),vec3f(.93,.74,.10));
 let pigment=select(pigments[kind],metalColour(material),kind==5);let lamp=model3(8u);
 let ndl=dot(n,lamp);let horizon=sq(1.-n.z);
 var vis=0.;
 if(ndl>0.){vis=molLit(vec3f(uv,top),lamp);}
 let fill=max(0.,dot(n,vec3f(-.73,-.51,.41)));
 let rim=sq(max(0.,-.86*dot(n.xy,lamp.xy)+.36*n.z));
 let skyfill=vec3f(.49,.78,1)*(.112+.265*fill);
 let direct=vec3f(1,.897,.746)*(1.14*vis*max(0.,ndl));
 var color=pigment*(skyfill+direct);
 let r=n*(2.*ndl)-lamp;
 let shine=sq(sq(sq(sq(sq(max(0.,r.z))))));
 let v=vec3f(0,0,-1)+n*(2.*n.z);
 let edge=smoothstep(.815,.95,-v.y)*(1.-smoothstep(.43,.79,abs(v.x)));
 let strip=smoothstep(.56,.89,v.x-.32*v.y);
 if(metal){
   let warm=smoothstep(.43,.97,v.x+.24*v.y);
   let grad=smoothstep(.34,.69,v.y+.13*v.x);
   color=pigment*(.024+.155*fill+.68*warm+.99*edge+.23*grad+direct*.83);
   color*=.41+.59*smoothstep(.02,.68,n.z);
 }else{color+=vec3f(.39,.75,.91)*(.117*strip);}
 color+=vec3f(.82,.95,1)*(.62*shine*vis+.28*edge);
 color+=vec3f(.26,.69,.92)*(.088*rim+.17*horizon);
 if(focus){
   let edgeGain=1.-n.z*n.z;
   color+=vec3f(1,.64,.26)*((.025+.72*sq(sq(edgeGain)))*select(1.,.54,metal));
 }
 let brightness=.18+1.05*spot;
 let signal=mix(ground,color*(cap*brightness),.11+.89*smoothstep(-.79,.105,top));
 return MolContact(signal,kind);
}

// Illustrative orbital density and charged-probe envelope, in pm.
// Marks are sample texture, never electron positions.
fn atomHalo(a:f32)->f32{return 1./(1.+a*a);}
fn atomMarks(v:vec2f,pitch:f32,px:f32,key:u32)->f32{
 if(px>=pitch){return .76;}
 let p=vec2f(v.x+v.y*.31,v.y)/pitch;
 let cell=vec2u(vec2i(floor(p)));
 let h=hash32(cell.x*0x9e3779b9u+cell.y*0x3d20adeau+key);
 let a=fract(p.x)-(.07+.86*f32((h>>8u)&255u)/255.);
 let b=fract(p.y)-(.07+.86*f32((h>>16u)&255u)/255.);
 let f=f32(h&255u)/255.;
 let d2=sq(a-.31*b)+sq(b);let r2=.003+.008*sq(f)+.22*sq(px/pitch);
 let value=sq(r2/(d2+r2))*.014/r2;
 return mix(.65+(1.+18.*sq(sq(sq(f))))*value,.76,smoothstep(.23,1.,px/pitch));
}
fn atomOrbital(v:vec2f,r:f32,px:f32,Z:i32,key:u32,lighting:f32)->vec3f{
 var rho=0.;var f=0.;var angular=v.x/r;
 var hue=vec3f(.046,.683,1);var shadow=vec3f(.014,.081,.235);
 if(Z>=79){
   rho=r*(.074+.0027*f32(Z-79));f=.081*sq(rho)*(sq(rho)-14.*rho+42.);
   angular=(v.x-v.y)*(v.x+v.y)/sq(r);
   hue=vec3f(1,.437,.083);shadow=vec3f(.205,.027,.009);
 }else if(Z==47){
   rho=r*.074;f=.22*sq(rho)*(6.-rho);
   angular=(v.x-v.y)*(v.x+v.y)/sq(r);
 }else if(Z>=22){
   rho=r*(.077+.003*f32(Z-24));f=.464*sq(rho);
   angular=(v.x-v.y)*(v.x+v.y)/sq(r);
 }else if(Z>=13){
   rho=r*(.052+.0095*f32(Z-14));f=.94*rho*(4.-rho);
   hue=vec3f(.37,.275,1);shadow=vec3f(.067,.023,.196);
 }else{
   rho=r*select(.0614,.086,Z==8);f=1.36*rho;
   if(Z==8){hue=vec3f(1,.175,.066);shadow=vec3f(.237,.023,.090);}
 }
 if(Z>8&&Z!=14&&Z!=79){hue=elementHue(Z);shadow=hue*.126;}
 let val=sq(f)*exp(-rho);let density=val*sq(angular);
 let core=exp(-r*(f32(Z)-.3)*.0378);
 let vLight=density/(density+.15);let cLight=core/(core+.22);let veil=val/(val+.3);
 let grain=atomMarks(v,select(2.3,3.3,Z>=47),px,key);
 let fine=atomMarks(v,.29,px,key+337u);
 let scatter=mix(grain,fine,.81*smoothstep(0.,48.,59.-r))*.75+.25;
 let fibres=atomMarks(v,.032,px,key+156u);
 let sky=smoothstep(-.9,.4,lighting);
 let light=mix(shadow,hue,.19+.69*sky);
 var tone=light*((.26*vLight+.43*density/(1.+density))*(.26+.74*scatter));
 tone+=shadow*(.12*veil+.07*val/(.07+density)*.02);
 let highlight=select(vec3f(1,.512,.188),vec3f(.25,.913,1),Z>=79||Z==8);
 let detail=mix(fine,fibres,.82*(1.-smoothstep(1.,10.,r)));
 tone+=highlight*((.09*cLight+.48*sq(core))*(.19+.43*sky+.38*detail));
 tone+=vec3f(.67,.844,1)*(.15*sq(vLight)*scatter+.15*sq(core)*detail);
 let contours=.021*atomHalo(117.*(vLight-.075))+.042*atomHalo(98.*(vLight-.33))+.065*atomHalo(94.*(vLight-.72));
 tone+=hue*(contours*(.27+.73*sky));
 return tone+highlight*(.042*atomHalo(160.*(core-.52)));
}
fn atomProbes(v:vec2f,radius:f32,a:f32,spacing:f32,px:f32,lighting:f32,key:u32)->vec3f{
 let x=v.x/a;let y=v.y/a;let r=radius/a;
 let focus=x+r;let det=sq(y)-4.*focus;let root=sqrt(max(0.,det));
 let sigma=.084;let width=sqrt(sq(sigma)+sq(px*.128/a));var beam=0.;var halo=0.;
 var prev= -999.;
 for(var k=0;k<2;k++){
   var b=.5*(y+select(root,-root,k!=0));
   let q=floor(b/spacing)+.5;
   if(q==prev||abs(q)>34.){continue;}
   prev=q;b=spacing*q;
   let grad=sq(1.+x/r)+sq(y/r-b);
   let d2=sq(sq(b)-b*y+focus)/(.00001+grad);
   let bright=.13+.63*unit(u32(i32(q+35.))+key);
   let intensity=bright*atomHalo(.048*q);
   beam+=intensity*sigma*width/(d2+sq(width));
   halo+=intensity*.0324/(d2+.0324);
 }
 let side=.73+.34*lighting;
 let plume=atomHalo((max(0.,-det)+.16*abs(det))/(r+.2));
 let tint=mix(vec3f(.042,.216,.409),vec3f(.341,.862,.987),side);
 return tint*(1.36*beam+.075*halo)+vec3f(.084,.245,.364)*(plume*.26*side*atomHalo(r*.057));
}
fn atomPlate(xy:vec2f,pm:f32,Z:i32,key:u32,lamp:vec3f)->vec3f{
 let px=pm*footprintStretch/max(u[1020],u[1021]);
 let d=pm*xy;let r=sqrt(dot(d,d)+1.e-18);
 let a=.21+.68*unit(key+4282u);var b=sqrt(1.-a*a);
 if((hash32(key+64u)&1u)!=0u){b= -b;}
 let v=vec2f(a*d.x+b*d.y,a*d.y-b*d.x);
 let lighting=dot(lamp.xy,d)/(r+.0007);
 let mist=atomMarks(v,.03,px,key+549u);
 let fog=atomHalo(r*.26);
 var plate=vec3f(.0024,.0049,.0121)+vec3f(.003,.010,.022)*(fog*(.64+.34*mist));
 let orbital=smoothstep(.72,3.6,r);
 if(orbital>0.){
   plate+=atomOrbital(v,r,px,Z,key,lighting)*orbital;
   plate+=vec3f(1,.56,.21)*(orbital*(.14*atomHalo(r*.29)+.82*atomHalo(r*.65)));
 }
 let intensity=1.-smoothstep(1.8,6.2,r);
 if(r<6.2){
   let inner=1.-smoothstep(.10,.31,r);
   let s=.144+.36*unit(key+750u);let c=sqrt(1.-s*s);
   let t=vec2f(c*d.x+s*d.y,c*d.y-s*d.x);
   plate+=atomProbes(t,r,.105,1.24,px,lighting,key)*(intensity*smoothstep(.08,.24,r));
   if(inner>0.){plate+=atomProbes(t,r,.0055,.92,px,lighting,key+278u)*inner;}
 }
 let distance=r*1000.;
 let seen=select(nuRadius(Z),3.02,Z==8);
 let hot=atomHalo(distance/seen);let flare=atomHalo(distance/(seen*4.));
 let glow=atomHalo(distance/(seen*18.));
 plate+=vec3f(1,.532,.218)*(1.2*hot+.16*flare+intensity*.033*glow);
 plate+=vec3f(.011,.072,.112)*(intensity*glow*mist*(.6-.4*lighting));
 return saturate(plate);
}

// A selected isotope and its central proton. Ball positions, ribbons and
// colours are illustrative marks. No measured particle coordinates.
fn nuNoise(x:f32,y:f32)->f32{
 let tile=u32(model[14])+31u;
 let p=vec2f(x,y);let ij=vec2u(vec2i(floor(p)));
 let a=ij.x&63u;let b=(ij.x+1u)&63u;
 let c=tile+(ij.y&63u)*64u;let d=tile+((ij.y+1u)&63u)*64u;
 let t=smoothstep(vec2f(0),vec2f(1),fract(p));
 return mix(mix(model[c+a],model[c+b],t.x),mix(model[d+a],model[d+b],t.x),t.y);
}
fn nuSpark(x:f32,y:f32)->f32{
 let tile=u32(model[14])+31u;
 let p=vec2f(x,y);let ij=vec2u(vec2i(floor(p)))&vec2u(63);
 let a=ij.x+ij.y*64u;
 let v=fract(p)-.17-.66*vec2f(model[tile+a],model[tile+(a^1333u)]);
 let l=model[tile+(a^2190u)];
 return sq(l*l)*sq(saturate(1.-dot(v,v)*35.));
}
fn nuWave(phase:f32)->f32{
 let s=2.*fract(phase/tau+.5)-1.;
 return sq(sq(1.-s*s*(3.-2.*abs(s))));
}
fn nuSea(x:f32,y:f32,lamp:vec3f)->vec3f{
 let rr=x*x+y*y;
 let nx=nuNoise(15.*x,15.*y);let ny=nuNoise(19.*y-2.,19.*x);
 let q=x+.015*(nx-.5);let w=y+.015*(ny-.5);
 let knots=nuNoise(q*90.,w*90.)-.5;
 let vapour=nuNoise(q*36.+knots*.23,w*36.);let fine=nuNoise(x*520.,y*520.);
 var light=vec3f(.001,.002,.009);let p=vec3f(x,y,0);
 let halo=1./(1.+rr*9.);let cloud=nuNoise(x*6.+.57*nx,y*6.+.43*ny);
 light+=mix(vec3f(.003,.065,.23),vec3f(.18,.015,.043),cloud)*(halo*(.024+sq(.64*ny+.36*vapour)*1.55));
 let base=u32(model[14])+4u;
 for(var i=0u;i<3u;i++){
   let k=base+9u*i;
   let d=model3(k+6u);let e=p-model3(k);let dist=dot(e,e);
   let along=saturate(dot(e,d));let arch=4.*along*(1.-along);
   let radial=d.x*e.y-d.y*e.x;
   let width=radial+arch*(.15+.13*(nx-.5)+.048*(ny-.5));
   let tail=1./(1.+sq((along*2.-1.)*.86)*8.);
   let wave=width+arch*(.043*(vapour-.5)+.014*knots);
   let band=1./(1.+sq(wave*10.));
   let thread=nuWave(wave*123.+4.*along+ny*6.);
   let ribbon=band*(.054+thread*.53+.023*fine)*arch;
   let ink=model3(k+3u);let other=model3(base+9u*((i+1u)%3u)+3u);
   light+=mix(ink,other,along)*(ribbon*tail);
   let f=1./(1.+dist*4700.);let g=1./(1.+dist*242.);
   let arc=nuWave(264.*sqrt(dist)+15.*nx+7.*vapour+1.46*knots);
   let stream=g*(.082+.68*arc)*(.34+.66*vapour);
   let l=.83+.81*saturate(dot(e,lamp)*13.);
   light+=ink*(l*(.85*f+stream+g*sq(ny)*.15));
   light+=vec3f(1,.93,.73)*(2.1*f*f);
 }
 let spark=nuSpark(x*137.,y*137.);
 return light+vec3f(.61,.83,1)*(halo*(spark*.97+.026*sq(fine)));
}
fn nuclearPlate(xy:vec2f,fm:f32,lamp:vec3f)->vec3f{
 let x=xy.x*fm;let y=xy.y*fm;
 let r2=x*x+y*y;
 if(r2<.02){return saturate(nuSea(x,y,lamp));}
 let table=u32(model[14]);let extent=model[table];
 let balls=table+31u+4096u;
 var idx= -1;var z= -32.;var rim=10.;
 if(abs(x)<12.&&abs(y)<12.){
   let cell=u32(model[15])+u32(floor(x)+12.)+24u*u32(floor(y)+12.);
   let stop=u32(model[cell+1u]);
   for(var j=u32(model[cell]);j<stop;j++){
     let a=balls+16u*u32(model[j]);let centre=model3(a);
     let h=sq(model[a+6u])-sq(x-centre.x)-sq(y-centre.y);
     if(h>0.){
       let top=centre.z+sqrt(h);
       if(top>z){z=top;idx=i32(a);}
     }else{rim=min(rim,-h);}
   }
 }
 if(idx<0){
   let radius=sqrt(r2);let a=extent*.87;let glow=a*a/(a*a+r2);
   let gas=nuNoise(x*.19,y*.19);let mist=nuNoise(.27*y+gas,.32*x);
   let curl=nuNoise(1.83*x+.62*mist,1.83*y+gas);
   let haze=sq(.29*gas+.53*mist+.18*curl);
   let pulse=1./(1.+sq(1.34*(radius-extent)));
   var sky=vec3f(.004,.009,.023);
   sky+=vec3f(.036,.119,.21)*(glow*(.29+2.85*haze));
   sky+=vec3f(.43,.14,.049)*(pulse*(.085+.27*haze));
   let flecks=nuSpark(x*6.8,y*6.8);
   return saturate(sky+vec3f(.89,.54,.33)*(.14/(1.+80.*rim)+.47*flecks*glow));
 }
 let a=u32(idx);let pos=vec3f(x,y,z);let n=(pos-model3(a))/model[a+6u];
 let ink=model3(a+3u);let lights=model[a+7u];let halfDir=model3(table+1u);
 var contact=1.;var shadow=1.;let nd=dot(n,lamp);
 for(var j=0u;j<8u;j++){
   let other=i32(model[a+8u+j]);if(other<0){break;}
   let d=model3(balls+16u*u32(other))-pos;
   let b=dot(d,lamp);let dist=dot(d,d);
   contact*=.36+.64*smoothstep(.6,3.3,dist);
   if(b>0.&&nd>0.){shadow=min(shadow,smoothstep(.34,1.53,dist-b*b));}
 }
 let cloud=nuNoise(3.*x+z,3.*y+.69*z);
 let scatter=nuNoise(9.*y+2.*cloud,11.*x+z);let dust=nuNoise(52.*x,52.*y);
 let skin=.75+.31*cloud+.17*scatter+.07*dust;
 let edge=sq(1.-n.z);let diffuse=.075+.85*saturate(.17+.87*nd)*(.23+.77*shadow);
 let spark=sq(sq(sq(sq(sq(saturate(dot(n,halfDir)))))));
 let haze=sq(.5+.5*dot(n,halfDir));
 var base=ink*(skin*(diffuse*contact+.22*edge)*lights);
 let bright=mix(ink,vec3f(.96,.96,.91),.69);
 base+=bright*(lights*((.33*spark+.43*sq(spark))*shadow*contact+.069*haze*cloud+.22*edge));
 base+=vec3f(.031,.093,.172)*(.7*sq(saturate(-nd))*(.31+edge));
 let depth=saturate(.5+.5*z/extent);
 var plate=mix(vec3f(.004,.016,.038),base,.38+.62*depth);
 if(lights==1.){
   plate+=vec3f(.97,.55,.093)*(.29*edge+.13*sq(cloud));
   let veil=1.-smoothstep(.04,.25+.23*cloud,r2+.038*scatter-.019);
   if(veil>0.){
     plate=mix(plate,nuSea(x,y,lamp),veil);
     plate+=vec3f(1,.29,.032)*(veil*(1.-veil)*edge);
   }
 }
 return saturate(plate);
}

// Finite layers in a single site-centred section, as in sections.h.
fn sectionSignal(sensor:vec2f,nm:f32)->vec3f{
 let px=nm*footprintStretch/max(u[1020],u[1021]);
 // The host omits geometry with zero response. A GPU reciprocal can
 // round to the far side of the cutoff. Never read an omitted table.
 let bonds=model[4]>0.&&bondSupport(px)>1.;
 let material=i32(u[1283]);let Z=i32(model[0]);
 var key=u32(u[1291])|(u32(u[1292])<<16u);let lamp=model3(1u);
 var xy=vec2f(0.);var opening=0.;var radius=45.;
 if(bonds){
   let pos=vec2f(u[1566],u[1567])+nm*(sensor.x*vec2f(u[1286],u[1287])-sensor.y*vec2f(u[1288],u[1289]));
   let uv=pos.x*vec2f(u[1568],u[1569])+pos.y*vec2f(u[1570],u[1571]);
   let tile=floor(uv+.5);
   let origin=vec2u(u32(u[1572])|(u32(u[1573])<<16u),u32(u[1574])|(u32(u[1575])<<16u));
   let id=origin+vec2u(vec2i(tile));
   key=hash32(hash32(key^(id.x*0x62cda735u))^(id.y*0xac3b95d7u));
   let f=uv-tile;
   let q=f*vec2f(model[4],model[5]);
   xy=(q.x*vec2f(model[6],-model[7])+q.y*vec2f(model[7],model[6]))/nm;
   let r2=dot(xy,xy)*nm*nm;
   if(r2<.0576){
     opening=(1.-smoothstep(.114,.24,sqrt(r2)))*(1.-smoothstep(.058,.108,px));
     if(model[14]>0.){radius=sqrt(r2+sq(.5*px))*1.e6;}
   }
 }
 // Evaluate only layers with non-zero detector weight. Keep one call
 // site for the procedural parent so its shader need only be inlined once.
 var signal=vec3f(0.);
 let pm=nm*1.e3;
 if(radius>9.){
   if(opening<1.){
     let nano=nanoSurface(nm);
     if(!bonds){return nanoBulk(nano,material);}
     let lattice=moleculePlate(xy,nm,material);
     signal=nanoProjection(nano,material,px,lattice.kind,lattice.value);
   }
   if(opening>0.){signal=mix(signal,atomPlate(xy,pm,Z,key,lamp),opening);}
 }
 if(radius>=45.){return signal;}
 let nucleus=nuclearPlate(xy,pm*1000.,lamp);
 if(radius<=9.){return nucleus;}
 return mix(nucleus,signal,smoothstep(9.,45.,radius));
}
fn surfaceStep(p:vec3f,d:vec3f,depth:i32,medium:i32,limit:i32)->Event{
 let nm=u[1280]*1.e9;
 let signal=sectionSignal(vec2f(siteUV.x,-siteUV.y),nm);
 return finishPath(max(vec3f(0.),signal)*(u[1311]*.56));
}
fn shutterInterval(origin:vec3f,d:vec3f)->vec3f{return vec3f(0);}
fn splitChannels()->bool{return false;}
fn preparePath(channel:i32){}
