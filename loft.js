// A surface of rings attached to the skeleton in skin.js. A profile
// chooses the important rings at each distance. Normals come from the
// continuous surface, so dropping every other ring keeps the highlights.
const {PI,hypot}=Math
const diff=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]]
function normal([a,b,c],[x,y,z]){
 const i=b*z-c*y,j=c*x-a*z,k=a*y-b*x,n=hypot(i,j,k)||1
 return [i/n,j/n,k/n]
}
export function loft({length,matter,mirror=false,start=0,from=1,levels,place,tint,bones,chart}){
 const cuts=levels.map(([n,m])=>[typeof n==='number'?n:n.length,m])
 const links=typeof bones==='string'?[[bones,1]]:null
 return {cuts,from,mirror,matter,surface(level,rings,around,point,face){
   const [stations]=levels[level],step=2*PI/around,d=.0001
   function corner(t,a){
     const h=Math.max(.001,Math.min(.999,t)),p=place(t,a)
     const n=normal(diff(place(h,a+d),place(h,a-d)),diff(place(h+d,a),place(h-d,a)))
     return point([length*p[0],length*p[1],length*p[2]],n,tint(p,n,t,a),links??bones(t),chart?.(p,t,a))
   }
   // At the poles the profile closes, so every edge of a fan meets
   // the same vertex. Intermediate rings share one vertex per angle.
   const base=corner(0,0),tip=corner(1,0)
   let previous
   for(let j=0;j<rings;j++){
     const t=typeof stations==='number'?(j+1)/(rings+1):stations[j]
     const row=Array.from({length:around},(_,i)=>corner(t,start+i*step))
     for(let i=0;i<around;i++){
       const k=(i+1)%around
       if(!j)face(base,row[k],row[i])
       else{
         face(previous[i],previous[k],row[k])
         face(previous[i],row[k],row[i])
       }
       if(j===rings-1)face(row[i],row[k],tip)
     }
     previous=row
   }
 }}
}
