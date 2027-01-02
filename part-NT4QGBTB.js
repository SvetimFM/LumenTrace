import"./part-WBL2GDER.js?v=92f39349f33f";var{PI:re,sin:he,cos:ze,tan:at,exp:W,log:lt,sqrt:oe,abs:ue,min:U,max:R,floor:C,hypot:se,acos:it,imul:Be}=Math;var ie=[120,300,1400];var P=512;var qe={moon:1737400,mars:3396e3};var le=(e,a)=>e[0]*a[0]+e[1]*a[1]+e[2]*a[2];var me=e=>{const a=1/se(...e);return e.map(r=>r*a)};var Ge=e=>.2126*e[0]+.7152*e[1]+.0722*e[2];var Ie=e=>{const a=Ge(e)||1;return[e[0]/a,e[1]/a,e[2]/a]};var Oe=`fn lunar(mu0:f32,mu:f32,a:f32)->f32{
 if(mu0<=0.){return 0.;}
 let g=min(a*57.29578,120.);
 let l=clamp(1.+g*(-.019+g*(2.42e-4-1.46e-6*g)),0.,1.);
 return exp(a*(.2036*a-.9435))*(1.+.35*exp(-a*23.))*mu0*(2.*l/(mu0+max(mu,1e-4))+1.-l);
}
`;function st(e,a,r){if(e<=0)return 0;const o=U(r/re*180,120),s=U(1,R(0,1+o*(-.019+o*(242e-6-146e-8*o))));return W(r*(.2036*r-.9435))*(1+.35*W(-r*23))*e*(2*s/(e+R(a,1e-4))+1-s)}var G={ahead:[.875,.902,.927],share:[.72,.68,.63],around:.094,rest:[.255,.2,.12]};var $e=(e,a)=>(1-e*e)/(1+e*e-2*e*a)**1.5;var _e=(e,a)=>G.share[a]*$e(G.ahead[a],e)+G.rest[a]*$e(G.around,e);function Se(e,a,r){const o=4*r/re,s=p=>(oe((a*p)**2+2*a*o+o*o)-a*p)/o;if(e>=0)return s(e);const h=a*(1-oe(1-e*e));return 2*s(0)*W(U(h/r,20))-s(-e)}var de=12;function We(e,a,r,o,{depth:s,scale:h},p=qe.mars/1e3,f=[1,1,1]){const g=(-e[2]+oe(e[2]*e[2]+12*h/p))*p,l=U(o,g),y=[0,1,2].map(m=>_e(le(e,a),m)),c=[0,0,0];let u=1;for(let m=0;m<de;m++){const S=l*(m/de)**2,k=l*((m+1)/de)**2,w=(S+k)/2,D=r+e[2]*w+w*w/(2*p),L=s*W(-D/h);const x=me([e[0]*w/p,e[1]*w/p,1]),H=le(a,x),t=p+D;const n=H>0||t*oe(1-H*H)>p+U(r,0)?W(-L*Se(H,t,h)):0,i=W(-L/h*(k-S));for(let d=0;d<3;d++)c[d]+=u*(1-i)*n*y[d]*f[d]/(4*re);u*=i}return[...c,u]}function Ve(e,a,r,o){const s=r*r,h=e*(1-a*s),p=a*(1-s)/(1-a*s),f=r/(1+r);const g=(7-p*(4+3*f))/4,l=-(1-p*(4-3*f))/4,y=(2-3*f*o)/4,c=1-y,u=oe(R(g*g-l*l,1e-8)),m=g*c+l*y,S=W(u*h),k=1/S,w=W(-h/o);return w*(1-p/((1-u*u*o*o)*((u+g)*S+(u-g)*k))*((1+u*o)*(m+u*c)*S-(1-u*o)*(m-u*c)*k-2*u*(c+m*o)/w))}function je(e,a,r,o=qe.mars/1e3){const s=[0,0,0],h=me(ue(e[2])<.9?[-e[1],e[0],0]:[1,0,0].map((c,u)=>c-e[0]*e[u])),p=[e[1]*h[2]-e[2]*h[1],e[2]*h[0]-e[0]*h[2],e[0]*h[1]-e[1]*h[0]];const f=18,g=14;for(let c=0;c<f;c++)for(let u=0;u<g;u++){const m=re*((c+.5)/f)**2,S=2*re*(c+.5)/f/f,k=2*re*(u+.5)/g,w=he(m),D=[0,1,2].map(x=>e[x]*ze(m)+w*(h[x]*ze(k)+p[x]*he(k)));if(D[2]<=0)continue;const L=We(D,e,a,1e9,r,o);for(let x=0;x<3;x++)s[x]+=L[x]*D[2]*w*S*2*re/g}const l=r.depth*W(-a/r.scale);let y;if(e[2]<.06)y=je(me([se(e[0],e[1]),0,.0602]),a,r,o).more;else{const c=1/Se(e[2],o+a,r.scale),u=W(-l/c);y=[0,1,2].map(m=>{const S=G.share[m]+G.rest[m],k=(G.share[m]*G.ahead[m]+G.rest[m]*G.around)/S;return U(2.2,R(1,e[2]*(Ve(l,S,k,c)-u)/s[m]))})}return{sky:s.map((c,u)=>c*y[u]),more:y,direct:e[2]>0?W(-l*Se(e[2],o+a,r.scale)):0}}async function Ke(e){const a=new DataView(e.buffer,e.byteOffset,e.byteLength),r=[];let o=8,s=0,h=0;while(o<e.length){const l=a.getUint32(o),y=String.fromCharCode(...e.subarray(o+4,o+8));if(y==="IHDR"){s=a.getUint32(o+8);h=a.getUint32(o+12);if(e[o+16]!==8||e[o+17]!==2||e[o+20])throw Error("A height tile must be plain 8 bit RGB")}if(y==="IDAT")r.push(e.subarray(o+8,o+8+l));o+=12+l}const p=new Uint8Array(await new Response(new Blob(r).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());const f=s*3,g=new Uint8Array(f*h);for(let l=0;l<h;l++){const y=p[l*(f+1)],c=l*(f+1)+1,u=l*f;for(let m=0;m<f;m++){const S=m>2?g[u+m-3]:0,k=l?g[u+m-f]:0,w=m>2&&l?g[u+m-f-3]:0;let D=0;if(y===1)D=S;else if(y===2)D=k;else if(y===3)D=S+k>>1;else if(y===4){const L=S+k-w,x=ue(L-S),H=ue(L-k),t=ue(L-w);D=x<=H&&x<=t?S:H<=t?k:w}g[u+m]=p[c+m]+D}}return{w:s,h,rgb:g}}function Xe(e,{low:a,high:r,cell:o,R:s}){const h=r-a,p=Float32Array.from(e,l=>a+l/65535*h),f=P,g=[new Uint16Array(f*f)];for(let l=0;l<f;l++)for(let y=0;y<f;y++){const c=U(y+1,f-1),u=U(l+1,f-1);g[0][l*f+y]=R(e[l*f+y],e[l*f+c],e[u*f+y],e[u*f+c])}for(let l=f/2;l>=1;l/=2){const y=g.at(-1),c=new Uint16Array(l*l);for(let u=0;u<l;u++)for(let m=0;m<l;m++){const S=2*(u*2*l+m);c[u*l+m]=R(y[S],y[S+1],y[S+2*l],y[S+2*l+1])}g.push(c)}return{codes:e,z:p,tops:g,low:a,high:r,span:h,cell:o,R:s}}function ke(e,a,r){const o=U(P-1.000001,R(0,a/e.cell+P/2-.5)),s=U(P-1.000001,R(0,P/2-.5-r/e.cell)),h=C(o),p=C(s),f=o-h,g=s-p,l=p*P+h;return(e.z[l]*(1-f)+e.z[l+1]*f)*(1-g)+(e.z[l+P]*(1-f)+e.z[l+P+1]*f)*g}function ft(e,a,r,o=0){const s=1/(2*e.R),h=se(r[0],r[1]),p=s*h*h,f=[a[0]/e.cell+P/2-.5,P/2-.5-a[1]/e.cell];const g=[r[0]/e.cell,-r[1]/e.cell].map(w=>ue(w)<1e-9?1e-9:w);const l=[0,1].map(w=>[(.001-f[w])/g[w],(P-1.001-f[w])/g[w]].sort((D,L)=>D-L)),y=U(l[0][1],l[1][1]);let c=R(l[0][0],l[1][0],0),u=4,m=1;const S=w=>a[2]+w*(r[2]+p*w),k=w=>S(w)-ke(e,a[0]+r[0]*w,a[1]+r[1]*w);for(let w=0;w<400&&c<y;w++){const D=1<<u,L=[0,1].map(b=>C((f[b]+g[b]*c+Math.sign(g[b])*.001)/D));const x=R(c+.001,U(y,...[0,1].map(b=>((L[b]+(g[b]>0?1:0))*D-f[b])/g[b])));const H=S(c),t=S(x),n=U(H,t)-p*(x-c)**2/4,i=P>>u,d=e.low+e.tops[u][U(i-1,R(0,L[1]))*i+U(i-1,R(0,L[0]))]/65535*e.span;if(t>H&&H>e.high+o*x/R(h,.05))break;if(n>d+o*x/R(h,.05)){c=x;u=U(u+1,8);continue}if(u){u--;continue}const v=Ye(k(c),k((c+x)/2),k(x));if(o){for(const b of[v.low,.5,1])m=U(m,k(c+(x-c)*b)*h/(o*(c+(x-c)*b)));if(m<=-1)return 0}else if(v.hit>=0)return c+(x-c)*v.hit;c=x}return o?Je(m):-1}function Ye(e,a,r){const o=2*e+2*r-4*a,s=r-e-o,h=o>0?U(1,R(.05,-s/(2*o))):1;if(e<=0)return{hit:0,low:h};const p=s*s-4*o*e;if(p<0)return{hit:r<0?1:-1,low:h};const f=-.5*(s+(s<0?-1:1)*oe(p)),g=[e/f,f/o].filter(l=>l>=0&&l<=1);return{hit:g.length?U(...g):-1,low:h}}var Je=e=>e>=1?1:e<=-1?0:.5+(e*oe(1-e*e)+Math.asin(e))/re;var te=512;var fe=96;var Ee=[1,9.7,94.09];var Qe=e=>()=>{e=e+1831565813|0;let a=Be(e^e>>>15,1|e);a=a+Be(a^a>>>7,61|a)^a;return((a^a>>>14)>>>0)/4294967296};async function Ze(e,a=()=>new Promise(r=>setTimeout(r))){const r=te,o=fe/r,s=new Float32Array(r*r),h=new Float32Array(r*r),p=Qe(e==="mars"?71:19);let f=performance.now();const g=async()=>{if(performance.now()-f>7){await a();f=performance.now()}};const l=e==="mars"?[[8,.5],[16,.26],[32,.12],[64,.05],[128,.022],[256,.008]]:[[16,.1],[32,.05],[64,.028],[128,.014],[256,.006]];for(const[t,n]of l){const i=Float32Array.from({length:t*t},()=>p()*2-1),d=t/r;for(let v=0;v<r;v++){const b=v*d,M=C(b),B=b-M,z=B*B*(3-2*B),T=M*t,I=(M+1)%t*t;for(let F=0;F<r;F++){const V=F*d,j=C(V),A=V-j,N=A*A*(3-2*A),J=(j+1)%t;s[v*r+F]+=n*((i[T+j]*(1-N)+i[T+J]*N)*(1-z)+(i[I+j]*(1-N)+i[I+J]*N)*z)}if(!(v&31))await g()}}const y=e==="mars"?.003:.045,c=e==="mars"?24:38,u=.7,m=y*fe*fe*(u**-2-c**-2),S=[];for(let t=0;t<m;t++)S.push([oe(1/(c**-2+p()*(u**-2-c**-2))),p(),p(),p()**4,p()]);S.sort((t,n)=>n[0]*(.6+n[4])-t[0]*(.6+t[4]));for(const[t,n,i,d,v]of S){const b=t/2,M=t*(.035+.15*d),B=t*(.006+.03*d),z=2.1*b,T=n*fe,I=i*fe,F=ze(v*6.283),V=he(v*6.283),j=1+.14*(v-.5);const A=s[C(I/o)%r*r+C(T/o)%r];for(let N=C((I-z)/o);N<=(I+z)/o;N++)for(let J=C((T-z)/o);J<=(T+z)/o;J++){const pe=J*o-T,Q=N*o-I,K=pe*F+Q*V,ne=Q*F-pe*V,$=se(K*j,ne/j)/b*(1+.05*he(3*K/b+v*9)*he(2.3*ne/b));if($>=2.1)continue;const ce=R(0,(2.1-$)/1.1),be=$<1?-M+(M+B)*$*$:B*ce**3,X=R(0,1-($/1.3)**2),Z=-M*X*X+B*.6*W(-((($-1.25)/.32)**2)),ae=(N%r+r)%r*r+(J%r+r)%r;s[ae]+=($<1?.8*d*(1-$*$)*(A-s[ae]):0)+Z+(be-Z)*U(1,d*1.6);h[ae]+=d*.16*($<1?1-.5*$:ce*ce*.6)}await g()}const k=t=>{let n=0;for(const i of t)n+=i;return n/t.length},w=k(s),D=k(h);let L=0;for(let t=0;t<r*r;t++){s[t]-=w;h[t]-=D;if(s[t]>L)L=s[t]}let x=new Float32Array(r*r*4);for(let t=0;t<r;t++)for(let n=0;n<r;n++){const i=t*r+n,d=t*r+(n+1)%r,v=t*r+(n+r-1)%r,b=(t+1)%r*r+n,M=(t+r-1)%r*r+n;x[4*i]=s[i];x[4*i+1]=(s[d]-s[v])/(2*o);x[4*i+2]=(s[b]-s[M])/(2*o);x[4*i+3]=h[i]}const H=[x];for(let t=r/2;t>=1;t/=2){const n=new Float32Array(t*t*4);for(let i=0;i<t;i++)for(let d=0;d<t;d++)for(let v=0;v<4;v++){const b=4*(2*i*2*t+2*d)+v;n[4*(i*t+d)+v]=(x[b]+x[b+4]+x[b+8*t]+x[b+8*t+4])/4}H.push(x=n);await g()}return{z:s,high:L,levels:H}}var et=[[1,0],[.6,.8],[-.28,.96]];var we=(e,a,r)=>{const[o,s]=et[e],h=fe/Ee[e],p=f=>f-C(f);return[p((o*a+s*r)/h),p((o*r-s*a)/h)]};function tt(e,a,r){let o=0;for(const s of[0,1]){const[h,p]=we(s,a,r),f=h*te-.5,g=p*te-.5,l=C(f),y=C(g),c=f-l,u=g-y,m=(S,k)=>e.z[(k+te)%te*te+(S+te)%te];o+=((m(l,y)*(1-c)+m(l+1,y)*c)*(1-u)+(m(l,y+1)*(1-c)+m(l+1,y+1)*c)*u)*[1,.85][s]/Ee[s]}return o}var Ne=new Float32Array(1);var rt=new Uint32Array(Ne.buffer);function ot(e){Ne[0]=e;const a=rt[0],r=a>>>16&32768,o=(a>>>23&255)-112;return o<=0?r:o>30?r|31743:r|o<<10|a>>>13&1023}var nt=Oe+`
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
const fades=vec2f(${ie[0]}.,${ie[1]}.);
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
 let p=(vec3f(${G.share})*lobe(vec3f(${G.ahead}),c)+vec3f(${G.rest})*lobe(vec3f(${G.around}),c))*S.glow.xyz*S.more.w/(4.*pi);
 var out=vec3f(0.);var through=1.;
 for(var i=0;i<${de};i++){
  let u=vec2f(f32(i),f32(i)+1.)/${de}.;let a=end*u.x*u.x;let b=end*u.y*u.y;let s=.5*(a+b);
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
 let shaded=S.tiny.z*(1.-smoothstep(${ie[1]}.,${ie[2]}.,t));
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
`;var Ce=4*(21*4+256*4);async function ct({device:e,format:a,base:r,load:o}){o||=async t=>{const n=await fetch(t);if(!n.ok)throw Error(t+": "+n.status);return new Uint8Array(await n.arrayBuffer())};const s=JSON.parse(new TextDecoder().decode(await o(r+"facts.json"))).filter(t=>t.what==="site"),h={},p=[];for(const t of s){const n=t.file.slice(5,-4),i=t.measured[0].replace(/^the (ground around|rim of) /,"").split(",")[0];h[n]={body:t.body,lat:t.lat,lon:t.lon,name:i[0].toUpperCase()+i.slice(1),low:t.low,high:t.high,metres:t.metresPerPixel};p.push({name:h[n].name,source:t.source,licence:t.licence,measured:t.measured,filled:[...t.filled,"craters and stones within 300 m are made up, as many of each size as "+(t.body==="moon"?"the Moon has":"the landers saw, roughly")+"; they fade out from 120 m on, and their light and shade up to 1400 m"]})}p.push({name:"Light on the ground of the Moon",source:"McEwen 1991, Icarus 92; Allen, Astrophysical Quantities; Krisciunas and Schaefer 1991, PASP 103",licence:"numbers from the literature",measured:["how the Moon as a whole dims from full to new, and its surge of a third near full Moon"],filled:["the same law for every kind of soil"]});p.push({name:"Dust in the air of Mars",source:"Chen-Chen et al. 2019, arXiv:1905.01074; Wolff et al. 2009; Lemmon et al. 2015, Icarus 251",licence:"numbers from the literature",measured:["how the dust scatters red light, from the sky over Curiosity","grains of 1 to 2 micrometres"],filled:["green and blue follow from the size of the grains and the colour of the dust","light that was scattered more than once is estimated for the whole sky"]});const f=e.createShaderModule({code:nt,label:"Lumen \xB7 cosmos ground"});const g=await e.createRenderPipelineAsync({label:"cosmos ground",layout:"auto",vertex:{module:f,entryPoint:"vertex"},fragment:{module:f,entryPoint:"fragment",targets:[{format:a,blend:{color:{srcFactor:"one",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]}});const l=e.createBuffer({size:Ce,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),y=e.createSampler({addressModeU:"repeat",addressModeV:"repeat",magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"});const c=new Float32Array(Ce/4),u=new Int32Array(c.buffer),m={},S={},k={};const w=(t,n,i,d,v)=>{const b=P,M=e.createTexture({label:t,size:[b,b],format:n,mipLevelCount:d.length,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});d.forEach((B,z)=>{const T=b>>z;e.queue.writeTexture({texture:M,mipLevel:z},v(B,z),{bytesPerRow:T*i},[T,T])});return M.createView()};const D=t=>S[t]||=Ze(t).then(n=>({z:n.z,high:n.high,view:w("fine ground \xB7 "+t,"rgba16float",8,n.levels,i=>{const d=new Uint16Array(i.length);for(let v=0;v<d.length;v++)d[v]=ot(i[v]);return d})}));const L=t=>m[t]||=(async()=>{const n=h[t];if(!n)throw Error("No such site: "+t);const[i,d]=await Promise.all([o(r+"site-"+t+".png").then(Ke),D(n.body)]);if(i.w!==P||i.h!==P)throw Error("A site must have 512 x 512 cells: "+t);const v=new Uint16Array(P*P);for(let z=0;z<v.length;z++)v[z]=i.rgb[3*z]<<8|i.rgb[3*z+1];const b=Xe(v,{low:n.low,high:n.high,cell:n.metres,R:qe[n.body]});const M=w("site \xB7 "+t,"rgba8unorm",4,b.tops,(z,T)=>{const I=new Uint8Array(4*z.length);for(let F=0;F<z.length;F++){const V=T?z[F]:v[F];I[4*F]=V>>8;I[4*F+1]=V&255;I[4*F+2]=z[F]>>8;I[4*F+3]=z[F]&255}return I});const B=e.createBindGroup({layout:g.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:l}},{binding:1,resource:M},{binding:2,resource:d.view},{binding:3,resource:y}]});return k[t]={...b,fine:d,group:B}})().catch(n=>{delete m[t];throw n});let x={};function H(t,n,i){const[d,v,b]=n.eye,M=t.R,B=n.body==="mars",z=c;z.fill(0);const T=me([0,1,2].map(q=>n.up[q]+(d*n.east[q]+v*n.north[q])/M)),I=q=>me(q.map((E,ee)=>E-le(q,T)*T[ee])),F=I(n.east),V=I(n.north);const j=q=>[le(q,F),le(q,V),le(q,T)],A=(q,E)=>z.set(E,4*q);const N=b-ke(t,d,v),J=R(0,U(1,(ie[1]-N)/(ie[1]-ie[0]))),pe=tt(t.fine,d,v)*J,Q=b+pe;const K=n.sunLux*(n.sunShare??1),ne=j(n.sun),$=n.albedo,ce=Ie(n.tint).map(q=>q*$),be=2*i.tan[1]/i.height;const X=B&&n.air?{depth:n.air.depth,scale:n.air.scale}:null;let Z=1,ae=[0,0,0],Ae=[1,1,1];if(X){const q=[ne[2].toFixed(3),C(Q/50),X.depth,X.scale]+"";if(x.key!==q)x={key:q,...je(ne,Q/1e3,X)};({direct:Z,sky:ae,more:Ae}=x)}A(0,j(i.right).map(q=>q*i.tan[0]));z[3]=i.width;A(1,j(i.up).map(q=>q*i.tan[1]));z[7]=i.height;A(2,j(i.forward));z[11]=i.exposure;A(3,ne);z[15]=R(n.sunWidth,1e-4);const ve=n.fillLux>0?n.fillLux:0;A(4,ve?j(n.fill):[0,0,1]);z[19]=n.fillWidth||.0165;A(5,[K*Z,K*Z,K*Z,B?1:0]);A(6,Ie(n.fillTint||[1,1,1]).map(q=>q*ve));z[27]=K;A(7,ce);z[31]=.8*R(ne[2],0)*K*Z;z[80]=Ge(ae)*K+.8*R(ve?le(n.fill,T):0,0)*ve;A(8,[d/t.cell+P/2-.5,P/2-.5-v/t.cell,t.cell,1/(2*M)]);A(9,[t.low-Q,t.span,t.fine.high*1.12+.6,be]);A(10,[...we(0,d,v),...we(1,d,v)]);A(11,[...we(2,d,v),n.fine??1,t.high-Q]);const ge=(q,E)=>{const ee=C(E/q);return[ee,E/q-ee]},[Re,Ue,De,Le]=[ge(4.8,d),ge(4.8,v),ge(1.2,d),ge(1.2,v)];A(12,[Re[1],Ue[1],...B?[.3,.5]:[.12,.55]]);A(13,[De[1],Le[1],...B?[.55,.15]:[.32,.13]]);u.set([Re[0],Ue[0],De[0],Le[0]],56);if(X){A(15,[X.depth,X.scale,M/1e3,Q/1e3]);A(16,[...Ae,1]);A(17,ae.map(q=>q*K))}const O=n.prints;if(O?.length){let q=0,E=[1e9,1e9,-1e9,-1e9];const ee=O.length>>1,Fe=(_,Y)=>Y<0||Y>=ee||se(O[2*Y]-O[2*_],O[2*Y+1]-O[2*_+1])>3?_:Y;for(let _=R(0,ee-256);_<ee;_++){const Y=O[2*_]-d,ye=O[2*_+1]-v;if(se(Y,ye,N)>40)continue;const Pe=Fe(_,_-1),Me=Fe(_,_+1),Te=O[2*Me]-O[2*Pe],He=O[2*Me+1]-O[2*Pe+1],xe=se(Te,He);A(21+q++,[Y,ye,xe?Te/xe:0,xe?He/xe:1]);E=[U(E[0],Y-.3),U(E[1],ye-.3),R(E[2],Y+.3),R(E[3],ye+.3)]}A(18,E);z[76]=q}e.queue.writeBuffer(l,0,z)}return{draw(t,n){const i=n.ground;if(!i)return false;const d=k[i.site];if(!d){L(i.site).catch(v=>console.error(v.message));return false}H(d,i,n);t.setPipeline(g);t.setBindGroup(0,d.group);t.draw(3);return true},facts:p,sites:h,height(t,n,i){const d=k[t];return d?ke(d,n,i):null},load:t=>L(t).then(()=>true),terrain:t=>k[t]||null}}export{je as daylight,We as dusk,tt as fineAt,ke as heightOf,st as lunar,ct as open,Oe as photometry,Ke as pixels,Ze as rough,nt as shader,Xe as terrain,ft as trace};
