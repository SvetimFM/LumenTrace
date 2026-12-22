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
fn edgePixel(xy:vec2i,size:vec2i)->vec3f{return pixel(xy,size);}
// Match world.js windowPreview. The accumulator is read-only. A pixel
// stopped early by adaptive sampling retains its actual sample count.
fn windowPreview(c:vec3f,p:vec2i,size:vec2i)->vec3f{
 if(any(p<vec2i(1))||any(p>=size-1)){return c;}
 let n=select(u[1024]+u[1025],frame[p.y*size.x+p.x].w,u[1082]>.5);
 if(n<2.||n>=48.){return c;}
 let scale=max(max(u[1020],u[1021])/u[45],min(u[1020],u[1021])/u[46]);
 let radius=scale*u[33]*u[33]/(2.*u[34]*max(1.,1000.*u[35]-u[33]));
 let blend=clamp((radius-2.)/3.,0.,1.)*clamp((48.-n)/32.,0.,1.);
 if(blend<=0.){return c;}
 let luma=vec3f(.25,.5,.25);
 var sum=vec3f(0);
 var support=0.;
 for(var j=-1;j<=1;j++){
   for(var i=-1;i<=1;i++){
     if(i==0&&j==0){continue;}
     let q=pixel(p+vec2i(i,j),size);
     let diff=c-q;
     let total=.06+dot(luma,c+q);
     let range=1.+(3.+.4*n)*dot(luma,diff*diff)/(total*total);
     let weight=select(1.,.70710678,i*j!=0)/(range*range);
     sum+=q*weight;
     support+=weight;
   }
 }
 let center=clamp(.7*(support-1.),0.,2.);
 return c+(sum-support*c)*(blend/max(1e-12,support+center));
}
// Contour coverage. Classify in bounded display light, then mix in
// compressed HDR so that a small glint cannot flood a dark foreground.
fn edgeLuma(rgb:vec3f,gain:f32)->f32{
 let y:f32=dot(rgb,vec3f(.25,.5,.25))*gain;
 return y/(y+.24);
}
fn contour(c:vec3f,l:vec3f,r:vec3f,a:vec3f,b:vec3f,p:vec2i,size:vec2i,gain:f32,strength:f32)->vec4f{
 let cc:f32=edgeLuma(c,gain);
 let dl:f32=edgeLuma(l,gain)-cc;
 let dr:f32=edgeLuma(r,gain)-cc;
 let da:f32=edgeLuma(a,gain)-cc;
 let db:f32=edgeLuma(b,gain)-cc;
 let contrast:f32=min(abs(abs(dl)-abs(dr)),abs(abs(da)-abs(db)));
 if(contrast<=.0784){return vec4f(0.);}
 var x:vec2i=vec2i(1,0);
 var y:vec2i=vec2i(0,1);
 var dx:f32=dr;
 var dy:f32=db;
 var acrossX:vec3f=r;
 var acrossY:vec3f=b;
 if(abs(dl)>abs(dr)){x=-x;dx=dl;acrossX=l;}
 if(abs(da)>abs(db)){y=-y;dy=da;acrossY=a;}
 if(dx*dy<=0.){return vec4f(0.);}
 let change:f32=.5*(dx+dy);
 // The far quadrant and both shoulders distinguish a step in a diagonal
 // contour from an isolated stroke, checker pattern or square corner.
 let farSide:f32=(edgeLuma(edgePixel(p+x+y,size),gain)-cc)/change;
 let s:f32=(edgeLuma(edgePixel(p-x+y,size),gain)-cc)/change;
 let t:f32=(edgeLuma(edgePixel(p+x-y,size),gain)-cc)/change;
 let line:f32=clamp((farSide-.35)*2.,0.,1.)*clamp((.65-min(s,t))*2.,0.,1.);
 let conf:f32=clamp((contrast-.0784)*7.08,0.,1.)*clamp((1.-abs(dx-dy)/abs(change))*1.5,0.,1.);
 let coverage:f32=strength*line*conf*(.17+.135*clamp(max(s,t),0.,1.));
 let wx:f32=sqrt(max(.001,1.-cc-dx));
 let wy:f32=sqrt(max(.001,1.-cc-dy));
 let k:f32=.5*(wx+wy)*coverage;
 let weight:f32=k/(k+sqrt(max(.001,1.-cc))*(1.-coverage));
 return vec4f((acrossX*wx+acrossY*wy)/(wx+wy),weight);
}
fn displayColor(pos:vec2f)->vec4f{
 let size=vec2i(i32(u[1020]),i32(u[1021]));
 let p=vec2i(pos.xy);let q=pos.xy/vec2f(size)-.5;
 var color=pixel(p,size);
 let window=u[1]==13.&&u[333]>0.&&u[1026]<.5;
 if(window){color=windowPreview(color,p,size);}
 let aa=u[1083]*max(0.,(7.-u[1024])/7.);
 if(aa>0.){
   let x=vec2i(1,0);let y=vec2i(0,1);
   let edge=contour(color,pixel(p-x,size),pixel(p+x,size),pixel(p-y,size),pixel(p+y,size),p,size,u[1027],aa);
   color=mix(color,edge.rgb,edge.a);
 }
 if(u[4]<.16&&!window){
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
// floating-point accumulator on the GPU and read back 128 luminance bins and a convergence counter.
@group(0) @binding(2) var<storage,read_write> histogram:array<atomic<u32>,129>;
@group(0) @binding(3) var<storage,read> variance:array<vec2u>;
@compute @workgroup_size(8,8)
fn meter(@builtin(global_invocation_id) id:vec3u){
 let uv=(vec2f(id.xy)+.5)/vec2f(256.,192.);
 let pos=floor(uv*vec2f(u[1020],u[1021]))+.5;
 let rgb=round(displayColor(pos).rgb*255.);
 let bin=min(127u,u32(dot(rgb,vec3f(.21,.72,.07))*.5));
 atomicAdd(&histogram[bin],1u);
 if(u[1082]>.5&&u[1330]>0.){
   let j=u32(pos.y)*u32(u[1020])+u32(pos.x);
   if(variance[j].y>=2u){atomicAdd(&histogram[128],1u);}
 }
}
