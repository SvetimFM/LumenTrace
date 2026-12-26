import {observationLog} from './photograph.js?v=0e2865b371bb'
// Offline video. The frame index is the only clock. Both containers carry a seek
// index and an explicit duration, including the last exposure. Sound is a second
// track that is as long as the picture, to the sample.
const bytes=(...values)=>Uint8Array.of(...values)
const u16=n=>bytes(n>>>8,n)
const u32=n=>bytes(n>>>24,n>>>16,n>>>8,n)
const text=s=>new TextEncoder().encode(s)
const size=parts=>parts.reduce((n,p)=>n+p.byteLength,0)
function join(parts){
 const a=new Uint8Array(size(parts))
 let offset=0
 for(const p of parts){a.set(p,offset);offset+=p.byteLength}
 return a
}
function float64(n){
 const a=new Uint8Array(8)
 new DataView(a.buffer).setFloat64(0,n)
 return a
}
const uint=n=>n<256?bytes(n):n<65536?u16(n):n<16777216?bytes(n>>>16,n>>>8,n):u32(n)
function vint(length){
 // All-one data bits are reserved for unknown sizes in EBML.
 let width=1
 while(length>=2**(7*width)-1)width++
 const result=new Uint8Array(width)
 for(let i=width-1;i>=0;i--){result[i]=length;length=Math.floor(length/256)}
 result[0]|=128>>(width-1)
 return result
}
const element=(id,...parts)=>join([uint(id),vint(size(parts)),...parts])
const number=(id,n)=>element(id,uint(n))

function webm({width,height,framerate:fps,codec},samples,comment,sound){
 const header=element(0x1a45dfa3,number(0x4286,1),number(0x42f7,1),number(0x42f2,4),number(0x42f3,8),
   element(0x4282,text('webm')),number(0x4287,4),number(0x4285,2))
 const info=element(0x1549a966,number(0x2ad7b1,1000000),element(0x4489,float64(samples.length*1000/fps)),
   element(0x4d80,text('LumenTrace')),element(0x5741,text('LumenTrace')))
 const tracks=element(0x1654ae6b,element(0xae,number(0xd7,1),number(0x73c5,1),number(0x83,1),number(0x9c,0),
   element(0x86,text(codec==='vp8'?'V_VP8':'V_VP9')),number(0x23e383,Math.round(1e9/fps)),
   element(0xe0,number(0xb0,width),number(0xba,height))),...(sound?[element(0xae,number(0xd7,2),number(0x73c5,2),number(0x83,2),
   number(0x9c,0),element(0x86,text('A_OPUS')),element(0x63a2,sound.description),number(0x56aa,Math.round(sound.priming*1e9/sound.rate)),
   number(0x56bb,80000000),element(0xe1,element(0xb5,float64(sound.rate)),number(0x9f,2)))]:[]))
 // Sound goes in front of the picture that it is heard with. Its times count the
 // samples before the first one too: a player takes them off by the codec delay.
 let heard=0,position=0
 function listen(until,start,parts){
  for(;heard<sound?.packets.length;heard++){
   const {data,duration}=sound.packets[heard],time=Math.round(1000*position/sound.rate)
   if(time>=until)return
   const head=[vint(data.length+4),bytes(0x82),u16(time-start)],spare=position+duration-sound.priming-sound.length
   // The last one says how much of it is beyond the end.
   if(spare>0)parts.push(element(0xa0,join([bytes(0xa1),...head,bytes(0),data]),number(0x9b,Math.round(1000*duration/sound.rate)),
    element(0x75a2,u32(Math.round(spare*1e9/sound.rate)))))
   else parts.push(join([bytes(0xa3),...head,bytes(128)]),data)
   position+=duration
  }
 }
 // Start a cluster on every keyframe. Keep the encoded buffers separate
 // from the small metadata arrays until the browser snapshots the Blob.
 const clusters=[],points=[]
 let offset=0
 for(let i=0;i<samples.length;){
   const start=Math.round(1000*i/fps),parts=[number(0xe7,start)]
   points.push({start,offset})
   do{
     const {data,key}=samples[i]
     const relative=Math.round(1000*i/fps)-start
     listen(start+relative,start,parts)
     if(relative>32767)throw Error('WebM keyframes are too far apart')
     parts.push(join([bytes(0xa3),vint(data.length+4),bytes(0x81),u16(relative),bytes(key?128:0)]),data)
     i++
   }while(i<samples.length&&!samples[i].key)
   listen(i<samples.length?Math.round(1000*i/fps):Infinity,start,parts)
   const cluster=join([u32(0x1f43b675),vint(size(parts))])
   clusters.push(cluster,...parts)
   offset+=cluster.length+size(parts)
 }
 // Fixed-size offsets make both index lengths independent of placement.
 const seek=(id,pos)=>element(0x4dbb,element(0x53ab,u32(id)),element(0x53ac,u32(pos)))
 const index=pos=>element(0x114d9b74,seek(0x1549a966,pos),seek(0x1654ae6b,pos+info.length),
   seek(0x1c53bb6b,pos+info.length+tracks.length))
 const cues=pos=>element(0x1c53bb6b,...points.map(p=>element(0xbb,number(0xb3,p.start),
   element(0xb7,number(0xf7,1),element(0xf1,u32(pos+p.offset))))))
 const directory=index(index(0).length)
 const prefix=directory.length+info.length+tracks.length
 const tags=comment?element(0x1254c367,element(0x7373,element(0x63c0),
   element(0x67c8,element(0x45a3,text('COMMENT')),element(0x4487,text(comment))))):new Uint8Array()
 const first=prefix+cues(0).length+tags.length
 return new Blob([header,u32(0x18538067),vint(first+offset),directory,info,tracks,cues(first),tags,...clusters],
   {type:'video/webm'})
}

// Non-fragmented, fast-start MP4. Constrained Baseline AVC has no B frames,
// so decoding and presentation share one timeline and one sample table.
const box=(name,...parts)=>join([u32(8+size(parts)),name==='cmt'?bytes(169,99,109,116):text(name),...parts])
const full=(name,flags,...parts)=>box(name,u32(flags),...parts)
const zero=n=>new Uint8Array(n)
const matrix=join([u32(65536),zero(12),u32(65536),zero(12),u32(0x40000000)])
// Which samples are where: their lengths in time and bytes, and the chunks they lie in.
function tables(samples,chunks,offset){
 const keys=[],runs=[],groups=[]
 for(const [i,s] of samples.entries()){
  if(s.key)keys.push(u32(i+1))
  if(runs.at(-1)?.duration===s.duration)runs.at(-1).count++
  else runs.push({count:1,duration:s.duration})
 }
 for(const [i,c] of chunks.entries())if(groups.at(-1)?.count!==c.count)groups.push({first:i+1,count:c.count})
 return {
  stts:full('stts',0,u32(runs.length),join(runs.flatMap(r=>[u32(r.count),u32(r.duration)]))),
  stss:full('stss',0,u32(keys.length),join(keys)),
  stsc:full('stsc',0,u32(groups.length),join(groups.flatMap(g=>[u32(g.first),u32(g.count),u32(1)]))),
  stsz:full('stsz',0,u32(0),u32(samples.length),join(samples.map(s=>u32(s.data.length)))),
  stco:full('stco',0,u32(chunks.length),join(chunks.map(c=>u32(offset+c.at))))
 }
}
// An MPEG-4 descriptor. None of ours is longer than 127 bytes.
const descriptor=(tag,...parts)=>join([bytes(tag,size(parts)),...parts])
function soundTrack(sound,ticks,offset,dinf){
 const {codec,rate,priming,length,packets,description:d}=sound,weight=size(packets.map(p=>p.data)),bitrate=Math.round(8*weight*rate/length)
 // OpusHead has its numbers the other way round.
 const head=codec==='opus'?box('dOps',bytes(0,d[9],d[11],d[10],d[15],d[14],d[13],d[12],d[17],d[16],0)):
  full('esds',0,descriptor(3,u16(2),bytes(0),descriptor(4,bytes(0x40,0x15),zero(3),u32(bitrate),u32(bitrate),descriptor(5,d)),descriptor(6,bytes(2))))
 const entry=box(codec==='opus'?'Opus':'mp4a',zero(6),u16(1),zero(8),u16(2),u16(16),zero(4),u32(rate*65536),head)
 // Sound beyond the end is not part of the last packet.
 const beyond=packets.reduce((n,p)=>n+p.duration,0)-priming-length
 const t=tables(packets.map((p,i)=>i===packets.length-1?{...p,duration:p.duration-beyond}:p),sound.chunks,offset)
 // A decoder that starts in the middle needs what came before: one packet of AAC, 80 ms of Opus.
 const roll=codec==='opus'?-Math.ceil(.08*rate/packets[0].duration):-1
 const stbl=box('stbl',full('stsd',0,u32(1),entry),t.stts,t.stsc,t.stsz,t.stco,
  full('sgpd',1<<24,text('roll'),u32(2),u32(1),u16(roll)),full('sbgp',0,text('roll'),u32(1),u32(packets.length),u32(1)))
 return box('trak',full('tkhd',7,zero(8),u32(2),zero(4),u32(ticks),zero(8),zero(4),u16(256),zero(2),matrix,zero(8)),
  // The encoder starts with samples of its own. The edit begins behind them, so sound and picture start together.
  box('edts',full('elst',0,u32(1),u32(ticks),u32(priming),u32(65536))),
  box('mdia',full('mdhd',0,zero(8),u32(rate),u32(priming+length),u16(0x55c4),zero(2)),
   full('hdlr',0,zero(4),text('soun'),zero(12),text('LumenTrace\0')),box('minf',full('smhd',0,zero(4)),dinf,stbl)))
}
// Half a second of picture, half a second of sound, and so on: a player that reads
// from front to back has both. Without sound the picture is one piece.
function layout(samples,sound){
 const payload=[],chunks=[]
 let at=0
 const put=(list,packets)=>{list.push({at,count:packets.length});for(const p of packets){payload.push(p.data);at+=p.data.length}}
 if(!sound)put(chunks,samples)
 else{
  sound.chunks=[]
  let time=0,position=-sound.priming,heard=0
  for(let i=0;i<samples.length;){
   const from=i,start=time,first=heard
   while(i<samples.length&&(i===from||time-start<500000))time+=samples[i++].duration
   put(chunks,samples.slice(from,i))
   while(heard<sound.packets.length&&(i===samples.length||position/sound.rate<time/1e6))position+=sound.packets[heard++].duration
   if(heard>first)put(sound.chunks,sound.packets.slice(first,heard))
  }
 }
 return {payload,chunks}
}
function mp4({width,height},samples,description,comment,sound){
 if(!description)throw Error('The H.264 encoder did not supply an AVC configuration')
 const ftyp=box('ftyp',text('isom'),u32(512),text('isomiso2avc1mp41'))
 const ticks=samples.reduce((sum,s)=>sum+s.duration,0)
 const clock=join([zero(8),u32(1000000),u32(ticks)])
 const mvhd=full('mvhd',0,clock,u32(65536),u16(256),zero(10),matrix,zero(24),u32(sound?3:2))
 const tkhd=full('tkhd',7,zero(8),u32(1),zero(4),u32(ticks),zero(16),matrix,u32(width*65536),u32(height*65536))
 const mdhd=full('mdhd',0,clock,u16(0x55c4),zero(2))
 const hdlr=full('hdlr',0,zero(4),text('vide'),zero(12),text('LumenTrace\0'))
 const vmhd=full('vmhd',1,zero(8))
 const dinf=box('dinf',full('dref',0,u32(1),full('url ',1)))
 const avc1=box('avc1',zero(6),u16(1),zero(16),u16(width),u16(height),
   u32(72*65536),u32(72*65536),zero(4),u16(1),zero(32),u16(24),u16(65535),box('avcC',description))
 const stsd=full('stsd',0,u32(1),avc1)
 // ISO Base Media metadata. ©cmt is a four-byte atom name (Latin-1).
 const meta=comment?box('udta',full('meta',0,
   full('hdlr',0,zero(4),text('mdirappl'),zero(9)),
   box('ilst',box('cmt',full('data',1,zero(4),text(comment)))))):zero(0)
 const {payload,chunks}=layout(samples,sound)
 function movie(offset){
   const {stts,stss,stsc,stsz,stco}=tables(samples,chunks,offset)
   const stbl=box('stbl',stsd,stts,stss,stsc,stsz,stco)
   const minf=box('minf',vmhd,dinf,stbl)
   return box('moov',mvhd,box('trak',tkhd,box('mdia',mdhd,hdlr,minf)),sound?soundTrack(sound,ticks,offset,dinf):zero(0),meta)
 }
 const moov=movie(ftyp.length+movie(0).length+8)
 return new Blob([ftyp,moov,u32(size(payload)+8),text('mdat'),...payload],{type:'video/mp4'})
}

// Sound. WebCodecs encodes it, everything else is arithmetic on samples.
const RATE=48000
const soundConfig=codec=>({codec:codec==='aac'?'mp4a.40.2':'opus',sampleRate:RATE,numberOfChannels:2,bitrate:192000})
// AAC in an MP4 plays everywhere. A browser without that encoder (an open Chromium) puts Opus there.
async function soundFormat(format){
 if(!globalThis.AudioEncoder?.isConfigSupported||!globalThis.AudioData)return null
 for(const codec of format==='mp4'?['aac','opus']:['opus'])
  try{if((await AudioEncoder.isConfigSupported(soundConfig(codec))).supported)return codec}catch{}
 return null
}
// What sound a film can have here: {mp4:'aac'|'opus'|null, webm:'opus'|null}.
export async function audioFormats(){
 const [mp4,webm]=await Promise.all(['mp4','webm'].map(soundFormat))
 return {mp4,webm}
}
function checkSound(audio){
 const c=audio?.channels
 if(audio?.sampleRate!==RATE||c?.length!==2||!c.every(x=>x instanceof Float32Array)||c[0].length!==c[1].length)
  throw TypeError('Sound is {sampleRate:48000,channels:[Float32Array,Float32Array]} of one length')
 return c
}
// How long an Opus packet is, from its first byte (RFC 6716, 3.1), in samples of 48 kHz.
function opusLength(data){
 const c=data[0]>>3,n=[1,2,2,data[1]&63][data[0]&3]
 return n*(c<12?[480,960,1920,2880][c&3]:c<16?[480,960][c&1]:120<<(c&3))
}
async function encodePackets(codec,channels,signal){
 const packets=[],length=channels[0].length
 let description,failure
 const encoder=new AudioEncoder({
  error:e=>{failure=e},
  output(chunk,metadata){
   const d=metadata?.decoderConfig?.description
   if(d&&!description)description=ArrayBuffer.isView(d)?new Uint8Array(d.buffer,d.byteOffset,d.byteLength).slice():new Uint8Array(d).slice()
   const data=new Uint8Array(chunk.byteLength)
   chunk.copyTo(data)
   packets.push({data,duration:codec==='aac'?1024:opusLength(data)})
  }
 })
 try{
  encoder.configure(soundConfig(codec))
  for(let i=0;i<length;i+=RATE/10){
   signal?.throwIfAborted()
   const n=Math.min(RATE/10,length-i),data=new Float32Array(2*n)
   channels.forEach((c,k)=>data.set(c.subarray(i,i+n),k*n))
   const block=new AudioData({format:'f32-planar',sampleRate:RATE,numberOfFrames:n,numberOfChannels:2,timestamp:Math.round(i*1e6/RATE),data})
   try{encoder.encode(block)}finally{block.close()}
   if(encoder.encodeQueueSize>=16)await encoder.flush()
  }
  await encoder.flush()
 }catch(error){throw failure??error}
 finally{if(encoder.state!=='closed')encoder.close()}
 if(failure)throw failure
 return {packets,description}
}
// An AAC encoder starts with samples of its own, and each has another number of them (1024 to
// 2112) that WebCodecs does not tell. So a burst of noise goes through it once and
// is looked for in what comes out.
let measured
const primingOfAAC=()=>measured??=(async()=>{
 const at=6000,n=1500,from=new Float32Array(16384),heard=[]
 let seed=1
 for(let i=0;i<n;i++){seed=Math.imul(seed,48271)%2147483647;from[at+i]=.25*seed/2147483647}
 const {packets,description}=await encodePackets('aac',[from,from])
 let failure
 const decoder=new AudioDecoder({error:e=>{failure=e},output(a){
  const data=new Float32Array(a.numberOfFrames)
  a.copyTo(data,{planeIndex:0,format:'f32-planar'});heard.push(data);a.close()
 }})
 try{
  decoder.configure({codec:'mp4a.40.2',sampleRate:RATE,numberOfChannels:2,description})
  packets.forEach((p,i)=>decoder.decode(new EncodedAudioChunk({type:'key',timestamp:Math.round(i*1024e6/RATE),data:p.data})))
  await decoder.flush()
 }finally{if(decoder.state!=='closed')decoder.close()}
 if(failure)throw failure
 const sound=new Float32Array(heard.reduce((sum,d)=>sum+d.length,0))
 heard.reduce((i,d)=>(sound.set(d,i),i+d.length),0)
 let best=0,most=0
 for(let lag=0;lag<=4096;lag++){
  let sum=0
  for(let i=0;i<n;i++)sum+=from[at+i]*(sound[at+lag+i]??0)
  if(sum>most){most=sum;best=lag}
 }
 const energy=from.reduce((sum,v)=>sum+v*v,0)
 if(most<.5*energy)throw Error('The AAC encoder returned another sound')
 return best
})().catch(()=>2112)
// Safari hands over a whole descriptor. What belongs into the file is the part with tag 5.
function specificConfig(d){
 if(!d?.length)return bytes(0x11,0x90)
 if(d[0]!==3)return d
 for(let i=0;i<d.length;){
  const tag=d[i++]
  let n=0,b
  do{b=d[i++];n=n<<7|b&127}while(b&128)
  if(tag===5)return d.slice(i,i+n)
  i+=tag===3?3:tag===4?13:n
 }
 return bytes(0x11,0x90)
}
async function encodeSound(audio,{format,seconds,signal}){
 const given=checkSound(audio),length=Math.round(seconds*RATE),codec=await soundFormat(format)
 if(!codec)throw Error('This browser can not encode sound')
 // Half a second of silence behind the end flushes the last samples out of the encoder.
 const channels=given.map(c=>{
  const x=new Float32Array(length+RATE/2)
  x.set(c.subarray(0,length))
  // Sound that goes on beyond the last picture is not cut off with a click.
  if(c.length>length)for(let i=1;i<=480&&i<=length;i++)x[length-i]*=i/480
  return x
 })
 const {packets,description}=await encodePackets(codec,channels,signal)
 signal?.throwIfAborted()
 const head=codec==='opus'&&!description?join([text('OpusHead'),bytes(1,2,56,1,128,187,0,0,0,0,0)]):description
 const priming=codec==='opus'?head[10]|head[11]<<8:await primingOfAAC()
 let n=0,end=0
 while(end<priming+length){
  if(n===packets.length)throw Error('The sound encoder returned an incomplete programme')
  end+=packets[n++].duration
 }
 packets.length=n
 return {codec,rate:RATE,priming,length,packets,description:codec==='aac'?specificConfig(head):head}
}
// The sound alone, 24 bits a sample. Works in every browser.
export function wav(audio){
 const c=checkSound(audio),n=c[0].length,data=new Uint8Array(44+6*n),view=new DataView(data.buffer)
 data.set(text('RIFF'));data.set(text('WAVEfmt '),8);data.set(text('data'),36)
 for(const [at,v] of [[4,36+6*n],[16,16],[24,RATE],[28,6*RATE],[40,6*n]])view.setUint32(at,v,true)
 for(const [at,v] of [[20,1],[22,2],[32,6],[34,24]])view.setUint16(at,v,true)
 for(let i=0,at=44;i<n;i++)for(let k=0;k<2;k++,at+=3){
  const v=Math.round(Math.max(-1,Math.min(1,c[k][i]))*8388607)
  data[at]=v;data[at+1]=v>>8;data[at+2]=v>>16
 }
 return new Blob([data],{type:'audio/wav'})
}

async function configFor(format,width,height,fps){
 if(!globalThis.VideoEncoder?.isConfigSupported||!globalThis.VideoFrame)return
 const bitrate=Math.max(400000,Math.min(80000000,Math.round(width*height*fps*.22)))
 const blocks=Math.ceil(width/16)*Math.ceil(height/16)
 const avcLevel=blocks<=3600&&blocks*fps<=108000?'1f':blocks<=8704&&blocks*fps<=522240?'2a':'34'
 const codecs=format==='mp4'?['avc1.42E0'+avcLevel]:['vp09.00.51.08','vp8']
 for(const codec of codecs){
   const config={codec,width,height,framerate:fps,bitrate,latencyMode:'quality'}
   if(format==='mp4')config.avc={format:'avc'}
   try{if((await VideoEncoder.isConfigSupported(config)).supported)return config}catch{}
 }
}
export async function videoFormats(){
 const formats=['webm','mp4']
 const configs=await Promise.all(formats.map(format=>configFor(format,640,360,24)))
 return formats.filter((_,i)=>configs[i])
}

// audio: {sampleRate:48000,channels:[left,right]}, or a promise or a function that gives it
// when the last picture is in. It is cut or filled to the length of the picture.
// `sound` of the result says afterwards what became of it: {codec} or {error}. A film that
// took minutes is not thrown away because its sound failed.
export async function createVideo({width,height,fps,frames,format='webm',signal,audio}){
 signal?.throwIfAborted()
 if(![width,height].every(x=>Number.isInteger(x)&&x>=2&&x<=4096&&x%2===0))
   throw RangeError('Video dimensions must be even, 2 to 4096 pixels')
 if(!Number.isFinite(fps)||fps<1||fps>120||!Number.isInteger(frames)||frames<1||frames>36000||frames>600*fps)
   throw RangeError('Use 1–120 fps, up to 36,000 frames or 10 minutes')
 if(!['webm','mp4'].includes(format))throw RangeError('Use webm or mp4')
 const config=await configFor(format,width,height,fps)
 signal?.throwIfAborted()
 if(audio&&typeof audio!=='function'&&typeof audio.then!=='function')checkSound(audio)
 if(audio&&!await soundFormat(format))throw Error('This browser can not write sound into '+format+'. Save it as a WAV file beside the film.')
 if(!config)throw Error('No WebCodecs encoder for '+format+' at this resolution. Try a smaller size or another format.')
 const samples=[],log=observationLog()
 const stamp=i=>Math.round(i*1e6/fps)
 const keyInterval=Math.max(1,Math.round(2*fps))
 let submitted=0,total=0,description,failure,closed=false,busy=false,outcome=null
 function close(){
   if(closed)return
   closed=true
   signal?.removeEventListener('abort',close)
   if(encoder.state!=='closed')encoder.close()
   samples.length=0
 }
 function fail(error){failure=error;close()}
 function check(){
   signal?.throwIfAborted()
   if(failure)throw failure
   if(closed)throw Error('Video encoder closed')
 }
 const encoder=new VideoEncoder({
   error:fail,
   output(chunk,metadata){
     if(closed)return
     try{
       const i=samples.length,key=chunk.type==='key'
       if(chunk.timestamp!==stamp(i)||(!i&&!key))throw Error('Video encoder dropped or reordered frames')
       total+=chunk.byteLength
       if(total>512*1024*1024)throw Error('Clip exceeds 512 MiB. Reduce the frame size or duration.')
       const header=metadata?.decoderConfig?.description
       if(header){
         const next=new Uint8Array(header)
         if(description&&(next.length!==description.length||next.some((x,i)=>x!==description[i])))
           throw Error('The H.264 configuration changed during the shot')
         description=next
       }
       const data=new Uint8Array(chunk.byteLength)
       chunk.copyTo(data)
       samples.push({data,key,duration:stamp(i+1)-stamp(i)})
     }catch(error){fail(error)}
   }
 })
 try{encoder.configure(config)}catch(error){close();throw error}
 signal?.addEventListener('abort',close,{once:true})
 async function flush(){
   try{await encoder.flush()}catch(error){check();throw error}
   check()
 }
 async function record(){
   try{
     const programme=await(typeof audio==='function'?audio():audio)
     check()
     const sound=await encodeSound(programme,{format,seconds:frames/fps,signal})
     outcome={codec:sound.codec,seconds:sound.length/sound.rate}
     return sound
   }catch(error){check();outcome={codec:null,error:error.message}}
 }
 return {
   close,
   get sound(){return outcome},
   async add(canvas,observation){
     check()
     if(busy)throw Error('Await the previous frame first')
     if(submitted>=frames)throw Error('Too many video frames')
     if(canvas.width!==width||canvas.height!==height)throw Error('Frame size does not match the video')
     busy=true
     try{
       const i=submitted,timestamp=stamp(i)
       const frame=new VideoFrame(canvas,{timestamp,duration:stamp(i+1)-timestamp})
       try{encoder.encode(frame,{keyFrame:i%keyInterval===0})}finally{frame.close()}
       log.add(i,observation)
       submitted++
       // Bound the input queue even if a lightweight scene outruns the encoder.
       if(encoder.encodeQueueSize>=4)await flush()
     }catch(error){close();throw error}
     finally{busy=false}
   },
   async finish(){
     check()
     if(busy)throw Error('Await the previous frame first')
     busy=true
     try{
       if(submitted!==frames)throw Error('Incomplete video')
       await flush()
       if(samples.length!==frames)throw Error('Video encoder returned an incomplete sequence')
       const comment=log.description(),sound=audio?await record():undefined
       return format==='mp4'?mp4(config,samples,description,comment,sound):webm(config,samples,comment,sound)
     }finally{close()}
   }
 }
}
