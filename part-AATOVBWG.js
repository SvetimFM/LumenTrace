import"./part-WBL2GDER.js?v=187a02b88d94";var A=94607304725808e-1;var T=30856775814914;var ce=T*1e3;var q=T*1e6;var Ve=1495978707e-1;var ke=79822e-8;var Q=14100;var pe=8.2;var me=.02;var he=16e4;var ne=[6e4,18e4];var Ae=1.09;var ie=[3.4,5.35,6.6,9.96];var te=Math.tan(12*Math.PI/180);var D=27*Math.PI/180;var re=Math.fround;var O=2*Math.PI;var V=Math.PI/180;var U=(()=>{const e=192.85948*V,t=27.12825*V,a=(90+32.93192)*V;const r=[Math.cos(t)*Math.cos(e),Math.cos(t)*Math.sin(e),Math.sin(t)];const n=ge(K(K(r,[0,0,1]),r)),s=K(r,n);const l=[0,1,2].map(c=>Math.cos(a)*n[c]-Math.sin(a)*s[c]);return[l,K(r,l),r]})();function K(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function Z(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]}function ge(e){const t=Math.hypot(...e);return[e[0]/t,e[1]/t,e[2]/t]}var de=(e,t)=>[Math.cos(t*V)*Math.cos(e*V),Math.cos(t*V)*Math.sin(e*V),Math.sin(t*V)];function qe(e,t){const a=de(e,t);return[0,1,2].map(r=>U[0][r]*a[0]+U[1][r]*a[1]+U[2][r]*a[2])}function De(e){const t=U.map(r=>Z(r,e)),a=Math.hypot(...t);return[(Math.atan2(t[1],t[0])/V+360)%360,Math.asin(t[2]/a)/V]}var Ke=e=>[(Math.atan2(e[1],e[0])/V+360)%360,Math.asin(e[2]/Math.hypot(...e))/V];var se=e=>254e-8*Math.exp(-.9210340372*e);var xe=(e,t)=>e+5*Math.log10(Math.max(t,1e-12)/10);var ze=e=>se(e)*(10*T*1e3)**2;var Ce=e=>4600*(1/(.92*e+1.7)+1/(.92*e+.62));function Ge(e){const t=Math.min(25e3,Math.max(1667,Ce(e))),a=1e3/t;const r=t<4e3?-.2661239*a*a*a-.2343589*a*a+.8776956*a+.17991:-3.0258469*a*a*a+2.1070379*a*a+.2226347*a+.24039;const n=t<2222?-1.1063814*r*r*r-1.3481102*r*r+2.18555832*r-.20219683:t<4e3?-.9549476*r*r*r-1.37418593*r*r+2.09137015*r-.16748867:3.081758*r*r*r-5.8733867*r*r+3.75112997*r-.37001483;const s=r/n,l=(1-r-n)/n;const c=[3.2406*s-1.5372-.4986*l,-.9689*s+1.8758+.0415*l,.0557*s-.204+1.057*l].map(i=>Math.max(i,0));const h=.2126*c[0]+.7152*c[1]+.0722*c[2];return c.map(i=>i/h)}function L(e,t,a){const r=Math.min(1,Math.max(0,Math.log(Math.max(a,1e-30)/e)/Math.log(t/e)));return r*r*(3-2*r)}var Te=e=>L(.1,.3,e/A);function le(e){const t=Math.hypot(...e.eye)/A,a=e.range/A,r=L(300,3e3,t);return{stars:1-L(3e3,3e4,t),sun:Te(t*A),milkyway:1-r,model:r,group:r,web:L(3e5,3e6,a),fill:L(1e8,1e9,a),far:L(1e9,1e10,a),wall:L(1e9,1e10,a)}}var ee=[[3,-1.7],[5.5,-2.8],[7,-3.4],[8.5,-5.1],[9.5,-6.1],[10.7,-7.6]];function Oe(e){const t=Math.log10(Math.max(e.range/A,1));let a=0;while(a<ee.length-2&&t>ee[a+1][0])a++;const[r,n]=[ee[a],ee[a+1]],s=Math.min(1,Math.max(0,(t-r[0])/(n[0]-r[0])));return 10**-(r[1]+(n[1]-r[1])*s)}function oe(e,t){const a=new Float32Array(6);for(let r=0;r<3;r++){const n=e[r]/t;a[r]=n;a[3+r]=n-a[r]}return a}var _e=(e,t)=>[0,1,2].map(a=>re(re(re(e[a])-t[a])-t[3+a]));function ye(e,t){const a=Z(t,e.forward);if(a<=0)return null;return[(Z(t,e.right)/(a*e.tan[0])+1)*e.width/2,(1-Z(t,e.up)/(a*e.tan[1]))*e.height/2]}function He(e,t,a,r,n){const s=Math.hypot(...t),l=Z(t,e.forward),c=e.pixel*(l/s)**3;const h=a*e.exposure/(c*O*r*r),i=n?Math.min(6,Math.max(1,h**.2)):1;return{sigma:r*i,peak:h/(i*i),at:ye(e,t)}}function Be(e){const t=new DataView(e),a=t.getUint32(4,true),r=t.getUint32(8,true);if(t.getUint32(0,true)!==861099084)throw new Error("stars3d.bin: not a star file");const n=new Float32Array(3*a),s=new Float32Array(a),l=new Float32Array(a),c=new Uint8Array(a),h=new Map;for(let i=0,p=16;i<a;i++,p+=16){for(let u=0;u<3;u++)n[3*i+u]=t.getFloat32(p+4*u,true);s[i]=t.getInt16(p+12,true)/100;l[i]=t.getUint8(p+14)/100-.5;c[i]=t.getUint8(p+15)}for(const i of new TextDecoder().decode(new Uint8Array(e,16+16*a,r)).split("\n")){const[p,u]=i.split("	");if(u)h.set(+p,u)}return{count:a,place:n,magnitude:s,bv:l,flags:c,names:h,records:new Uint8Array(e,16,16*a)}}function Re(e){const t=new DataView(e),a=t.getUint32(4,true),r=t.getFloat32(8,true);if(t.getUint32(0,true)!==826758220)throw new Error("galaxies.bin: not a galaxy file");return{count:a,scale:r,hubble:t.getFloat32(12,true),records:new Uint8Array(e,16,8*a),place:n=>[0,1,2].map(s=>t.getInt16(16+8*n+2*s,true)*r),magnitude:n=>t.getUint8(22+8*n)/10-28,kind:n=>t.getUint8(23+8*n)}}var Ue=[["Sagittarius dSph",283.831,-30.545,26,-13.5,2.587,"dSph"],["Segue I",151.767,16.082,23,-1.5,.029,"dSph"],["Ursa Major II",132.875,63.13,32,-4.2,.149,"dSph"],["Bootes II",209.5,12.85,42,-2.7,.051,"dSph"],["Segue II",34.817,20.175,35,-2.5,.035,"dSph"],["Willman 1",162.338,51.05,38,-2.7,.025,"dSph"],["Coma Berenices dwarf",186.746,23.904,44,-4.1,.077,"dSph"],["Bootes III",209.3,26.8,47,-5.8,null,"dSph"],["Large Magellanic Cloud",80.894,-69.756,51,-18.1,null,"Irr"],["Small Magellanic Cloud",13.187,-72.829,64,-16.8,null,"dIrr"],["Bootes I",210.025,14.5,66,-6.3,.242,"dSph"],["Draco dwarf",260.052,57.915,76,-8.8,.221,"dSph"],["Ursa Minor dwarf",227.285,67.222,76,-8.8,.181,"dSph"],["Sculptor dwarf",15.039,-33.709,86,-11.1,.283,"dSph"],["Sextans dwarf",153.262,-1.615,86,-9.3,.695,"dSph"],["Ursa Major I",158.72,51.92,97,-5.5,.319,"dSph"],["Carina dwarf",100.403,-50.966,105,-9.1,.25,"dSph"],["Hercules dwarf",247.758,12.792,132,-6.6,.33,"dSph"],["Fornax dwarf",39.997,-34.449,147,-13.4,.71,"dSph"],["Leo IV",173.237,-.533,154,-5.8,.206,"dSph"],["Canes Venatici II",194.292,34.321,160,-4.9,.074,"dSph"],["Leo V",172.79,2.22,178,-5.3,.135,"dSph"],["Pisces II",344.629,5.953,182,-5,.058,"dSph"],["Canes Venatici I",202.015,33.556,218,-8.6,.564,"dSph"],["Leo II",168.37,22.152,233,-9.8,.176,"dSph"],["Andromeda Galaxy",10.685,41.269,783,null,null,"Sb"],["M32",10.674,40.865,805,-16.4,.11,"cE"],["Andromeda IX",13.221,43.196,766,-8.1,.557,"dSph"],["M110",10.092,41.685,824,-16.5,.59,"dE"],["Andromeda XVII",9.279,44.322,794,-8.7,.286,"dSph"],["Andromeda I",11.416,38.041,745,-11.7,.672,"dSph"],["Andromeda XXVII",9.363,45.387,828,-7.9,.434,"dSph"],["Andromeda III",8.891,36.498,748,-10,.479,"dSph"],["Andromeda XXV",7.537,46.852,813,-9.8,.709,"dSph"],["Andromeda XXVI",5.94,47.916,762,-7.1,.222,"dSph"],["Andromeda XI",11.583,33.801,759,-6.9,.157,"dSph"],["Andromeda V",17.571,47.628,773,-9.1,.315,"dSph"],["Andromeda X",16.64,44.804,701,-7.6,.265,"dSph"],["Andromeda XXIII",22.341,38.719,769,-10.2,1.029,"dSph"],["Andromeda XX",1.878,35.132,802,-6.3,.124,"dSph"],["NGC 147",8.3,48.509,676,-14.6,.623,"dE"],["Andromeda XXI",358.699,42.471,859,-9.9,.875,"dSph"],["Andromeda XV",18.578,38.117,631,-9.4,.222,"dSph"],["Andromeda XIII",12.963,33.004,912,-6.7,.207,"dSph"],["Andromeda II",19.124,33.419,652,-12.4,1.176,"dSph"],["NGC 185",9.742,48.338,617,-14.8,.458,"dE"],["Andromeda XXIX",359.732,30.756,731,-8.3,.361,"dSph"],["Andromeda XIX",4.884,35.044,933,-9.2,1.683,"dSph"],["Triangulum Galaxy",23.462,30.66,809,-18.8,null,"Sc"],["Andromeda XXIV",19.625,46.366,600,-7.6,.367,"dSph"],["Andromeda VII",351.632,50.676,762,-12.6,.776,"dSph"],["Andromeda XXII",21.917,28.09,794,-6.5,.217,"dSph"],["IC 10",5.072,59.304,794,-15,.612,"dIrr"],["LGS 3",15.979,21.885,769,-10.1,.47,"dIrr"],["Andromeda VI",357.943,24.582,783,-11.3,.524,"dSph"],["IC 1613",16.199,2.118,755,-15.2,1.496,"dIrr"],["Cetus dwarf",6.546,-11.044,755,-11.2,.703,"dSph"],["WLM",.492,-15.461,933,-14.2,2.111,"dIrr"],["Leo A",149.86,30.746,798,-12.1,.499,"dIrr"],["Andromeda XVIII",.56,45.089,1355,-9.7,.363,"dSph"],["Aquarius dwarf",311.716,-12.848,1072,-10.7,.458,"dIrr"],["Tucana dwarf",340.457,-64.419,887,-9.5,.284,"dSph"],["Sagittarius dIrr",292.496,-17.678,1067,-11.5,.282,"dIrr"],["UGC 4879",139.009,52.84,1361,-12.5,.162,"dIrr"],["NGC 3109",150.779,-26.16,1300,-14.9,1.626,"dIrr"],["Sextans B",150,5.332,1426,-14.5,.44,"dIrr"],["Antlia dwarf",151.017,-27.331,1349,-10.5,.471,"dIrr"],["Sextans A",152.753,-4.693,1432,-14.3,1.029,"dIrr"],["KKR 25",243.45,54.371,1905,-10.5,.222,"dIrr"],["ESO 410-G005",3.882,-32.18,1923,-11.5,.28,"dIrr"],["NGC 55",3.723,-39.197,1932,-18.5,2.9,"Irr"],["ESO 294-G010",6.639,-41.855,2032,-11.2,.248,"dIrr"],["NGC 300",13.723,-37.684,2080,-18.5,3.025,"Sc"],["IC 5152",330.673,-51.296,1950,-15.6,.55,"dIrr"],["KKH 98",356.392,38.718,2523,-11.8,.47,"dIrr"],["UKS 2323-326",351.615,-32.389,2208,-13.2,.578,"dIrr"],["KKR 3",211.794,35.06,2188,-9.5,.229,"dIrr"],["GR 8",194.668,14.217,2178,-12.2,.203,"dIrr"],["UGC 9128",213.985,23.055,2291,-12.4,.427,"dIrr"],["UGC 8508",202.685,54.91,2582,-13.4,.315,"dIrr"],["IC 3104",184.692,-79.726,2270,-14,1.327,"dIrr"],["DDO 125",186.92,43.496,2582,-14.4,.781,"dIrr"],["UGCA 86",59.951,67.139,2965,-13.2,.811,"dIrr"],["DDO 99",177.721,38.88,2594,-13.2,.679,"dIrr"],["IC 4662",266.787,-64.642,2443,-15.8,.341,"dIrr"],["DDO 190",216.181,44.526,2793,-14.4,.52,"dIrr"],["KKH 86",208.64,4.243,2582,-10,.21,"dIrr"],["NGC 4163",183.038,36.169,2858,-14.1,.374,"dIrr"],["DDO 113",183.741,36.219,2951,-10.9,.601,"dIrr"]];var $e={"Andromeda Galaxy":[-21.2,5.3,77,38],"Triangulum Galaxy":[-18.8,1.8,56,23],"Large Magellanic Cloud":[-18.1,1.5,35,122],"Small Magellanic Cloud":[-16.8,1.1,0,0],"NGC 55":[-18.5,1.7,80,108],"NGC 300":[-18.5,1.8,42,111]};var be=[["M81",148.888,69.065,3.63,-21.1,3,59,157,"Sab"],["M82",148.968,69.68,3.53,-19.6,1,80,65,"Irr"],["Centaurus A",201.365,-43.019,3.8,-21.3,3.5,0,0,"E"],["NGC 253",11.888,-25.288,3.5,-20.8,3,78,52,"Sc"],["M83",204.254,-29.866,4.9,-21,2.7,24,45,"Sc"],["M101",210.802,54.349,6.9,-21.4,4.6,18,39,"Scd"],["IC 342",56.702,68.096,3.3,-20.9,3.2,31,37,"Scd"],["Maffei 1",39.148,59.655,3.4,-20.6,1.8,0,0,"E"],["NGC 4945",196.364,-49.468,3.8,-20.4,2.8,78,43,"Scd"],["Circinus Galaxy",213.291,-65.339,4.2,-19.8,1.5,65,30,"Sb"],["M94",192.721,41.12,4.7,-20.4,1.3,35,115,"Sab"],["M64",194.182,21.683,5.3,-20.6,1.6,60,115,"Sab"],["NGC 2403",114.214,65.603,3.2,-19.4,2,60,127,"Scd"],["M51",202.47,47.195,8.6,-21.4,3.2,22,173,"Sbc"],["M106",184.74,47.304,7.6,-21.2,3.5,65,150,"Sbc"],["NGC 6946",308.718,60.154,7.7,-21,3,33,63,"Scd"],["Sombrero Galaxy",189.998,-11.623,9.6,-22,3,84,90,"Sa"]];var j=(()=>{const e=[];const t=(a,r,n,s,l,c,h,i,p)=>{const u=de(r,n),m=h>0;const y=ge(K([0,0,1],u)),M=K(u,y),d=i*V,w=h*V;const B=[0,1,2].map(S=>Math.cos(d)*M[S]+Math.sin(d)*y[S]),G=[0,1,2].map(S=>Math.cos(d)*y[S]-Math.sin(d)*M[S]);const k=[0,1,2].map(S=>Math.cos(w)*G[S]+Math.sin(w)*u[S]);const _=/^(dSph|dE|cE|E)/.test(p),$=/^S/.test(p);const X=(m?O:Math.PI)*(c*ce*1e3)**2;e.push({name:a,type:p,mpc:s,M:l,size:c,place:u.map(S=>S*s),a:B,b:k,kind:m?$?2:1:0,light:ze(l)/X,tint:Ge(_?.9:$?.62:.42)})};for(const[a,r,n,s,l,c,h]of Ue){const i=$e[a];if(i)t(a,r,n,s/1e3,i[0],i[1],i[2],i[3],h);else t(a,r,n,s/1e3,l,c||.3,0,0,h)}for(const[a,r,n,s,l,c,h,i,p]of be)t(a,r,n,s,l,c,h,i,p);return e})();var Ee=[["the Virgo cluster",187.706,12.391,16.5,2.2],["the Fornax cluster",54.62,-35.45,19,1],["the Local Void",279.5,18,23,18],["the Centaurus cluster",192.2,-41.31,44,2],["the Hydra cluster",159.17,-27.52,54,2],["the Norma cluster, where the Great Attractor pulls",243.59,-60.87,68,3],["the Perseus cluster",49.95,41.51,73,3],["the Coma cluster, in the Great Wall",194.95,27.98,99,3],["the Hercules cluster",241.3,17.75,150,4],["the Shapley concentration",202.5,-31,200,10]];var Le=e=>{const t=Math.imul(e,747796405)+2891336453>>>0,a=Math.imul((t>>>(t>>>28)+4^t)>>>0,277803737)>>>0;return(a>>>22^a)>>>0};var C=(e,t)=>((Le(Math.imul(e,16)+t>>>0)>>>8)+.5)/16777216;var W=(e,t)=>Math.sqrt(-2*Math.log(C(e,t)))*Math.cos(O*C(e,t+1));function je(e){const t=(e+.5)/he,a=C(e,0),r=W(e,2),n=W(e,4),s=W(e,6),l=O*C(e,8),c=C(e,9)*C(e,10);let h,i,p,u;if(t<.3){const d=Math.min(-2.6*Math.log(c),22);h=[d*Math.cos(l),d*Math.sin(l),.3*Math.log(C(e,11))*Math.sign(a-.5)];i=1;p=.85;u=.05*Math.max(1,d/6)}else if(t<.58){const d=t>.567,w=d||C(e,12)<.6,B=w&&C(e,13)<.7,G=B?Math.floor(e/(d?8:20))+6e6:e;let k=-2.9*Math.log(C(G,9)*C(G,10));k=Math.min(Math.max(k,6.4-k),17);const _=Math.min(3,Math.floor(C(G,0)*4)),$=B?.1:0;const X=-Math.log(k/ie[_])/te+W(G,4)*.03;k+=W(G,2)*(d?.3:w?.45:.7)*Math.sqrt(k/8);h=[-k*Math.cos(X)+r*$,k*Math.sin(X)+n*$,s*(w?.07:.2)];i=d?2:w?1.5:.8;p=d?-1:w?.05:.7;u=d?.03:w?.04:.05}else if(t<.72){const d=Math.min(4.5,Math.max(-4.5,r*2.1)),w=n*.6;h=[-Math.cos(D)*d-Math.sin(D)*w,Math.sin(D)*d-Math.cos(D)*w,s*.4];i=1.3;p=1;u=.055}else if(t<.84){h=[r*.8,n*.8,s*.55];i=1.6;p=1.05;u=.055}else{const d=Math.min(-3.2*Math.log(c),25);h=[d*Math.cos(l),d*Math.sin(l),s*.7];i=.4;p=.9;u=.09*Math.max(1,d/8)}const m=Math.hypot(h[0],h[1]),y=Math.atan2(h[1],-h[0]);let M=0;for(const d of ie){const w=(Math.log(Math.max(m,.01)/d)/te+y)/O,B=m*(w-Math.round(w))*O*te;M+=1.8*Math.exp(-(((B+.35)/.2)**2))}if(m>3)i*=Math.exp(-M*Math.exp(-Math.abs(h[2])/.12));return{place:h,light:i,bv:p,size:u}}function fe(e){const t=[e[0]+pe,e[1],e[2]-me];return[0,1,2].map(a=>U[0][a]*t[0]+U[1][a]*t[1]+U[2][a]*t[2])}function Fe(e=.0125){return`
struct View {right: vec4f, up: vec4f, forward: vec4f, size: vec4f, pcA: vec4f, pcB: vec4f, kpcA: vec4f, kpcB: vec4f, mpcA: vec4f, mpcB: vec4f, fade: vec4f, more: vec4f, g0: vec4f, g1: vec4f, g2: vec4f}
@group(0) @binding(0) var<uniform> V: View;
const MODEL = ${he}.;
const NEAR = ${ne[0]}u;
fn lux(m: f32) -> f32 { return 2.54e-6 * exp(-.9210340372 * m); }
fn colour(bv: f32) -> vec3f {
 if (bv < -.9) { return vec3f(2.2, .62, 1.2); }   // hydrogen glowing, not a black body
 let T = clamp(4600. * (1. / (.92 * bv + 1.7) + 1. / (.92 * bv + .62)), 1667., 25000.);
 let u = 1e3 / T;
 var x = -3.0258469 * u * u * u + 2.1070379 * u * u + .2226347 * u + .24039;
 if (T < 4000.) { x = -.2661239 * u * u * u - .2343589 * u * u + .8776956 * u + .17991; }
 var y = 3.081758 * x * x * x - 5.8733867 * x * x + 3.75112997 * x - .37001483;
 if (T < 2222.) { y = -1.1063814 * x * x * x - 1.3481102 * x * x + 2.18555832 * x - .20219683; }
 else if (T < 4000.) { y = -.9549476 * x * x * x - 1.37418593 * x * x + 2.09137015 * x - .16748867; }
 let X = x / y;
 let Z = (1. - x - y) / y;
 let c = max(vec3f(3.2406 * X - 1.5372 - .4986 * Z, -.9689 * X + 1.8758 + .0415 * Z, .0557 * X - .204 + 1.057 * Z), vec3f(0.));
 return c / dot(c, vec3f(.2126, .7152, .0722));
}
struct Spot {@builtin(position) p: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) c: vec3f, @location(2) @interpolate(flat) k: vec4f}
// A point of light of e lux, d away, as a small Gaussian whose sum over the pixels is its light.
// With glare a bright one grows wider, and keeps a faint halo, as in a lens.
fn spot(d: vec3f, e: f32, sigma: f32, glare: f32, tint: vec3f, vi: u32, reach: f32) -> Spot {
 var o: Spot;
 let cam = vec3f(dot(d, V.right.xyz), dot(d, V.up.xyz), dot(d, V.forward.xyz));
 let far = max(length(d), 1e-20);
 let omega = V.size.z * pow(max(cam.z, 0.) / far, 3.);
 let first = e * V.forward.w / (max(omega, 1e-30) * 6.2831853 * sigma * sigma);
 let grow = mix(1., clamp(pow(first, .2), 1., 6.), glare);
 let s = sigma * grow;
 let peak = first / (grow * grow);
 let halo = .06 * glare;
 var half = reach * s;
 if (halo * peak > .06) { half = min(12. * s, 96.); }
 let corner = vec2f(f32(vi & 1u), f32(vi >> 1u)) * 2. - 1.;
 o.q = corner * half;
 o.c = tint * peak;
 o.k = vec4f(.5 / (s * s), .03125 / (s * s), halo / 16., 1. - halo);
 o.p = vec4f(cam.xy / (max(cam.z, 1e-20) * vec2f(V.right.w, V.up.w)) + o.q * 2. / V.size.xy, .5, 1.);
 // Behind the eye, or too faint to leave a trace.
 if (cam.z <= 1e-6 * far || !(peak > 3e-5)) { o.p = vec4f(0., 0., 2., 1.); }
 return o;
}
@fragment fn spotF(i: Spot) -> @location(0) vec4f {
 let r = dot(i.q, i.q);
 return vec4f(i.c * (i.k.w * exp(-r * i.k.x) + i.k.z * exp(-r * i.k.y)), 0.);
}
@vertex fn starV(@builtin(vertex_index) vi: u32, @location(0) place: vec3f, @location(1) pack: u32) -> Spot {
 let d = (place - V.pcA.xyz) - V.pcB.xyz;
 let M = f32(i32(pack << 16u) >> 16u) * .01;
 let bv = f32((pack >> 16u) & 255u) * .01 - .5;
 let m = M + 2.1714724 * log(max(length(d), 1e-12) * .1);
 let sun = ((pack >> 24u) & 32u) != 0u;
 return spot(d, lux(m) * V.fade.x * select(1., V.fade.y, sun), .6, 1., colour(bv), vi, 3.);
}
fn pcg(v: u32) -> u32 { let s = v * 747796405u + 2891336453u; let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
fn rnd(i: u32, k: u32) -> f32 { return (f32(pcg(i * 16u + k) >> 8u) + .5) / 16777216.; }
fn bell(i: u32, k: u32) -> f32 { return sqrt(-2. * log(rnd(i, k))) * cos(6.2831853 * rnd(i, k + 1u)); }
struct Cloud {p: vec3f, light: f32, bv: f32, size: f32}
// The Galaxy as nobody has seen it: disc, four arms, bar, bulge, dust. cloud() in the module is its twin.
fn cloud(i: u32) -> Cloud {
 var c: Cloud;
 var arms = array<f32, 4>(${ie.join(", ")});
 let pitch = ${te};
 let part = (f32(i) + .5) / MODEL;
 let u = rnd(i, 0u);
 let g1 = bell(i, 2u);
 let g2 = bell(i, 4u);
 let g3 = bell(i, 6u);
 let turn = 6.2831853 * rnd(i, 8u);
 let two = rnd(i, 9u) * rnd(i, 10u);
 if (part < .3) {
  let R = min(-2.6 * log(two), 22.);
  c.p = vec3f(R * cos(turn), R * sin(turn), .3 * log(rnd(i, 11u)) * sign(u - .5));
  c.light = 1.; c.bv = .85; c.size = .05 * max(1., R / 6.);
 } else if (part < .58) {
  let glow = part > .567;
  let young = glow || rnd(i, 12u) < .6;
  let nest = young && rnd(i, 13u) < .7;
  let j = select(i, i / select(20u, 8u, glow) + 6000000u, nest);
  var R = -2.9 * log(rnd(j, 9u) * rnd(j, 10u));
  R = min(max(R, 6.4 - R), 17.);
  let k = min(3u, u32(rnd(j, 0u) * 4.));
  let loose = select(0., .1, nest);
  let beta = -log(R / arms[k]) / pitch + bell(j, 4u) * .03;
  R += bell(j, 2u) * select(select(.7, .45, young), .3, glow) * sqrt(R / 8.);
  c.p = vec3f(-R * cos(beta) + g1 * loose, R * sin(beta) + g2 * loose, g3 * select(.2, .07, young));
  c.light = select(select(.8, 1.5, young), 2., glow);
  c.bv = select(select(.7, .05, young), -1., glow);
  c.size = select(select(.05, .04, young), .03, glow);
 } else if (part < .72) {
  let a = clamp(g1 * 2.1, -4.5, 4.5);
  let b = g2 * .6;
  let bar = vec2f(${Math.cos(D)}, ${Math.sin(D)});
  c.p = vec3f(-bar.x * a - bar.y * b, bar.y * a - bar.x * b, g3 * .4);
  c.light = 1.3; c.bv = 1.; c.size = .055;
 } else if (part < .84) {
  c.p = vec3f(g1 * .8, g2 * .8, g3 * .55);
  c.light = 1.6; c.bv = 1.05; c.size = .055;
 } else {
  let R = min(-3.2 * log(two), 25.);
  c.p = vec3f(R * cos(turn), R * sin(turn), g3 * .7);
  c.light = .4; c.bv = .9; c.size = .09 * max(1., R / 8.);
 }
 let R = length(c.p.xy);
 let beta = atan2(c.p.y, -c.p.x);
 var dust = 0.;
 for (var k = 0; k < 4; k++) {
  let x = (log(max(R, .01) / arms[k]) / pitch + beta) / 6.2831853;
  let off = R * (x - round(x)) * 6.2831853 * pitch;
  let t = (off + .35) / .2;
  dust += 1.8 * exp(-t * t);
 }
 if (R > 3.) { c.light *= exp(-dust * exp(-abs(c.p.z) / .12)); }
 return c;
}
@vertex fn modelV(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> Spot {
 let c = cloud(i);
 let g = vec3f(c.p.x + ${pe}, c.p.y, c.p.z - ${me});
 let d = ((V.g0.xyz * g.x + V.g1.xyz * g.y + V.g2.xyz * g.z) - V.kpcA.xyz) - V.kpcB.xyz;
 let r2 = dot(d, d) + .01;
 // All of it has absolute magnitude -20.6: ${se(-10.6)} lux from one kiloparsec.
 let e = ${se(-10.6)} * c.light / (${Ae} * MODEL) / r2 * V.fade.w;
 // A cloud has its true width, up to 24 pixels. A nearer one keeps its surface brightness instead of its
 // light, or the clouds around the eye would shine like lamps.
 let wide = c.size / sqrt(r2) / V.size.w;
 let keep = min(1., 24. / wide);
 return spot(d, e * keep * keep, clamp(wide, .8, 24.), 0., colour(c.bv), vi, 2.5);
}
struct Disc {@builtin(position) p: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) c: vec3f, @location(2) @interpolate(flat) kind: f32}
// A galaxy of the table: a sheet of light of its true size, tilted as it is, or a round cloud.
@vertex fn groupV(@builtin(vertex_index) vi: u32, @location(0) at: vec4f, @location(1) a: vec4f, @location(2) b: vec4f, @location(3) tint: vec4f) -> Disc {
 var o: Disc;
 let centre = (at.xyz - V.mpcA.xyz) - V.mpcB.xyz;
 let far = max(length(centre), 1e-12);
 let h = at.w * .001;
 // Smaller than the picture can show: keep its light in a dot.
 let grow = max(1., .7 * V.size.w * far / h);
 var ax = V.right.xyz;
 var bx = V.up.xyz;
 var tilt = 1.;
 if (a.w > .5 && grow <= 1.) {
  ax = a.xyz; bx = b.xyz;
  tilt = 1. / max(abs(dot(normalize(cross(ax, bx)), centre / far)), .2);
 }
 o.q = (vec2f(f32(vi & 1u), f32(vi >> 1u)) * 2. - 1.) * 4.;
 let d = centre + (ax * o.q.x + bx * o.q.y) * (h * grow);
 let cam = vec3f(dot(d, V.right.xyz), dot(d, V.up.xyz), dot(d, V.forward.xyz));
 o.p = vec4f(cam.x / V.right.w, cam.y / V.up.w, .5 * cam.z, cam.z);
 o.c = tint.rgb * (b.w * tilt / (grow * grow) * V.forward.w * V.fade.w);
 o.kind = a.w;
 return o;
}
@fragment fn groupF(i: Disc) -> @location(0) vec4f {
 let r = length(i.q);
 var v = 1. / pow(1. + r * r, 2.);
 if (i.kind > 1.5) {
  let arm = cos(2. * (atan2(i.q.y, i.q.x) - log(max(r, .05)) / .35));
  v = exp(-r) * (1. + .55 * arm * smoothstep(.4, 1.2, r)) + 2.5 * exp(-r * r * 9.);
 } else if (i.kind > .5) { v = exp(-r); }
 return vec4f(i.c * v * (1. - smoothstep(3.2, 4., r)), 0.);
}
// A galaxy of the redshift survey: megaparsec in steps of ${e}, K magnitude and kind in the fourth number.
@vertex fn webV(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32, @location(0) g: vec4i) -> Spot {
 let d = (vec3f(g.xyz) * ${e} - V.mpcA.xyz) - V.mpcB.xyz;
 let far = max(length(d), 1e-6);
 let K = f32(g.w & 255) * .1 - 28.;
 let kind = (g.w >> 8u) & 255;
 // V - K of a galaxy is about 3.2. A bright one is some 6 kpc in scale.
 let m = K + 3.2 + 2.1714724 * log(far * 1e5);
 let size = 6e-3 * exp(-.4605 * (K + 24.));
 let bv = select(select(select(.75, .4, kind == 2), .65, kind == 1), .95, kind == 0);
 return spot(d, lux(m) * V.more.x * thin(i, .008), clamp(size / far / V.size.w, .7, 6.), 0., colour(bv), vi, 3.);
}
// Seen from billions of light years the near galaxies are drawn as sparsely as the far ones: all but one in
// \`rest\` go, each in its own moment.
fn thin(i: u32, rest: f32) -> f32 {
 let th = mix(1., rest - .01, clamp((V.more.z - .4) / .6, 0., 1.));
 return 1. - smoothstep(th, th + .02, rnd(i, 14u));
}
fn ball(i: u32) -> vec3f {
 let z = 2. * rnd(i, 0u) - 1.;
 let t = 6.2831853 * rnd(i, 1u);
 return vec3f(sqrt(1. - z * z) * vec2f(cos(t), sin(t)), z) * pow(rnd(i, 2u), 1. / 3.);
}
// Beyond the survey: FILLED IN. Bright galaxies strewn evenly through space, softly in families and clans.
@vertex fn fillV(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> Spot {
 let wide = i >= NEAR;
 let R = select(2000., ${Q}., wide);
 let loose = select(1., 6., wide);
 let clan = i / 48u + 7000000u;
 let family = i / 6u + 9000000u;
 let place = ball(clan) * R + vec3f(bell(family, 3u), bell(family, 5u), bell(family, 7u)) * (30. * loose) + vec3f(bell(i, 3u), bell(i, 5u), bell(i, 7u)) * (4. * loose);
 let away = length(place);
 let d = (place - V.mpcA.xyz) - V.mpcB.xyz;
 let m = -21.5 + 1.5 * rnd(i, 12u) + 2.1714724 * log(max(length(d), 1e-6) * 1e5);
 let show = select(V.more.y * smoothstep(150., 350., away) * thin(i, .004), V.more.z, wide) * (1. - smoothstep(${Q-900}., ${Q}., away));
 return spot(d, lux(m) * show, .7, 0., colour(.6 + .4 * rnd(i, 13u)), vi, 3.);
}
struct Back {@builtin(position) p: vec4f, @location(0) uv: vec2f}
@vertex fn backV(@builtin(vertex_index) vi: u32) -> Back {
 let q = vec2f(f32((vi << 1u) & 2u), f32(vi & 2u)) * 2. - 1.;
 return Back(vec4f(q, .5, 1.), q);
}
@group(1) @binding(0) var sky: texture_2d<f32>;
@group(1) @binding(1) var wall: texture_2d<f32>;
@group(1) @binding(2) var soft: sampler;
// Both pictures are galactic: the centre of the Galaxy in the middle, longitude growing to the left.
fn chart(g: vec3f) -> vec2f { return vec2f(.5 - atan2(g.y, g.x) / 6.2831853, .5 - asin(clamp(g.z, -1., 1.)) / 3.14159265); }
fn galactic(v: vec3f) -> vec3f { return vec3f(dot(V.g0.xyz, v), dot(V.g1.xyz, v), dot(V.g2.xyz, v)); }
@fragment fn backF(i: Back) -> @location(0) vec4f {
 let dir = normalize(V.forward.xyz + i.uv.x * V.right.w * V.right.xyz + i.uv.y * V.up.w * V.up.xyz);
 var out = pow(textureSampleLevel(sky, soft, chart(galactic(dir)), 0.).rgb, vec3f(2.2)) * (${ke} * V.fade.z * V.forward.w);
 // The first light comes from a sphere around us. Its brightness is a drawing, not a luminance.
 let e = (V.mpcA.xyz + V.mpcB.xyz) * .001;
 let b = dot(e, dir);
 let h = b * b - dot(e, e) + ${(Q/1e3)**2};
 if (h > 0. && V.more.w > 0.) {
  let p = normalize(e + (sqrt(h) - b) * dir);
  out += pow(textureSampleLevel(wall, soft, chart(galactic(p)), 0.).rgb, vec3f(2.2)) * (.16 * V.more.w);
 }
 return vec4f(out, 0.);
}`}function Xe(e,t,a,{depth:r,samples:n=1}={}){const s=e.createShaderModule({code:a,label:"cosmos deep"});const l={color:{srcFactor:"one",dstFactor:"one"},alpha:{srcFactor:"one",dstFactor:"one"}};const c=e.createBindGroupLayout({entries:[{binding:0,visibility:3,buffer:{}}]});const h=e.createBindGroupLayout({entries:[{binding:0,visibility:2,texture:{}},{binding:1,visibility:2,texture:{}},{binding:2,visibility:2,sampler:{}}]});const i=(u,m,y,M,d)=>e.createRenderPipeline({label:"cosmos deep \xB7 "+u,layout:e.createPipelineLayout({bindGroupLayouts:d}),vertex:{module:s,entryPoint:u,buffers:y},fragment:{module:s,entryPoint:m,targets:[{format:t,blend:l}]},primitive:{topology:M},multisample:{count:n},...r&&{depthStencil:{format:r,depthWriteEnabled:false,depthCompare:"always"}}});const p=(u,m)=>[{arrayStride:u,stepMode:"instance",attributes:m}];return{shared:c,pictures:h,back:i("backV","backF",[],"triangle-list",[c,h]),star:i("starV","spotF",p(16,[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"uint32"}]),"triangle-strip",[c]),model:i("modelV","spotF",[],"triangle-strip",[c]),group:i("groupV","groupF",p(64,[0,1,2,3].map(u=>({shaderLocation:u,offset:16*u,format:"float32x4"}))),"triangle-strip",[c]),web:i("webV","spotF",p(8,[{shaderLocation:0,offset:0,format:"sint16x4"}]),"triangle-strip",[c]),fill:i("fillV","spotF",[],"triangle-strip",[c])}}function Ne(e,t=new Float32Array(60)){const a=le(e);t.set(e.right,0);t[3]=e.tan[0];t.set(e.up,4);t[7]=e.tan[1];t.set(e.forward,8);t[11]=e.exposure;t[12]=e.width;t[13]=e.height;t[14]=e.pixel;t[15]=Math.sqrt(e.pixel);const r=oe(e.eye,T),n=oe(e.eye,ce),s=oe(e.eye,q);t.set(r.subarray(0,3),16);t.set(r.subarray(3),20);t.set(n.subarray(0,3),24);t.set(n.subarray(3),28);t.set(s.subarray(0,3),32);t.set(s.subarray(3),36);t[40]=a.stars;t[41]=a.sun;t[42]=a.milkyway;t[43]=a.model;t[44]=a.web;t[45]=a.fill;t[46]=a.far;t[47]=a.wall;for(let l=0;l<3;l++)t.set(U[l],48+4*l);return t}var F=e=>e<1e3?`${e<10?e.toFixed(1):Math.round(e)}`:e<1e6?`${Math.round(e/100)/10} thousand`.replace(".0 "," "):e<1e9?`${e<1e7?(e/1e6).toFixed(1):Math.round(e/1e6)} million`:`${(e/1e9).toFixed(1)} billion`;var Y=e=>e<.02*A?`${Math.round(e/Ve).toLocaleString("en")} times the Earth's distance from the Sun`:`${F(e/A)} light years`;function Pe(e){const t=Math.hypot(...e.eye),a=t/A,r=e.range/A,n=Math.max(a,r);if(n<.02)return`Sunlight needs ${t/299792.458<5400?Math.round(t/299792.458/60)+" minutes":(t/299792.458/3600).toFixed(1)+" hours"} to reach this place.`;if(n<1)return`${Y(t)} from home. Out here the Sun is the brightest star, and no more than a star.`;const s=xe(4.83,t/T);if(n<3e3)return`${F(a)} light years from home. ${s<6.5?"The Sun is one star among these.":"The Sun is too faint to find now, and the constellations have come apart."}`;if(n<4e4)return`${F(a)} light years from home, above the disc of the Milky Way. Light from here reached us when ${a<12e3?"the last ice age ended":"people painted in caves"}.`;if(n<6e5)return`The Milky Way, some two hundred billion suns. Nobody has seen it from here: this is a model of what was measured from inside.`;if(n<2e7)return`The Local Group. You see the Andromeda Galaxy as it was 2.5 million years ago.`;if(n<1e9)return`Every point is a galaxy, placed by how fast it recedes. Light from the Virgo cluster is 54 million years old, from the Great Wall 300 million.`;if(n<5e9)return`Beyond the galaxies that were mapped, the field is filled in, not measured. The glow behind them all is the oldest light there is.`;return`The oldest light there is: the glow of the young universe, on its way for 13.8 billion years. Nothing can be seen behind it.`}async function We({device:e,format:t,base:a,depth:r,samples:n,web:s=false}){const l=o=>fetch(new URL(o,a)).then(x=>x.ok?x:Promise.reject(new Error(o+" "+x.status)));const c=o=>l(o).then(x=>x.blob()).then(x=>createImageBitmap(x,{colorSpaceConversion:"none"})).catch(()=>null);const[h,i,p,u]=await Promise.all([l("stars3d.bin").then(o=>o.arrayBuffer()),s?l("galaxies.bin").then(o=>o.arrayBuffer()).catch(()=>null):null,c("milkyway.jpg"),c("firstlight.jpg")]);const m=Be(h),y=i&&Re(i);const M=Xe(e,t,Fe(y?.scale),{depth:r,samples:n});const d=(o,x=GPUBufferUsage.VERTEX)=>{const v=e.createBuffer({size:Math.ceil(o.byteLength/4)*4,usage:x|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(v,0,o);return v};const w=o=>{if(!o)return e.createTexture({size:[1,1],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING}).createView();const x=e.createTexture({size:[o.width,o.height],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});e.queue.copyExternalImageToTexture({source:o},{texture:x},[o.width,o.height]);return x.createView()};const B=new Float32Array(16*j.length);j.forEach((o,x)=>B.set([...o.place,o.size,...o.a,o.kind,...o.b,o.light,...o.tint,0],16*x));const G=new Float32Array(60),k=d(G,GPUBufferUsage.UNIFORM);const _=d(m.records),$=d(B),X=y&&d(y.records);const S=o=>m.flags.reduce((x,v)=>x+((v&o)!==0),0);const we=e.createBindGroup({layout:M.shared,entries:[{binding:0,resource:{buffer:k}}]});const Me=e.createBindGroup({layout:M.pictures,entries:[{binding:0,resource:w(p)},{binding:1,resource:w(u)},{binding:2,resource:e.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"repeat",addressModeV:"clamp-to-edge"})}]});function Se(o,x,v){const N=le(o),ue=o.eye;let z=null,P=14;const H=(f,g=0)=>{const b=ye(o,f);return b?Math.max(0,Math.hypot(b[0]-x,b[1]-v)-g):1e9};if(N.stars>.2){const f=ue.map(g=>g/T);for(let g=0;g<m.count;g++){const b=[m.place[3*g]-f[0],m.place[3*g+1]-f[1],m.place[3*g+2]-f[2]],I=Math.hypot(...b);if(I<1e-7)continue;const R=xe(m.magnitude[g],I),E=H(b)+Math.max(0,R)*1.2;if(E<P){P=E;z={star:g,m:R,l:I}}}}if(z){const f=z.star,g=Math.hypot(m.place[3*f],m.place[3*f+1],m.place[3*f+2])*T,b=m.flags[f];const I=m.names.get(f)||"A star without a name";if(b&32)return{name:"The Sun",text:`Home, ${Y(z.l*T)} away. Its light left ${F(z.l*T/A)} years ago.`};return{name:I,text:`${Y(g)} from the Sun, ${Y(z.l*T)} from here.${b&12?" Its distance is judged from the kind of star it is, not measured.":""}`}}const J=ue.map(f=>f/q);if(N.group>.2)for(const f of j){const g=f.place.map((E,ae)=>E-J[ae]),b=Math.hypot(...g),I=2*f.size*.001/b/Math.sqrt(o.pixel),R=N.web>.2&&I<.5?1e9:H(g,I);if(R<P){P=R;z={name:f.name,text:`A galaxy ${Y(f.mpc*q)} from home. You see it as it was ${F(b*q/A)} years ago.`}}}if(z)return z;if(N.model>.2){const f=fe([0,0,0]).map((b,I)=>b*.001-J[I]),g=Math.hypot(...f);if(H(f,.015/g/Math.sqrt(o.pixel))<14)return{name:"The Milky Way",text:"Our own galaxy, as a model: a bar, four arms and dust, drawn from what was measured from inside. The Sun is 26,700 light years from its centre."}}if(N.web>.2){for(const[f,g,b,I,R]of Ee){const E=de(g,b).map((ve,Ie)=>ve*I-J[Ie]),ae=Math.hypot(...E);if(H(E,R/ae/Math.sqrt(o.pixel))<8)return{name:f[4].toUpperCase()+f.slice(5),text:`${F(I*q/A)} light years from home, placed by its redshift.`}}if(y)for(let f=0;f<y.count;f++){const g=y.place(f).map((I,R)=>I-J[R]),b=H(g);if(b<P){P=b;z={name:"A galaxy",text:`${F(Math.hypot(...y.place(f))*q/A)} light years from home, by its redshift. Its light is that old.`}}}if(z)return z}if(N.wall>.5)return{name:"The first light",text:"The glow of the universe when it was 380,000 years old. Blue is a little colder, red a little warmer: 200 millionths of a degree."};return null}return{draw(o,x){const v=le(x);e.queue.writeBuffer(k,0,Ne(x,G));o.setBindGroup(0,we);if(v.milkyway>0||v.wall>0){o.setPipeline(M.back);o.setBindGroup(1,Me);o.draw(3)}if(v.far>0||v.fill>0){o.setPipeline(M.fill);o.draw(4,v.far>0?ne[1]:ne[0])}if(y&&v.web>0){o.setPipeline(M.web);o.setVertexBuffer(0,X);o.draw(4,y.count)}if(v.model>0){o.setPipeline(M.model);o.draw(4,he);o.setPipeline(M.group);o.setVertexBuffer(0,$);o.draw(4,j.length)}if(v.stars>0){o.setPipeline(M.star);o.setVertexBuffer(0,_);o.draw(4,m.count)}},pick:Se,words:Pe,stars:m,web:y,centre:fe([0,0,0]).map(o=>o*ce),facts:[{name:"Stars",source:"Yale Bright Star Catalogue, 5th revised edition (Hoffleit & Warren 1991); names: IAU Catalog of Star Names; the nearest faint stars: RECONS (Henry et al. 2006, 2018)",licence:"public domain; names CC BY 4.0 (IAU)",measured:[`direction, brightness and colour of ${S(~48).toLocaleString("en")} stars to magnitude 6.5`,`distance of ${S(3).toLocaleString("en")} stars from their parallax (0.025 arc seconds or more, measured from the ground: good to a few percent only for the nearest)`,`${S(16)} near stars too faint for the catalogue, typed from the literature`],filled:[`distance of ${S(4).toLocaleString("en")} stars from their spectral type (Schmidt-Kaler 1982): right within a factor of 1.5, no dimming by dust`,`${S(8)} at 150 parsec for want of anything`,"stars fainter than 6.5 are missing, so the near sky thins out too soon","no proper motion: the sky of the year 2000"]},{name:"The Milky Way from inside",source:"NASA/Goddard Space Flight Center Scientific Visualization Studio, Deep Star Maps 2020 (Gaia DR2, Hipparcos-2, Tycho-2)",licence:"public domain",measured:["the light of 1.7 billion stars, without the bright ones that are drawn singly"],filled:["its scale: the brightest degree is set to 21.0 magnitudes per square arc second","seen from the Sun only: it fades when the eye leaves"]},{name:"The Galaxy from outside",source:"a model made here. Arms after Reid et al. 2019 (ApJ 885, 131), disc 2.6 kpc and 0.3 kpc, bar 4.5 kpc at 27\xB0, Sun 8.2 kpc from the centre and 20 pc above the plane",licence:"made here",measured:["where the arms cross the line to the centre, their pitch near 12\xB0, the bar, the place of the Sun"],filled:["every single cloud of the 160,000","the far side, which dust hides from us","colours, dust lanes and the share of each part"]},{name:"The Local Group and its neighbours",source:"McConnachie 2012 (AJ 144, 4); Karachentsev, Makarov & Kaisina 2013 (AJ 145, 101); RC3",licence:"facts from the literature, typed here",measured:[`place, distance, brightness and size of ${j.length} galaxies`,"tilt and position angle of the large discs"],filled:["which side of a disc is the near one","spiral arms and the smooth shape of each",`the ${be.length} neighbours beyond 3 Mpc are rounded and not checked row by row`]},...y?[{name:"The web of galaxies",source:"2MASS Redshift Survey (Huchra et al. 2012, ApJS 199, 26)",licence:"to be cited; its authors ask that the files are not passed on (see the report)",measured:[`direction, redshift and infrared brightness of ${y.count.toLocaleString("en")} galaxies`],filled:["distance = speed / 70 km/s per Mpc, in the frame of the Local Group: clusters are drawn out into fingers that point at us","nearer than 10 Mpc the law fails, those are left out","it holds only galaxies brighter than K 11.75: far ones are missing, not absent","beyond it a statistical field of bright galaxies, about one in a thousand, evenly strewn"]}]:[],{name:"The first light",source:"NASA / WMAP Science Team, nine year ILC map (Bennett et al. 2013)",licence:"public domain",measured:["temperature of the microwave sky, differences of \xB1200 millionths of a kelvin, at one degree"],filled:["colour and brightness: it is not light the eye could see","the plane of the Milky Way, which the map makers cleaned away"]}]}}export{me as ABOVE,Ve as AU,Q as EDGE,U as GALACTIC,j as GROUP,ce as KPC,A as LY,ke as MILKY_WHITE,q as MPC,T as PC,Ee as STRUCTURES,pe as SUN,Ke as angles,xe as apparent,je as cloud,Ge as colour,K as cross,Re as decodeGalaxies,Be as decodeStars,de as direction,Z as dot,L as ease,Oe as exposureFor,le as fades,Y as far,fe as fromCentre,qe as fromGalactic,ze as intensity,se as lux,We as open,Xe as pipelines,ye as project,C as random,_e as relative,Fe as shaders,oe as split,He as spot,Te as sunAsStar,Ce as temperature,De as toGalactic,Ne as uniforms,ge as unit,Pe as words};
