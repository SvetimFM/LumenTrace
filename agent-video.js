import {observationLog} from './photograph.js?v=5e3975753feb'
// Offline, silent video. The frame index is the only clock. Both containers
// carry a seek index and an explicit duration, including the last exposure.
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

function webm({width,height,framerate:fps,codec},samples,comment){
 const header=element(0x1a45dfa3,number(0x4286,1),number(0x42f7,1),number(0x42f2,4),number(0x42f3,8),
   element(0x4282,text('webm')),number(0x4287,4),number(0x4285,2))
 const info=element(0x1549a966,number(0x2ad7b1,1000000),element(0x4489,float64(samples.length*1000/fps)),
   element(0x4d80,text('LumenTrace')),element(0x5741,text('LumenTrace')))
 const tracks=element(0x1654ae6b,element(0xae,number(0xd7,1),number(0x73c5,1),number(0x83,1),number(0x9c,0),
   element(0x86,text(codec==='vp8'?'V_VP8':'V_VP9')),number(0x23e383,Math.round(1e9/fps)),
   element(0xe0,number(0xb0,width),number(0xba,height))))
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
     if(relative>32767)throw Error('WebM keyframes are too far apart')
     parts.push(join([bytes(0xa3),vint(data.length+4),bytes(0x81),u16(relative),bytes(key?128:0)]),data)
     i++
   }while(i<samples.length&&!samples[i].key)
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
function mp4({width,height},samples,description,comment){
 if(!description)throw Error('The H.264 encoder did not supply an AVC configuration')
 const ftyp=box('ftyp',text('isom'),u32(512),text('isomiso2avc1mp41'))
 const ticks=samples.reduce((sum,s)=>sum+s.duration,0)
 const clock=join([zero(8),u32(1000000),u32(ticks)])
 const mvhd=full('mvhd',0,clock,u32(65536),u16(256),zero(10),matrix,zero(24),u32(2))
 const tkhd=full('tkhd',7,zero(8),u32(1),zero(4),u32(ticks),zero(16),matrix,u32(width*65536),u32(height*65536))
 const mdhd=full('mdhd',0,clock,u16(0x55c4),zero(2))
 const hdlr=full('hdlr',0,zero(4),text('vide'),zero(12),text('LumenTrace\0'))
 const vmhd=full('vmhd',1,zero(8))
 const dinf=box('dinf',full('dref',0,u32(1),full('url ',1)))
 const avc1=box('avc1',zero(6),u16(1),zero(16),u16(width),u16(height),
   u32(72*65536),u32(72*65536),zero(4),u16(1),zero(32),u16(24),u16(65535),box('avcC',description))
 const stsd=full('stsd',0,u32(1),avc1)
 const keys=[],runs=[]
 for(const [i,s] of samples.entries()){
   if(s.key)keys.push(u32(i+1))
   if(runs.at(-1)?.duration===s.duration)runs.at(-1).count++
   else runs.push({count:1,duration:s.duration})
 }
 const stts=full('stts',0,u32(runs.length),join(runs.flatMap(r=>[u32(r.count),u32(r.duration)])))
 const stss=full('stss',0,u32(keys.length),join(keys))
 const stsc=full('stsc',0,u32(1),u32(1),u32(samples.length),u32(1))
 const stsz=full('stsz',0,u32(0),u32(samples.length),join(samples.map(s=>u32(s.data.length))))
 // ISO Base Media metadata. ©cmt is a four-byte atom name (Latin-1).
 const meta=comment?box('udta',full('meta',0,
   full('hdlr',0,zero(4),text('mdirappl'),zero(9)),
   box('ilst',box('cmt',full('data',1,zero(4),text(comment)))))):zero(0)
 function movie(offset){
   const stco=full('stco',0,u32(1),u32(offset))
   const stbl=box('stbl',stsd,stts,stss,stsc,stsz,stco)
   const minf=box('minf',vmhd,dinf,stbl)
   return box('moov',mvhd,box('trak',tkhd,box('mdia',mdhd,hdlr,minf)),meta)
 }
 const payload=samples.map(s=>s.data)
 const moov=movie(ftyp.length+movie(0).length+8)
 return new Blob([ftyp,moov,u32(size(payload)+8),text('mdat'),...payload],{type:'video/mp4'})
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

export async function createVideo({width,height,fps,frames,format='webm',signal}){
 signal?.throwIfAborted()
 if(![width,height].every(x=>Number.isInteger(x)&&x>=2&&x<=4096&&x%2===0))
   throw RangeError('Video dimensions must be even, 2 to 4096 pixels')
 if(!Number.isFinite(fps)||fps<1||fps>120||!Number.isInteger(frames)||frames<1||frames>36000||frames>600*fps)
   throw RangeError('Use 1–120 fps, up to 36,000 frames or 10 minutes')
 if(!['webm','mp4'].includes(format))throw RangeError('Use webm or mp4')
 const config=await configFor(format,width,height,fps)
 signal?.throwIfAborted()
 if(!config)throw Error('No WebCodecs encoder for '+format+' at this resolution. Try a smaller size or another format.')
 const samples=[],log=observationLog()
 const stamp=i=>Math.round(i*1e6/fps)
 const keyInterval=Math.max(1,Math.round(2*fps))
 let submitted=0,total=0,description,failure,closed=false,busy=false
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
 return {
   close,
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
       const comment=log.description()
       return format==='mp4'?mp4(config,samples,description,comment):webm(config,samples,comment)
     }finally{close()}
   }
 }
}
