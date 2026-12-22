// A byte sink for machines without WebCodecs. Use exactly the worker films,
// projector and keyframes from the app. No frame interpolation or edits.
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {join,parse} from 'node:path'
import {renderFilm} from '../dist/agent-film.js'
import {captureTrack} from '../dist/track.js'
import {maple} from './grove.mjs'
import {closeRoom} from './node-room.mjs'

const file=process.argv[2]||'docs/evidence/maple.json',dir=process.argv[3]||'/tmp/lumen-media'
const calls=JSON.parse(await readFile(file)),[open,position,track,plan]=calls.map(c=>c.arguments)
const {width,height,samples,bounces,duration,fps,speed}=plan
const frames=Math.round(duration*fps)
await mkdir(dir,{recursive:true})
const output=join(dir,parse(file).name)
const movie=output+'.mp4'
let encoder
try{
 const room=await maple({width,height,pick:track,seed:open.seed,position,workers:Number(process.env.WORKERS||2)})
 const base=structuredClone(room.scene)
 const path=captureTrack(base,plan,frames,{width,height})
 const rows=[]
 const started=performance.now()
 encoder=spawn('ffmpeg',['-v','error','-f','rawvideo','-pixel_format','rgba','-video_size',width+'x'+height,
   '-framerate',String(fps),'-i','pipe:0','-c:v','libx264','-crf','13','-pix_fmt','yuv420p','-movflags','+faststart','-y',movie],
   {stdio:['pipe','ignore','inherit']})
 const finished=once(encoder,'close')
 await renderFilm({room,base,width,height,samples,bounces,frames,fps,
   ...path,
   async onFrame({canvas,stats,scene},i){
     const pixels=canvas.image.data
     const digest=createHash('sha256').update(pixels).digest('hex')
     const {field,site,point}=scene.inspect
     assert.equal(site.id,base.inspect.site.id)
     assert.equal(scene.time,base.time+i/fps*speed)
     const t=i/fps,turn=plan.keyframes[0].at,end=(frames-1)/fps
     const r=t<=turn?t/turn:(end-t)/(end-turn)
     const commanded=base.inspect.field*(plan.keyframes[0].field/base.inspect.field)**(r*r*(3-2*r))
     assert(Math.abs(field/commanded-1)<1e-9,'field error at '+i)
     rows.push({i,field,commanded,id:site.id,point,time:scene.time,digest,ms:performance.now()-started,
       rss:process.memoryUsage().rss,stats})
     if(i%12===0||i===frames-1)console.log(i,field,stats.backend,Math.round(rows.at(-1).ms),digest.slice(0,12))
     if(i===0||i===frames-1||i===frames>>1)await writeFile(output+'-'+i+'.rgba',pixels)
     if(!encoder.stdin.write(pixels))await once(encoder.stdin,'drain')
   }})
 encoder.stdin.end()
 assert.equal((await finished)[0],0)
 await writeFile(output+'.json',JSON.stringify(rows,null,1))
 const video=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_frames','-show_streams',
   '-show_entries','frame=best_effort_timestamp_time:stream=width,height,time_base','-of','json',movie]))
 assert.equal(video.frames.length,frames)
 const [a,b]=video.streams[0].time_base.split('/').map(Number)
 video.frames.forEach((f,i)=>assert(Math.abs(+f.best_effort_timestamp_time-i/fps)<=a/b))
 // The first exposure is opening inwards and the last opening
 // outwards. Compare the static photographs at their central poses
 // separately, retaining the full shutter integration in the movie.
 if(!speed){
   const endpoints=[]
   for(const i of [0,frames-1]){
     await renderFilm({room,base,width,height,samples,bounces,
       ...path,poseAt:()=>path.poseAt(i),onFrame({canvas}){
         endpoints.push(createHash('sha256').update(canvas.image.data).digest('hex'))
       }})
   }
   assert.equal(endpoints[0],endpoints[1],'frozen round trip, graded RGBA')
   if(samples===1)assert.equal(rows[0].digest,rows.at(-1).digest,'pin shutter')
   console.log('Matched both static endpoint photographs',endpoints[0])
 }
 console.log('Verified',frames,'decoded frames, timestamps and commanded fields')
}finally{
 if(encoder?.exitCode===null)encoder.kill()
 await closeRoom()
}
