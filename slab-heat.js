// A paving slab has memory. A constant incident flux of 1 W/m² applied
// for t seconds raises this surface by R(t) kelvin. The wind coefficient
// limits the long-time temperature. Use the age of the input, so that a
// hot patch is free to cool after the source has moved.
const {sqrt,exp,min,max}=Math
const inertia=950
function response(t,h){
 const u=sqrt(t)
 return u/(inertia+h*u)
}
// Compute ∫ exp(-k·t) dR(age+t) over an interval. Integrating in R itself
// removes the singularity at a freshly heated surface. Constant power has
// an exact answer. Otherwise integrate only the part within 18 e-folds
// of the larger endpoint, with eight-point Gauss-Legendre quadrature.
const nodes=[.18343464249565,.52553240991633,.79666647741363,.96028985649754]
const weights=[.36268378337836,.31370664587789,.22238103445337,.10122853629038]
function weighted(age,dt,h,k){
 const back=k<0,extent=min(dt,18/Math.abs(k))
 const lo=response(age+(back?dt-extent:0),h),hi=response(age+(back?dt:extent),h)
 if(!k)return hi-lo
 const mid=(hi+lo)*.5,half=(hi-lo)*.5,base=age+(back?dt:0)
 let sum=0
 for(let i=0;i<4;i++){
   const a=mid-nodes[i]*half,b=mid+nodes[i]*half
   const u=inertia*a/(1-h*a),v=inertia*b/(1-h*b)
   sum+=weights[i]*(exp(-k*(u*u-base))+exp(-k*(v*v-base)))
 }
 return half*sum
}
// The hot bed approaches its target exponentially. Fresh water also
// carries away stored heat at the surface. Use an effective wet layer of
// 4 kJ/(m² K), cooled by the water passing through it (kg/m²/s).
export const washRate=flow=>max(0,flow)*4180/4000
export function slabHeat(age,dt,wind,wash,power,target,delay){
 const h=13+4*wind
 let heat=target?target*weighted(age,dt,h,wash):0
 if(power!==target){
   // At a time t before this interval ends the exponential term is
   // exp(-(dt-t)/delay - wash*t). Factor out its maximum first.
   const peak=exp(-min(wash,1/delay)*dt)
   if(peak>1e-12)heat+=(power-target)*peak*weighted(age,dt,h,wash-1/delay)
 }
 return max(0,heat)
}
