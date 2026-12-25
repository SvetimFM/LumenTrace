// What the measurements say about a row of optics/substance.py, computed without
// the code that builds the table.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync as read} from 'node:fs'
import {substanceTable,substanceRow,substanceRows} from '../dist/substance.js'

// The two tables of the standards are checked by the white points that the same
// standards give for them: E and D65.
const code=read('optics/colour.py','utf8')
export const observer=code.match(/OBSERVER = '''\n([\s\S]*?)'''/)[1].split('\n').map(l=>l.trim().split(' ').map(Number))
assert.equal(observer.length,41)
const total=w=>[0,1,2].map(i=>observer.reduce((a,o)=>a+o[i]*w(o),0))
const xy=([x,y,z])=>[x/(x+y+z),y/(x+y+z)]
for(const [got,want] of [[xy(total(()=>1)),[1/3,1/3]],[xy(total(o=>o[3])),[.31272,.32903]]])
 got.forEach((v,i)=>assert(Math.abs(v-want[i])<2e-4,got+' '+want))
const D65=[.95047,1,1.08883],light=total(o=>o[3])
export const linear=v=>[
 3.2404542*v[0]-1.5371385*v[1]-.4985314*v[2],
 -.9692660*v[0]+1.8760108*v[1]+.0415560*v[2],
 .0556434*v[0]-.2040259*v[1]+1.0572252*v[2]]
// A colour outside sRGB keeps its luminance and goes towards grey.
function screen(rgb){
 const y=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]
 let k=1
 for(const c of rgb)k=Math.min(k,c>1?(1-y)/(c-y):c<0?y/(y-c):1)
 return rgb.map(c=>y+k*(c-y))
}
export const integrate=spectrum=>screen(linear([0,1,2].map(i=>observer.reduce((a,o,n)=>a+o[i]*o[3]*spectrum[n],0)/light[i]*D65[i])))
export const table=name=>read('optics/measured/'+name,'utf8').trim().split('\n').slice(1).map(l=>{
 const cells=[];for(const m of l.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g))cells.push(m[1]??m[2])
 return cells
})
export const spectra=new Map(table('reflectance.csv').map(r=>[r[0]+':'+r[1],{n:+r[3],v:r.slice(5).map(x=>+x/1e4)}]))
export const constants=new Map(table('constants.csv').map(r=>[r[0]+':'+r[2],r.slice(3).map(Number)]))
for(const {v} of spectra.values())assert(v.length===41&&v.every(x=>x>0&&x<=1))
// The Fresnel equations with complex numbers, unlike the real form of the build.
export function fresnel(n,k,mu){
 const s2=1-mu*mu,re=n*n-k*k-s2,im=2*n*k,m=Math.hypot(re,im)
 const t=[Math.sqrt((m+re)/2),Math.sqrt(Math.max(0,(m-re)/2))]
 const ratio=(a,b)=>((a[0]-b[0])**2+(a[1]-b[1])**2)/((a[0]+b[0])**2+(a[1]+b[1])**2)
 const e=[n*n-k*k,2*n*k]
 return (ratio([mu,0],t)+ratio([e[0]*mu,e[1]*mu],t))/2
}
export const python=(...a)=>execFileSync(process.env.PYTHON||'python3',['-B',...a],{encoding:'utf8'})
export const declared=JSON.parse(python('-c',`import json,sys
sys.path.insert(0,'optics')
import substance as s
print(json.dumps(dict(rows=[[r['name'],r['colour'],r['pattern']] for r in s.table],fill=[[r['name'],r['colour']] for r in s.joints],slot=s.SLOTS)))`))
export const slot=declared.slot,packed=substanceTable()
assert.equal(packed.length,substanceRow*substanceRows)
export const word=(id,name)=>packed[id*substanceRow+slot[name]]
// Reflectance at 380, 390 ... 780 nm.
export function spectrum(c,mu=1){
 if(c.samples)return observer.map((_,i)=>c.samples.reduce((a,s)=>a+spectra.get(s).v[i],0)/c.samples.length)
 const n=constants.get(c.constant+':n'),k=constants.get(c.constant+':k')
 return n.map((v,i)=>{
  const face=((v-1)/(v+1))**2,travel=m=>Math.exp(-4*Math.PI*k[i]*m/((380+10*i)*1e-9))
  if(c.pane){
   // Add up the reflections between the two faces of the pane one by one.
   const t=travel(c.pane);let sum=face,beam=(1-face)*t
   for(let j=0;j<40;j++){sum+=beam*face*t*(1-face);beam*=(face*t)**2}
   return sum
  }
  if(c.path)return travel(c.path)
  const coat=c.under?(1-((c.under-1)/(c.under+1))**2)**2:1,m=c.under||1
  return coat*fresnel(v/m,k[i]/m,mu)
 })
}
// The same as linear sRGB in daylight.
export const measured=(c,mu=1)=>c.basis==='none'?c.rgb:integrate(spectrum(c,mu))
