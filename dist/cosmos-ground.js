// Standing on the Moon and on Mars: a ray for every point of the picture against the measured heights of a landing
// site, a second one to the Sun for the shadow, and on Mars the dust in the air.
//
// Metres, from the middle of the site: x to the east, y to the north, z above the sphere of the body. The ground
// falls away with the square of the distance from the eye, as the body is round.
// Measured: the heights (LOLA, MOLA), the phase law of the Moon, the light, how the dust scatters red light.
// Filled in: everything smaller than a cell of the data (craters, stones), within 300 m and fading.

const {PI,sin,cos,tan,exp,log,sqrt,abs,min,max,floor,hypot,acos,imul}=Math
// Fine ground is whole up to 120 m from the eye and gone at 300 m; only its light and shade go on to 1400 m.
const fades=[120,300,1400]
const cells=512,radius={moon:1737400,mars:3396000}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const unit=a=>{const k=1/hypot(...a);return a.map(x=>x*k)}
const luma=c=>.2126*c[0]+.7152*c[1]+.0722*c[2]
// A colour that leaves the brightness to the albedo.
const hue=c=>{const y=luma(c)||1;return [c[0]/y,c[1]/y,c[2]/y]}

// --- How the ground returns light ---
// luminance = albedo * tint * lux / pi * lunar(mu0,mu,a): mu0 and mu are the cosines of the light and of the eye
// against the ground, a the angle between them (rad). McEwen's mixture (Icarus 92, 1991) of a dusty and an even
// surface. Its fall with the angle is such that a whole Moon of it follows Allen's magnitudes,
// .026 a + 4e-9 a^4 (degrees); near opposition it is up to 35 % brighter (Krisciunas and Schaefer 1991).
// The body pass may take the same words, then no seam shows.
export const photometry=`fn lunar(mu0:f32,mu:f32,a:f32)->f32{
 if(mu0<=0.){return 0.;}
 let g=min(a*57.29578,120.);
 let l=clamp(1.+g*(-.019+g*(2.42e-4-1.46e-6*g)),0.,1.);
 return exp(a*(.2036*a-.9435))*(1.+.35*exp(-a*23.))*mu0*(2.*l/(mu0+max(mu,1e-4))+1.-l);
}
`
export function lunar(mu0,mu,a){
 if(mu0<=0)return 0
 const g=min(a/PI*180,120),l=min(1,max(0,1+g*(-.019+g*(2.42e-4-1.46e-6*g))))
 return exp(a*(.2036*a-.9435))*(1+.35*exp(-a*23))*mu0*(2*l/(mu0+max(mu,1e-4))+1-l)
}

// --- Dust in the air of Mars ---
// Two lobes of Henyey and Greenstein. Red: fitted to the sky over Curiosity at 650 nm (Chen-Chen et al. 2019,
// arXiv:1905.01074: g .889 +- .098 and .094, share of the first .743, albedo .975 after Wolff et al. 2009).
// Green and blue are filled in: grains of 1.5 um bend shorter waves into a narrower lobe, and swallow more blue.
// Lemmon et al. 2015 (Icarus 251, 96) measured grains of 1 to 2 um and how thick the dust is over the years.
const lobes={ahead:[.875,.902,.927],share:[.72,.68,.63],around:.094,rest:[.255,.2,.12]}
const hg=(g,c)=>(1-g*g)/(1+g*g-2*g*c)**1.5
const phase=(c,k)=>lobes.share[k]*hg(lobes.ahead[k],c)+lobes.rest[k]*hg(lobes.around,c)
// How much more air a slanting ray crosses than one straight up, on a ball of radius r with air of scale height h.
function slant(mu,r,h){
 const e=4*h/PI,m=c=>(sqrt((r*c)**2+2*r*e+e*e)-r*c)/e
 if(mu>=0)return m(mu)
 const drop=r*(1-sqrt(1-mu*mu))
 return 2*m(0)*exp(min(drop/h,20))-m(-mu)
}
// Light that the dust sends along a ray (km), for one lux of sunlight, and what it lets through. The shader does the same.
const steps=12
export function dusk(d,sun,z,far,{depth,scale},R=radius.mars/1000,more=[1,1,1]){
 const climb=(-d[2]+sqrt(d[2]*d[2]+12*scale/R))*R,S=min(far,climb),p=[0,1,2].map(k=>phase(dot(d,sun),k)),out=[0,0,0]
 let through=1
 for(let i=0;i<steps;i++){
   const a=S*(i/steps)**2,b=S*((i+1)/steps)**2,s=(a+b)/2,h=z+d[2]*s+s*s/(2*R),thick=depth*exp(-h/scale)
   const up=unit([d[0]*s/R,d[1]*s/R,1]),mu=dot(sun,up),r=R+h
   const seen=mu>0||r*sqrt(1-mu*mu)>R+min(z,0)?exp(-thick*slant(mu,r,scale)):0,part=exp(-thick/scale*(b-a))
   for(let k=0;k<3;k++)out[k]+=through*(1-part)*seen*p[k]*more[k]/(4*PI)
   through*=part
 }
 return [...out,through]
}
// All that reaches the ground through a layer, against what falls on it: two streams (Meador and Weaver 1980),
// with the narrow lobe counted as not scattered at all. This is the light of the second and later scatterings.
function layer(depth,albedo,g,mu){
 const f=g*g,t=depth*(1-albedo*f),w=albedo*(1-f)/(1-albedo*f),q=g/(1+g)
 const a=(7-w*(4+3*q))/4,b=-(1-w*(4-3*q))/4,c=(2-3*q*mu)/4,e=1-c,k=sqrt(max(a*a-b*b,1e-8)),x=a*e+b*c,p=exp(k*t),n=1/p,T=exp(-t/mu)
 return T*(1-w/((1-k*k*mu*mu)*((k+a)*p+(k-a)*n))*((1+k*mu)*(x+k*e)*p-(1-k*mu)*(x-k*e)*n-2*k*(e+x*mu)/T))
}
// The light of the whole sky on level ground (for one lux of sunlight), and how much brighter than its first
// scattering the sky is. Directions are counted around the Sun, where they matter.
export function daylight(sun,z,air,R=radius.mars/1000){
 const first=[0,0,0],x=unit(abs(sun[2])<.9?[-sun[1],sun[0],0]:[1,0,0].map((v,i)=>v-sun[0]*sun[i])),y=[sun[1]*x[2]-sun[2]*x[1],sun[2]*x[0]-sun[0]*x[2],sun[0]*x[1]-sun[1]*x[0]]
 const N=18,M=14
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){
   const a=PI*((i+.5)/N)**2,wide=2*PI*(i+.5)/N/N,b=2*PI*(j+.5)/M,s=sin(a),d=[0,1,2].map(k=>sun[k]*cos(a)+s*(x[k]*cos(b)+y[k]*sin(b)))
   if(d[2]<=0)continue
   const l=dusk(d,sun,z,1e9,air,R)
   for(let k=0;k<3;k++)first[k]+=l[k]*d[2]*s*wide*2*PI/M
 }
 // Under a very low Sun both numbers go to nothing: take the share of a Sun that stands a little higher.
 const depth=air.depth*exp(-z/air.scale)
 let more
 if(sun[2]<.06)more=daylight(unit([hypot(sun[0],sun[1]),0,.0602]),z,air,R).more
 else{
   const m=1/slant(sun[2],R+z,air.scale),direct=exp(-depth/m)
   more=[0,1,2].map(k=>{
     const w=lobes.share[k]+lobes.rest[k],g=(lobes.share[k]*lobes.ahead[k]+lobes.rest[k]*lobes.around)/w
     return min(2.2,max(1,sun[2]*(layer(depth,w,g,m)-direct)/first[k]))
   })
 }
 return {sky:first.map((v,k)=>v*more[k]),more,direct:sun[2]>0?exp(-depth*slant(sun[2],R+z,air.scale)):0}
}

// --- The measured ground ---
// A PNG of 8 bit RGB without a canvas, which may change the numbers: they are heights, not colours.
export async function pixels(bytes){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),parts=[]
 let at=8,w=0,h=0
 while(at<bytes.length){
   const long=v.getUint32(at),kind=String.fromCharCode(...bytes.subarray(at+4,at+8))
   if(kind==='IHDR'){
     w=v.getUint32(at+8);h=v.getUint32(at+12)
     if(bytes[at+16]!==8||bytes[at+17]!==2||bytes[at+20])throw Error('A height tile must be plain 8 bit RGB')
   }
   if(kind==='IDAT')parts.push(bytes.subarray(at+8,at+8+long))
   at+=12+long
 }
 const raw=new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())
 const line=w*3,out=new Uint8Array(line*h)
 for(let y=0;y<h;y++){
   const how=raw[y*(line+1)],from=y*(line+1)+1,to=y*line
   for(let x=0;x<line;x++){
     const a=x>2?out[to+x-3]:0,b=y?out[to+x-line]:0,c=x>2&&y?out[to+x-line-3]:0
     let add=0
     if(how===1)add=a
     else if(how===2)add=b
     else if(how===3)add=a+b>>1
     else if(how===4){const p=a+b-c,pa=abs(p-a),pb=abs(p-b),pc=abs(p-c);add=pa<=pb&&pa<=pc?a:pb<=pc?b:c}
     out[to+x]=raw[from+x]+add
   }
 }
 return {w,h,rgb:out}
}
// Heights as codes 0..65535, and over them a pyramid: what is the highest corner of a patch, of 2x2 patches, of 4x4...
export function terrain(codes,{low,high,cell,R}){
 const span=high-low,z=Float32Array.from(codes,c=>low+c/65535*span),n=cells,tops=[new Uint16Array(n*n)]
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const r=min(i+1,n-1),b=min(j+1,n-1)
   tops[0][j*n+i]=max(codes[j*n+i],codes[j*n+r],codes[b*n+i],codes[b*n+r])
 }
 for(let m=n/2;m>=1;m/=2){
   const from=tops.at(-1),to=new Uint16Array(m*m)
   for(let j=0;j<m;j++)for(let i=0;i<m;i++){const k=2*(j*2*m+i);to[j*m+i]=max(from[k],from[k+1],from[k+2*m],from[k+2*m+1])}
   tops.push(to)
 }
 return {codes,z,tops,low,high,span,cell,R}
}
export function heightOf(g,east,north){
 const x=min(cells-1.000001,max(0,east/g.cell+cells/2-.5)),y=min(cells-1.000001,max(0,cells/2-.5-north/g.cell)),i=floor(x),j=floor(y),u=x-i,v=y-j,k=j*cells+i
 return (g.z[k]*(1-u)+g.z[k+1]*u)*(1-v)+(g.z[k+cells]*(1-u)+g.z[k+cells+1]*u)*v
}
// The march of the shader in doubles, on the measured ground alone. o: where the ray starts (metres), d: its unit
// vector. w: 0 for the first ground that is hit → its distance or -1; the angular radius of a light → the share of it that is seen.
export function trace(g,o,d,w=0){
 const K=1/(2*g.R),hor=hypot(d[0],d[1]),z2=K*hor*hor,q0=[o[0]/g.cell+cells/2-.5,cells/2-.5-o[1]/g.cell]
 const dq=[d[0]/g.cell,-d[1]/g.cell].map(x=>abs(x)<1e-9?1e-9:x)
 const ends=[0,1].map(k=>[(1e-3-q0[k])/dq[k],(cells-1.001-q0[k])/dq[k]].sort((a,b)=>a-b)),end=min(ends[0][1],ends[1][1])
 let t=max(ends[0][0],ends[1][0],0),level=4,light=1
 const Z=t=>o[2]+t*(d[2]+z2*t),gap=t=>Z(t)-heightOf(g,o[0]+d[0]*t,o[1]+d[1]*t)
 for(let i=0;i<400&&t<end;i++){
   const size=1<<level,a=[0,1].map(k=>floor((q0[k]+dq[k]*t+Math.sign(dq[k])*1e-3)/size))
   const te=max(t+1e-3,min(end,...[0,1].map(k=>((a[k]+(dq[k]>0?1:0))*size-q0[k])/dq[k])))
   const za=Z(t),zb=Z(te),low=min(za,zb)-z2*(te-t)**2/4,m=cells>>level,top=g.low+g.tops[level][min(m-1,max(0,a[1]))*m+min(m-1,max(0,a[0]))]/65535*g.span
   if(zb>za&&za>g.high+w*te/max(hor,.05))break
   if(low>top+w*te/max(hor,.05)){t=te;level=min(level+1,8);continue}
   if(level){level--;continue}
   const s=patch(gap(t),gap((t+te)/2),gap(te))
   if(w){
     for(const u of [s.low,.5,1])light=min(light,gap(t+(te-t)*u)*hor/(w*(t+(te-t)*u)))
     if(light<=-1)return 0
   }else if(s.hit>=0)return t+(te-t)*s.hit
   t=te
 }
 return w?disc(light):-1
}
// Along a straight line over one patch the gap is a parabola: its first zero and its lowest place, 0..1.
function patch(a,m,b){
 const e=2*a+2*b-4*m,f=b-a-e,low=e>0?min(1,max(.05,-f/(2*e))):1
 if(a<=0)return {hit:0,low}
 const D=f*f-4*e*a
 if(D<0)return {hit:b<0?1:-1,low}
 const q=-.5*(f+(f<0?-1:1)*sqrt(D)),x=[a/q,q/e].filter(x=>x>=0&&x<=1)
 return {hit:x.length?min(...x):-1,low}
}
// The share of a disc above a straight edge, s radii from its middle.
const disc=s=>s>=1?1:s<=-1?0:.5+(s*sqrt(1-s*s)+Math.asin(s))/PI

// --- What is filled in ---
// One square of ground that repeats without a seam. It is used at three sizes: 96 m, 9.9 m and 1 m wide, turned
// against each other, so the numbers of craters follow one power law from 40 m down to a finger's width.
const fine=512,wide=96,shrink=[1,9.7,94.09]
const random=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=imul(seed^seed>>>15,1|seed);t=t+imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
export async function rough(body,rest=()=>new Promise(go=>setTimeout(go))){
 const n=fine,cell=wide/n,z=new Float32Array(n*n),tone=new Float32Array(n*n),r=random(body==='mars'?71:19)
 let since=performance.now()
 const breathe=async()=>{if(performance.now()-since>7){await rest();since=performance.now()}}
 // Soft unevenness: waves of noise, each half as wide and half as high as the one before.
 const waves=body==='mars'?[[8,.5],[16,.26],[32,.12],[64,.05],[128,.022],[256,.008]]:[[16,.1],[32,.05],[64,.028],[128,.014],[256,.006]]
 for(const [m,high] of waves){
   const v=Float32Array.from({length:m*m},()=>r()*2-1),k=m/n
   for(let j=0;j<n;j++){
     const y=j*k,b=floor(y),fy=y-b,sy=fy*fy*(3-2*fy),j0=b*m,j1=(b+1)%m*m
     for(let i=0;i<n;i++){
       const x=i*k,a=floor(x),fx=x-a,sx=fx*fx*(3-2*fx),a1=(a+1)%m
       z[j*n+i]+=high*((v[j0+a]*(1-sx)+v[j0+a1]*sx)*(1-sy)+(v[j1+a]*(1-sx)+v[j1+a1]*sx)*sy)
     }
     if(!(j&31))await breathe()
   }
 }
 // Craters. The Moon is full of them: N(wider than D) = .08 / D^2 on a square metre (Trask 1966). Two sizes of the
 // square overlap, each has half. Mars has few: its air stops small stones and its wind fills the holes.
 // A fresh one is a fifth as deep as wide with a rim of 4 % (Pike 1977); most are old, shallow and soft.
 const many=body==='mars'?.003:.045,largest=body==='mars'?24:38,smallest=.7,all=many*wide*wide*(smallest**-2-largest**-2),list=[]
 for(let i=0;i<all;i++)list.push([sqrt(1/(largest**-2+r()*(smallest**-2-largest**-2))),r(),r(),r()**4,r()])
 // Old and large ones first, with some disorder: later ones lie on top.
 list.sort((a,b)=>b[0]*(.6+b[4])-a[0]*(.6+a[4]))
 for(const [D,u,v,fresh,turn] of list){
   const R=D/2,deep=D*(.035+.15*fresh),rim=D*(.006+.03*fresh),reach=2.1*R,cx=u*wide,cy=v*wide,c=cos(turn*6.283),s=sin(turn*6.283),flat=1+.14*(turn-.5)
   const level=z[(floor(cy/cell)%n)*n+floor(cx/cell)%n]
   for(let j=floor((cy-reach)/cell);j<=(cy+reach)/cell;j++)for(let i=floor((cx-reach)/cell);i<=(cx+reach)/cell;i++){
     const dx=i*cell-cx,dy=j*cell-cy,a=dx*c+dy*s,b=dy*c-dx*s,x=hypot(a*flat,b/flat)/R*(1+.05*sin(3*a/R+turn*9)*sin(2.3*b/R))
     if(x>=2.1)continue
     const edge=max(0,(2.1-x)/1.1),sharp=x<1?-deep+(deep+rim)*x*x:rim*edge**3,k=max(0,1-(x/1.3)**2),soft=-deep*k*k+rim*.6*exp(-(((x-1.25)/.32)**2)),at=((j%n+n)%n)*n+(i%n+n)%n
     // The floor of a new crater wipes out what was there before, down to the level where it fell.
     z[at]+=(x<1?.8*fresh*(1-x*x)*(level-z[at]):0)+soft+(sharp-soft)*min(1,fresh*1.6)
     tone[at]+=fresh*.16*(x<1?1-.5*x:edge*edge*.6)
   }
   await breathe()
 }
 const mean=a=>{let s=0;for(const x of a)s+=x;return s/a.length},mz=mean(z),mt=mean(tone)
 let high=0
 for(let i=0;i<n*n;i++){z[i]-=mz;tone[i]-=mt;if(z[i]>high)high=z[i]}
 // Height, its slope to the east and to the north, and how much lighter or darker the soil is.
 let now=new Float32Array(n*n*4)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const k=j*n+i,e=j*n+(i+1)%n,w=j*n+(i+n-1)%n,u=(j+1)%n*n+i,d=(j+n-1)%n*n+i
   now[4*k]=z[k];now[4*k+1]=(z[e]-z[w])/(2*cell);now[4*k+2]=(z[u]-z[d])/(2*cell);now[4*k+3]=tone[k]
 }
 const levels=[now]
 for(let m=n/2;m>=1;m/=2){
   const to=new Float32Array(m*m*4)
   for(let j=0;j<m;j++)for(let i=0;i<m;i++)for(let c=0;c<4;c++){const k=4*(2*j*2*m+2*i)+c;to[4*(j*m+i)+c]=(now[k]+now[k+4]+now[k+8*m]+now[k+8*m+4])/4}
   levels.push(now=to);await breathe()
 }
 return {z,high,levels}
}
// The two larger sizes of the square at one place: what the eye stands on besides the measured height.
const turned=[[1,0],[.6,.8],[-.28,.96]]
const within=(k,e,n)=>{const [c,s]=turned[k],p=wide/shrink[k],f=x=>x-floor(x);return [f((c*e+s*n)/p),f((c*n-s*e)/p)]}
export function fineAt(f,east,north){
 let h=0
 for(const k of [0,1]){
   const [u,v]=within(k,east,north),x=u*fine-.5,y=v*fine-.5,i=floor(x),j=floor(y),a=x-i,b=y-j,at=(i,j)=>f.z[((j+fine)%fine)*fine+(i+fine)%fine]
   h+=((at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b)*[1,.85][k]/shrink[k]
 }
 return h
}
const f32=new Float32Array(1),u32=new Uint32Array(f32.buffer)
function half(x){
 f32[0]=x
 const b=u32[0],s=b>>>16&0x8000,e=(b>>>23&255)-112
 return e<=0?s:e>30?s|0x7bff:s|e<<10|b>>>13&1023
}

export const shader=photometry+`
struct Site{
 a:vec4f,b:vec4f,c:vec4f, // a ray is c + u a + v b, in east, north, up; w: width, height, exposure
 sun:vec4f,               // to the Sun; w: its angular radius
 fill:vec4f,              // to the second light; w: its angular radius
 lux:vec4f,               // sunlight on a facing plane at the ground, by colour; w: 1 on Mars
 more:vec4f,              // the second light by colour; w: sunlight above the air
 soil:vec4f,              // albedo by colour; w: light that comes back from the ground around
 place:vec4f,             // the eye on the grid (cells); w: metres of a cell, 1/(2 radius)
 rise:vec4f,              // height of code 0 over the eye, metres from code 0 to 1, how far fine ground stands out, a pixel (rad)
 near:vec4f,              // where the eye is in the squares of 96 m and 9.9 m
 tiny:vec4f,              // the same in that of 1 m; strength of the fine ground; highest code over the eye
 large:vec4f,small:vec4f, // stones: the eye within its cell; share of cells with one; radius of the largest
 grid:vec4i,              // stones: which cell the eye is in
 air:vec4f,               // dust: depth at height 0, scale height km, radius km, height of the eye km
 glow:vec4f,              // how much the later scatterings add, by colour; w: 1 with air
 sky:vec4f,               // light of the whole sky on level ground, by colour
 box:vec4f,               // where the prints are
 many:vec4f,              // how many
 lit:vec4f,               // light that comes back from ground in the shade: of the sky and the second light
 prints:array<vec4f,256>  // from the eye: east, north, and the way the foot points
}
@group(0) @binding(0) var<uniform> S:Site;
@group(0) @binding(1) var tile:texture_2d<f32>;
@group(0) @binding(2) var fine:texture_2d<f32>;
@group(0) @binding(3) var again:sampler;
@vertex fn vertex(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{return vec4f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.,0.,1.);}
const pi=3.14159265;
const fades=vec2f(${fades[0]}.,${fades[1]}.);
fn height(c:vec2f)->f32{return S.rise.x+S.rise.y*dot(c,vec2f(65280./65535.,255./65535.));}
fn cell(i:vec2i)->f32{return height(textureLoad(tile,clamp(i,vec2i(0),vec2i(511)),0).xy);}
// Measured height over the eye, at a place of the grid.
fn base(q:vec2f)->f32{
 let i=vec2i(floor(q));let f=q-floor(q);
 return mix(mix(cell(i),cell(i+vec2i(1,0)),f.x),mix(cell(i+vec2i(0,1)),cell(i+vec2i(1,1)),f.x),f.y);
}
// Its slope to the east and north, smooth from cell to cell so that no facets show.
fn slope(q:vec2f)->vec2f{
 let i=vec2i(floor(q));let f=q-floor(q);
 var h:array<f32,16>;
 for(var k=0;k<16;k++){if(k!=0&&k!=3&&k!=12&&k!=15){h[k]=cell(i+vec2i(k&3,k>>2)-1);}}
 let x=mix(mix(h[6]-h[4],h[7]-h[5],f.x),mix(h[10]-h[8],h[11]-h[9],f.x),f.y);
 let y=mix(mix(h[1]-h[9],h[2]-h[10],f.x),mix(h[5]-h[13],h[6]-h[14],f.x),f.y);
 return vec2f(x,y)/(2.*S.place.z);
}
fn on(p:vec2f)->vec2f{return S.place.xy+vec2f(p.x,-p.y)/S.place.z;}
fn turn(p:vec2f,r:vec2f)->vec2f{return vec2f(dot(p,r),dot(p,vec2f(-r.y,r.x)));}
fn back(g:vec2f,r:vec2f)->vec2f{return g.x*r+g.y*vec2f(-r.y,r.x);}
const second=vec2f(.6,.8);
const third=vec2f(-.28,.96);
// Height of the fine ground at p (metres from the eye), seen with a foot of so many metres.
fn soft(p:vec2f,foot:f32)->f32{
 let d=length(p);
 if(d>=fades.y||S.tiny.z<=0.){return 0.;}
 var h=textureSampleLevel(fine,again,S.near.xy+p/96.,log2(max(foot,.01)*5.3333)).x;
 if(foot<1.5){h+=textureSampleLevel(fine,again,S.near.zw+turn(p,second)/9.89691,log2(max(foot,.001)*51.733)).x*.85/9.7;}
 return h*S.tiny.z*(1.-smoothstep(fades.x,fades.y,d));
}
fn hash(a:vec2i,k:u32)->vec4f{
 var v=vec4u(vec2u(a),k,u32(a.x)^(u32(a.y)<<16u))*1664525u+1013904223u;
 v+=v.yzxy*v.wxyz;v^=v>>vec4u(16u);v+=v.yzxy*v.wxyz;
 return vec4f(v>>vec4u(8u))/16777216.;
}
struct Hit{t:f32,light:f32}
struct Ray{o:vec3f,d:vec3f}
fn above(r:Ray,t:f32,foot:f32)->f32{
 let p=r.o+r.d*t;
 return p.z+S.place.w*dot(p.xy,p.xy)-base(on(p.xy))-soft(p.xy,foot);
}
// Where a ray first comes so near to the ground that stones of the two sizes can stand in its way.
var<private> stony:vec2f;
var<private> spent:i32;
fn close(r:Ray,start:f32,to:f32)->f32{
 let hor=length(r.d.xy);let quick=1./max(.5*hor-r.d.z,.04);
 let tops=vec2f(S.large.w,S.small.w)*1.05;
 var t=start;var g=above(r,t,.004*t);
 if(g<=0.){return t;}
 loop{
  stony=select(stony,vec2f(t),(stony<vec2f(0.))&(vec2f(g)<tops));
  if(t>=to||spent>110){return -1.;}
  let u=min(t+max(g*quick,.014*t+.004),to);let e=above(r,u,.004*u);
  spent++;
  if(e<0.){
   var a=t;var b=u;var ga=g;var gb=e;
   for(var k=0;k<5;k++){
    let m=mix(a,b,clamp(ga/(ga-gb),.1,.9));let gm=above(r,m,.004*m);
    if(gm<0.){b=m;gb=gm;}else{a=m;ga=gm;}
   }
   let m=mix(a,b,ga/(ga-gb));
   stony=select(stony,vec2f(t),stony<vec2f(0.));
   return m;
  }
  t=u;g=e;
 }
 return -1.;
}
// Down the pyramid of highest corners: whatever a ray passes over is skipped in one step. w: 0 to find the ground,
// or the angular radius of a light, to find how much of it is seen.
fn march(r:Ray,w:f32)->Hit{
 let hor=length(r.d.xy);let q0=on(r.o.xy);
 var dq=vec2f(r.d.x,-r.d.y)/S.place.z;
 dq=select(dq,vec2f(1e-7),abs(dq)<vec2f(1e-7));
 let z0=r.o.z+S.place.w*dot(r.o.xy,r.o.xy);let z1=r.d.z+2.*S.place.w*dot(r.o.xy,r.d.xy);let z2=S.place.w*hor*hor;
 let ea=(vec2f(.001)-q0)/dq;let eb=(vec2f(510.999)-q0)/dq;
 let first=min(ea,eb);let last=max(ea,eb);
 var t=max(max(first.x,first.y),0.);let end=min(last.x,last.y);
 var light=1.;var level=select(4u,2u,w>0.);
 let wide=w/max(hor,.05);
 for(var i=0;i<220&&t<end;i++){
  let size=f32(1u<<level);
  let node=floor((q0+dq*t+sign(dq)*.001)/size);
  let edge=((node+step(vec2f(0.),dq))*size-q0)/dq;
  let te=max(t+.001,min(end,min(edge.x,edge.y)));
  let za=z0+t*(z1+z2*t);let zb=z0+te*(z1+z2*te);
  let near=w==0.&&S.tiny.z>0.&&length(r.o.xy+r.d.xy*t)<fades.y;
  let extra=select(0.,S.rise.z,near)+wide*te;
  if(zb>za&&za>S.tiny.w+extra){break;}
  let top=height(textureLoad(tile,vec2i(clamp(node,vec2f(0.),vec2f(511.)))&vec2i((512>>level)-1),level).zw);
  if(min(za,zb)-z2*(te-t)*(te-t)*.25>top+extra){t=te;level=min(level+1u,8u);continue;}
  if(level>0u){level--;continue;}
  if(near){
   let hit=close(r,t,te);
   if(hit>=0.){return Hit(hit,1.);}
  }else{
   // Along a straight line over one patch the gap is a parabola.
   let tm=.5*(t+te);
   let a=za-base(q0+dq*t);let m=z0+tm*(z1+z2*tm)-base(q0+dq*tm);let b=zb-base(q0+dq*te);
   let e=2.*a+2.*b-4.*m;let f=b-a-e;
   if(w>0.){
    let u=select(1.,clamp(-f/(2.*e),.05,1.),e>1e-6);
    let tu=mix(t,te,u);
    light=min(light,min(min((a+u*(f+u*e))/tu,m/tm),b/te)/wide);
    if(light<=-1.){return Hit(-1.,0.);}
   }else{
    if(a<=0.){return Hit(t,1.);}
    let D=f*f-4.*e*a;
    if(D>=0.){
     let q=-.5*(f+select(1.,-1.,f<0.)*sqrt(D));
     let x=vec2f(a/q,select(2.,q/e,abs(e)>1e-7));
     let ok=select(vec2f(2.),x,(x>=vec2f(0.))&(x<=vec2f(1.)));
     let s=min(ok.x,ok.y);
     if(s<=1.){return Hit(mix(t,te,s),1.);}
    }else if(b<0.){return Hit(te,1.);}
   }
  }
  t=te;
 }
 return Hit(-1.,disc(light));
}
fn disc(s:f32)->f32{let x=clamp(s,-1.,1.);return .5+(x*sqrt(1.-x*x)+asin(x))/pi;}
// A broken stone: a ball with seven flat cuts. Returns where the ray enters and the face it meets.
fn rock(o:vec3f,d:vec3f,id:vec2i,k:u32)->vec4f{
 let b=dot(o,d);let c=dot(o,o)-1.;let dd=dot(d,d);let D=b*b-c*dd;
 if(D<=0.){return vec4f(0.,0.,0.,-1.);}
 var into=(-b-sqrt(D))/dd;var to=(-b+sqrt(D))/dd;
 if(to<0.){return vec4f(0.,0.,0.,-1.);}
 var n=o+d*into;
 for(var i=0u;i<7u;i++){
  let h=hash(id,k+11u*i);
  let m=normalize(h.xyz-vec3f(.5,.5,.42));let off=.5+.4*h.w;
  let v=dot(d,m);let x=(off-dot(o,m))/v;
  if(v<0.){if(x>into){into=x;n=m;}}else{to=min(to,x);}
 }
 if(into>=to||to<0.){return vec4f(0.,0.,0.,-1.);}
 return vec4f(n,max(into,0.));
}
// Stones from cell to cell along a ray.
fn stones(r:Ray,begin:f32,to:f32,big:bool,most:i32)->vec4f{
 let c=select(1.2,4.8,big);let kind=select(S.small,S.large,big);let grid=select(S.grid.zw,S.grid.xy,big);
 let reach=select(45.,220.,big);
 let p=kind.xy+r.o.xy/c;let v=select(r.d.xy,vec2f(1e-6),abs(r.d.xy)<vec2f(1e-6))/c;
 var t=begin;
 for(var i=0;i<most&&t<to;i++){
  let id=floor(p+v*t+sign(v)*1e-4);
  let edge=(id+step(vec2f(0.),v)-p)/v;
  let h=hash(grid+vec2i(id),select(5u,3u,big));
  if(h.w<kind.z){
   let at=(id+.25+.5*h.xy-kind.xy)*c;let far=length(at);
   let size=kind.w*(.22+.78*h.z*h.z*h.z*h.z)*(1.-smoothstep(.6*reach,reach,far));
   if(size>.4*S.rise.w*far&&size>0.){
    let shape=hash(grid+vec2i(id),select(29u,23u,big));
    let s=size*vec3f(.8+.35*shape.x,.8+.35*shape.y,.5+.3*shape.z);
    let ground=base(on(at))+soft(at,.004*far)-S.place.w*far*far;
    let w=shape.w*6.2832;let R=vec2f(cos(w),sin(w));
    let o=r.o-vec3f(at,ground+.12*size);
    let hit=rock(vec3f(turn(o.xy,R),o.z)/s,vec3f(turn(r.d.xy,R),r.d.z)/s,grid+vec2i(id),select(47u,41u,big));
    if(hit.w>0.&&hit.w<to){
     let n=hit.xyz/s;
     return vec4f(normalize(vec3f(back(n.xy,R),n.z)),hit.w);
    }
   }
  }
  t=max(min(edge.x,edge.y),t+1e-4);
 }
 return vec4f(0.,0.,0.,-1.);
}
// What the fine ground hides of a light: craters and hummocks within some metres, then the stones.
fn shade(p:vec3f,l:vec3f,w:f32,foot:f32)->f32{
 let far=length(p.xy);
 if(S.tiny.z<=0.||far>=fades.y){return 1.;}
 let hor=length(l.xy);
 let r=Ray(p,l);
 var light=1.;
 var t=max(foot*1.5,.015);
 // As far as the highest rim can throw a shadow.
 let end=min(S.rise.z/max(l.z,.02),110.);
 for(var i=0;i<18&&t<end;i++){
  light=min(light,above(r,t,max(foot,.12*t))*hor/(t*w)+.12);
  if(light<=-1.){return 0.;}
  t*=1.55;
 }
 var lit=disc(light);
 if(far<220.&&lit>0.){
  if(stones(r,.01+foot,S.large.w*1.1/max(l.z,.02),true,5).w>0.){return 0.;}
  if(far<45.&&stones(r,.004+.5*foot,S.small.w*1.1/max(l.z,.02),false,5).w>0.){return 0.;}
 }
 return lit;
}
// The sole of a boot, 33 cm long: pressed 2 cm deep, with bars across and a little wall around it.
fn sole(p:vec2f)->f32{
 let d=length(p-vec2f(clamp(p.x,-.115,.095),0.))-mix(.043,.057,smoothstep(-.06,.07,p.x));
 let bars=.0035*smoothstep(-.35,.35,sin(p.x*230.));
 return mix(-.02+bars,.007*exp(-d*d*1800.)*step(0.,d),smoothstep(-.012,.004,d));
}
fn slant(mu:f32,r:f32,h:f32)->f32{
 let e=4.*h/pi;let a=r*abs(mu);let m=(sqrt(a*a+2.*r*e+e*e)-a)/e;
 if(mu>=0.){return m;}
 return 2.*(sqrt(2.*r*e+e*e)/e)*exp(min(r*(1.-sqrt(1.-mu*mu))/h,20.))-m;
}
fn lobe(g:vec3f,c:f32)->vec3f{return (1.-g*g)/pow(1.+g*g-2.*g*c,vec3f(1.5));}
// Light that the dust sends along a ray of so many km, and what it lets through.
fn dust(d:vec3f,far:f32)->vec4f{
 let H=S.air.y;let R=S.air.z;let z=S.air.w;
 let end=min(far,(-d.z+sqrt(d.z*d.z+12.*H/R))*R);
 let c=dot(d,S.sun.xyz);
 let p=(vec3f(${lobes.share})*lobe(vec3f(${lobes.ahead}),c)+vec3f(${lobes.rest})*lobe(vec3f(${lobes.around}),c))*S.glow.xyz*S.more.w/(4.*pi);
 var out=vec3f(0.);var through=1.;
 for(var i=0;i<${steps};i++){
  let u=vec2f(f32(i),f32(i)+1.)/${steps}.;let a=end*u.x*u.x;let b=end*u.y*u.y;let s=.5*(a+b);
  let h=z+d.z*s+s*s/(2.*R);let thick=S.air.x*exp(-h/H);
  let mu=dot(S.sun.xyz,normalize(vec3f(d.xy*s/R,1.)));let r=R+h;
  let seen=select(0.,exp(-thick*slant(mu,r,H)),mu>0.||r*sqrt(max(1.-mu*mu,0.))>R+min(z,0.));
  let part=exp(-thick/H*(b-a));
  out+=through*(1.-part)*seen*p;
  through*=part;
 }
 return vec4f(out,through);
}
@fragment fn fragment(@builtin(position) at:vec4f)->@location(0) vec4f{
 let uv=vec2f(2.*at.x/S.a.w-1.,1.-2.*at.y/S.b.w);
 let d=normalize(S.c.xyz+uv.x*S.a.xyz+uv.y*S.b.xyz);
 stony=vec2f(-1.);spent=0;
 let eye=Ray(vec3f(0.),d);
 var t=march(eye,0.).t;
 var face=vec4f(0.,0.,0.,-1.);
 let stop=select(t,1e6,t<0.);
 if(stony.x>=0.){face=stones(eye,max(stony.x-.5,0.),min(stop,stony.x+70.),true,18);}
 if(stony.y>=0.&&stony.y<45.){
  let small=stones(eye,max(stony.y-.2,0.),min(select(stop,face.w,face.w>0.),stony.y+16.),false,14);
  if(small.w>0.){face=small;}
 }
 let stone=face.w>0.;
 if(stone){t=face.w;}
 let mars=S.lux.w>0.;
 if(t<0.){
  // No ground of this site. Under the open sky of the Moon nothing is drawn: stars and the round body show.
  if(S.glow.w==0.){return vec4f(0.);}
  // Below the horizon it ends on the round body, that the pass before has drawn.
  let R=S.air.z;let up=max(S.air.w,0.);let D=d.z*d.z-2.*up/R;
  let sky=dust(d,select(1e6,R*(-d.z+select(1.,-1.,up>.1)*sqrt(max(D,0.))),d.z<0.&&D>0.));
  return vec4f(min(sky.rgb*S.c.w,vec3f(60000.)),1.-sky.a);
 }
 let p=d*t;let q=on(p.xy);
 let foot=S.rise.w*t;
 var g=slope(q)-2.*S.place.w*p.xy;
 var tone=1.;
 let flatly=max(dot(normalize(vec3f(-g,1.)),-d),.03);
 let fade=S.tiny.z*(1.-smoothstep(fades.x,fades.y,t));
 // A foot of the pixel is long where one looks along the ground.
 let long=foot/sqrt(flatly);
 // Light and shade of the largest craters go on for a while where their height has gone.
 let shaded=S.tiny.z*(1.-smoothstep(${fades[1]}.,${fades[2]}.,t));
 if(shaded>0.){
  let a=textureSampleLevel(fine,again,S.near.xy+p.xy/96.,log2(max(long,.01)*5.3333));
  g+=shaded*a.yz;tone+=shaded*a.w;
 }
 if(fade>0.){
  let b=textureSampleLevel(fine,again,S.near.zw+turn(p.xy,second)/9.89691,log2(max(long,.001)*51.733));
  let c=textureSampleLevel(fine,again,S.tiny.xy+turn(p.xy,third)/1.0203,log2(max(long,.0005)*501.8));
  g+=fade*(.85*back(b.yz,second)+.6*back(c.yz,third));
  tone+=fade*(.7*b.w+.6*c.w);
 }
 var n=normalize(vec3f(-g,1.));
 var deep=1.;
 if(stone){
  let c=textureSampleLevel(fine,again,vec2f(p.x+.37*p.z,p.y-.61*p.z)*.9+S.tiny.xy,log2(max(foot,.0005)*460.));
  n=normalize(face.xyz+.35*vec3f(c.yz,c.y-c.z));
  tone=1.12+c.w;
 }else if(S.many.x>0.&&all(p.xy>S.box.xy)&&all(p.xy<S.box.zw)){
  var best=.09;var foot3=vec4f(0.);
  for(var i=0;i<i32(S.many.x);i++){
   let v=p.xy-S.prints[i].xy;let k=dot(v,v);
   if(k<best){let w=turn(v,S.prints[i].zw);let m=dot(w,w*vec2f(1.,4.));if(m<best){best=m;foot3=S.prints[i];}}
  }
  if(best<.09){
   let v=p.xy-foot3.xy;let e=max(.0015,foot);let r=foot3.zw;let h=sole(turn(v,r));
   let s=vec2f(sole(turn(v+vec2f(e,0.),r))-h,sole(turn(v+vec2f(0.,e),r))-h)/e;
   let inside=smoothstep(.002,-.01,h);
   g=mix(g,slope(q),.75*inside)+s*(1.-smoothstep(.004,.03,foot));
   n=normalize(vec3f(-g,1.));
   // The edge of a print throws a shadow into it.
   for(var i=1;i<8&&foot<.02;i++){let x=.012*f32(i)*f32(i)*.35;deep=min(deep,(h+x*S.sun.z-sole(turn(v+x*S.sun.xy,r)))/(.12*x+.0008));}
   // Trodden soil is darker, as in every picture of the paths of Apollo.
   tone*=1.-.16*inside;
  }
 }
 // From the measured ground for the hills (a little above it, or flat patches shade each other), from the fine ground for what is near.
 let level=vec3f(p.xy,base(q)-S.place.w*dot(p.xy,p.xy)+.015*S.place.z);
 let start=p+vec3f(0.,0.,.002)+n*max(.004,foot*.7);
 let mu=max(dot(n,-d),.03);
 let mu0=dot(n,S.sun.xyz);
 var lit=0.;var around=0.;
 if((mu0>0.||fade>0.)&&S.more.w>0.&&S.sun.z>-.1){
  around=march(Ray(level,S.sun.xyz),S.sun.w).light;
  if(around>0.&&mu0>0.){lit=min(around*clamp(deep,0.,1.),shade(start,S.sun.xyz,S.sun.w,foot));}
 }
 var e=vec3f(0.);
 if(mars){e=S.lux.rgb*lit*max(mu0,0.)+S.sky.rgb*(.5+.5*n.z);}
 else{e=S.lux.rgb*lit*lunar(mu0,mu,acos(clamp(dot(S.sun.xyz,-d),-1.,1.)));}
 let mu1=dot(n,S.fill.xyz);
 if(mu1>0.&&S.more.y>0.){
  var full=S.more.rgb*select(lunar(mu1,mu,acos(clamp(dot(S.fill.xyz,-d),-1.,1.))),mu1,mars);
  // Its shadows are looked for only where the Sun does not outshine them a thousand times.
  if(full.y>.001*e.y){
   var open=march(Ray(level,S.fill.xyz),S.fill.w).light;
   if(open>0.){open=min(open,shade(start,S.fill.xyz,S.fill.w,foot));}
   full*=open;
  }
  e+=full;
 }
 // Lit ground lights what stands or leans on it, far less so in the shadow of a hill.
 e+=S.soil.rgb*(S.soil.w*mix(.04,1.,around)+S.lit.x)*(.5-.5*n.z);
 var light=S.soil.rgb*max(tone,.3)*e/pi;
 if(S.glow.w>0.){let haze=dust(d,t*.001);light=light*haze.a+haze.rgb;}
 return vec4f(min(light*S.c.w,vec3f(60000.)),1.);
}
`

const size=4*(21*4+256*4)
export async function open({device,format,base,load}){
 load||=async url=>{const r=await fetch(url);if(!r.ok)throw Error(url+': '+r.status);return new Uint8Array(await r.arrayBuffer())}
 const known=JSON.parse(new TextDecoder().decode(await load(base+'facts.json'))).filter(r=>r.what==='site'),sites={},facts=[]
 for(const r of known){
   const id=r.file.slice(5,-4),said=r.measured[0].replace(/^the (ground around|rim of) /,'').split(',')[0]
   sites[id]={body:r.body,lat:r.lat,lon:r.lon,name:said[0].toUpperCase()+said.slice(1),low:r.low,high:r.high,metres:r.metresPerPixel}
   facts.push({name:sites[id].name,source:r.source,licence:r.licence,measured:r.measured,filled:[...r.filled,
     'craters and stones within 300 m are made up, as many of each size as '+(r.body==='moon'?'the Moon has':'the landers saw, roughly')+'; they fade out from 120 m on, and their light and shade up to 1400 m']})
 }
 facts.push({name:'Light on the ground of the Moon',source:'McEwen 1991, Icarus 92; Allen, Astrophysical Quantities; Krisciunas and Schaefer 1991, PASP 103',licence:'numbers from the literature',
   measured:['how the Moon as a whole dims from full to new, and its surge of a third near full Moon'],filled:['the same law for every kind of soil']})
 facts.push({name:'Dust in the air of Mars',source:'Chen-Chen et al. 2019, arXiv:1905.01074; Wolff et al. 2009; Lemmon et al. 2015, Icarus 251',licence:'numbers from the literature',
   measured:['how the dust scatters red light, from the sky over Curiosity','grains of 1 to 2 micrometres'],filled:['green and blue follow from the size of the grains and the colour of the dust','light that was scattered more than once is estimated for the whole sky']})
 const module=device.createShaderModule({code:shader,label:'Lumen · cosmos ground'})
 const pipeline=await device.createRenderPipelineAsync({label:'cosmos ground',layout:'auto',vertex:{module,entryPoint:'vertex'},
   fragment:{module,entryPoint:'fragment',targets:[{format,blend:{color:{srcFactor:'one',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}}}]}})
 const buffer=device.createBuffer({size,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),again=device.createSampler({addressModeU:'repeat',addressModeV:'repeat',magFilter:'linear',minFilter:'linear',mipmapFilter:'linear'})
 const numbers=new Float32Array(size/4),whole=new Int32Array(numbers.buffer),grounds={},textures={},groups={}
 const upload=(label,format,each,levels,cast)=>{
   const n=cells,t=device.createTexture({label,size:[n,n],format,mipLevelCount:levels.length,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST})
   levels.forEach((l,k)=>{const m=n>>k;device.queue.writeTexture({texture:t,mipLevel:k},cast(l,k),{bytesPerRow:m*each},[m,m])})
   return t.createView()
 }
 const fines=body=>textures[body]||=rough(body).then(f=>({z:f.z,high:f.high,view:upload('fine ground · '+body,'rgba16float',8,f.levels,l=>{const h=new Uint16Array(l.length);for(let i=0;i<h.length;i++)h[i]=half(l[i]);return h})}))
 // Fetch a site and make it ready. draw() starts this by itself and draws nothing until it is done.
 const ready=site=>grounds[site]||=(async()=>{
   const s=sites[site]
   if(!s)throw Error('No such site: '+site)
   const [png,fine]=await Promise.all([load(base+'site-'+site+'.png').then(pixels),fines(s.body)])
   if(png.w!==cells||png.h!==cells)throw Error('A site must have 512 x 512 cells: '+site)
   const codes=new Uint16Array(cells*cells)
   for(let i=0;i<codes.length;i++)codes[i]=png.rgb[3*i]<<8|png.rgb[3*i+1]
   const g=terrain(codes,{low:s.low,high:s.high,cell:s.metres,R:radius[s.body]})
   const view=upload('site · '+site,'rgba8unorm',4,g.tops,(tops,k)=>{
     const b=new Uint8Array(4*tops.length)
     for(let i=0;i<tops.length;i++){const c=k?tops[i]:codes[i];b[4*i]=c>>8;b[4*i+1]=c&255;b[4*i+2]=tops[i]>>8;b[4*i+3]=tops[i]&255}
     return b
   })
   const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer}},{binding:1,resource:view},{binding:2,resource:fine.view},{binding:3,resource:again}]})
   return groups[site]={...g,fine,group}
 })().catch(e=>{delete grounds[site];throw e})
 let noon={}
 function write(g,w,view){
   const [e,n,u]=w.eye,R=g.R,mars=w.body==='mars',v=numbers
   v.fill(0)
   // The axes of the site, carried along the round ground to where the eye is.
   const up=unit([0,1,2].map(i=>w.up[i]+(e*w.east[i]+n*w.north[i])/R)),level=a=>unit(a.map((x,i)=>x-dot(a,up)*up[i])),east=level(w.east),north=level(w.north)
   const here=a=>[dot(a,east),dot(a,north),dot(a,up)],put=(k,a)=>v.set(a,4*k)
   const over=u-heightOf(g,e,n),near=max(0,min(1,(fades[1]-over)/(fades[1]-fades[0]))),lift=fineAt(g.fine,e,n)*near,z=u+lift
   const lit=w.sunLux*(w.sunShare??1),sun=here(w.sun),albedo=w.albedo,soil=hue(w.tint).map(x=>x*albedo),pixel=2*view.tan[1]/view.height
   const air=mars&&w.air?{depth:w.air.depth,scale:w.air.scale}:null
   let direct=1,sky=[0,0,0],more=[1,1,1]
   if(air){
     const key=[sun[2].toFixed(3),floor(z/50),air.depth,air.scale]+''
     if(noon.key!==key)noon={key,...daylight(sun,z/1000,air)}
     ;({direct,sky,more}=noon)
   }
   put(0,here(view.right).map(x=>x*view.tan[0]));v[3]=view.width
   put(1,here(view.up).map(x=>x*view.tan[1]));v[7]=view.height
   put(2,here(view.forward));v[11]=view.exposure
   put(3,sun);v[15]=max(w.sunWidth,1e-4)
   const fill=w.fillLux>0?w.fillLux:0
   put(4,fill?here(w.fill):[0,0,1]);v[19]=w.fillWidth||.0165
   put(5,[lit*direct,lit*direct,lit*direct,mars?1:0])
   put(6,hue(w.fillTint||[1,1,1]).map(x=>x*fill));v[27]=lit
   put(7,soil);v[31]=.8*max(sun[2],0)*lit*direct;v[80]=luma(sky)*lit+.8*max(fill?dot(w.fill,up):0,0)*fill
   put(8,[e/g.cell+cells/2-.5,cells/2-.5-n/g.cell,g.cell,1/(2*R)])
   put(9,[g.low-z,g.span,g.fine.high*1.12+.6,pixel])
   put(10,[...within(0,e,n),...within(1,e,n)])
   put(11,[...within(2,e,n),w.fine??1,g.high-z])
   const cell=(c,x)=>{const i=floor(x/c);return [i,x/c-i]},[a,b,c,d]=[cell(4.8,e),cell(4.8,n),cell(1.2,e),cell(1.2,n)]
   put(12,[a[1],b[1],...mars?[.3,.5]:[.12,.55]])
   put(13,[c[1],d[1],...mars?[.55,.15]:[.32,.13]])
   whole.set([a[0],b[0],c[0],d[0]],56)
   if(air){
     put(15,[air.depth,air.scale,R/1000,z/1000]);put(16,[...more,1]);put(17,sky.map(x=>x*lit))
   }
   // Only prints that are large enough to be seen, each turned the way one was going.
   const p=w.prints
   if(p?.length){
     let many=0,box=[1e9,1e9,-1e9,-1e9]
     const last=p.length>>1,by=(i,j)=>j<0||j>=last||hypot(p[2*j]-p[2*i],p[2*j+1]-p[2*i+1])>3?i:j
     for(let i=max(0,last-256);i<last;i++){
       const x=p[2*i]-e,y=p[2*i+1]-n
       if(hypot(x,y,over)>40)continue
       const s=by(i,i-1),t=by(i,i+1),dx=p[2*t]-p[2*s],dy=p[2*t+1]-p[2*s+1],k=hypot(dx,dy)
       put(21+many++,[x,y,k?dx/k:0,k?dy/k:1])
       box=[min(box[0],x-.3),min(box[1],y-.3),max(box[2],x+.3),max(box[3],y+.3)]
     }
     put(18,box);v[76]=many
   }
   device.queue.writeBuffer(buffer,0,v)
 }
 return {
   draw(pass,view){
     const w=view.ground
     if(!w)return false
     const g=groups[w.site]
     if(!g){ready(w.site).catch(e=>console.error(e.message));return false}
     write(g,w,view)
     pass.setPipeline(pipeline);pass.setBindGroup(0,g.group);pass.draw(3)
     return true
   },
   facts,sites,
   // Metres above the sphere of the body, as measured. null until the site is there.
   height(site,east,north){const g=groups[site];return g?heightOf(g,east,north):null},
   load:site=>ready(site).then(()=>true),
   // What trace() needs to ask where a line meets the ground.
   terrain:site=>groups[site]||null
 }
}
