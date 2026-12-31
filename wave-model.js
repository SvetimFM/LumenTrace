// 2D, out-of-plane E, constant permeability. Advance both quadratures
// together. A source pair 180° apart cancels before the detector squares E.
export const courant=.66
export const pitch=35e-9 // metres in the optical table, per base cell
export const lightSpeed=299792458
export const glass=1.52
export const setups={
 slits:'Double slit',lens:'Glass lens',pair:'Twin sources',grating:'Grating',empty:'Open space'
}

// Symmetric even-sized grids have the axis *between* two rows.
export function table(key,w,h){
 const index=new Float32Array(w*h).fill(1),s=w/640
 const sources=[{x:104*s,y:h/2}]
 if(key==='pair')sources.splice(0,1,{x:w*.36,y:h*.35},{x:w*.36,y:h*.65})
 if(key==='lens')sources[0].x=72*s
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=(i+.5)/s,y=(j+.5-h/2)/s
   if(key==='slits'&&Math.abs(x-242)<3&&Math.abs(Math.abs(y)-39)>7||
      key==='grating'&&Math.abs(x-242)<3&&Math.abs(y-32*Math.round(y/32))>5)index[j*w+i]=0
   if(key==='lens'&&Math.hypot(Math.abs(x-280)+112,y)<156)index[j*w+i]=glass
 }
 return {index,sources,span:640*pitch}
}

export function stroke(index,w,h,a,b,r,n){
 const dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy||1
 for(let y=Math.max(0,Math.floor(Math.min(a.y,b.y)-r));y<Math.min(h,Math.max(a.y,b.y)+r);y++)
 for(let x=Math.max(0,Math.floor(Math.min(a.x,b.x)-r));x<Math.min(w,Math.max(a.x,b.x)+r);x++){
   const u=x+.5-a.x,v=y+.5-a.y,t=Math.max(0,Math.min(1,(u*dx+v*dy)/d))
   if((u-t*dx)**2+(v-t*dy)**2<=r*r)index[y*w+x]=n
 }
}

// A cell stores Laplacian weight, inverse damping denominator and complex
// drive. Zero weight and zero denominator encode a vanishing electric field.
// This buffer is material and current only. There is no light in the input.
export function material({index,sources},w,h,phase=0){
 const m=new Float32Array(4*w*h),s=w/640
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const i=y*w+x,n=index[i]
   if(!n)continue
   const edge=Math.max(0,1-Math.min(x,y,w-1-x,h-1-y)/(32*s))
   m[4*i]=courant*courant/(6*n*n)
   m[4*i+1]=1/(1+.32*edge**3/s)
 }
 sources.forEach(({x,y},k)=>{
   const a=k===1?phase*Math.PI/180:0
   const radius=Math.max(.72,s*1.35),cut=4*radius
   for(let j=Math.max(1,Math.floor(y-cut));j<Math.min(h-1,y+cut);j++)
   for(let i=Math.max(1,Math.floor(x-cut));i<Math.min(w-1,x+cut);i++){
     const p=(j*w+i)*4
     const f=m[p]*Math.exp(-.5*((i+.5-x)**2+(j+.5-y)**2)/radius**2)/(radius**2)
     m[p+2]+=Math.cos(a)*f
     m[p+3]+=Math.sin(a)*f
   }
 })
 return m
}
// Keep oscillator phase continuous while the user tunes the frequency.
export function drive(step,period,pulse,cycles=step/period){
 const t=cycles,angle=2*Math.PI*(t%1)
 const amp=pulse?(t>=5?0:Math.sin(Math.PI*t/5)**2):Math.sin(Math.min(1,t/2)*Math.PI/2)**2
 return [Math.cos(angle)*amp,Math.sin(angle)*amp]
}

// A reference solver, also used on devices without WebGPU. The two array
// halves in time are swapped only after all sites have read the old field.
export function reference(w,h){
 let field=new Float32Array(w*h*4),next=field.slice(),cells
 function advance([c,s]){
   const row=w*4
   for(let p=row+4;p<field.length-row-4;p+=4){
     const weight=cells[p],d=cells[p+1]
     if(!d){next.fill(0,p,p+4);continue}
     for(let k=p;k<p+2;k++){
       const u=field[k],old=field[k+2]
       const lap=4*(field[k-4]+field[k+4]+field[k-row]+field[k+row])
        +(field[k-row-4]+field[k-row+4]+field[k+row-4]+field[k+row+4])-20*u
       const src=k===p?c*cells[p+2]-s*cells[p+3]:s*cells[p+2]+c*cells[p+3]
       next[k]=(2*(u-old)+weight*lap+src)*d+old
       next[k+2]=u
     }
   }
   ;[field,next]=[next,field]
 }
 return {set(m,clear=true){cells=m;if(clear){field.fill(0);next.fill(0)}},
   run(drives){for(const v of drives)advance(v)},get field(){return field}}
}

// Store drawn segments in units of the 640-wide bench. Changing the sampling
// grid can then rasterise the original curves again, even after a coarse pass.
export function paint(index,w,h,{a,b,r,n}){
 const scale=w/640,point=({x,y})=>({x:x*scale,y:y*scale})
 stroke(index,w,h,point(a),point(b),r*scale,n)
}
