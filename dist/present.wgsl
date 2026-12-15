@group(0) @binding(0) var<storage,read> frame:array<vec4f>;
@group(0) @binding(1) var<storage,read> u:array<f32>;
@vertex fn vertex(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 let v=array<vec2f,3>(vec2f(-1,-1),vec2f(3,-1),vec2f(-1,3));
 return vec4f(v[i],0.,1.);
}
fn pixel(xy:vec2i,size:vec2i)->vec3f{
 let p=clamp(xy,vec2i(0),size-1);
 let sampleSum=frame[p.y*size.x+p.x];
 let count=select(u[1024]+u[1025],sampleSum.a,u[1082]>.5&&u[1026]<.5);
 return sampleSum.xyz/max(1.,count);
}
fn displayColor(pos:vec2f)->vec4f{
 let size=vec2i(i32(u[1020]),i32(u[1021]));
 let p=vec2i(pos.xy);let q=pos.xy/vec2f(size)-.5;
 var color=pixel(p,size);
 if(u[4]<.16){
  let bloom=pixel(p+vec2i(2,0),size)+pixel(p-vec2i(2,0),size)+pixel(p+vec2i(0,2),size)+pixel(p-vec2i(0,2),size);
  color+=.019*max(bloom-1.7,vec3f(0));
 }
 color*=.7793*u[1027]*(1.-1.06*dot(q,q))*vec3f(1.+.34*u[1028],1.,1.-.47*u[1028]);
 if(u[1029]==1.){color=color*vec3f(1.1,.98,.9)+vec3f(0,0,.006);}
 if(u[1029]==2.||u[1030]>0.){color=vec3f(dot(color,vec3f(.24,.68,.08)));}
 else if(u[1029]==3.){color=color*vec3f(1.1,.94,.79)+vec3f(.004,0,.023);}
 let y=color*(2.51*color+.03)/(color*(2.43*color+.59)+.14);
 return vec4f(pow(clamp(y,vec3f(0),vec3f(1)),vec3f(.455)),1.);
}

@fragment fn fragment(@builtin(position) pos:vec4f)->@location(0) vec4f{
 return displayColor(pos.xy);
}

// Meter the displayed tone curve at regular sample centers. Keep the 4K
// floating-point accumulator on the GPU and read back only 128 counters.
@group(0) @binding(2) var<storage,read_write> histogram:array<atomic<u32>,128>;
@compute @workgroup_size(8,8)
fn meter(@builtin(global_invocation_id) id:vec3u){
 let uv=(vec2f(id.xy)+.5)/vec2f(256.,192.);
 let pos=floor(uv*vec2f(u[1020],u[1021]))+.5;
 let rgb=round(displayColor(pos).rgb*255.);
 let bin=min(127u,u32(dot(rgb,vec3f(.21,.72,.07))*.5));
 atomicAdd(&histogram[bin],1u);
}
