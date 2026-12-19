// Read a 36 mm patch along the selected ray while the pick worker has the
// district resident. This transient probe never enters the viewfinder film.
// A trimmed mean limits the influence of glints and rare high-energy paths.
export function spotMeter(e,pack,hit){
 if(!pack||pack[1]!==6||pack[1084]||hit[0]===-2||!(hit[1]>.002))return 0
 const [x,y,z]=[0,1,2].map(i=>hit[2+i]-pack[30+i])
 const range=Math.hypot(x,y,z)
 if(!(range>.002&&range<550))return 0
 const p=pack.slice()
 p[27]=Math.atan2(x,z);p[28]=-Math.atan2(y,Math.hypot(x,z))
 p[33]=86;p[34]=1e9;p[35]=range;p[47]=0
 p[45]=36*.086/range;p[46]=p[45]*.75
 p[1032]=Math.min(4,p[1032])
 try{
   e.set(p)
   const rgb=e.batch(8,6,0,6,0,4),ys=[]
   for(let i=0;i<rgb.length;i+=3)ys.push((.2126*rgb[i]+.7152*rgb[i+1]+.0722*rgb[i+2])/4)
   ys.sort((a,b)=>a-b)
   const mean=ys.slice(5,-5).reduce((a,b)=>a+b,0)/38
   return Number.isFinite(mean)?Math.max(-1.5,Math.min(3,Math.log2(.12/Math.max(mean,.0001)))):0
 }finally{e.set(pack)}
}
