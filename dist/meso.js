// The imaged surface and the representative optical specimen are different
// fields. Carry their common centre through the intervening millimetres.
// Cache the relief and two scratch canvases. No pixel readback or growing
// history of enlarged frames is required.
const {min,max,cos,sin,abs,floor}=Math
function smooth(a,b,x){
 const u=max(0,min(1,(x-a)/(b-a)))
 return u*u*(3-2*u)
}
function sheet(w,h,alpha=false){
 const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas')
 c.width=w;c.height=h
 return c.getContext('2d',{alpha})
}

// Integrate broad shapes and fine ridges in the same tangent plane.
// Height and lamp angles are representative, not measured surface normals.
function relief(side,kind,seed,angle){
 let state=(seed^0x784ac705)>>>0
 const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
 const lattice=Float32Array.from({length:16384},rand)
 function noise(x,y){
   const X=floor(x),Y=floor(y),i=X&127,j=(X+1)&127,k=(Y&127)*128,l=((Y+1)&127)*128
   let u=x-X,v=y-Y
   u*=u*(3-2*u);v*=v*(3-2*v)
   return (lattice[i+k]*(1-u)+lattice[j+k]*u)*(1-v)+(lattice[i+l]*(1-u)+lattice[j+l]*u)*v
 }
 const pitch=rand()*Math.PI,s=sin(pitch),c=cos(pitch)
 const size=side+1,h=new Float32Array(size*size)
 const grain=sheet(side,side,true),specks=grain.createImageData(side,side)
 for(let y=0,p=0;y<size;y++)for(let x=0;x<size;x++,p++){
   const a=(c*x+s*y)/side,b=(c*y-s*x)/side
   const u=noise(a*7,b*6),v=noise(a*23,b*13),f=noise(a*87,b*65)
   let z
   if(kind===0){ // Displaced hexagonal wall network
     const g=a*26+u*1.4+v*.31,j=b*9+noise(b*4,a*6)*.75+v*.15
     const A=abs(g-Math.round(g)),B=abs(j-Math.round(j)),q=1-A-3*B
     const edge=min(.5*abs(q),q>0?.5-A:A)
     z=.35*u+.17*v+.11*f+.115*smooth(0,.08,edge)-.09*smooth(.11,.29,edge)
   }else if(kind===1){ // Twisted filament bundles
     const g=a*16+.65*u+.1*v
     z=.45*abs(sin(g*3.14))+.04*sin(g*43+b*28)+.17*noise(g*7,b*22)+.14*f
   }else if(kind===2){ // Facets, intersecting fracture planes
     z=.78*abs(u+v*.25-.56)+.27*abs(v-f*.23-.4)+.13*f
   }else if(kind===3){ // Capillary ripples
     z=.54*u+.22*sin(6*u+a*13+b*23)+.09*sin(12*u-8*v+b*17)+.02*f
   }else if(kind===4){ // Scalloped cuticle with cross ribs
     const g=a*24+.4*u
     z=.25*u+.17*v+.18*abs(sin(b*64+sin(g*3.14)+v))+.045*sin(38*g)+.06*f
   }else{ // Warm terraces, polished grooves or rough metal grains
     z=kind===5?.34*u+.15*v+.11*f+.09*sin(47*u+5*v):
       kind===6?.32*u+.08*v+.16*noise(a*215,b*7)+.04*f:
       .36*u+.22*v+.17*f+.06*noise(a*324,b*149)
   }
   h[p]=z
   if(x<side&&y<side){
     const grainShade=(kind===3?18:52)*(f-.5)+34*(rand()-.5),i=4*(x+y*side)
     specks.data[i]=specks.data[i+1]=specks.data[i+2]=grainShade>0?255:0
     specks.data[i+3]=2*abs(grainShade)
   }
 }
 grain.putImageData(specks,0,0)
 const dst=sheet(side,side,true),rgba=dst.createImageData(side,side),data=rgba.data
 const lamp=angle*Math.PI/180,dx=cos(lamp),dy=sin(lamp),gain=side*.031
 for(let y=0,i=0;y<side;y++)for(let x=0;x<side;x++,i+=4){
   const p=y*size+x,nx=(h[p]-h[p+1])*gain,ny=(h[p]-h[p+size])*gain
   const diffuse=(dx*nx+dy*ny+.54)/Math.sqrt(1+nx*nx+ny*ny)
   const highlight=smooth(.87,1,diffuse)**2
   // Represent the light modulation with translucent black or white.
   // Source-over then preserves the surface's own hue.
   const shade=54*(diffuse-.41)+27*highlight+11*(rand()-.5)
   data[i]=data[i+1]=data[i+2]=shade>0?255:0;data[i+3]=2*abs(shade)
 }
 dst.putImageData(rgba,0,0)
 return {body:dst.canvas,grain:grain.canvas}
}

// A short overlap around the edge of the next field. Match the zoom
// direction on axis and ease to the outermost available sample at the rim.
// Two separable draws avoid seams and repeated or reflected image tiles.
function stretch(ctx,source,r,horizontal){
 const {width:w,height:h}=ctx.canvas
 const length=horizontal?w:h,extent=horizontal?source.width:source.height
 const n=min(length,32)
 let last=0,edge=0
 for(let i=1;i<=n;i++){
   const end=Math.round(length*i/n),u=end*2/length-1,d=abs(u)*r-.5
   const f=d<0?u*r:Math.sign(u)*(.5+d/(1+2*d*(r-1)/(r-.5)))
   const next=i===n?extent:extent*(.5+.5*f)
   if(horizontal)ctx.drawImage(source,edge,0,next-edge,source.height,last,0,end-last,h)
   else ctx.drawImage(source,0,edge,source.width,next-edge,0,last,w,end-last)
   last=end;edge=next
 }
}

// Supply stable macro and slide snapshots and, optionally, an optical
// render at 4x the slide field width. t is the fraction of log travel.
export function mesoBridge(macro,slide,{material=0,seed=0,startNm,endNm,wide,angle=135}={}){
 const range=Math.log2(startNm/endNm)
 const stops=Number.isFinite(range)&&range>1e-6?min(16,range):0
 const lamp=Number.isFinite(angle)?angle:135
 // Bake before the animation clock starts. A low-resolution live slide
 // uses a smaller atlas, while exports retain the same physical pattern.
 const side=min(544,max(320,slide.width,slide.height))
 const plate=stops?relief(side,material,seed,lamp):null
 let apron,detail
 return function draw(ctx,t){
   const {width:w,height:h}=ctx.canvas
   const z=t*stops,left=stops-z
   ctx.save()
   ctx.resetTransform()
   ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.imageSmoothingEnabled=true
   function crop(src,zoom){
     const a=src.width/zoom,b=src.height/zoom
     ctx.drawImage(src,(src.width-a)*.5,(src.height-b)*.5,a,b,0,0,w,h)
   }
   function incoming(src,width,alpha){
     if(alpha<=0)return
     ctx.globalAlpha=alpha
     if(width<=1)crop(src,1/width)
     else{
       if(!apron||apron.canvas.width!==w||apron.canvas.height!==h)apron=sheet(w,h)
       const ratio=1+(width-1)/(1+2*(width-1))
       stretch(apron,src,ratio,true)
       stretch(ctx,apron.canvas,ratio,false)
     }
   }
   // A genuine wider render and the specimen share the same coordinate
   // system. Preserve the slide's full pixel density over that overlap.
   function inset(){
     if(!detail||detail.canvas.width!==w||detail.canvas.height!==h)detail=sheet(w,h,true)
     const f=2**(-left),a=w*f,b=h*f,p=(w-a)/2,q=(h-b)/2
     detail.globalCompositeOperation='source-over'
     detail.clearRect(0,0,w,h)
     detail.drawImage(slide,p,q,a,b)
     detail.globalCompositeOperation='destination-in'
     const margin=min(.18,left*.5)
     for(const mask of [detail.createLinearGradient(p,0,p+a,0),detail.createLinearGradient(0,q,0,q+b)]){
       mask.addColorStop(0,'transparent');mask.addColorStop(margin,'black')
       mask.addColorStop(1-margin,'black');mask.addColorStop(1,'transparent')
       detail.fillStyle=mask;detail.fillRect(0,0,w,h)
     }
     ctx.globalAlpha=smooth(2,1.1,left)
     ctx.drawImage(detail.canvas,0,0)
   }
   if(!(t>0)||t>=1)crop(t>=1?slide:macro,1)
   else if(stops===0){
     crop(macro,1)
     incoming(slide,1,smooth(0,1,t))
   }else{
     const hasWide=wide&&stops>2
     const visible=!hasWide||left>1.5
     if(visible)crop(macro,2**z)
     const mix=smooth(0,min(1.2,stops*.5),z)*smooth(0,min(2,stops*.6),left)*min(1,stops*.5)
     if(visible&&mix>.001){
       function band(src,zoom,opacity,cx=.5,cy=.5){
         const scale=src.width/(zoom*max(w,h)),sw=w*scale,sh=h*scale
         ctx.globalAlpha=opacity*mix
         ctx.drawImage(src,src.width*cx-sw/2,src.height*cy-sh/2,sw,sh,0,0,w,h)
       }
       // A single set of walls, grooves or grains. Only the unresolved
       // surface roughness adds fresh frequencies at smaller fields.
       const local=4.4-left
       if(local>0)band(plate.body,2**local,.88*smooth(0,.85,local))
       const n=floor(z),a=smooth(0,1,z-n)
       for(const k of [n-1,n]){
         band(plate.grain,1.14*2**(z-k),k===n?a:1-a,.5+.059*sin(k*2.4),.5+.059*cos(k*2.4))
       }
     }
     if(hasWide){
       incoming(wide,2**(left-2),smooth(min(3.2,stops),1.5,left))
       if(left<2)inset()
     }else incoming(slide,2**left,smooth(min(1.9,stops),0,left))
   }
   ctx.restore()
 }
}
