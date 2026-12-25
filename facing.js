import {halfSizes} from './stage.js?v=e4181a4310c5'
import {sculpture,TEXT_FORM} from './lettering.js?v=e4181a4310c5'
import {frameBasis,lensCentre} from './spatial.js?v=e4181a4310c5'
// The side of an object that is turned to the camera, without a ray: where
// the line from the lens to its middle enters it.
const {abs,acos,cos,sin,hypot,PI,max,min}=Math
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const face=(x,y,z,b)=>{const n=hypot(x,y,z);return [x/n,y/n,z/n,b]}
const around=(n,f,start=0)=>Array.from({length:n},(_,j)=>{const a=start+j*2*PI/n;return f(cos(a),sin(a))})
// The studios cut their solids with planes. Same numbers as in render.c.
const cut=[null,
 [...around(3,(x,z)=>face(x,0,z,.45)),face(0,1,0,.88),face(0,-1,0,.88)],
 [...around(4,(x,z)=>face(x,0,z,.64)),face(0,1,0,.64),face(0,-1,0,.64),...around(4,(x,z)=>face(x,0,z,.884),PI/4)],
 [...around(8,(x,z)=>face(x,.68,z,.74)),...around(8,(x,z)=>face(x,-1.15,z,.64)),face(0,1,0,.48),face(0,-1,0,.79)]
]
const block=h=>h.flatMap((b,i)=>[1,-1].map(k=>[0,1,2].map(j=>i===j?k:0).concat(b)))
export function facing(s,o){
 const eye=lensCentre(s),street=s.type===6,c=cos(o.angle||0),d=sin(o.angle||0)*(street?-1:1)
 let middle=[o.x,o.y,o.z],planes=null,radius=o.r
 if(street&&o.form>=TEXT_FORM){
   // An arch is open in the middle. Take the part of it that is nearest.
   const [u,y,v,...size]=sculpture(o).parts.reduce((a,b)=>hypot(...b.slice(0,3))<hypot(...a.slice(0,3))?b:a)
   middle=[o.x+o.r*(u*c-v*d),o.y+o.r*y,o.z+o.r*(u*d+v*c)]
   radius=o.r*min(...size.slice(0,3))
 }else if(o.form)planes=street?block(halfSizes(o)):cut[o.form].map(([x,y,z,b])=>[x,y,z,b*o.r])
 const way=middle.map((x,i)=>x-eye[i]),range=hypot(...way)
 if(!range)return middle
 const ray=way.map(x=>x/range)
 let t=range-radius
 if(planes){
   t=-Infinity
   for(const [x,y,z,b] of planes){
     const n=dot([x*c-z*d,y,x*d+z*c],ray)
     if(n<-1e-9)t=max(t,range+b/n)
   }
 }
 t=max(t,.02*range)
 return eye.map((x,i)=>x+ray[i]*t)
}
export const frontDepth=(s,o)=>dot(facing(s,o).map((x,i)=>x-lensCentre(s)[i]),frameBasis(s)[0])
// What an arrangement is about: the object that fills most of the middle of
// the picture. Two discs overlap in two caps.
export function prominent(s){
 const eye=lensCentre(s),[axis,right,up]=frameBasis(s),middle=7/s.lens
 const cap=(r,x)=>{const c=max(-1,min(1,x/r));return r*r*(acos(c)-c*Math.sqrt(1-c*c))}
 const share=o=>{
   const v=[o.x-eye[0],o.y-eye[1],o.z-eye[2]],z=dot(v,axis),r=o.r/z,d=hypot(dot(v,right),dot(v,up))/z
   if(!(z>o.r)||d>=r+middle)return 0
   if(d<=abs(r-middle))return PI*min(r,middle)**2
   const x=(d*d+middle*middle-r*r)/(2*d)
   return cap(middle,x)+cap(r,d-x)
 }
 return s.objects.reduce((a,b)=>share(b)>share(a)?b:a)
}
