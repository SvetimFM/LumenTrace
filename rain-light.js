// Incident radiance beyond the pane, in linear RGB. The whole forward
// hemisphere is visible in refraction. Concentrate texels on the optical
// axis, without making the lookup depend on camera pose, lens or focus.
const {PI,tan,atan,round,max,min,sin,cos,abs,exp}=Math
const W=800,H=560,DX=.24,DY=.20
const slopes=(n,k)=>Float64Array.from({length:n},(_,i)=>k*tan(PI*((i+.5)/n-.5)))
const X=slopes(W,DX),Y=slopes(H,DY)
const col=x=>round(W*(.5+atan(x/DX)/PI))
const row=y=>round(H*(.5+atan(y/DY)/PI))
const sq=x=>x*x
const clamp=x=>max(0,min(x,1))

function scenery(a,seed,dawn){
 let state=seed|0
 const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)>>>8)/16777216
 const horizon=dawn?-.013:-.019,bank=row(horizon)
 const sunX=.044,sunY=.025
 // Sky radiance, then successively nearer layers of atmospheric haze.
 for(let j=bank;j<H;j++){
   const y=Y[j],low=1/(1+5*y),t=low*low
   for(let i=0,p=j*W*3;i<W;i++,p+=3){
     const x=X[i]
     if(dawn){
       const glow=.83/(1+81*(sq(x-sunX)+sq(y-sunY)))
       a[p]=.054+.46*t+glow
       a[p+1]=.122+.16*t+glow*.6
       a[p+2]=.245+.035*t+glow*.16
     }else{
       const glow=.16/(1+49*sq(x+.046)+116*sq(y))
       a[p]=.004+.048*t
       a[p+1]=.008+.12*t+glow
       a[p+2]=.019+.235*t+glow*.96
     }
   }
 }
 function rect(x,y,w,h,color,scale=1){
   const l=col(x),r=col(x+w),b=row(y),t=row(y+h)
   for(let j=b;j<t;j++)for(let p=3*(j*W+l);p<3*(j*W+r);p+=3){
     a[p]=color[0]*scale;a[p+1]=color[1]*scale;a[p+2]=color[2]*scale
   }
 }
 // Each lamp has a finite angular radius and a small scattering halo in
 // the distant air. The aperture integration itself belongs to the camera.
 function lamp(x,y,r,color){
   const l=col(x-r*10),u=col(x+r*10),b=row(y-r*10),t=row(y+r*10)
   for(let j=b;j<t;j++){
     const z=sq((Y[j]-y)/r)
     for(let i=l,p=3*(j*W+l);i<u;i++,p+=3){
       const q=z+sq((X[i]-x)/r)
       const w=clamp(1.45-q)+.085/sq(1+.16*q)
       a[p]+=w*color[0];a[p+1]+=w*color[1];a[p+2]+=w*color[2]
     }
   }
 }
 if(!dawn){
   // Two banks of lit towers. Leave a gap for the last light of day.
   const ink=[.002,.006,.012],amber=[5.6,1.32,.16],ice=[.19,3.8,5.8]
   for(let k=0;k<2;k++)for(let x=-1.2;x<1.2;){
     const w=(.008+random()*.046)*(1+k*.35)
     const h=(.047+.32*random())*min(1,.055+4*abs(x+.021+w*.5))
     const tone=.3+.7*random(),fog=(k?.025:.2)+max(0,abs(x)-.5)*.54
     const wall=[.009*tone+fog*.054,.026*tone+fog*.22,.051*tone+fog*.31]
     rect(x,horizon,w,h,wall)
     rect(x,horizon,w*.18,h,wall,.51)
     rect(x+w*.18,horizon,w*.03,h,wall,1.6)
     rect(x+w*.085,horizon+h,w*.3,h*.024,wall)
     if(k&&w>.052){
       rect(x+w*.78,horizon+h,.0018,.017,ink)
       lamp(x+w*.78,horizon+h+.017,.0018,[1.4,.03,.008])
     }
     if(h>.12&&random()<.6)rect(x+w*.27,horizon+h,w*.5,h*.08,wall)
     const tint=random()<.55?[.25,.14,.059]:[.047,.139,.17]
     for(let y=horizon+.004;y<horizon+h-.003;y+=.0055){
       for(let u=x+.002;u<x+w-.003;u+=.0045){
         if(random()<.66)continue
         const energy=.18+2*random()**4
         rect(u,y,energy>.58?.0026:.0037,.0018,tint,energy)
       }
     }
     x+=w+.002
   }
   // A suspension span and receding lamps across the water.
   rect(-.195,horizon,.39,.004,ink)
   const deck=x=>-.008+x*.048
   const catenary=x=>.012+2.78*sq(x+.011)
   for(const x of [-.205,.183]){
     rect(x-.011,horizon,.022,.21,ink)
     rect(x-.013,.123,.026,.006,ink)
     rect(x+.005,horizon,.002,.21,[.032,.134,.183])
     lamp(x,.193,.0035,[2,.042,.004])
   }
   for(let x=-.204;x<.184;x+=.0115){
     rect(x,deck(x),.00115,catenary(x)-deck(x),ink)
     lamp(x,catenary(x),.001,[.52,.37,.19])
   }
   for(let i=col(-.205);i<col(.183);i++){
     const x=X[i],h=catenary(x)
     rect(x,deck(x)-.004,X[i+1]-x,.0048,ink)
     rect(x,h,X[i+1]-x,.0016,ink)
   }
   for(let x=-.31;x<.35;x+=.015+random()*.011){
     const r=.001+.002*random()
     lamp(x,deck(x)+.002,r,x>.004?amber:ice)
   }
   for(const [x,y,r,color] of [
     [-.117,.05,.004,amber],[-.068,.014,.005,[.7,6.7,10]],
     [.013,.004,.0024,[5.6,.1,.015]],[.055,.022,.0054,[14,5.5,.8]],
     [.087,.008,.0042,[10,.29,.04]],[.146,.064,.007,ice],
     [.27,.038,.009,amber],[-.331,.08,.008,ice]
   ]){
     rect(x-.001,deck(x),.002,y-deck(x),ink)
     lamp(x,y,r,color)
   }
 }else{
   // Backlit mountain silhouettes. Each ridge occludes the more distant
   // layers and receives a different amount of forward-scattered sunlight.
   const haze=Y.map(y=>1+sq((y-horizon)*69))
   for(let k=0;k<4;k++){
     for(let i=0;i<W;i++){
       const x=atan(X[i]),d=abs(x-sunX),t=min(.55,max(0,d-.014*k))
       let h=.009-.009*k
       for(let m=1;m<128;m*=2)h+=(.014+t)*(.124+.068*sin(x*19*m+k*3.97+m*.9))/m
       const light=1/(1+sq(8*d)),f=(4-k)/4
       const r=.012+f*f*(.056+.84*light),g=.018+f*f*(.058+.29*light),b=.033+f*f*(.096+.043*light)
       const top=row(h+(.0005+.001*k)*random()),falloff=sq(d*13)
       for(let j=bank,p=3*(j*W+i);j<top;j++,p+=3*W){
         const mist=1/(haze[j]+falloff)
         a[p]=r+.17*mist;a[p+1]=g+.083*mist;a[p+2]=b+.044*mist
       }
     }
   }
   lamp(sunX,sunY,.008,[16,11,4])
 }
 lake(a,random,horizon,dawn?.64:.43)
 if(dawn){
   // Near bank. Boughs thin out towards the crown of each conifer.
   const shore=x=>-.078-.12*exp(-sq((x-.09)/.16))+.023*sin(x*11)+.06*abs(x)
   const dark=[.004,.012,.017]
   for(let i=0;i<W;i++){
     const top=row(shore(atan(X[i]))+.009*random())
     for(let j=0,p=i*3;j<top;j++,p+=W*3){
       a[p]=dark[0];a[p+1]=dark[1];a[p+2]=dark[2]
     }
   }
   for(const [x,y] of [[-.48,.17],[-.36,.19],[-.28,.31],[-.21,.14],[-.139,.155],[-.092,.091],[.28,.07],[.34,.25],[.44,.16]]){
     const base=shore(atan(x)),h=y-base
     rect(x-h*.009,base,h*.018,h,dark)
     for(let t=.02;t<1;t+=.008+.021*random())for(const side of [-1,1]){
       const span=h*(.01+t*(.15+.17*random())),bend=random()*.36
       for(let v=0;v<1;v+=.028){
         const dy=span*v*(bend+.18*v)
         rect(x+span*side*v,y-h*t-dy,h*.008,h*(.005+.036*random()),dark)
       }
     }
   }
 }
}

// Perturb the distant reflection with ripples coherent along the horizon.
// The local derivative of the projection converts slope changes to texels.
function lake(a,random,horizon,albedo){
 const bank=row(horizon)
 const sine=X.map(x=>sin(x*79)+.42*sin(x*417)),cosine=X.map(x=>cos(x*79)+.42*cos(x*417))
 const dx=X.map(x=>W/(PI*DX*(1+sq(x/DX))))
 for(let j=0;j<bank;j++){
   const depth=horizon-Y[j],ripple=min(.11,.002+depth*.32),phase=random()*6.28
   const shear=random()-.5,c=cos(phase),s=sin(phase),k=albedo/(.99+3*depth)
   const y=horizon+depth,base=row(y),dy=H/(PI*DY*(1+sq(y/DY)))
   for(let i=0,p=j*W*3;i<W;i++,p+=3){
     const wave=sine[i]*c+cosine[i]*s
     const v=max(bank,min(H-1,base+round(dy*ripple*wave)))
     const u=max(0,min(W-1,i+round(dx[i]*ripple*(.18*wave+shear))))
     const q=3*(v*W+u)
     a[p]=.004+k*a[q];a[p+1]=.009+k*a[q+1];a[p+2]=.016+k*a[q+2]
   }
 }
}

function studio(a){
 // Cyan softbox, a narrow strip and a copper sweep on black velvet.
 const az=X.map(atan),el=Y.map(atan)
 for(let j=0;j<H;j++)for(let i=0,p=j*W*3;i<W;i++,p+=3){
   const x=az[i],y=el[j],k=x-.49*y
   const blue=k<-.018?clamp((-k-.018)*104)*exp(-7*abs(k+.052)-3*abs(y)):0
   const strip=clamp((.012-abs(k+.071))*460)
   const red=k>.024?clamp((k-.024)*90)*exp(-6*abs(k-.05)-4*abs(y)):0
   const width=.007-abs(y-.15*x+.042)
   const glint=width>0?clamp(width*800)*exp(-13*abs(x-.069)):0
   a[p]=.003+.008*blue+.18*strip+.86*red+6*glint
   a[p+1]=.005+.25*blue+1.36*strip+.048*red+1.6*glint
   a[p+2]=.014+.62*blue+2.74*strip+.017*red+.53*glint
 }
}

// Keep one field resident between exposures. No per-frame uploads when
// just the liquid moves. The fixed studio rig is independent of the seed.
let previous
export function rainLight(index=0,seed=13130){
 if(index===2)seed=0
 if(previous&&previous.index===index&&previous.seed===seed)return previous.field
 const field=new Float32Array(W*H*3)
 if(index===2)studio(field)
 else scenery(field,seed,index===1)
 previous={index,seed,field}
 return field
}

// Supplemental angular integral for direct, near-normal paths. Each
// aperture chord spans source texels of unequal solid angle. Integrate in
// slope space (the entrance pupil projected onto the focus plane), using
// the actual slope width of every texel. The full-resolution radiance
// ahead of this cache remains available to every refracted ray.
const pitch=.0016,cols=200,rows=144
const edgeX=Float64Array.from({length:W+1},(_,i)=>DX*tan(PI*(i/W-.5)))
const edgeY=Float64Array.from({length:H+1},(_,i)=>DY*tan(PI*(i/H-.5)))
function horizontal(a){
 const sums=new Float32Array(a.length)
 // The largest supported pupil radius is .475. Start the prefix just
 // outside all possible queries to avoid excess range near the horizon.
 for(let j=0;j<H;j++){
   for(let i=col(-.66)-1,p=3*(j*W+i);i<=col(.66);i++,p+=3){
     const dx=edgeX[i+1]-edgeX[i]
     sums[p+3]=sums[p]+dx*a[p]
     sums[p+4]=sums[p+1]+dx*a[p+1]
     sums[p+5]=sums[p+2]+dx*a[p+2]
   }
 }
 return sums
}

let look
function aperture(a,sums,out,r,blades){
 // Subtexel chord endpoints. A pitch is exactly 32 entries in this
 // table. This avoids two inverse tangents per texel on every dial move.
 const step=pitch/32,middle=13000
 if(!look){
   look=new Uint16Array(2*middle)
   for(let i=0;i<look.length;i++)look[i]=Math.floor(W*(.5+atan((i-middle)*step/DX)/PI))
 }
 const iris=[]
 if(blades>=3)for(let j=0;j<blades;j++){
   const t=2*PI*j/blades
   // Moving a ray's origin right turns it left toward the focus plane.
   // The inversion matters for odd blade counts.
   iris.push([-r*cos(t),-r*sin(t)])
 }
 const bottom=iris.length?min(...iris.map(v=>v[1])):-r
 const top=iris.length?max(...iris.map(v=>v[1])):r
 const start=-(cols-1)*.5*pitch
 for(let y=0;y<rows;y++){
   const center=pitch*(y-(rows-1)*.5)
   const p0=a.length+y*3*cols
   let area=0
   for(let j=row(center+bottom)-1;j<=row(center+top);j++){
     const low=max(bottom,edgeY[j]-center),high=min(top,edgeY[j+1]-center)
     if(high<=low)continue
     const h=(high+low)*.5,dy=high-low
     let left=r,right=-r
     if(iris.length){
       let v=iris.at(-1)
       for(const w of iris){
         if((v[1]>h)!==(w[1]>h)){
           const cut=v[0]+(h-v[1])*(w[0]-v[0])/(w[1]-v[1])
           left=min(left,cut);right=max(right,cut)
         }
         v=w
       }
     }else{right=Math.sqrt(max(0,r*r-h*h));left=-right}
     const l=middle+round((start+left)/step),u=middle+round((start+right)/step)
     if(l>=u)continue
     area+=dy*(u-l)*step
     const base=3*j*W
     for(let i=0,p=p0;i<cols*32;i+=32,p+=3){
       const li=look[l+i],ri=look[u+i]
       const dl=(l+i-middle)*step-edgeX[li],dr=(u+i-middle)*step-edgeX[ri]
       const q=base+3*li,t=base+3*ri
       out[p]+=dy*(sums[t]-sums[q]+dr*a[t]-dl*a[q])
       out[p+1]+=dy*(sums[t+1]-sums[q+1]+dr*a[t+1]-dl*a[q+1])
       out[p+2]+=dy*(sums[t+2]-sums[q+2]+dr*a[t+2]-dl*a[q+2])
     }
   }
   for(let p=p0;p<p0+cols*3;p++)out[p]=max(0,out[p]/area)
 }
}

export function rainPupil(s){
 const a=rainLight(s.lightField,s.seed),blades=s.blades||0
 const radius=.0005*min(s.lens,950*s.focus)/(s.stop*s.focus)
 if(previous.radius===radius&&previous.blades===blades)return previous.pupil
 const pupil=new Float32Array(a.length+cols*rows*3)
 pupil.set(a)
 if(radius<.0008){
   // Vanishing aperture. Interpolate the unfiltered angular field.
   for(let y=0,p=a.length;y<rows;y++){
     const v=H*(.5+atan((y-71.5)*pitch/DY)/PI)-.5,t=v%1
     for(let x=0;x<cols;x++){
       const u=W*(.5+atan((x-99.5)*pitch/DX)/PI)-.5,f=u%1
       let q=3*(Math.floor(u)+W*Math.floor(v))
       for(let k=0;k<3;k++,q++,p++)pupil[p]=(1-t)*((1-f)*a[q]+f*a[q+3])+t*((1-f)*a[q+3*W]+f*a[q+3*W+3])
     }
   }
 }else aperture(a,previous.prefix??=horizontal(a),pupil,radius,blades)
 Object.assign(previous,{radius,blades,pupil})
 return pupil
}
