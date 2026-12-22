import {objective} from './wing.js?v=2dd5bd0e76d4'

// Three separable box passes approximate a Gaussian in linear light.
// Fractional weights on the outer taps match its variance continuously,
// including sub-pixel pupils. Storage outside the film is just two lines.
export function filterObjective(film,w,h,sigma){
 for(const _ of filterLines(film,w,h,sigma)){}
}
function* filterLines(film,w,h,sigma){
 let a=new Float32Array(Math.max(w,h)),b=new Float32Array(a.length)
 for(let c=0;c<3;c++){
   if(sigma[c]<.1)continue
   const [r,edge,inv]=box(sigma[c])
   for(const vertical of [false,true]){
     const size=vertical?h:w,lines=vertical?w:h,step=vertical?3*w:3
     for(let line=0;line<lines;line++){
       if((line&31)===31)yield
       const start=c+line*(vertical?3:3*w)
       for(let i=0;i<size;i++)a[i]=film[start+i*step]
       for(let pass=0;pass<3;pass++){
         let sum=(r+1)*a[0]
         for(let j=1;j<=r;j++)sum+=a[Math.min(j,size-1)]
         for(let i=0;i<size;i++){
           const next=a[Math.min(i+r+1,size-1)]
           b[i]=(sum+edge*(next+a[Math.max(0,i-r-1)]))*inv
           sum+=next-a[Math.max(0,i-r)]
         }
         const swap=a;a=b;b=swap
       }
       for(let i=0;i<size;i++)film[start+i*step]=a[i]
     }
   }
 }
}


function box(sigma){
 if(sigma<.1)return [0,0,1]
 const v=sigma**2/3,r=Math.floor((Math.sqrt(1+12*v)-1)/2)
 const edge=(2*r+1)*(v-r*(r+1)/3)/(2*((r+1)**2-v))
 return [r,edge,1/(2*r+1+2*edge)]
}
export function pupil(m,w,h){
 if(m?.mode!==8)return null
 const sigma=objective(m,w,h).sigma
 const transmission=m.deep?Math.max(0,1-Math.log2(m.deep.entry/m.deep.nm)):1
 return sigma[0]*transmission<.1?null:sigma.map(v=>v*transmission)
}
// The preview uses the very same fractional box taps as the negative.
export function pupilTaps(m,w,h){return pupil(m,w,h)?.flatMap(box)}

// Apply the pupil after all strata are combined. Keep the incoming film
// intact for refocus and the next progressive sample.
export function projectObjective(rgb,w,h,m,mutate=false){
 const sigma=pupil(m,w,h)
 if(!sigma)return rgb
 const target=mutate?rgb:rgb.slice()
 filterObjective(target,w,h,sigma)
 return target
}
