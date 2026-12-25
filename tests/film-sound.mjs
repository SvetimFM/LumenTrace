// The files that createVideo writes, with and without sound. The encoders are stand-ins that
// hand over what ffmpeg encoded, so node can run it, and ffprobe and ffmpeg judge the container.
// In a browser: tests/agent-video.py.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const dir=mkdtempSync(join(tmpdir(),'film-sound-')),W=160,H=96,RATE=48000
const run=(name,...args)=>execFileSync(name,args,{maxBuffer:1<<28,stdio:['ignore','pipe','inherit']})
const ffmpeg=(...args)=>run('ffmpeg','-v','error','-y',...args)
// Every packet of a file of ffmpeg, as it lies there.
function packets(file){
 const bytes=new Uint8Array(readFileSync(file))
 const list=JSON.parse(run('ffprobe','-v','error','-show_packets','-of','json',file)).packets
 return {bytes,list:list.map(p=>({key:p.flags.includes('K'),data:bytes.slice(+p.pos,+p.pos+ +p.size)}))}
}
// The content of the first box of this name.
function boxOf(bytes,name){
 const at=Buffer.from(bytes.buffer).indexOf(name),n=new DataView(bytes.buffer).getUint32(at-4)
 return bytes.slice(at+4,at-4+n)
}
let video,allowed=['mp4a.40.2','opus']
globalThis.VideoFrame=class{constructor(_,o){Object.assign(this,o)}close(){}}
globalThis.AudioData=class{constructor(o){Object.assign(this,o)}close(){}}
globalThis.EncodedAudioChunk=class{constructor(o){Object.assign(this,o)}}
const chunk=(data,type,timestamp)=>({type,timestamp,byteLength:data.length,copyTo:to=>to.set(data)})
globalThis.VideoEncoder=class{
 static async isConfigSupported(config){return {supported:true,config}}
 constructor(o){this.o=o;this.i=0;this.state='configured';this.encodeQueueSize=0}
 configure(){}
 encode(f){const p=video.list[this.i++];this.o.output(chunk(p.data,p.key?'key':'delta',f.timestamp),{decoderConfig:{description:video.description}})}
 async flush(){}
 close(){this.state='closed'}
}
let turn=0
globalThis.AudioEncoder=class{
 static async isConfigSupported(config){return {supported:allowed.includes(config.codec)}}
 constructor(o){this.o=o;this.parts=[];this.state='configured';this.encodeQueueSize=0}
 configure(c){this.c=c}
 encode(a){this.parts.push(a.data)}
 async flush(){
  const n=this.parts.reduce((n,p)=>n+p.length,0),all=new Float32Array(n)
  let at=0
  for(const p of this.parts)for(let i=0,m=p.length/2;i<m;i++){all[at++]=p[i];all[at++]=p[i+m]}
  const raw=join(dir,'in'+turn),out=join(dir,'enc'+turn+++'.mp4'),opus=this.c.codec==='opus'
  writeFileSync(raw,new Uint8Array(all.buffer))
  ffmpeg('-f','f32le','-ar','48000','-ac','2','-i',raw,'-c:a',opus?'libopus':'aac','-b:a','192k',out)
  const {bytes,list}=packets(out)
  let description
  if(opus){const d=boxOf(bytes,'dOps');description=Uint8Array.of(...Buffer.from('OpusHead'),1,2,d[3],d[2],d[7],d[6],d[5],d[4],0,0,0)}
  for(const p of list)this.o.output(chunk(p.data,'key',0),{decoderConfig:{description}})
 }
 close(){this.state='closed'}
}
globalThis.AudioDecoder=class{
 constructor(o){this.o=o;this.data=[];this.state='configured'}
 configure(){}
 decode(c){const n=c.data.length+7;this.data.push(Uint8Array.of(0xff,0xf1,0x4c,0x80|n>>11,n>>3,n<<5&255|31,0xfc),c.data)}
 async flush(){
  const file=join(dir,'dec.aac');writeFileSync(file,Buffer.concat(this.data))
  const b=ffmpeg('-i',file,'-f','f32le','-ac','1','-'),pcm=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))
  this.o.output({numberOfFrames:pcm.length,copyTo:to=>to.set(pcm),close(){}})
 }
 close(){this.state='closed'}
}
const {createVideo,audioFormats,wav}=await import('../dist/agent-video.js')
async function film(options){
 const {frames}=options,out=await createVideo({width:W,height:H,...options})
 for(let i=0;i<frames;i++)await out.add({width:W,height:H})
 const blob=await out.finish()
 return {bytes:new Uint8Array(await blob.arrayBuffer()),sound:out.sound,type:blob.type}
}
try{
 // Without sound no byte is another than before there was sound (hashes from that version).
 let seed=7
 const noise=n=>Uint8Array.from({length:n},()=>(seed=Math.imul(seed,48271)%2147483647)&255)
 video={description:noise(31),list:Array.from({length:130},(_,i)=>({key:i%48===0,data:noise(40+i*7)}))}
 const before={mp4:'21239055fd0da770bcdcbc52',webm:'058c132ecd65c029802cfd4b'}
 for(const format of ['mp4','webm']){
  const {bytes,sound}=await film({frames:130,fps:24000/1001,format})
  const hash=createHash('sha256').update(bytes).digest('hex').slice(0,24)
  if(process.argv.includes('-hash'))console.log(format,hash)
  else assert.equal(hash,before[format],'silent '+format)
  assert(!sound)
 }
 if(process.argv.includes('-hash'))process.exit()

 // A click at 1 s, another at 2.5 s in the right ear only, and a tone that goes on beyond the end.
 const seconds=61/24,n=Math.round(seconds*RATE),L=new Float32Array(n+9000),R=new Float32Array(n+9000)
 const click=(c,at)=>{for(let i=0;i<48;i++)c[Math.round(at*RATE)-24+i]=.8*Math.sin(i/48*Math.PI)**2*(i&4?-1:1)}
 click(L,1);click(R,1);click(R,2.4)
 const audio={sampleRate:RATE,channels:[L,R]},source=join(dir,'v.mp4')
 ffmpeg('-f','lavfi','-i',`testsrc=s=${W}x${H}:r=24:d=${seconds}`,'-c:v','libx264','-profile:v','baseline','-pix_fmt','yuv420p','-g','48',source)
 const real=packets(source)
 video={list:real.list,description:boxOf(real.bytes,'avcC')}
 assert.equal(video.list.length,61)
 assert.deepEqual(await audioFormats(),{mp4:'aac',webm:'opus'})
 // WebM wants VP8, and ffmpeg may read our H.264 under that name only as packets. The sound is what counts there.
 for(const [format,codec] of [['mp4','aac'],['mp4','opus'],['webm','opus']]){
  allowed=codec==='aac'?['mp4a.40.2','opus']:['opus']
  const {bytes,sound}=await film({frames:61,fps:24,format,audio:codec==='aac'?audio:async()=>audio}),file=join(dir,codec+'.'+format),name=format+' '+codec
  writeFileSync(file,bytes)
  assert.equal(sound.codec,codec);assert.equal(sound.error,undefined)
  const info=JSON.parse(run('ffprobe','-v','error','-show_streams','-show_format','-show_packets','-of','json',file))
  const [v,a]=info.streams,of=i=>info.packets.filter(p=>p.stream_index===i)
  assert.equal(info.streams.length,2);assert.equal(a.codec_name,codec);assert.equal(a.channels,2);assert.equal(+a.sample_rate,RATE)
  assert.equal(of(0).length,61,name+' pictures')
  assert(Math.abs(+info.format.duration-seconds)<.021,name+' '+info.format.duration)
  if(format==='mp4')for(const s of [v,a])assert(Math.abs(+s.duration-seconds)<.0005,name+' '+s.codec_name+' '+s.duration)
  // Sound and picture lie side by side in the file: never more than a second to look for.
  let last=[0,0]
  for(const p of [...info.packets].sort((a,b)=>a.pos-b.pos)){last[p.stream_index]=+p.pts_time;assert(Math.abs(last[0]-last[1])<1.1,name+' interleaved')}
  // Exact to the sample after decoding, by a program that is not ours.
  const raw=ffmpeg('-i',file,'-map','0:a','-f','f32le','-'),pcm=new Float32Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length))
  // Of an MP4, ffmpeg keeps the last packet whole. What lies behind the end has to be silence.
  assert(pcm.length/2-n>=-1&&pcm.length/2-n<(format==='mp4'?1024:2),name+' samples '+pcm.length/2+' of '+n)
  assert(pcm.subarray(2*n).every(v=>Math.abs(v)<1e-3),name+' silent beyond the end')
  const find=(k,from,to)=>{let best=0,at=0;for(let i=from*RATE|0;i<to*RATE;i++){let e=0;for(let j=-24;j<24;j++)e+=Math.abs(pcm[2*(i+j)+k]);if(e>best){best=e;at=i}}return at/RATE}
  const [l,r,late]=[find(0,.5,1.5),find(1,.5,1.5),find(1,2.1,2.5)]
  assert(Math.max(Math.abs(l-1),Math.abs(r-1),Math.abs(late-2.4))<.0005,name+' clicks at '+[l,r,late])
  if(format==='mp4')assert.equal(ffmpeg('-xerror','-i',file,'-map','0:v','-f','rawvideo','-pix_fmt','gray','-').length,61*W*H)
  console.log(name,'61 pictures,',a.duration??info.format.duration,'s, clicks at',l.toFixed(4),late.toFixed(4))
 }
 // A film survives a failure of its sound and says so. What is no sound is refused at once.
 const lost=await film({frames:61,fps:24,format:'mp4',audio:async()=>{throw Error('no music')}})
 assert.deepEqual(lost.sound,{codec:null,error:'no music'})
 await assert.rejects(createVideo({width:W,height:H,frames:2,fps:24,audio:{sampleRate:44100,channels:[L,R]}}),/48000/)
 allowed=[]
 assert.deepEqual(await audioFormats(),{mp4:null,webm:null})
 await assert.rejects(createVideo({width:W,height:H,frames:2,fps:24,audio}),/WAV/)
 const file=join(dir,'a.wav');writeFileSync(file,new Uint8Array(await wav(audio).arrayBuffer()))
 const back=ffmpeg('-i',file,'-f','f32le','-'),pcm=new Float32Array(back.buffer.slice(back.byteOffset,back.byteOffset+back.length))
 assert.equal(pcm.length,2*L.length);assert(pcm.every((v,i)=>Math.abs(v-(i&1?R:L)[i>>1])<2e-7))
 console.log('silent files unchanged, failures told, WAV exact')
}finally{rmSync(dir,{recursive:true,force:true})}
