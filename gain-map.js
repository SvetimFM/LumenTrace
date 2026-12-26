// A photograph with its lights. The file is the ordinary JPEG of ever, and any viewer
// that knows no more shows that. Behind it lies a small picture that says how much
// brighter each spot may shine where the screen can: sun on chrome, neon, a low sun.
// Written as ISO 21496-1 and as Ultra HDR, which most phones and browsers read.
import {tone,room,decode,headroom} from './highlights.js?v=0e2865b371bb'

// One point of the map serves 4 x 4 of the photograph. A phone enlarges it smoothly.
const block=4,offset=1/64,stops=Math.log2(headroom)

// How much light the sensor lost at the end of its range, from the light that the lens
// had put on it. Null if nothing in the picture was brighter than white.
export function lostLights(rgb,w,h,s,{factor,mono,saturation,electrons}){
 const W=Math.ceil(w/block),H=Math.ceil(h/block),more=room(),end=saturation/electrons
 const wb=(s.wb-5400)/3400,digital=2**s.ev*798/1024,grey=mono||s.film===2
 const stock=grey?[1,1,1]:s.film===1?[1.1,.98,.9]:s.film===3?[1.1,.94,.79]:[1,1,1]
 const gains=(mono?[1,1,1]:[1+.34*wb,1,1-.47*wb]).map((v,c)=>v*stock[c]*digital)
 // Below this no channel reaches white.
 const dark=1/Math.max(...gains)/factor
 const data=new Uint8ClampedArray(4*W*H),open=[0,0,0],shut=[0,0,0],x=[0,0,0],cut=[0,0,0]
 let most=0
 for(let Y=0,o=0;Y<H;Y++)for(let X=0;X<W;X++,o+=4){
   data[o+3]=255
   const right=Math.min(w,(X+1)*block),low=Math.min(h,(Y+1)*block)
   let bright=false
   for(let y=Y*block;y<low&&!bright;y++)for(let i=3*(y*w+X*block),to=3*(y*w+right);i<to;i++)if(rgb[i]>dark){bright=true;break}
   if(!bright)continue
   open.fill(offset);shut.fill(offset)
   const share=1/((right-X*block)*(low-Y*block))
   for(let y=Y*block;y<low;y++)for(let u=X*block;u<right;u++){
     const i=3*(y*w+u),dx=(u+.5)/w-.5,dy=(y+.5)/h-.5,f=factor*(1-1.06*(dx*dx+dy*dy))
     for(let c=0;c<3;c++){const v=Math.max(0,rgb[i+c]*f);x[c]=v*gains[c];cut[c]=Math.min(v,end)*gains[c]}
     if(grey){x.fill(x[0]*.24+x[1]*.68+x[2]*.08);cut.fill(cut[0]*.24+cut[1]*.68+cut[2]*.08)}
     for(let c=0;c<3;c++){open[c]+=share*decode(tone(x[c],more));shut[c]+=share*decode(tone(cut[c]))}
   }
   for(let c=0;c<3;c++){const v=Math.min(1,Math.log2(open[c]/shut[c])/stops);data[o+c]=255*v;most=Math.max(most,v)}
 }
 return most>.05?{w:W,h:H,data}:null
}

const text=s=>new TextEncoder().encode(s)
const join=(...parts)=>{
 const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let at=0
 for(const p of parts){out.set(p,at);at+=p.length}
 return out
}
const whole=(...n)=>Uint8Array.from(n.flatMap(v=>[v>>>24,v>>>16&255,v>>>8&255,v&255]))
const segment=(marker,...parts)=>{const body=join(...parts),n=body.length+2;return join([255,marker,n>>>8,n&255],body)}
const xmp=inner=>segment(0xe1,text('http://ns.adobe.com/xap/1.0/\0'),text('<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:hdrgm="http://ns.adobe.com/hdr-gain-map/1.0/" hdrgm:Version="1.0" '+inner+'</rdf:RDF></x:xmpmeta>'))
const standard=(...parts)=>segment(0xe2,text('urn:iso:std:iso:ts:21496:-1\0'),...parts)
// A number of the standard is a fraction of two whole ones.
const part=v=>whole(Math.round(v*65536),65536)

// Both files as they came from the encoder. The map goes behind the photograph.
export function withLights(photo,map){
 const start=map[2]===255&&map[3]===0xe0?4+(map[4]<<8)+map[5]:2
 const channel=join(part(0),part(stops),part(1),part(offset),part(offset))
 const behind=join(map.subarray(0,start),
   xmp(`hdrgm:GainMapMin="0" hdrgm:GainMapMax="${stops}" hdrgm:Gamma="1" hdrgm:OffsetSDR="${offset}" hdrgm:OffsetHDR="${offset}" hdrgm:HDRCapacityMin="0" hdrgm:HDRCapacityMax="${stops}" hdrgm:BaseRenditionIsHDR="False"/>`),
   standard([0,0,0,0,0xc0],part(0),part(stops),channel,channel,channel),map.subarray(start))
 const first=photo[2]===255&&photo[3]===0xe0?4+(photo[4]<<8)+photo[5]:2
 const front=join(photo.subarray(0,first),
   xmp('xmlns:Container="http://ns.google.com/photos/1.0/container/" xmlns:Item="http://ns.google.com/photos/1.0/container/item/"><Container:Directory><rdf:Seq><rdf:li rdf:parseType="Resource"><Container:Item Item:Semantic="Primary" Item:Mime="image/jpeg"/></rdf:li><rdf:li rdf:parseType="Resource"><Container:Item Item:Semantic="GainMap" Item:Mime="image/jpeg" Item:Length="'+behind.length+'"/></rdf:li></rdf:Seq></Container:Directory></rdf:Description>'),
   standard([0,0,0,0]))
 // The list of pictures counts from its own eighth byte. It has 90 bytes in all.
 const size=front.length+90+photo.length-first,head=front.length+8
 const list=segment(0xe2,text('MPF\0'),text('MM\0*'),whole(8),[0,3],
   [0xb0,0,0,7],whole(4),text('0100'),[0xb0,1,0,4],whole(1,2),[0xb0,2,0,7],whole(32,50),whole(0),
   whole(0x30000,size,0,0),whole(0,behind.length,size-head,0))
 return join(front,list,photo.subarray(first),behind)
}

// The lights of a finished picture, until it is saved. Whoever crops or draws over it
// has another canvas, and saves an ordinary photograph.
export const lightsOf=new WeakMap()
