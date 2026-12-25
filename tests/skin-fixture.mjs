// Smooth bodies of triangles with colours (solid 26), for the tests of both kernels.
import {skinWords} from '../dist/skin-words.js'
import {substanceId} from '../dist/substance.js'

// An egg with half axes [w,h,l]: rings from pole to pole, sides around. Its corners
// lie on the true body and know its true normal. paint(x,y,z): the linear colour of a
// place, each of the three from -1 to 1.
export function egg([x,y,z],[w,h,l],{rings=20,sides=32,paint=()=>[.4,.25,.12],substance=substanceId('fur')}={}){
 const items=[],corner=(i,j)=>{
   const a=Math.PI*i/rings,b=2*Math.PI*j/sides,u=[Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)]
   const n=[u[0]/w,u[1]/h,u[2]/l],s=Math.hypot(...n)
   return [[x+w*u[0],y+h*u[1],z+l*u[2]],n.map(v=>v/s),paint(...u)]
 }
 const add=(...three)=>{
   const out=[],[A,B,C]=three
   skinWords(out,0,A[0],B[0],C[0],A[1],B[1],C[1],A[2],B[2],C[2],substance);items.push(out)
 }
 for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){
   const a=corner(i,j),b=corner(i,j+1),c=corner(i+1,j),d=corner(i+1,j+1)
   if(i)add(a,b,c)
   if(i<rings-1)add(b,d,c)
 }
 return items
}
// Five bodies of the substances of animals, wide and narrow, one before the other.
export function herd(){
 const coats=[u=>[.5+.4*u,.3,.1],(u,v)=>[.1,.35+.3*v,.5],(u,v,w)=>v>.2?[.02,.02,.02]:w>0?[.7,.6,.45]:[.35,.12,.05]]
 return [[-1.9,1.1,6.2,.3,.62,.35],[-.7,.55,5.4,.55,.3,.3],[.4,1.6,6.8,.2,.5,.6],[1.2,.5,5.6,.35,.4,.35],[2.1,1.2,7,.6,.7,.25]].flatMap(([x,y,z,w,h,l],i)=>
   egg([x,y,z],[w,h,l],{rings:7+3*i,sides:9+4*i,paint:coats[i%3],substance:substanceId(['feather','fur','hide','scale','horn'][i])}))
}
