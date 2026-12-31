// Gauss–Legendre nodes and weights for [0,1], in descending order.
// Fixed Newton count so that atmosphere tables replay bit for bit.
export function legendre(n){
 const out=[]
 for(let i=0;i<n;i++){
   let z=Math.cos(Math.PI*(i+.75)/(n+.5)),d=1
   for(let k=0;k<9;k++){
     let a=1,b=0
     for(let j=0;j<n;j++){
       const c=b;b=a
       a=((2*j+1)*z*b-j*c)/(j+1)
     }
     d=n*(z*a-b)/(z*z-1)
     z-=a/d
   }
   out.push([(1+z)/2,1/((1-z*z)*d*d)])
 }
 return out
}
