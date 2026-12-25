// The filter over a still, on the processor. The text of dist/still.wgsl
// itself is compiled as C++, so no second copy of it can go stale.
import {readFileSync as read,writeFileSync as write,mkdtempSync,rmSync} from 'node:fs'
import {execFileSync as run} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const types='vec2f|vec3f|vec4f|vec2i|vec2u|f32|i32|u32|bool|Screen'
const head=`
typedef float f32;typedef int i32;typedef unsigned u32;
typedef float vec2f __attribute__((ext_vector_type(2)));typedef float vec3f __attribute__((ext_vector_type(3)));typedef float vec4f __attribute__((ext_vector_type(4)));
typedef int vec2i __attribute__((ext_vector_type(2)));typedef unsigned vec2u __attribute__((ext_vector_type(2)));
struct Screen{vec4f at;u32 given;};
static const f32*u;static const vec4f*film;static const vec2u*guides;static int wide,high;
struct Sheet{const vec4f*texel;};static Sheet prior,notes;
static vec2i mk2i(int a){return {a,a};}static vec2i mk2i(int a,int b){return {a,b};}static vec2i mk2i(vec2f a){return {int(a.x),int(a.y)};}static vec2i mk2i(vec2i a){return a;}
static vec3f mk3(f32 a){return {a,a,a};}static vec3f mk3(f32 a,f32 b,f32 c){return {a,b,c};}
static vec4f mk4(f32 a){return {a,a,a,a};}static vec4f mk4(vec3f a,f32 b){return {a.x,a.y,a.z,b};}
#define vec2i(...) mk2i(__VA_ARGS__)
#define vec3f(...) mk3(__VA_ARGS__)
#define vec4f(...) mk4(__VA_ARGS__)
static f32 toFloat(u32 a){return __builtin_bit_cast(f32,a);}
static vec2i textureDimensions(Sheet){return {wide,high};}
static vec4f textureLoad(Sheet s,vec2i p,int){return s.texel[p.y*wide+p.x];}
typedef int vec3b __attribute__((ext_vector_type(3)));static bool any(vec3b a){return a.x||a.y||a.z;}
static bool all(vec2i a){return a.x&&a.y;}
static f32 dot(vec3f a,vec3f b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static int abs(int a){return a<0?-a:a;}static f32 sqrt(f32 a){return __builtin_sqrtf(a);}
static f32 min(f32 a,f32 b){return a<b?a:b;}static f32 max(f32 a,f32 b){return a>b?a:b;}
static int min(int a,int b){return a<b?a:b;}static f32 sign(f32 a){return a<0?-1:a>0;}
static f32 exp(f32 a){return __builtin_expf(a);}static f32 log(f32 a){return __builtin_logf(a);}
#define each(f) static vec3f f(vec3f a){return {f(a.x),f(a.y),f(a.z)};}
each(exp) each(log) each(sqrt)
static vec3f min(vec3f a,vec3f b){return {min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}static vec3f max(vec3f a,vec3f b){return {max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
static vec3f clamp(vec3f a,vec3f b,vec3f c){return min(max(a,b),c);}static f32 clamp(f32 a,f32 b,f32 c){return min(max(a,b),c);}
static vec3f mix(vec3f a,vec3f b,f32 t){return a*(1.f-t)+b*t;}
`
const tail=`
// A target of half floats, as on the card: eleven bits, fewer for what is tiny.
static f32 half(f32 a){
 if(a<6.1e-5f&&a>-6.1e-5f)return __builtin_rintf(a*16777216.f)/16777216.f;
 volatile f32 t=a*8193.f;return t-(t-a);
}
template<class Pass>static void draw(Pass pass,u32 given,vec4f*to){
 for(int y=0;y<high;y++)for(int x=0;x<wide;x++){
  vec4f c=pass(Screen{{x+.5f,y+.5f,0,1},given});
  for(int k=0;k<4;k++)c[k]=half(c[k]);
  to[y*wide+x]=c;
 }
}
// The memory: the packet, three pictures of four floats, the guides, two sheets.
extern "C" __attribute__((export_name("run"))) vec4f*run(char*at,int w,int h,int share){
 wide=w;high=h;long n=w*h;u=(f32*)at;at+=8192;
 vec4f*g=(vec4f*)at,*s=g+n,*x=s+n,*y=x+n;prior.texel=g;film=s;guides=(vec2u*)(y+n);
 draw(compare,0,x);notes.texel=x;draw(steady,0,y);
 for(int step=1;step<=16;step*=2){notes.texel=y;draw(spread,step,x);vec4f*t=x;x=y;y=t;}
 notes.texel=y;draw(reveal,share,x);return x;
}`
let tool
// zig builds the lens as well (optics/build.sh).
const compilers=[['zig'],['python3','-m','ziglang']]
function built(){
 if(tool)return tool
 const dir=mkdtempSync(join(tmpdir(),'still-')),from=join(dir,'still.cpp'),to=join(dir,'still.wasm')
 let code=read(new URL('../dist/still.wgsl',import.meta.url),'utf8').replace(/\/\/.*$/gm,'').replace(/^@group.*$/gm,'').replace(/^struct Screen.*$/m,'').replace(/@vertex[^]*?\n\}\n/,'')
 code=code.replace(/@fragment |@location\(0\) /g,'')
   .replace(/\bfn (\w+)\(([^)]*)\)->\s*(\w+)\{/g,(_,name,args,out)=>`static ${out} ${name}(${args.replace(new RegExp(`(\\w+):(${types})`,'g'),'$2 $1')}){`)
   .replace(/bitcast<f32>\(/g,'toFloat(').replace(/\blet (?=\w+=)/g,'const auto ').replace(/\bvar (?=\w+=)/g,'auto ').replace(/\bvar (\w+):array<(\w+),25>/g,'$2 $1[25]')
   .replace(/(?<![\w.])(\d+\.\d*|\.\d+)(e-?\d+)?/g,'$&f')
 try{
  write(from,head+code+tail)
  const flags=['cc','-target','wasm32-wasi','-std=c++20','-O3','-msimd128','-mexec-model=reactor','-w',from,'-o',to]
  for(const [name,...first] of compilers)try{run(name,[...first,...flags],{stdio:['ignore','inherit','inherit']});break}catch(error){if(error.code!=='ENOENT')throw error}
  tool=new WebAssembly.Instance(new WebAssembly.Module(read(to)),{}).exports
 }finally{rmSync(dir,{recursive:true,force:true})}
 return tool
}
// prior and film: four floats per pixel. The film holds sums, and their number
// in alpha. squares: the summed squared deviations. share: how much of the
// filter is left.
let base=0
export function filtered({w,h,prior,film,squares,exposure=1,share=1}){
 const tool=built(),n=w*h
 if(!base)base=tool.memory.buffer.byteLength,tool.memory.grow(Math.ceil((8192+72*n)/65536))
 const packet=new Float32Array(tool.memory.buffer,base,2048),guides=new Float32Array(tool.memory.buffer,base+8192+64*n,2*n)
 packet[1024]=film[3]-1;packet[1027]=exposure
 new Float32Array(tool.memory.buffer,base+8192,4*n).set(prior);new Float32Array(tool.memory.buffer,base+8192+16*n,4*n).set(film)
 for(let i=0;i<n;i++)guides[2*i]=squares[i]
 const out=tool.run(base,w,h,Math.round(1000*share))
 return new Float32Array(tool.memory.buffer,out,4*n).slice()
}
