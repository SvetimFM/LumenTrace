// TM polarisation. One dispatch applies the same sparse operator to the two
// quadratures. Field = (Re E, Im E, Re E_previous, Im E_previous).
struct Params {
  size: vec2u,
  drive: vec2f,
  probe: u32,
  mode: u32,
  gain: f32,
}
@group(0) @binding(0) var<uniform> p: Params;
@group(0) @binding(1) var<storage,read> medium: array<vec4f>;
@group(0) @binding(2) var<storage,read> field: array<vec4f>;
@group(0) @binding(3) var<storage,read_write> result: array<vec4f>;
@group(0) @binding(4) var<storage,read> palette: array<u32>;

@compute @workgroup_size(16, 8)
fn evolve(@builtin(global_invocation_id) id: vec3u) {
  if(any(id.xy>=p.size)){return;}
  let w=p.size.x;
  let i=id.x+w*id.y;
  let m=medium[i];
  if(m.y==0.){result[i]=vec4f(0);return;}
  let u=field[i];
  let axis=field[i-1].xy+field[i+1].xy+field[i-w].xy+field[i+w].xy;
  let corner=field[i-w-1].xy+field[i-w+1].xy+field[i+w-1].xy+field[i+w+1].xy;
  let lap=4.*axis+corner-20.*u.xy;
  let src=m.z*p.drive+m.w*vec2f(-p.drive.y,p.drive.x);
  let next=(2.*(u.xy-u.zw)+m.x*lap+src)*m.y+u.zw;
  result[i]=vec4f(next,u.xy);
}

// The only readback in normal use is one vertical cut of the detector.
@compute @workgroup_size(64)
fn measure(@builtin(global_invocation_id) id: vec3u){
  if(id.x<p.size.y){result[id.x]=field[id.x*p.size.x+p.probe];}
}

@vertex fn vertex(@builtin(vertex_index) i:u32)->@builtin(position) vec4f {
  return vec4f(f32((i<<1u)&2u)*2.-1.,f32(i&2u)*2.-1.,0.,1.);
}

@fragment fn expose(@builtin(position) at:vec4f)->@location(0) vec4f {
  let i=u32(at.y)*p.size.x+u32(at.x);
  let m=medium[i];
  if(m.y==0.){return vec4f(.39,.43,.48,1.);}
  let u=field[i].xy;
  let a=select(length(u),u.x,p.mode==1u)*p.gain;
  let t=u32(min(511.,abs(a)*511./(1.+abs(a))))+select(0u,512u,a<0.);
  var col=unpack4x8unorm(palette[t]);
  if(m.x<.05){col=mix(col,vec4f(.5,.8,.94,1.),.23);}
  return col;
}
