// The footprint of planted ground is compiled on the mesh worker. A bit
// says whether a half-metre square can hold roots. Four 16-bit words
// travel in the existing solid record, independent of resolution or time.
// Complete squares merge without moving a single seed in the child cells.
import {lotSeed} from './architecture.js?v=a24778a34563'
import {grounds} from './facts.js?v=a24778a34563'
import {pierUV,shop,inVerge} from './pier-site.js?v=a24778a34563'
import {phenology} from './canopy.js?v=a24778a34563'
import {paved} from './pavement.js?v=a24778a34563'
import {lawnOn,lawnWord,tall,worn,isBed} from './verdure.js?v=a24778a34563'
import {polyBounds,covered} from './habitat.js?v=a24778a34563'

const {ceil,floor,abs,min,max}=Math
const cache=new WeakMap()

// Tangent vectors transform forward. The gradients of the rest chart
// (including its normal) transform by the inverse transpose instead.
export function grassShear({time=0,wind=0}){
 return .12*min(2.5,max(0,wind))*(.43+.55*Math.sin(2.1*time)+.22*Math.sin(4.639*time))
}
export function grassPoint([x,y,z],shear){
 const bend=shear*(y-.002)
 return [x+bend,y,z-.39*bend]
}
export function grassGradient([x,y,z],shear){
 return [x,y-shear*(x-.39*z),z]
}
export function grassNormal(n,shear){
 const g=grassGradient(n,shear),length=Math.hypot(...g)
 return g.map(v=>v/length)
}
export const grassSite=site=>site.type===9&&site.theme===129&&site.instance!=null

function quad(x,z,w,l,c,s){
 const X=w*c,Z=-w*s,u=l*s,v=l*c
 return [x-X-u,z-Z-v,x+X-u,z+Z-v,x+X+u,z+Z+v,x-X+u,z-Z+v]
}
// Whether a 4 m tile around this point touches the site of the pier.
const besidePier=(x,z)=>inVerge(...pierUV(x,z),-Math.SQRT2*2)
function areas(g,s,paths){
 const {ox=0,oz=0}=g
 const wild=g.wild&&!g.ground
 const source=g.green.filter(([tag])=>tag!=='sand').map(([,p])=>p)
 if(wild)source.push([-302,-302,302,-302,302,302,-302,302])
 if(!source.length||g.ground)return
 // Rasterize horizontal spans directly into the pair of words for a
 // 4 m tile. Clip the working set to the maximum local survey extent.
 let x0=640,z0=640,x1=-640,z1=-640
 for(const p of source)for(let i=0;i<p.length;i+=2){
   x0=min(x0,p[i]);x1=max(x1,p[i])
   z0=min(z0,p[i+1]);z1=max(z1,p[i+1])
 }
 const i0=floor((max(-640,x0)+ox)/4),j0=floor((max(-640,z0)+oz)/4)
 const w=ceil((min(640,x1)+ox)/4)-i0,h=ceil((min(640,z1)+oz)/4)-j0
 if(!(w>0&&h>0))return
 const masks=new Uint32Array(w*h*2),xc=4*i0-ox,zc=4*j0-oz
 function span(j,x,X,clear){
   const row=floor(j/8)*w*2+((j>>2)&1),shift=(j&3)<<3
   for(let i=x>>3;i<=((X-1)>>3);i++){
     const bits=((255<<max(0,x-8*i))&(255>>>max(0,8*(i+1)-X)))<<shift
     const k=row+2*i
     if(clear)masks[k]&=~bits
     else masks[k]|=bits
   }
 }
 // Where the edges of an outline cross each row, and how many do.
 let most=16,lines=new Float64Array(8*h*most)
 const crossed=new Uint16Array(8*h)
 function cross(j,x){
   if(crossed[j]===most){
     const wide=new Float64Array(16*h*most)
     for(let k=0;k<8*h;k++)wide.set(lines.subarray(k*most,(k+1)*most),2*k*most)
     lines=wide;most*=2
   }
   // From the left to the right.
   let k=j*most+crossed[j]++
   for(;k>j*most&&lines[k-1]>x;k--)lines[k]=lines[k-1]
   lines[k]=x
 }
 function paint(p,clear=true){
   let top=1e9,bottom=-1e9,left=1e9,right=-1e9
   for(let i=0;i<p.length;i+=2){
     left=min(left,p[i]);right=max(right,p[i])
     top=min(top,p[i+1]);bottom=max(bottom,p[i+1])
   }
   if(right<xc-.25||left>xc+w*4+.25)return
   const begin=max(0,ceil((top-zc)*2-.5)),end=min(h*8,ceil((bottom-zc)*2-.5))
   for(let a=p.length-2,b=0;b<p.length;a=b,b+=2){
     const from=p[a+1],to=p[b+1]
     for(let j=max(begin,floor((min(from,to)-zc)*2-.5)),last=min(end-1,ceil((max(from,to)-zc)*2-.5));j<=last;j++){
       const z=zc+(j+.5)*.5
       if((from>z)!==(to>z))cross(j,2*(p[a]-xc+(p[b]-p[a])*((z-from)/(to-from))))
     }
   }
   for(let j=begin;j<end;j++){
     for(let i=j*most,to=i+crossed[j];i<to;i+=2){
       const x=max(0,ceil(lines[i]-.5)),X=min(8*w,ceil(lines[i+1]-.5))
       if(x<X)span(j,x,X,clear)
     }
     crossed[j]=0
   }
 }
 for(const p of source)paint(p,false)
 for(const [tag,p] of g.green)if(tag==='sand')paint(p)
 for(const [,p] of g.water)paint(p)
 for(const [,p,y] of grounds(g))if(!(y>.27))paint(p)
 for(const {tx,w:width} of paths)for(const {x,z,l,a} of tx){
   const b=Math.sin(a),c=Math.cos(a)
   paint(quad(x+b*l*.5,z+c*l*.5,.56*width+.16,l*.5+.62,c,b))
 }
 let unpaved
 if(g.version>=2){
   for(const {p} of worn(g))paint(p)
   for(const q of g.green)if(isBed(q))paint(q[1])
   // The pier brings its own boards and its own verge along them.
   if(s.key==='seattle')unpaved=masks.slice()
   for(const p of paved(g,paths))paint(p)
 }
 // Avoid blades hanging over polygon edges, including the water line.
 // Intersect the four neighbours of each candidate. A pair holds the
 // lower and upper four rows of an 8 x 8 bit image.
 function erode(masks){
   const core=masks.slice()
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const index=2*(i+w*j)
     for(let a=0;a<2;a++){
       const k=index+a,bits=masks[k]
       if(!bits)continue
       const before=a?masks[k-1]:masks[k-2*w+1]
       const after=a?masks[k+2*w-1]:masks[k+1]
       const left=i?masks[k-2]:0,right=i+1<w?masks[k+2]:0
       core[k]=bits&((bits<<8)|(before>>>24))&((bits>>>8)|(after<<24))&
         ((bits<<1&0xfefefefe)|(left>>>7&0x01010101))&
         ((bits>>>1&0x7f7f7f7f)|(right<<7&0x80808080))
     }
   }
   return core
 }
 const core=erode(masks)
 // One leaf bounds a block of adjacent masks. Omit empty rows at the
 // edges and keep complete rectangles inline. Sparse blocks share the
 // district allocation. Offsets count four-word masks after the bounds.
 const tiles=[],words=[]
 // Resolve the thin boardwalk verge to an eighth of a metre. Broad
 // municipal polygons retain their surveyed mask. The high precision
 // cost belongs only to the narrow interface with the actual hardscape.
 if(s.key==='seattle'){
   // Shrink independently so restoring a park cannot also restore
   // an adjacent footpath cell on the far side of the cut.
   const park=unpaved?erode(unpaved):core
   function reserved(u,v){
     if(abs(u)<1.27&&v> -41.17&&v<.16)return true
     if(u>.84&&u<shop.back+.17&&v>shop.right-.17&&v<shop.left+.17)return true
     return u>1.05&&u<1.88&&v<-3.9&&v> -34.1&&abs(v+5-14*Math.round((v+5)/14))<1.10
   }
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const k=2*(i+w*j)
     if(!(park[k]|park[k+1]))continue
     const x=xc+4*i,z=zc+4*j
     if(!besidePier(x+ox+2,z+oz+2))continue
     const offset=-1-words.length/4
     let n=0
     for(let b=0;b<4;b++)for(let a=0;a<4;a++){
       for(let row=0;row<8;row+=2){
         let mask=0
         for(let l=0;l<16;l++){
           const X=a*8+(l&7),Z=b*8+row+(l>>3)
           const bit=1<<((X>>2)+8*((Z>>2)&3))
           if(!(park[k+(Z>>4)]&bit))continue
           const [u,v]=pierUV(x+ox+(X+.5)*.125,z+oz+(Z+.5)*.125)
           // A tile can straddle the path. Restore only those eighth-metre
           // squares whose entire footprint clears the edge of the paving.
           if(!(core[k+(Z>>4)]&bit)&&!inVerge(u,v,.09))continue
           if(!reserved(u,v)){
             mask|=1<<l
             n++
           }
         }
         words.push(mask)
       }
     }
     if(n)tiles.push([x+2,z+2,2,2,offset,4,1])
     else words.length-=64
     core[k]=core[k+1]=0
   }
 }
 const group=g.field==='alpine'?8:4
 for(let v=0;v<h;v+=group)for(let u=0;u<w;u+=group){
   let left=w,top=h,right=-1,bottom=-1,filled=0
   for(let j=v;j<min(h,v+group);j++)for(let i=u;i<min(w,u+group);i++){
     const k=2*(i+w*j)
     if(!(core[k]|core[k+1]))continue
     left=min(left,i);right=max(right,i);top=min(top,j);bottom=max(bottom,j)
     if(core[k]===4294967295&&core[k+1]===4294967295)filled++
   }
   if(right<left)continue
   const nx=right-left+1,nz=bottom-top+1
   const x=xc+4*left+2*nx,z=zc+4*top+2*nz
   if(filled===nx*nz)tiles.push([x,z,2*nx,2*nz,65535,0,0])
   else{
     const offset=-1-words.length/4
     for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
       const k=2*(i+w*j),low=core[k],high=core[k+1]
       words.push(low&65535,low>>>16,high&65535,high>>>16)
     }
     tiles.push([x,z,2*nx,2*nz,offset,nx,3])
   }
 }
 return {tiles,words:Float32Array.from(words)}
}

export function meadow(g,s,paths){
 const previous=cache.get(g)
 if(previous?.key===s.key)return previous.data
 const data=areas(g,s,paths)??{tiles:[]}
 cache.set(g,{data,key:s.key})
 return data
}
export function seedGrass(A,g,s,{tiles,words},stats){
 if(!tiles.length)return
 const {leaf,fall}=phenology(s.date,[g.lat??45,g.lon])
 const green=.18+leaf*(.82-.58*fall)
 const instance=lotSeed(s.seed,0,0,7543)
 // The lawns of a mapped city are mown, its scrub is not.
 const mown=g.version>=2&&!g.wild?lawnWord(lawnOn(g,s.date)):0,rough=mown?polyBounds(g.green.filter(tall)):[]
 for(const [x,z,w,l,a,b,shift] of tiles){
   const q=[x,.002,z,9,w,.154,l,a,b,mown&&!covered(rough,x,z,0)?mown:green,129,shift,0,0,0,0]
   q.instance=instance
   A.push(q)
 }
 stats.grass=tiles.length
 stats.maskBytes=words.byteLength
}
