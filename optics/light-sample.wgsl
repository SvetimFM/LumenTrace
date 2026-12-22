// One independent light dimension in a motion sample. Sum per-source
// upper bounds on the RGB reaching the camera, including distance taper.
// Retain a slot with probability w / sum(w) and compensate by sum(w) / w.
// Occlusion and lamina transmission only reduce this contribution. Above
// the cap use every connection, as for all settled and recorded exposures.
// Return a negative address for all sources, zero for none.
fn lampChoice(pos:vec3f,n:vec3f,ignore:f32,leaf:bool,span:vec3u,count:u32,key:u32,front:vec3f,back:vec3f)->vec3f{
 var sum:f32=0.;
 var selected:u32=0u;
 var local:u32=0u;
 var kept:f32=1.;
 for(var i:u32=0u;i<count;i++){
   let j:u32=lampAt(span,i);
   if(u[j+7u]==ignore){continue;}
   let x:f32=u[j]-pos.x;
   let y:f32=u[j+1u]-pos.y;
   let z:f32=u[j+2u]-pos.z;
   let l2:f32=x*x+y*y+z*z;
   if(l2>=625.||l2<.0001){continue;}
   let nl:f32=x*n.x+y*n.y+z*n.z;
   if(!leaf&&nl<=0.){continue;}
   let r2:f32=u[j+3u]*u[j+3u];
   // A surface reached through a dark membrane or filter can respond
   // weakly to a bright emitter. Only apply this tighter bound to the
   // diffuse lobe. The key and both rig lights keep full visibility.
   var tint:vec3f=front;
   if(nl<0.){tint=back;}
   let energy:f32=max(tint.x*u[j+4u],max(tint.y*u[j+5u],tint.z*u[j+6u]));
   let w:f32=8.*r2*energy*abs(nl)*(1.-smoothstep(324.,625.,l2))/((l2+r2)*sqrt(l2));
   sum+=w;
   if(sum>.022){return vec3f(-1.,1.,0.);}
   // A fall in the number of shadow rays never consumes a Fresnel draw.
   let xi:f32=f32(hash32(key^(0x1f98c713u+j*0x9e3779b1u))>>8u)*.000000059604644775390625;
   if(xi*sum<w){kept=w;selected=j;local=i;}
 }
 // Preserve the local source index for its conservative shadow bounds.
 return vec3f(f32(selected),sum/kept,f32(local));
}
// A secondary connection on a moving, shared diffuse return. Use
// unoccluded irradiance as a proposal only. A small positive support
// covers finite emitters crossing a tangent and specular highlights.
// The chosen path still intersects every blocker. The returned gain is
// the reciprocal selection probability. No lens or BSDF draw is used.
fn returnLight(p:vec3f,pos:vec3f,n:vec3f,span:vec3u,count:u32,key:u32,sky:vec3f)->vec3f{
 var sum:f32=0.;
 var selected:u32=0u;
 var kept:f32=1.;
 for(var i:u32=0u;i<3u+count;i++){
   var j:u32=1888u+i*8u;
   if(i>=3u){j=lampAt(span,i-3u);}
   var x:f32=u[j];
   var y:f32=u[j+1u];
   var z:f32=u[j+2u];
   var energy:f32=max(u[j+4u],max(u[j+5u],u[j+6u]));
   if(energy<=0.){continue;}
   if(i>=3u){
     let dx:f32=x-pos.x;
     let dz:f32=z-pos.z;
     y-=pos.y;
     x=dx*u[1088u]-dz*u[1089u];
     z=dx*u[1089u]+dz*u[1088u];
   }else if(i>0u){
     x-=p.x;y-=p.y;z-=p.z;
   }else{
     energy=max(sky.x*u[j+4u],max(sky.y*u[j+5u],sky.z*u[j+6u]));
   }
   let l2:f32=x*x+y*y+z*z;
   if(i>=3u){
     let r2:f32=u[j+3u]*u[j+3u];
     energy*=8.*r2/max(l2+r2,.00001);
   }else if(i>0u){
     energy/=max(.012,l2);
   }
   let cosine:f32=abs(x*n.x+y*n.y+z*n.z)/sqrt(max(.000001,l2));
   let w:f32=energy*max(.064,cosine);
   sum+=w;
   let xi:f32=f32(hash32(key^(0xc869a167u+i*0x9e3779b1u))>>8u)*.000000059604644775390625;
   if(xi*sum<w){kept=w;selected=i;}
 }
 return vec3f(-2.,sum/kept,f32(selected));
}
