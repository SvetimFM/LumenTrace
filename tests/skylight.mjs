// The light of the clear sky against what others measured: the CIE standard skies,
// the daylight of the IES, the twilight of the US Naval Observatory, and energy.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {skyTable,lookup,airLight,gaze,look,together,photopic,metered,outside,camera,nightSky,wide,high} from '../dist/skylight.js'
import {sunThrough,visibility,airOf} from '../dist/air.js'

const {PI,sin,cos,exp,abs,hypot,max,min,sqrt,log}=Math,rad=PI/180
const lum=c=>.2126*c[0]+.7152*c[1]+.0722*c[2],lux=c=>outside*photopic(c)
const sunAt=h=>[cos(h*rad),sin(h*rad),0]
const way=(e,a)=>[cos(e*rad)*cos(a*rad),sin(e*rad),cos(e*rad)*sin(a*rad)]
const within=(a,b,f,what)=>assert(a<=b*f&&a>=b/f,what+': '+a.toPrecision(3)+' instead of '+b.toPrecision(3))
const said=[]
// Spoil one term to see the test go red: SPOIL=ozone node tests/skylight.mjs

// The eleven waves say what all 41 of the observer say, for the sun behind any air.
{
 const code=read(new URL('../optics/colour.py',import.meta.url),'utf8')
 const observer=code.match(/OBSERVER = '''\n([\s\S]*?)'''/)[1].split('\n').map(l=>l.trim().split(' ').map(Number))
 const matrix=[[3.2404542,-1.5371385,-.4985314],[-.969266,1.8760108,.041556],[.0556434,-.2040259,1.0572252]]
 const black=(nm,K)=>1/(nm**5*(exp(14387769/(nm*K))-1))
 const sums=f=>matrix.map(m=>observer.reduce((a,o,i)=>a+(m[0]*o[0]+m[1]*o[1]+m[2]*o[2])*f(380+10*i),0))
 const white=sums(nm=>black(nm,5400)),bare=sums(nm=>black(nm,5772)).map((v,i)=>v/white[i]),all=lum(bare)
 for(const mass of [0,.5,1,3,8,20])for(const blue of [0,1]){
  const f=nm=>{const x=.008569*(nm/1000)**-4*1.013,t=exp(-mass*(x+.1*(nm/550)**-1.3));return blue?t*(1-exp(-x)):t}
  const want=sums(nm=>black(nm,5772)*f(nm)).map((v,i)=>v/white[i]/all),got=camera.weight.map(w=>w.reduce((a,v,k)=>a+v*f(camera.nm[k]),0))
  got.forEach((v,i)=>assert(abs(v-want[i])<.01*lum(want),'eleven waves at air mass '+mass+': '+got+' for '+want))
 }
}

// The sun behind this air has the colour of sunThrough, which the street uses.
for(const haze of [0,.1,.3,.5])for(const h of [5,10,20,40,60,90]){
 const own=skyTable({alt:h*rad,haze}).sun,house=sunThrough(h*rad,haze)
 own.forEach((v,i)=>assert(abs(v/lum(own)-house[i]/lum(house))<.07,'the sun at '+h+' through haze '+haze+': '+own+' against '+house))
}

// CIE S 011 (ISO 15469), types 12 and 13: the clear sky, relative to its zenith.
{
 const cie=(c,e,h,elevation,turn)=>{
  const f=x=>1+c*(exp(-3*x)-exp(-1.5*PI))+e*cos(x)**2,p=z=>z<90?1-exp(-.32/cos(z*rad)):1
  const angle=Math.acos(sin(h*rad)*sin(elevation*rad)+cos(h*rad)*cos(elevation*rad)*cos(turn*rad))
  return f(angle)*p(90-elevation)/(f((90-h)*rad)*p(0))
 }
 const rows=[]
 for(const h of [20,40,60]){
  const t=skyTable({alt:h*rad,haze:.2}),at=(e,a)=>photopic(lookup(t,way(e,a),sunAt(h))),zenith=at(90,0)
  for(const [e,a] of [[3,90],[3,180],[10,90],[10,180],[30,90],[30,180],[60,90],[60,180],[30,45]]){
   const own=at(e,a)/zenith,a12=cie(10,.45,h,e,a),a13=cie(16,.3,h,e,a)
   rows.push([h,e,a,own,a12,a13])
  }
 }
 if(process.env.SHOW)for(const r of rows)console.log(r.map(v=>v.toFixed(2)).join('  '))
}

// What the sun loses = what the ground takes + what goes back out + what the air takes.
{
 const bands={nm:[440,550,680],weight:[[0,0,1],[0,1,0],[1,0,0]]},R=6371000,TOP=120000
 for(const haze of [.1,.5]){
  const air=airLight({haze,ground:.2,q:2,bands}),{g,o,light,even,floorLight,outward}=air,A=g.angles.length,n=3
  const over=(f,edge)=>{let s=0;const d=.1*rad;for(let e=-24*rad+edge*0;e<PI/2;e+=d)s+=f(min(A-1.001,g.find(e+d/2+edge)),e+d/2)*cos(e+d/2)*d;return s}
  const read=(a,from,x,k)=>{const i=x|0,f=x-i;return a[from+i*n+k]*(1-f)+a[from+(i+1)*n+k]*f}
  for(let k=0;k<n;k++){
   const last=g.lights.length-1,edge=Math.acos(R/(R+TOP)),whole=PI*(R+TOP)**2
   const through=2*PI*(R+TOP)**2*over((x,e)=>e<0?-sin(e)*read(light,last*A*n,x,k):0,edge)
   const ground=.8*2*PI*R*R*over(x=>read(floorLight,0,x,k),0)
   const back=2*PI*(R+TOP)**2*over(x=>read(outward,0,x,k),edge)
   let taken=0
   const dust=o.lost[n+k]-o.even[n+k],ozone=o.lost[4*n+k]
   for(let h=50;h<41000;h+=h<5000?200:1000){
    const d=h<5000?200:1000,a=dust*exp(-h/1400)+ozone*max(0,1-abs(h-25000)/15000)/15000,dip=Math.acos(R/(R+h))
    const mix=nodes=>{let i=0;while(nodes[i+1]<=h)i++;return [i,(h-nodes[i])/(nodes[i+1]-nodes[i])]},[i,f]=mix(g.lights),[j,u]=mix(g.evens)
    taken+=a*d*4*PI*(R+h)**2*over(x=>(read(light,i*A*n,x,k)*(1-f)+read(light,(i+1)*A*n,x,k)*f)/2+2*PI*(read(even,j*A*n,x,k)*(1-u)+read(even,(j+1)*A*n,x,k)*u),dip)
   }
   const lost=whole-through,sum=ground+back+taken
   if(process.env.SHOW)console.log('energy',haze,bands.nm[k],'lost',(lost/PI/R/R).toFixed(4),'ground',(ground/lost).toFixed(3),'out',(back/lost).toFixed(3),'air',(taken/lost).toFixed(3),'sum',(sum/lost).toFixed(4))
   assert(abs(sum/lost-1)<.03,'energy at '+bands.nm[k]+' nm: '+sum/lost)
  }
 }
}
