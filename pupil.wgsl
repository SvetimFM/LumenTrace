// Three horizontal and three vertical box convolutions over the mean
// linear film. Preserve per-pixel adaptive counts for display and metering.
// Each lane rolls its sum across 32 pixels to limit drift at long widths.
@group(0) @binding(0) var<storage,read> film:array<vec4f>;
@group(0) @binding(1) var<storage,read> u:array<f32>;
@group(0) @binding(2) var<storage,read_write> filtered:array<vec4f>;
fn tap(i:i32,c:u32)->f32{
 let value=film[i];
 return value[c]/max(1.,value.w);
}
fn convolution(id:vec3u,vertical:bool){
 let w=i32(u[1020]);let h=i32(u[1021]);
 let size=select(w,h,vertical);
 let step=select(1,w,vertical);
 let base=i32(id.y)*select(w,1,vertical);
 let first=32*i32(id.x);let stop=min(first+32,size);
 if(first>=size){return;}
 for(var c=0u;c<3u;c++){
   let j=1376u+c*3u;
   let r=i32(u[j]);let edge=u[j+1u];let inv=u[j+2u];
   var sum=0.;
   for(var k=first-r;k<=first+r;k++){
     sum+=tap(base+clamp(k,0,size-1)*step,c);
   }
   for(var i=first;i<stop;i++){
     let index=base+i*step;
     let next=tap(base+min(i+r+1,size-1)*step,c);
     let prev=tap(base+max(0,i-r-1)*step,c);
     let count=film[index].w;
     filtered[index][c]=(sum+edge*(next+prev))*inv*count;
     if(c==0u){filtered[index].w=count;}
     sum+=next-tap(base+max(0,i-r)*step,c);
   }
 }
}
@compute @workgroup_size(8) fn horizontal(@builtin(global_invocation_id) id:vec3u){convolution(id,false);}
@compute @workgroup_size(8) fn vertical(@builtin(global_invocation_id) id:vec3u){convolution(id,true);}
