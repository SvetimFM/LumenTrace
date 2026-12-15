// Fit a room *inside* an existing generated podium. The renderer and walking
// controller receive the same split wall, pane, and furnishings. Selection
// depends on the parcel and its roads, never on which side is in view.
import {outward} from './envelope.js?v=dc7a996938b5'
import {inside} from './mapdata.js?v=dc7a996938b5'
import {lotSeed} from './architecture.js?v=dc7a996938b5'
import {sculpture,TEXT_FORM} from './lettering.js?v=dc7a996938b5'
const {sin,cos,hypot,atan2,PI,round,abs}=Math
const half=3.82,depth=5.95
const titles=['BOOKS','GALLERY','RECORDS']
const material=[0,98,100,97,99,90,91]

export function shopPlan(g,p,key){
 const dir=outward(p),quay=g.field==='quay'
 const pitch=quay?64:96
 const gap=x=>abs(x-pitch*round(x/pitch))
 let best=null
 for(let j=0;j<p.length;j+=2){
   const n=(j+2)%p.length,dx=p[n]-p[j],dz=p[n+1]-p[j+1]
   const length=hypot(dx,dz)
   if(length<2*half+1.5)continue
   const x=p[j]+.5*dx,z=p[j+1]+.5*dz
   // Inward normal is local +Z. The sign sits on the street side.
   const a=atan2(dir*dz,-dir*dx),s=sin(a),c=cos(a)
   const u=x+(g.ox||0),v=z+(g.oz||0)
   // Fronts facing public streets only, including the two canal banks.
   const gridX=quay?gap(u):Math.min(gap(u),gap((abs(u)-38)/4)*4)
   const separation=abs(s)>.98?gridX:abs(c)>.98?gap(v):Infinity
   if(separation>14||best&&separation>=best.separation)continue
   const at=(l,d)=>[x+c*l+s*d,z-s*l+c*d]
   // Reject a storefront spanning a courtyard or crossing a clipped corner.
   let fits=true
   for(const side of [-half,0,half]){
     for(const distance of [.15,depth*.5,depth+.14]){
       if(!inside(...at(side,distance),p))fits=false
     }
   }
   if(!fits)continue
   const style=lotSeed(key,7,14,904)%3
   best={j,key,x,z,a,length,separation,style,name:titles[style]}
 }
 return best
}
export function fitShop(A,box,plan,h,tone,theme,region){
 const {x,z,a,length,key,style,name}=plan,c=cos(a),s=sin(a)
 const point=(u,v)=>[x+u*c+v*s,z-u*s+v*c]
 function piece(u,y,v,w,b,l,m=0,k=.4,yaw=0,tilt=0,type=7,code=0){
   const [X,Z]=point(u,v)
   box(A,X,y,Z,type,w,b,l,a+yaw,k,m,code)
   if(tilt){const p=A.at(-1);p[14]=sin(tilt);p[15]=cos(tilt)}
 }
 const begin=A.length,edge=length/2
 // The existing façade continues above the new lintel and on both sides.
 piece(0,(h+3.55)/2,0,edge+.035,(h-3.55)/2,.105,theme,tone,0,0,1,region)
 for(const sign of [-1,1]){
   piece(sign*(edge+half)/2,1.775,0,(edge-half)/2+.035,1.775,.105,theme,tone,0,0,1,region)
   piece(sign*(half-.085),1.71,depth/2,.085,1.71,depth/2,99,.74)
 }
 piece(0,1.71,depth,half,1.71,.083,99,.86)
 piece(0,.023,depth/2,half,.022,depth/2,97,.36)
 piece(0,3.435,depth/2,half,.106,depth/2,99,.52,0,0,7,967)
 const paint=[98,0,100][style]
 piece(0,3.037,0,half,.514,.155,paint,.21)
 piece(0,3.48,-.175,half+.16,.074,.43,97,.55)
 piece(0,2.513,-.14,half+.06,.038,.19,90)
 const r=.407
 for(const [u,y,v,w,b,l,tilt] of sculpture({form:TEXT_FORM,text:name}).parts)
   piece(r*u,3.004+r*y,-.197,r*w,r*b,r*l,99,1,tilt?PI/2:0,tilt)
 for(const sign of [-1,1]){
   const pos=sign*(half+.9)/2
   piece(pos,.338,0,(half-.9)/2,.337,.145,paint,.54)
   piece(pos,1.582,0,(half-.9)/2,.923,.005,96)
   piece(pos,.7,0,(half-.9)/2,.043,.205,97,.86)
   for(const j of [.86,2.42,half-.06])piece(sign*j,1.27,0,.059,1.27,.127,paint,.07)
   for(const j of [1.43,4.54]){
     piece(sign*1.71,2.986,j,.022,.334,.022)
     piece(sign*1.71,2.673,j,.283,.068,.218,0,.13,0,0,8)
   }
   // A recessed pedestal, with the centre aisle left clear.
   piece(sign*2.017,.441,2.626,.539,.398,.816,paint,.29)
   piece(sign*2.017,.873,2.626,.594,.042,.88,97,.75)
 }
 const tint=i=>material[lotSeed(key,i,style,18)%material.length]
 const rand=i=>lotSeed(key,i,style,502)/4294967296
 if(style===0){
   // Bookcases with independently sized, jacketed volumes.
   for(const side of [-1,1]){
     piece(2*side,1.37,5.6,1.46,1.36,.183,97,.13)
     for(let row=0;row<4;row++){
       const y=.49+.56*row
       piece(2*side,y,5.27,1.466,.039,.213,97,.63)
       for(let i=0;i<16;i++){
         const id=i+16*row+64*side,H=.118+.109*rand(id)
         piece(side*2-1.309+i*.174,y+.04+H,5.24,.081,H,.135,tint(id),rand(id+1))
       }
     }
     for(let i=0;i<4;i++)piece(side*2,.95+.069*i,2.61,.244,.034,.192,tint(i+98),.4,i*.067)
   }
 }else if(style===1){
   // Sculptures and works on paper under a line of warm spots.
   for(let i=0;i<3;i++){
     const x=(i-1)*2.338
     piece(x,1.77,5.799,.851,1.039,.071)
     piece(x,1.77,5.714,.802,.983,.027,99,.96)
     for(let j=0;j<12;j++){
       const id=i*12+j
       piece(x-.54+1.08*rand(id),1.25+rand(id+32),5.658-j*.009,.09+.115*rand(id+66),.062+.233*rand(id+91),.006,tint(id),rand(id))
     }
   }
   for(const sign of [-1,1]){
     for(let j=0;j<17;j++)piece(sign*2,.971+j*.084,2.58,.364,.042,.205,sign<0?90:98,.56,sign*j*.122)
   }
 }else{
   // Record sleeves, two listening stations and a pair of speakers.
   for(let i=0;i<10;i++)for(let j=0;j<3;j++){
     const u=-2.79+.62*i,y=1.026+.672*j
     piece(u,y,5.806,.285,.285,.067,tint(i+10*j),rand(i+10*j))
     piece(u,y,5.705,.208,.208,.041,0,.3,0,0,12)
     piece(u,y,5.657,.053,.053,.018,99)
   }
   for(const sign of [-1,1]){
     piece(3.053*sign,.963,4.23,.32,.916,.39,97,.26)
     for(const y of [.63,1.41])piece(3.053*sign,y,3.828,.238,.238,.036,0,.3,0,0,12)
     piece(sign*2,.97,2.63,.393,.066,.566)
     piece(sign*2,1.043,2.76,.32,.022,.32,0,.3,0,0,12)
     piece(sign*2,1.065,2.76,.074,.009,.074,90)
   }
 }
 return {name,key,yaw:a,door:[x,1.62,z],pieces:A.length-begin}
}
