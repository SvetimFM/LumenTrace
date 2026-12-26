import {airOf,dustAt} from './air.js?v=1f299a82ae99'
// The light of a clear sky, worked out once whenever the sun has moved. The
// kernels only look it up.
//
// What is in it: the density of the air of the US Standard Atmosphere 1976 on
// a round Earth, Rayleigh scattering (Hansen and Travis 1974), 300 Dobson units
// of ozone between 10 and 40 km (it makes the blue hour blue), the dust of
// air.js with its droplets and ground fog, a thin veil at 20 km, the bending of
// the light of a low sun, all orders of scattering, and the light that the
// ground sends back. Later orders lose their direction: they are solved as
// even light at every height and every height of the sun, in a medium without
// the forward part of the dust (van de Hulst's similarity). The first order keeps
// its true phase function (Nakajima and Tanaka 1988).
//
// Units: radiance per unit of the sun's irradiance outside the air, 1/sr, in the
// linear sRGB of the house's camera: white is black at 5400 K, the sun black at
// 5772 K, and the luminance of the sun outside is 1 (128,000 lux, so 1 is
// 128,000 cd/m2). sunThrough() in air.js is a fit to the same sum.
//
// HOW A KERNEL READS IT. d: where one looks, s: the sun, both unit, y up.
//  y=clamp(d.y,0,1)                    t=sqrt(y/(1+sqrt(1-y)))
//  c=dot(d.xz,s.xz)*inverseSqrt(dot(d.xz,d.xz)*dot(s.xz,s.xz)+1e-12)
//  a=sqrt(max(0,.5-.5*c))
//  x=a*(wide-1), z=t*(high-1): the four texels around them, table[row*wide+column]
//  texel -> u32 -> vec3(w>>12, (w>>6)&63, w&63)     mix these numbers, not colours
//  q=exp(low+step*mixed)              (natural logs of green, red/green, blue/green)
//  rgb=q.x*vec3(q.y,1,q.z)
//  h=peakSize/(peakSize+1-dot(d,s))   rgb*=1+peak*h*sqrt(h)
// No sine, no arctangent, one exp. The middle of the sky has no seam because its
// whole row holds one colour, and the rows are dense at the horizon.
const {PI,min,max,sin,cos,asin,acos,exp,log,sqrt,abs,hypot,floor,ceil,round}=Math
export const outside=128000,wide=32,high=32
const R=6371000,TOP=120000,rad=PI/180

// Density relative to the ground, every 5 km.
const density=[1.225,.7364,.4135,.1948,.08891,.04008,.01841,.008463,.003996,.001966,.001027,5.681e-4,3.097e-4,1.632e-4,8.283e-5,3.992e-5,1.846e-5,8.22e-6,3.416e-6,1.4e-6,5.604e-7,2.3e-7,9.7e-8,4.5e-8,2.2e-8].map(v=>log(v/1.225))
const airAt=h=>{const x=min(23.999,max(0,h/5000)),i=floor(x);return exp(density[i]+(density[i+1]-density[i])*(x-i))}
let airColumn=0
for(let h=25;h<TOP;h+=50)airColumn+=50*airAt(h)
// Five kinds of matter: air, dust, the veil, ground fog, ozone. The veil and the
// ozone are shares of their column in a metre.
const kinds=5
function matter(h,o){
 o[0]=airAt(h);o[1]=exp(-h/1400);o[2]=exp(-.5*((h-20000)/4000)**2)/10026.5
 o[3]=exp(-h/115);o[4]=max(0,1-abs(h-25000)/15000)/15000
}

// Absorption of ozone in the Chappuis band, 1e-21 cm2 (Serdyuchenko and others 2014).
const chappuis=[[400,0],[440,.12],[460,.36],[480,.72],[500,1.23],[520,1.79],[540,2.88],[560,3.95],[580,4.7],[600,5.12],[620,3.93],[640,2.77],[660,2.09],[680,1.36],[700,.87],[720,.51],[740,.37],[760,.25],[781,.15]]
const between=(list,x)=>{const j=list.findIndex(q=>q[0]>x);if(j<1)return list.at(j<0?-1:0)[1];const [a,b]=[list[j-1],list[j]];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])}
// Eleven wavelengths and their shares in red, green and blue: the CIE 1931 observer
// times the sun, through a spline between the eleven. Within .7 % of 41 waves for
// everything between the zenith and the last red light (tests/skylight.mjs).
export const camera={nm:[400,430,460,490,520,550,580,605,630,660,700],weight:[
 [.00247,.04475,.00611,-.11822,-.22379,-.02256,.34489,.47345,.33531,.10822,.00883],
 [-.00242,-.04991,-.02982,.11711,.36938,.43109,.20719,.0047,-.02865,-.0136,-.00111],
 [.01785,.44208,.58907,.16872,-.02061,-.05766,-.03932,-.01367,-.00524,-.00106,-.00009]]}
// The white of the camera in linear sRGB. Colour times this, through the matrix of
// sRGB, is the light that a meter reads: lux=outside*photopic(colour).
const sunlit=camera.weight.map(w=>w.reduce((a,v)=>a+v)),white=[1.918947,1.608376,1.397198]
const unit=.2126*white[0]*sunlit[0]+.7152*white[1]*sunlit[1]+.0722*white[2]*sunlit[2]
export const metered=c=>c.map((v,i)=>v*white[i]/unit)
export const photopic=c=>luma(metered(c))

// What the dust sends forward in a narrow peak, in a wide lobe, and back.
const lobes=[.93,.72,-.2],dusty=[.1,.8,.1],drops=[.5,.48,.02]
const mean=w=>w.reduce((a,v,i)=>a+v*lobes[i],0)
const peakG=lobes[0]
export const peakSize=(1-peakG)**2/(2*peakG)
const henyey=(g,mu)=>(1-g*g)/(4*PI*(1+g*g-2*g*mu)**1.5)
const rayleigh=mu=>3/(16*PI)/1.028*(1.042+.986*mu*mu)
// Extinction and scattering of every kind in every colour.
function optics(haze,bands){
 const [all,,low]=airOf(haze),fine=.076+dustAt(haze),n=bands.nm.length
 const lost=new Float64Array(kinds*n),even=new Float64Array(kinds*n),first=[0,1,2,3].map(()=>new Float64Array(kinds*n))
 const blue=nm=>{const u=nm/1000;return .008569*u**-4*(1+.0113*u**-2+.00013*u**-4)/airColumn}
 const mist=max(0,all-blue(550)-fine/1400)
 bands.nm.forEach((nm,k)=>{
  const small=(nm/550)**-1.3
  const put=(kind,much,white,w)=>{
   const i=kind*n+k,s=much*white
   even[i]+=s*(1-mean(w));lost[i]+=much*(1-white)+s*(1-mean(w))
   w.forEach((v,j)=>first[j+1][i]+=s*v)
  }
  lost[k]=even[k]=first[0][k]=blue(nm)
  put(1,fine/1400*small,.93,dusty);put(1,mist,.99,drops)
  put(2,.004*small,1,dusty);put(3,low,.99,drops)
  lost[4*n+k]=between(chappuis,nm)*8.07e-3
 })
 // The disc itself loses what its glow gains.
 const whole=new Float64Array(kinds*n)
 for(let i=0;i<kinds*n;i++)whole[i]=lost[i]-even[i]+first[0][i]+first[1][i]+first[2][i]+first[3][i]
 return {n,lost,even,first,whole}
}

// The height of the sun is counted from the horizon that one sees at that height
// above the ground: there the shadow of the Earth begins. Dense around it.
const finer=(a,q)=>{for(;q>1;q/=2)a=a.flatMap((v,i)=>i?[(a[i-1]+v)/2,v]:[v]);return a}
const dip=h=>acos(R/(R+h))
const steps=[];for(let x=-22;x<=38;x++)steps.push((.22*x+.0018*x**3)*rad)
const lightHeights=[0,60,150,300,600,1000,1600,2400,3500,5000,7000,9500,12500,16000,20000,24000,28000,33000,39000,46000,54000,63000,72000,82000,95000,TOP]
const evenHeights=[0,250,800,1800,3500,6000,9500,14000,20000,27000,36000,48000,65000,88000,TOP]
function finder(nodes){
 // Which two nodes an angle lies between, without a search.
 const bins=4096,from=nodes[0],size=(nodes.at(-1)-from)/bins,at=new Uint16Array(bins+1)
 for(let i=0,j=0;i<=bins;i++){while(j<nodes.length-2&&nodes[j+1]<=from+i*size)j++;at[i]=j}
 const node=Float64Array.from(nodes),last=nodes.length-1.0001
 return x=>{
  const b=(x-from)/size;if(!(b>0))return 0;if(b>=bins)return last
  let j=at[b|0];if(node[j+1]<=x)j++
  return min(last,j+(x-node[j])/(node[j+1]-node[j]))
 }
}
const place=(nodes,h)=>{let i=0;while(i<nodes.length-2&&nodes[i+1]<=h)i++;return i+min(1,(h-nodes[i])/(nodes[i+1]-nodes[i]))}

// A straight way through the shells of the air, in pieces that are small where the
// air is thick: distance, height, and the columns of matter up to each piece and in it.
function way(h0,mu,count){
 const r=R+h0,b=r*mu,low2=r*r-b*b,ground=mu<0&&low2<R*R
 const far=ground?-b-sqrt(max(0,R*R-low2)):-b+sqrt((R+TOP)**2-low2),edge=[0]
 if(mu>=0)for(let i=1;i<=count;i++)edge.push(far*(i/count)**3)
 else{
  const turn=ground?far:-b,down=ground?count:ceil(count/2)
  for(let i=1;i<=down;i++)edge.push(turn*(1-(1-i/down)**2.5))
  if(!ground)for(let i=1;i<=down;i++)edge.push(turn+(far-turn)*(i/down)**2.5)
 }
 const n=edge.length-1,t=new Float64Array(n),h=new Float64Array(n),part=new Float64Array(n*kinds),o=[0,0,0,0,0],height=t=>max(0,sqrt(r*r+t*t+2*b*t)-R)
 for(let i=0;i<n;i++){
  const a=edge[i],d=edge[i+1]-a
  // Three points of Gauss, so that a fog of 100 m is not stepped over.
  for(const [x,w] of [[.1127017,5/18],[.5,8/18],[.8872983,5/18]]){matter(height(a+d*x),o);for(let j=0;j<kinds;j++)part[i*kinds+j]+=o[j]*d*w}
  t[i]=a+d/2;h[i]=height(t[i])
 }
 return {n,t,h,part,ground,far,r,mu}
}
// The share of the light of every piece that arrives, times its length in columns.
function arriving(way,o,use){
 const {n,lost}=o,past=new Float64Array(n),left=new Float64Array(n)
 for(let i=0;i<way.n;i++){
  for(let k=0;k<n;k++){
   let x=0;for(let j=0;j<kinds;j++)x+=lost[j*n+k]*way.part[i*kinds+j]
   left[k]=exp(-past[k])*(x>1e-6?-Math.expm1(-x)/x:1);past[k]+=x
  }
  use(i,left)
 }
 for(let k=0;k<n;k++)left[k]=exp(-past[k])
 return left
}

// The geometry does not depend on the weather, so it is made once.
const shapes=new Map()
// Bending in degrees of a ray that comes in at an apparent height (Bennett 1982).
const bent=(h,a)=>{
 const up=e=>{e=max(0,e);return max(0,1/Math.tan((e+7.31/(e+4.4))*rad)/60)}
 return a>=0?airAt(h)*up(a):1.15*airAt((R+h)*cos(a*rad)-R)-airAt(h)*up(-a)
}
function shape(q){
 if(shapes.has(q))return shapes.get(q)
 const angles=finer(steps,q),find=finder(angles),lights=finer(lightHeights,q),evens=finer(evenHeights,q),suns=angles.map((_,i)=>i).filter(i=>i%2===0)
 // The columns towards five strips of the disc of the sun, from every height.
 const strips=5,beam=new Float64Array(lights.length*angles.length*strips*(kinds+1)),o=[0,0,0,0,0]
 lights.forEach((h,i)=>{
  const edge=-dip(h)/rad,seen=[]
  for(let a=edge;a<=90.6;a+=max(.02,min(1.5,.03+.12*(a-edge))))seen.push([a-bent(h,a),a])
  angles.forEach((angle,j)=>{
   for(let s=0;s<strips;s++){
    let e=angle/rad+edge+[-.8,-.42,0,.42,.8][s]*.267;if(e>90)e=180-e
    const at=(i*angles.length+j)*strips*(kinds+1)+s*(kinds+1)
    if(e<=seen[0][0])continue
    let k=1;while(k<seen.length-1&&seen[k][0]<e)k++
    const slope=(seen[k][1]-seen[k-1][1])/(seen[k][0]-seen[k-1][0]),a=seen[k-1][1]+(e-seen[k-1][0])*slope
    beam[at]=min(1.3,slope)*[.13,.23,.28,.23,.13][s]
    const w=way(h,sin(min(90,a)*rad),round(14*sqrt(q)))
    for(let p=0;p<w.n;p++)for(let c=0;c<kinds;c++)beam[at+1+c]+=w.part[p*kinds+c]
   }
  })
 })
 // Where the light comes from that evens out at a height.
 const legendre=n=>{const x=[],w=[];for(let i=0;i<n;i++){let z=cos(PI*(i+.75)/(n+.5)),d=1;for(let k=0;k<9;k++){let a=1,b=0;for(let j=0;j<n;j++){const c=b;b=a;a=((2*j+1)*z*b-j*c)/(j+1)}d=n*(z*a-b)/(z*z-1);z-=a/d}x.push((1+z)/2);w.push(1/((1-z*z)*d*d))}return x.map((v,i)=>[v,w[i]])}
 const turns=6*q,rays=[]
 evens.forEach((h,i)=>{
  const edge=-sin(dip(h)),list=[]
  for(const [x,w] of legendre(6*q))list.push([x*x,2*x*w])
  for(const [x,w] of legendre(4*q))list.push([edge-(1+edge)*x*x,(1+edge)*2*x*w])
  if(h)for(const [x,w] of legendre(2*q))list.push([edge*x,-edge*w])
  for(const [mu,weight] of list){
   const w=way(h,mu,16*q),stop=w.n+(w.ground?1:0),where=new Float32Array(suns.length*turns*stop)
   suns.forEach((node,s)=>{
    const e=angles[node]-dip(h),up=sin(e),side=abs(cos(e)),across=sqrt(max(0,1-mu*mu))
    for(let f=0;f<turns;f++){
     const c=cos((f+.5)*PI/turns)*side*across+mu*up
     for(let p=0;p<stop;p++){
      const t=p<w.n?w.t[p]:w.far,height=p<w.n?w.h[p]:0
      where[(s*turns+f)*stop+p]=find(asin(max(-1,min(1,(w.r*up+t*c)/(R+height))))+dip(height))
     }
    }
   })
   rays.push({i,mu,weight,way:w,stop,where,at:Array.from(w.h,h=>place(evens,h))})
  }
 })
 const made={q,angles,find,lights,evens,suns,beam,strips,turns,rays};shapes.set(q,made);return made
}

// Everything that depends on the weather and not on the hour: the light of the sun
// at every height, the even light after it, and what the ground gets.
export function airLight({haze=0,ground=.2,height=2,q=1,bands=camera}={}){
 const g=shape(q),o=optics(haze,bands),{n}=o,A=g.angles.length
 const soil=bands.nm.map(nm=>typeof ground==='number'?ground:between([[450,ground[2]],[545,ground[1]],[620,ground[0]]],nm))
 const light=new Float64Array(g.lights.length*A*n)
 for(let i=0;i<g.lights.length*A;i++)for(let s=0;s<g.strips;s++){
  const b=(i*g.strips+s)*(kinds+1),share=g.beam[b];if(!share)continue
  for(let k=0;k<n;k++){let x=0;for(let j=0;j<kinds;j++)x+=o.lost[j*n+k]*g.beam[b+1+j];light[i*n+k]+=share*exp(-x)}
 }
 const E=g.evens.length,total=new Float64Array(E*A*n),floorLight=new Float64Array(A*n),outward=new Float64Array(A*n)
 // The first source is the light of the sun itself.
 let source=new Float64Array(E*A*n),soilLight=new Float64Array(A*n)
 g.evens.forEach((h,i)=>{
  const p=place(g.lights,h),a=min(floor(p),g.lights.length-2),f=p-a
  for(let j=0;j<A*n;j++)source[i*A*n+j]=(light[a*A*n+j]*(1-f)+light[(a+1)*A*n+j]*f)/(4*PI)
 })
 for(let j=0;j<A;j++)for(let k=0;k<n;k++)floorLight[j*n+k]=soilLight[j*n+k]=light[j*n+k]*max(0,sin(g.angles[j]))
 const ways=g.rays.map(ray=>{
  // How much every piece sends per unit of even light around it.
  const send=new Float64Array(ray.stop*n),w=ray.way
  const end=arriving(w,o,(p,left)=>{for(let k=0;k<n;k++){let x=0;for(let j=0;j<4;j++)x+=o.even[j*n+k]*w.part[p*kinds+j];send[p*n+k]=x*left[k]}})
  if(w.ground)for(let k=0;k<n;k++)send[w.n*n+k]=end[k]*soil[k]/PI
  return send
 })
 const orders=q>1?9:4;let before=null
 const slice=new Float64Array(A*n),sum=new Float64Array(n)
 for(let order=1;order<=orders;order++){
  const next=new Float64Array(E*A*n),down=new Float64Array(A*n),out=new Float64Array(A*n)
  g.rays.forEach((ray,r)=>{
   const send=ways[r],{stop,where,i}=ray
   for(let p=0;p<stop;p++){
    // All heights of the sun at once for this piece of the way.
    if(p<ray.way.n){
     const a=floor(ray.at[p]),f=min(1,ray.at[p]-a),lo=a*A*n,hi=min(E-1,a+1)*A*n
     for(let j=0,c=0;j<A;j++)for(let k=0;k<n;k++,c++)slice[c]=(source[lo+c]*(1-f)+source[hi+c]*f)*send[p*n+k]
    }else for(let j=0,c=0;j<A;j++)for(let k=0;k<n;k++,c++)slice[c]=soilLight[c]*send[p*n+k]
    for(let s=0;s<g.suns.length;s++){
     sum.fill(0)
     for(let f=0;f<g.turns;f++){
      const x=where[(s*g.turns+f)*stop+p],a=min(A-2,x|0),b=x-a,lo=a*n
      for(let k=0;k<n;k++)sum[k]+=slice[lo+k]+(slice[lo+n+k]-slice[lo+k])*b
     }
     const at=g.suns[s]*n,w=ray.weight/g.turns
     for(let k=0;k<n;k++){
      next[i*A*n+at+k]+=sum[k]*w/2
      if(!i&&ray.mu>0)down[at+k]+=sum[k]*w*2*PI*ray.mu
      if(i===E-1&&ray.mu<0)out[at+k]-=sum[k]*w*2*PI*ray.mu
     }
    }
   }
  })
  // The nodes in between, on the curve through the logarithms of their neighbours.
  const fill=(a,from)=>{
   for(let j=1;j<A;j+=2)for(let k=0;k<n;k++){
    const v=i=>log(max(1e-30,a[from+max(0,min(A-1,i))*n+k]))
    a[from+j*n+k]=exp((9*(v(j-1)+v(j+1))-v(j-3)-v(j+3))/16)
   }
  }
  for(let i=0;i<E;i++)fill(next,i*A*n)
  fill(down,0);fill(out,0)
  // The orders after the last fall in the ratio of the last two.
  const tail=(sum,a,b)=>{for(let j=0;j<a.length;j++){const r=order===orders&&b?min(.9,a[j]/max(1e-30,b[j])):0;sum[j]+=a[j]/(1-r)}}
  tail(total,next,before?.next);tail(floorLight,down,before?.down);tail(outward,out,before?.out)
  before={next,down,out};source=next;soilLight=down
 }
 // even: 1/sr, the mean over all directions. floorLight: on level ground.
 return {g,o,bands,haze,height,light,even:total,floorLight,outward,soil}
}

// What a row of the sky sees, already in the colours of the camera, for every
// height of the sun: air, narrow peak, wide lobe, light sent back, even light.
const terms=5
export function gaze(air,slopes,count=28){
 const {g,o,bands,light,even,height}=air,{n}=o,A=g.angles.length,W=bands.weight,size=A*terms*3
 return slopes.map(mu=>{
  const w=way(height,mu,count),data=new Float32Array(w.n*size),each=new Float64Array(terms*n)
  arriving(w,o,(p,left)=>{
   for(let m=0;m<terms;m++)for(let k=0;k<n;k++){
    let x=0;for(let j=0;j<4;j++)x+=(m<4?o.first[m]:o.even)[j*n+k]*w.part[p*kinds+j]
    each[m*n+k]=x*left[k]
   }
   const at=place(g.lights,w.h[p]),a=floor(min(at,g.lights.length-1.001)),f=at-a,bt=place(g.evens,w.h[p]),b=floor(min(bt,g.evens.length-1.001)),e=bt-b
   for(let j=0;j<A;j++)for(let k=0;k<n;k++){
    const c=j*n+k,sun=light[a*A*n+c]*(1-f)+light[(a+1)*A*n+c]*f,all=even[b*A*n+c]*(1-e)+even[(b+1)*A*n+c]*e
    for(let m=0;m<terms;m++){
     const v=each[m*n+k]*(m<4?sun:all),to=p*size+(j*terms+m)*3
     data[to]+=v*W[0][k];data[to+1]+=v*W[1][k];data[to+2]+=v*W[2][k]
    }
   }
  })
  return {mu,w,data,dips:Array.from(w.h,dip)}
 })
}
// The light from one row at an azimuth, as the five sums above.
export function look(air,row,alt,turn,to){
 const {find}=air.g,size=terms*3,A=air.g.angles.length*size,{w,data,mu}=row
 const up=sin(alt),c=mu*up+sqrt(1-mu*mu)*cos(alt)*turn
 to.fill(0)
 for(let p=0;p<w.n;p++){
  const x=find(asin(max(-1,min(1,(w.r*up+w.t[p]*c)/(R+w.h[p]))))+row.dips[p]),a=x|0,b=x-a,i=p*A+a*size
  for(let j=0;j<size;j++)to[j]+=data[i+j]+(data[i+size+j]-data[i+j])*b
 }
 return c
}
// Put them together: the whole light, or without the narrow peak.
export function together(to,c,narrow=true){
 const p=rayleigh(c),n=narrow?henyey(lobes[0],c):0,b=henyey(lobes[1],c),k=henyey(lobes[2],c)
 return [0,1,2].map(i=>to[i]*p+to[3+i]*n+to[6+i]*b+to[9+i]*k+to[12+i])
}

// The sky is never quite dark: the air itself glows at 90 km, and there are stars
// behind it. 2e-4 cd/m2 overhead, more along the layer (van Rhijn 1921).
export const nightSky=2e-4/outside
const glow=mu=>nightSky/sqrt(1-(1-mu*mu)*(R/(R+90000))**2)*exp(-.12*(1/(mu+.05)-.95))

const kept=new Map(),rowsAt=Array.from({length:high},(_,i)=>{const t=i/(high-1);return t*t*(2-t*t)})
const cosines=Array.from({length:wide},(_,i)=>1-2*(i/(wide-1))**2)
function weather(haze,ground,height){
 // Fifty steps of haze: a slow change of the weather meets the same air again.
 haze=round(min(1,max(0,haze))*50)/50
 const key=haze+' '+ground+' '+height
 let air=kept.get(key)
 if(!air){air=airLight({haze,ground,height});air.rows=gaze(air,rowsAt)}
 kept.delete(key);kept.set(key,air)
 if(kept.size>4)kept.delete(kept.keys().next().value)
 return air
}
const luma=c=>.2126*c[0]+.7152*c[1]+.0722*c[2]
export function skyTable({alt,haze=0,ground=.2,height=2,night=1}){
 const air=weather(haze,ground,height),to=new Float64Array(terms*3),seen=new Float64Array(wide*high*3),sky=[0,0,0],peaks=[]
 const low=[1e9,1e9,1e9],top=[-1e9,-1e9,-1e9]
 for(let y=0;y<high;y++){
  const mu=rowsAt[y],t=y/(high-1),dark=night*glow(mu),band=(y&&y<high-1?1:.5)/(high-1)*4*t*(1-t*t)*mu
  for(let x=0;x<wide;x++){
   const c=look(air,air.rows[y],alt,cosines[x],to),v=together(to,c,false),i=(y*wide+x)*3
   // A very red light lies outside sRGB. It keeps a trace of every colour.
   v[0]+=1.05*dark;v[1]+=dark;v[2]+=.85*dark
   const least=.002*max(...v),edge=x?acos(cosines[x-1]):0,after=x<wide-1?acos(cosines[x+1]):PI
   if(!x)peaks[y]=[0,1,2].map(j=>to[3+j]*henyey(peakG,1)/max(least,v[j]))
   for(let j=0;j<3;j++){v[j]=max(least,v[j]);sky[j]+=v[j]*band*(after-edge)}
   seen[i]=log(v[1]);seen[i+1]=log(v[0]/v[1]);seen[i+2]=log(v[2]/v[1])
   for(let j=0;j<3;j++){low[j]=min(low[j],seen[i+j]);top[j]=max(top[j],seen[i+j])}
  }
 }
 const levels=[4095,63,63],step=low.map((v,j)=>max(1e-6,top[j]-v)/levels[j]),table=new Float32Array(wide*high)
 for(let i=0;i<table.length;i++){
  let word=0;for(let j=0;j<3;j++)word=word*(levels[j]+1)+round((seen[i*3+j]-low[j])/step[j]);table[i]=word
 }
 // The narrow peak goes with the sky around it, at the height of the sun.
 const t=slope(max(0,sin(alt)))*(high-1),y=min(high-2,floor(t)),peak=peaks[y].map((v,j)=>v+(peaks[y+1][j]-v)*(t-y))
 const result={table,wide,high,low,step,peak,peakSize,night:night*nightSky,sun:beam(air,alt)}
 const near=lookup(result,[cos(alt),max(0,sin(alt)),0],[cos(alt),sin(alt),0],false),part=min(1,max(0,.5+alt/.1))
 result.sky=sky.map((v,j)=>v+near[j]*peak[j]*4*PI*(1-peakG)**2/(1+peakG)*max(0,sin(alt)+.02)*part)
 result.ground=result.sky.map((v,j)=>v+result.sun[j]*max(0,sin(alt)))
 return result
}
// The disc through the air, on a surface that faces it.
function beam(air,alt){
 const {g,o,bands}=air,x=g.find(alt),a=x|0,sun=[0,0,0]
 for(const [i,part] of [[a,1-x+a],[a+1,x-a]])for(let s=0;s<g.strips;s++){
  const b=(i*g.strips+s)*(kinds+1)
  for(let k=0;k<o.n;k++){let d=0;for(let j=0;j<kinds;j++)d+=o.whole[j*o.n+k]*g.beam[b+1+j];for(let c=0;c<3;c++)sun[c]+=part*g.beam[b]*exp(-d)*bands.weight[c][k]}
 }
 return sun.map(v=>max(0,v))
}
const slope=y=>sqrt(y/(1+sqrt(1-y)))
// The same reading as in the kernels.
export function lookup({table,wide,high,low,step,peak,peakSize},d,s,narrow=true){
 const c=(d[0]*s[0]+d[2]*s[2])/sqrt((d[0]*d[0]+d[2]*d[2])*(s[0]*s[0]+s[2]*s[2])+1e-12)
 const x=sqrt(max(0,.5-.5*c))*(wide-1),y=slope(min(1,max(0,d[1])))*(high-1)
 const i=min(wide-2,floor(x)),j=min(high-2,floor(y)),f=x-i,g=y-j,mixed=[0,0,0]
 for(const [at,w] of [[j*wide+i,(1-f)*(1-g)],[j*wide+i+1,f*(1-g)],[(j+1)*wide+i,(1-f)*g],[(j+1)*wide+i+1,f*g]]){
  const word=table[at];mixed[0]+=w*(word>>12);mixed[1]+=w*(word>>6&63);mixed[2]+=w*(word&63)
 }
 const q=mixed.map((v,k)=>exp(low[k]+step[k]*v)),h=peakSize/(peakSize+max(0,1-d[0]*s[0]-d[1]*s[1]-d[2]*s[2])),k=narrow?h*sqrt(h):0
 return [q[0]*q[1]*(1+peak[0]*k),q[0]*(1+peak[1]*k),q[0]*q[2]*(1+peak[2]*k)]
}
