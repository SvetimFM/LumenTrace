import {pinhole,detectorDetail} from './zoom.js?v=0e2865b371bb'
// DNG 1.4. A single uncompressed little-endian TIFF strip preserves each
// simulated 14-bit ADC code exactly, including values below black. No JPEG,
// demosaicing, private metadata, geographic coordinates or browser APIs here.
import {blackLevel,whiteLevel} from './negative.js?v=0e2865b371bb'
import {formats,glass} from './world.js?v=0e2865b371bb'

const BYTE=1,ASCII=2,SHORT=3,LONG=4,RATIONAL=5,SRATIONAL=10
const size={[BYTE]:1,[ASCII]:1,[SHORT]:2,[LONG]:4,[RATIONAL]:8,[SRATIONAL]:8}
// TIFF text is ASCII. Spell out the few signs that a readout uses.
const spelled={' · ':', ','λ':'wavelength','µ':'u','×':'x','’':"'"}
const text=s=>[...new TextEncoder().encode(s.replace(/ · |[λµ×’]/g,c=>spelled[c]).replace(/[^ -~]/g,' ')),0]
const xyzToCamera=[3.2404542,-1.5371385,-.4985314,-.969266,1.8760108,.041556,.0556434,-.2040259,1.0572252]
export function dng({codes,w,h,profile,headroom},s,source='Simulated exposure'){
 if(!(codes instanceof Uint16Array)||codes.length!==w*h)throw RangeError('Missing raw photosites')
 const camera='LumenTrace '+formats[s.sensor||0][0]
 const inspect=detectorDetail(s)
 if(s.observation){
   const {material,field,level,atom,note,id,title,unit,model,probe,parent,core,coreDistance}=s.observation
   source+=' | '+[model?'Illustrative model':'',probe,title,material,field+' m',unit,level,atom,note,'Site '+id,
     parent&&'Parent '+parent,core&&'Core '+core,core&&'Distance from core '+coreDistance+' m'].filter(Boolean).join(' | ')
 }
 // Deep focus is an ideal point only where no probe forms the picture.
 const through=pinhole(inspect)?s.iris??'Pinhole':'Lens',probed=s.counted||through!=='Pinhole'&&through!=='Lens'
 const lens=s.observation?.model?'Illustrative model':probed?s.observation?.probe?.split(' · ')[0]||'Electron probe':through==='Pinhole'?'Pinhole inspection':s.type===11?'Microscope objective':s.optic===6?s.profile.name:glass[s.optic||0][0]
 if(inspect)source+=' | '+through+' inspection'+' | '+inspect.ratio+'x ray magnification'
 const mono=profile.mono
 const wb=(s.wb-5400)/3400
 const neutral=[1/(1+.34*wb),1,1/(1-.47*wb)]
 const norm=Math.max(...neutral)
 const imageOffset=[0],exifOffset=[0]
 const ifd=[
  [254,LONG,[0]],[256,LONG,[w]],[257,LONG,[h]],[258,SHORT,[16]],[259,SHORT,[1]],
  [262,SHORT,[mono?34892:32803]],[270,ASCII,text(source)],[271,ASCII,text('LumenTrace')],
  [272,ASCII,text(camera)],[273,LONG,imageOffset],[274,SHORT,[1]],[277,SHORT,[1]],
  [278,LONG,[h]],[279,LONG,[codes.byteLength]],[284,SHORT,[1]],
  [305,ASCII,text('LumenTrace 17')],[34665,LONG,exifOffset],
  [50706,BYTE,[1,4,0,0]],[50707,BYTE,[1,1,0,0]],[50708,ASCII,text(camera)],
  [50714,SHORT,[blackLevel]],[50717,LONG,[whiteLevel]],
  [50718,RATIONAL,[1,1]],[50719,LONG,[0,0]],[50720,LONG,[w,h]],
  [50730,SRATIONAL,[Math.log2(headroom)+s.ev]],[50778,SHORT,[21]],
  [50829,LONG,[0,0,h,w]]
 ]
 if(!mono)ifd.push(
  [33421,SHORT,[2,2]],[33422,BYTE,[0,1,1,2]],[50710,BYTE,[0,1,2]],[50711,SHORT,[1]],
  [50721,SRATIONAL,xyzToCamera],[50728,RATIONAL,neutral.map(v=>v/norm)]
 )
 const exif=[
   [34855,SHORT,[s.iso]],[37380,SRATIONAL,[s.ev]],[42036,ASCII,text(lens)]
 ]
 // The microscope is parameterized by numerical aperture, without a
 // physical focal length, shutter or working f-number to place in EXIF.
 if(s.type!==11){
   exif.push([33434,RATIONAL,[s.shutter]],[37386,RATIONAL,[s.lens]])
   if(!s.scienceModel&&!pinhole(inspect))exif.push([33437,RATIONAL,[s.stop]])
   // The inspection crop is separate from the physical focal length.
   if(inspect)exif.push([41988,RATIONAL,[inspect.ratio]])
 }
 const bytes=new Uint8Array(4096),v=new DataView(bytes.buffer)
 const u16=(p,n)=>v.setUint16(p,n,true),u32=(p,n)=>v.setUint32(p,n,true)
 u16(0,0x4949);u16(2,42);u32(4,8)
 const dirSize=entries=>6+12*entries.length
 exifOffset[0]=8+dirSize(ifd)
 const dataOffset=exifOffset[0]+dirSize(exif)
 let first=dataOffset
 for(const [,type,values] of [...ifd,...exif]){
   const n=values.length*size[type]
   if(n>4)first+=n+(n&1)
 }
 imageOffset[0]=(first+3)&~3
 let cursor=dataOffset
 function directory(entries,p){
   entries.sort((a,b)=>a[0]-b[0])
   u16(p,entries.length);p+=2
   for(const [tag,type,values] of entries){
     const n=values.length*size[type]
     u16(p,tag);u16(p+2,type);u32(p+4,values.length)
     let k=p+8
     if(n>4){u32(k,cursor);k=cursor;cursor+=n+(n&1)}
     for(const value of values){
       if(type===BYTE||type===ASCII)bytes[k]=value
       else if(type===SHORT)u16(k,value)
       else if(type===LONG)u32(k,value)
       else{
         // A 100,000x crop overflows a fixed millionths numerator.
         const divisor=type===RATIONAL?Math.min(1000000,Math.floor(0xffffffff/Math.max(1,value))):1000000
         if(type===RATIONAL)u32(k,Math.round(value*divisor))
         else v.setInt32(k,Math.round(value*divisor),true)
         u32(k+4,divisor)
       }
       k+=size[type]
     }
     p+=12
   }
   u32(p,0)
 }
 directory(ifd,8);directory(exif,exifOffset[0])
 let data=codes
 if(new Uint8Array(new Uint16Array([1]).buffer)[0]!==1){
   data=codes.map(n=>(n<<8)|(n>>8))
 }
 return new Blob([bytes.subarray(0,imageOffset[0]),data],{type:'image/x-adobe-dng'})
}
