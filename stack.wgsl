// A shutter too large for the ordinary four-word film can keep a
// three-word sum in the unused guide. A strip of this instant lives
// just long enough to be added at its original full-frame address.
// Pack a pair of completion flags with each 2^18-pixel readback.
@group(0) @binding(0) var<storage,read> u:array<f32>;
@group(0) @binding(1) var<storage,read> strip:array<vec4f>;
@group(0) @binding(2) var<storage,read_write> light:array<f32>;

@compute @workgroup_size(8,8)
fn accumulate(@builtin(global_invocation_id) id:vec3u){
 let width=u32(u[1020]);
 let row=id.y+u32(u[1031]);
 if(id.x>=width||row>=u32(u[1023])){return;}
 // The temporary transfer slot fits a single chunk. A persistent
 // sum is always larger. Use the bound range, not the allocation.
 let words=arrayLength(&light);
 let tail=words<=3u*262144u+2u;
 let i=row*width+id.x;
 let j=select(i+u32(u[1022])*width,i,tail);
 let chunk=j>>18u;
 let base=chunk*(3u*262144u+2u);
 let k=3u*j+2u*(chunk+1u);
 let sample=strip[i];
 let first=tail||u[1024]==0.;
 var rgb=sample.rgb;
 if(!first){rgb+=vec3f(light[k],light[k+1u],light[k+2u]);}
 light[k]=rgb.x;
 light[k+1u]=rgb.y;
 light[k+2u]=rgb.z;
 let edge=(j&262143u);
 if(edge==0u){light[base]=select(light[base],1.,first)*sample.a;}
 if(edge==262143u||k+3u==words||(tail&&i+1u==width*u32(u[1023]))){
   light[base+1u]=select(light[base+1u],1.,first)*sample.a;
 }
}
