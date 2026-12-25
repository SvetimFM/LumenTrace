var<private> grainPageY:f32;
var<private> grainY:f32;
var<private> grainPageX:f32;
var<private> grainX:f32;
var<private> grainSeed:f32;
// Signed parent lattice, with micrometre pitch and footprint. The
// spatial hash uses integer cell, tile and page. Forward and reverse
// traversal of a shared edge therefore touch exactly the same corners.
fn poreAxis(i:f32,n:f32,loPart:f32,hiPart:f32)->u32{
 let carry:f32=floor(i/n);
 let cell:f32=i-n*carry;
 let tile:f32=loPart+carry;
 let page:f32=floor(tile/65536.);
 let low:u32=u32(tile-65536.*page)*256u+u32(cell);
 return low^hash32(u32(i32(hiPart+page)));
}
fn poreRandom(i:u32,j:u32,key:f32)->f32{
 // The octave key already contains the low 16 bits of the entity.
 // Hash its seed separately so those bits cannot cancel in an XOR.
 let code:u32=(i*0x9e3779b9u)^(j*0x85ebca6bu)^u32(key*65536.)^hash32(u32(grainSeed));
 return f32(hash32(code)>>8u)/16777216.;
}
fn fieldBand(x:f32,y:f32,px:f32,pitch:f32,key:f32,elong:f32)->f32{
 let f:f32=1.-smoothstep(.18,.86,px/pitch);
 if(f<=0.){return 0.;}
 let nx:f32=128./pitch;
 let ny:f32=nx/elong;
 let abscissa:f32=x/pitch;
 let ordinate:f32=y/(pitch*elong);
 let i:f32=floor(abscissa);
 let j:f32=floor(ordinate);
 let a:u32=poreAxis(i,nx,grainX,grainPageX);
 let b:u32=poreAxis(i+1.,nx,grainX,grainPageX);
 let c:u32=poreAxis(j,ny,grainY,grainPageY);
 let d:u32=poreAxis(j+1.,ny,grainY,grainPageY);
 let tx:f32=smoothstep(0.,1.,abscissa-i);
 let ty:f32=smoothstep(0.,1.,ordinate-j);
 let top:f32=mix(poreRandom(a,c,key),poreRandom(b,c,key),tx);
 let bottom:f32=mix(poreRandom(a,d,key),poreRandom(b,d,key),tx);
 return f*(mix(top,bottom,ty)-.5);
}
fn reliefHeight(x:f32,y:f32,px:f32,seed:f32,material:f32)->f32{
 let k:f32=fract(seed/65536.);
 let sheet:f32=fieldBand(x,y,px,64.,k,2.);
 let warp:f32=fieldBand(x,y,px,32.,k+.11,1.);
 let u:f32=x+6.*warp;
 let v:f32=y+4.*sheet;
 let grain:f32=fieldBand(u,v,px,8.,k+.37,2.);
 let fibres:f32=fieldBand(u+1.7*grain,v,px,2.,k+.13,4.);
 let pores:f32=fieldBand(x,y,px,.5,k+.78,1.);
 let wall:f32=1.-smoothstep(.004,.135,abs(warp));
 let gate:f32=1.-smoothstep(7.,21.,px);
 let kind:i32=reliefOf(i32(material));
 if(kind==5){return 2.*sheet+1.5*grain+.42*fibres+.1*pores;}
 if(kind==2){return 4.*sheet+3.*warp+1.72*grain-gate*wall+.21*fibres+.15*pores;}
 if(kind==3){return 1.12*sheet+.49*warp+.17*grain+.057*fibres+.018*pores;}
 if(kind==1){
   let thread:f32=cos(u*.3926990817)*cos(v*.3926990817);
   return 2.*sheet+1.75*gate*thread+.32*fibres+.11*pores;
 }
 if(kind==4){return .85*sheet+.51*warp+.32*grain+.094*fibres+.043*pores;}
 // Epidermal cells already define the large plates. Restrict the
 // shared cellulose texture to their fine surface.
 return 1.2*sheet+.61*warp+.84*grain+.72*wall*gate+.34*fibres+.099*pores;
}
// A bounded height intersection on the incoming ray. The differential
// normal and the pigment use the same displaced site on each surface.
fn reliefQuery(x:f32,y:f32,px:f32,seed:f32,material:f32,du:f32,dv:f32)->vec3f{
 if(px>=56.){return vec3f(0.,0.,0.);}
 // Keep one copy of the lattice evaluator in the compiled ray loop.
 // First solve the incident offset, then sample the displaced datum
 // and a central difference on each axis.
 let delta:f32=max(.081,px*.5);
 var u:f32=x;
 var v:f32=y;
 var h:f32=0.;
 var sx:f32=0.;
 var sy:f32=0.;
 for(var i:i32=0;i<6;i++){
   var a:f32=u;
   var b:f32=v;
   if(i==2){a+=delta;}
   if(i==3){a-=delta;}
   if(i==4){b+=delta;}
   if(i==5){b-=delta;}
   let z:f32=reliefHeight(a,b,px,seed,material);
   if(i==0){u=x-du*z;v=y-dv*z;}
   if(i==1){h=z;}
   if(i==2){sx=z;}
   if(i==3){sx=(sx-z)/(2.*delta);}
   if(i==4){sy=z;}
   if(i==5){sy=(sy-z)/(2.*delta);}
 }
 let occlusion:f32=min(.56,.51*(sx*sx+sy*sy));
 return vec3f(sx,sy,max(-.75,min(.75,.109*h-occlusion)));
}
