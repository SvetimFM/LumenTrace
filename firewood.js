// A split face, an irregular rind and two cuts of the same trunk.
// Keep each face's grain coordinates with the three corners of the mesh.
// Assembled once at the selected level, then transformed by made.js.
import {skinWords,chartTriangle} from './skin-words.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
import {billets} from './fuel-bed.js?v=a24778a34563'
const {sin,cos,hypot,PI,min,max}=Math
const oak=substanceId('oak')
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
const add=(a,b,t)=>a.map((x,i)=>x+b[i]*t)
const unit=v=>v.map(x=>x/hypot(...v))
const bark=[.058,.027,.017],coal=[.009,.006,.006],split=[.25,.119,.047],sap=[.31,.154,.069]
function place(a,b,t,v,r,x,y){
 return add(add(mix(a,b,t),v,x),r,y)
}
function log(out,[a,b,w],seed,k){
 const direction=b.map((v,i)=>v-a[i]),len=hypot(...direction)
 const [X,Y,Z]=unit(direction),side=unit([Z,0,-X])
 const up=[Y*side[2],Z*side[0]-X*side[2],-Y*side[0]]
 const seedAngle=seed*9.31
 // Keep separate grain around the four billets without shifting
 // the axial coordinate that carries fuel between the two ends.
 const m=14,rows=[],dx=w*.43,offset=(seed-2.5)*.39
 // A string of points from the right shoulder to the left, and
 // back along the exposed plane that ran through the heartwood.
 for(let j=0;j<=5;j++){
   const row=[],along=j/5
   for(let i=0;i<m;i++){
     const q=seedAngle+i*4.7
     const turn=-.35+3.84*min(i/10,1)
     const t=along+(.011*sin(q+9*along)+.012*cos(3*q))
     const size=(.94+.09*cos(q+1.7*t)+.07*sin(q*1.74)+.033*sin(33*t+q*2))*(1.-.11*t)
     const x=i>10?(i-12)*.47:size*cos(turn)
     const y=i>10?-.67+.034*sin(q+j):size*sin(turn)-.31
     const p=place(a,b,t,side,up,w*x,w*y).map(v=>v*k)
     const n=i>10?up.map(v=>-v):add(side.map(v=>v*cos(turn)),up,sin(turn))
     const char=max(0,min(1,.05+.76*sin(t*PI)+.17*cos(q+1.6*t)))
     let c=mix(i>10?split:bark,coal,char).map(v=>v*(1.28+.49*sin(3*q+j*1.4)))
     if(i===5||i===2&&seed%2)c=mix(c,[.18,.141,.105],.37+.22*sin(q+j))
     row.push({p,n,c,uv:[(t-.5)*len,offset+dx*(i-7)]})
   }
   rows.push(row)
 }
 function face(a,b,c,cut=false){
   const word=[]
   skinWords(word,0,a.p,b.p,c.p,a.n,b.n,c.n,a.c,b.c,c.c,oak)
   chartTriangle(word,a.uv,b.uv,c.uv)
   if(cut)word[10]+=.75
   else word.chart.fuel=seed-1
   out.push(word)
 }
 for(let i=0;i<m;i++){
   // Sharp shoulders and a seam in the underside.
   const point=j=>{
     let a=rows[j][i],b=rows[j][(i+1)%m]
     if(i>=10){
       const normal=up.map(v=>-v)
       a={...a,n:normal,c:mix(a.c,split,.38)}
       b={...b,n:normal,c:mix(b.c,split,.38)}
     }
     if(i===m-1)b={...b,uv:[b.uv[0],offset+dx*7]}
     return [a,b]
   }
   let [a,b]=point(0)
   for(let j=1;j<=5;j++){
     const [c,d]=point(j)
     face(a,b,c);face(b,d,c)
     a=c;b=d
   }
 }
 // Bark ends as a rind around the cut. The two ends share their
 // colour progression but the growth centre is eccentric.
 for(const back of [0,1]){
   const t=back?1:0,ring=rows[t*5]
   const n=unit(direction).map(v=>back?v:-v)
   const centre=place(a,b,t,side,up,.08*w*cos(seedAngle),-.033*w).map(v=>v*k)
   const core={p:centre,n,c:split,uv:[0,0]},row=[]
   for(const [i,{p,c}] of ring.entries()){
     const f=sin(7.02*i+seedAngle)
     const layer=(q,c)=>{
       const point=mix(centre,p,q)
       const u=point.reduce((sum,v,j)=>sum+side[j]*(v-centre[j]),0)
       const v=point.reduce((sum,v,j)=>sum+up[j]*(v-centre[j]),0)
       return {p:point,n,c,uv:[u,v]}
     }
     row.push([layer(.77+.07*f,mix(sap,split,.51+.44*f)),layer(.86+.067*f,mix(split,bark,.54+.42*f)),layer(1,c)])
   }
   const end=(a,b,c)=>back?face(a,b,c,true):face(a,c,b,true)
   for(let i=0;i<m;i++){
     const a=row[i],b=row[(i+1)%m]
     end(core,a[0],b[0])
     for(let j=0;j<2;j++){end(a[j],a[j+1],b[j]);end(a[j+1],b[j+1],b[j])}
   }
 }
}
export function splitWood(out,k){
 for(const [i,piece] of billets.entries())log(out,piece,i+1,k)
}
