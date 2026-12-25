// The sixteen words of solid 26, a smooth triangle with a colour at each corner.
// Skins are made of them: an animal is a few thousand, written anew every picture.
//  0-2 corner A · 3 the number 26 · 4-6 corner B · 8, 12, 13 corner C
//  7, 14, 15 the normals at A, B and C · 9, 11 the three colours
//  10 200 + the substance (dist/substance.js)
// Every word is a whole number below 2^24, which a float keeps exactly. The twins
// that read them are skinNormal and skinInk in optics/street.h and
// dist/viewfinder.wgsl.
const {abs,round,sqrt,min,max,hypot}=Math
export const SKIN=26
// Any direction, folded onto a square with up in its middle and down at its corners:
// 12 bits for each side, better than a tenth of a degree everywhere.
export function packNormal(x,y,z){
 const s=2047/(abs(x)+abs(y)+abs(z)||1)
 let u=x*s,v=z*s
 if(y<0){const w=u;u=(2047-abs(v))*(u<0?-1:1);v=(2047-abs(w))*(v<0?-1:1)}
 return round(u)+2047+4096*(round(v)+2047)
}
export function unpackNormal(code,out=[0,0,0]){
 let x=(code%4096-2047)/2047,z=((code/4096|0)-2047)/2047
 const y=1-abs(x)-abs(z),fold=max(-y,0)
 x+=x<0?fold:-fold;z+=z<0?fold:-fold
 const l=hypot(x,y,z)
 out[0]=x/l;out[1]=y/l;out[2]=z/l
 return out
}
// A linear colour in 16 bits, 5-6-5, stored as its square root, as eyes count.
const step=(v,n)=>round(n*sqrt(min(1,max(0,v))))
export const packColour=(r,g,b)=>step(r,31)*2048+step(g,63)*32+step(b,31)
export function unpackColour(code,out=[0,0,0]){
 out[0]=((code>>11)/31)**2;out[1]=((code>>5&63)/63)**2;out[2]=((code&31)/31)**2
 return out
}
// Three such colours in two words: A and B below, the halves of C above them.
const first=(a,c)=>a+65536*(c>>8),second=(b,c)=>b+65536*(c&255)
export function packColours(a,b,c,out=[0,0]){
 const A=packColour(a[0],a[1],a[2]),B=packColour(b[0],b[1],b[2]),C=packColour(c[0],c[1],c[2])
 out[0]=first(A,C);out[1]=second(B,C)
 return out
}
export const unpackColours=(p,q)=>[unpackColour(p&65535),unpackColour(q&65535),unpackColour((p>>16)*256+(q>>16))]
// One triangle from arrays of three numbers.
export function skinWords(out,i,a,b,c,na,nb,nc,ca,cb,cc,substance){
 out[i]=a[0];out[i+1]=a[1];out[i+2]=a[2];out[i+3]=SKIN
 out[i+4]=b[0];out[i+5]=b[1];out[i+6]=b[2];out[i+7]=packNormal(na[0],na[1],na[2])
 out[i+8]=c[0];out[i+12]=c[1];out[i+13]=c[2]
 out[i+14]=packNormal(nb[0],nb[1],nb[2]);out[i+15]=packNormal(nc[0],nc[1],nc[2])
 const A=packColour(ca[0],ca[1],ca[2]),B=packColour(cb[0],cb[1],cb[2]),C=packColour(cc[0],cc[1],cc[2])
 out[i+9]=first(A,C);out[i+10]=200+substance;out[i+11]=second(B,C)
}
// The same for a mesh: `places` holds three numbers for each corner, `normals` and
// `colours` one packed word each. A corner that six triangles share is packed once,
// and nothing is allocated. a, b, c: which corners.
export function skinFacet(out,i,places,normals,colours,a,b,c,substance){
 const A=3*a,B=3*b,C=3*c,ink=colours[c]
 out[i]=places[A];out[i+1]=places[A+1];out[i+2]=places[A+2];out[i+3]=SKIN
 out[i+4]=places[B];out[i+5]=places[B+1];out[i+6]=places[B+2];out[i+7]=normals[a]
 out[i+8]=places[C];out[i+12]=places[C+1];out[i+13]=places[C+2]
 out[i+14]=normals[b];out[i+15]=normals[c]
 out[i+9]=first(colours[a],ink);out[i+10]=200+substance;out[i+11]=second(colours[b],ink)
}
// The box around a triangle whose words start at i, written as a node of a tree at j:
// the least corner, a word that is left alone, the greatest corner.
export function skinBox(words,i,out,j,room=.0002){
 for(let c=0;c<3;c++){
   const u=words[i+c],v=words[i+4+c],w=words[c?i+11+c:i+8]
   out[j+c]=min(u,v,w)-room;out[j+4+c]=max(u,v,w)+room
 }
}
