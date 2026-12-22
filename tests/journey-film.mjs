import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {selection,startDetail,detailZoom,pickFrame} from '../dist/inspection.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {cameraPatch} from '../dist/agent-camera.js'
import {renderFilm} from '../dist/agent-film.js'
import {captureTrack} from '../dist/track.js'
import {waterfrontView} from './seattle.mjs'
import {nodeRoom,closeRoom,chartCanvas} from './node-room.mjs'

const file=process.argv[2]||'docs/evidence/seattle.json',dir=process.argv[3]||'/tmp/lumen-media'
const [open,position,pick,plan]=JSON.parse(await readFile(file)).map(c=>c.arguments)
const {width,height,samples,bounces,fps,duration,name,keyframes}=plan
const frames=Math.round(fps*duration)
const {g:base,city}=waterfrontView({seed:open.seed})
Object.assign(base,cameraPatch(base,position))
let encoder
await mkdir(dir,{recursive:true})
try{
 const room=await nodeRoom(base,width,height,Number(process.env.WORKERS||2))
 chartCanvas()
 const {geometry,dynamic,params}=sceneFrame(base,{city,aspect:width/height,side:960})
 Object.assign(room,{city,geometry,dynamic,packed:params})
 const gate=pickFrame(pick,{width,height})
 const hit=await room.pick(gate.x,gate.y,8000,true,gate)
 startDetail(base,selection(hit),undefined,gate)
 detailZoom(base,0)
 console.log('site',JSON.stringify(base.inspect.site))
 assert.equal(base.inspect.site.wing,-1)
 const track=captureTrack(base,plan,frames,{width,height})
 const movie=join(dir,name+'.mp4')
 const log=[],now=performance.now()
 encoder=spawn('ffmpeg',['-v','error','-f','rawvideo','-pix_fmt','rgba','-s',width+'x'+height,'-r',String(fps),
   '-i','pipe:0','-c:v','libx264','-crf','13','-pix_fmt','yuv420p','-movflags','+faststart','-y',movie],
   {stdio:['pipe','ignore','inherit']})
 const finished=once(encoder,'close')
 await renderFilm({room,base,frames,fps,width,height,samples,bounces,...track,async onFrame({scene,canvas,stats},i){
   const t=i/fps,k=keyframes.findIndex(k=>k.at>=t)
   const a=keyframes[Math.max(0,k-1)],b=keyframes[k]
   const commanded=k?a.field*(b.field/a.field)**((t-a.at)/(Math.min(b.at,(frames-1)/fps)-a.at)):a.field
   const field=scene.inspect?.field??scene.observedField
   const id=(scene.inspect?.site??scene.observedSite)?.id
   assert.equal(id,base.inspect.site.id)
   assert(Math.abs(field/commanded-1)<1e-9,'field missed '+i)
   const pixels=canvas.getContext('2d').getImageData(0,0,width,height).data
   const row={i,t,field,commanded,id,time:scene.time,point:scene.inspect?.point,eye:scene.target,
     ms:performance.now()-now,rss:process.memoryUsage().rss,stats}
   if(i%8===0||i===frames-1)console.log(i,t.toFixed(2),field.toPrecision(4),stats.backend,Math.round(row.ms))
   if(process.env.KEEP_RAW&&i%12===0)await writeFile(join(dir,name+'-'+i+'.rgba'),pixels)
   log.push(row)
   if(!encoder.stdin.write(pixels))await once(encoder.stdin,'drain')
 }})
 encoder.stdin.end()
 assert.equal((await finished)[0],0)
 await writeFile(join(dir,name+'-frames.json'),JSON.stringify(log))
 const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_frames','-select_streams','v',
   '-show_entries','frame=best_effort_timestamp_time:stream=time_base','-of','json',movie]))
 assert.equal(probe.frames.length,frames)
 const [u,v]=probe.streams[0].time_base.split('/').map(Number)
 probe.frames.forEach((f,i)=>assert(Math.abs(+f.best_effort_timestamp_time-i/fps)<=u/v))
 console.log('Verified',frames,'decoded frames, all commanded fields and site identity')
}finally{
 if(encoder?.exitCode===null)encoder.kill()
 await closeRoom()
}
