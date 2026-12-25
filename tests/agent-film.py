"""Compare offscreen takes against the real shutter with Chromium and the worker pool."""
import functools
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
import re
import sys
import threading
from playwright.sync_api import sync_playwright
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.
from convergence import Quiet

CHECK = r"""
async revision => {
 const [{Darkroom},{renderFilm},{capture},{generate},{saveFrame},{fieldDestination,takeMesh},{specimenScene},{readSlide},{captureTrack}]=
  await Promise.all(['darkroom','agent-film','exposure','world','drape','stream','specimen','matter','track'].map(k=>import('./'+k+'.js'+revision)))
 function check(value,why){if(!value)throw Error(why)}
 const room=new Darkroom(document.createElement('canvas'),()=>{})
 room.backend='cpu'
 await room.init()
 room.workerBudget=2
 // Suppress unrelated live previews while retaining the real camera workers.
 const uncover=room.cover(true)
 // The shutter records the whole 3:2 sensor, so the takes it is compared with do too.
 const width=96,height=64,samples=2,bounces=4
 room.aspect=width/height
 room.physicalSide=960
 const digest=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data))).join('.')
 const serialize=s=>JSON.stringify(s,(_,v)=>typeof v==='bigint'?v.toString()+'n':v)
 async function run(options={}){
   const base=saveFrame(room.scene),before=serialize(base)
   let last=0
   const frames=[],linear=[]
   await renderFilm({room,base,width,height,samples,bounces,
     readLinear:(data,request)=>linear.push({data:data.slice(),field:request.frame.field}),
     progress:f=>{check(f>=last&&f<=1,'progress');last=f},
     onFrame:async({canvas,stats,raw,scene},i)=>{
       check(i===frames.length&&canvas.width===width&&canvas.height===height,'frame shape')
       check(stats.backend==='WASM'&&stats.n===samples&&stats.bounces===bounces,'render settings')
       check(!!raw===!!options.raw,'negative selection')
       const pixels=canvas.getContext('2d').getImageData(0,0,width,height).data
       const read=linear[i]
       check(read?.data.length===width*height*3,'missing linear film')
       frames.push({time:scene.time,field:read.field,linear:await digest(read.data),image:await digest(pixels),raw:raw&&await digest(await raw.arrayBuffer())})
     },...options})
   check(last===1&&!room.exporting,'shutter released')
   check(before===serialize(base)&&before===serialize(saveFrame(room.scene)),'live camera changed')
   return frames
 }
 room.scene=generate(9,9909)
 const [shot]=await run({raw:true,spectral:true})
 const still=await capture(room,{n:samples,bounces,side:width,spectral:true,raw:1},
                           new AbortController().signal,()=>{})
 check(shot.raw===await digest(await still.raw.arrayBuffer()),'standard and offscreen DNG differ')
 check(shot.image===(await run({spectral:true}))[0].image,'negative altered developed image')
 const movie={frames:3,fps:12,poseAt:i=>({yaw:.09*i})}
 const [a,b,c]=await run(movie)
 check(a.image!==b.image&&b.image!==c.image&&c.time===2/12,'camera pose or fixed timeline')
 const hold=await run({...movie,poseAt:()=>({time:1.125})})
 check(hold.every(f=>f.time===1.125&&f.image===hold[0].image),'frozen scene changed')
 for(const mode of ['before','during','consumer']){
   const ctrl=new AbortController()
   if(mode==='before')ctrl.abort()
   try {
     await run({...movie,signal:ctrl.signal,progress:()=>{if(mode==='during')ctrl.abort()},
       onFrame:()=>{if(mode==='consumer')throw Error('Encoder failed');throw Error('Unexpected exposure')}})
     throw Error('Expected rejection')
   }catch(e){check(mode==='consumer'?e.message==='Encoder failed':e.name==='AbortError',e.message)}
   check(!room.exporting&&!room.team.some(w=>w.request),'stuck shutter after '+mode)
 }
 room.backend='auto'
 let attempts=0
 room.gpu={photo(){attempts++;throw Error('Simulated device loss')}}
 check(JSON.stringify(await run(movie))===JSON.stringify([a,b,c])&&attempts===1,'CPU retry mismatch')
 room.backend='cpu'
 for(const type of [7,10,13,6]){
   room.scene=type===6?await fieldDestination('quay',8220):generate(type,type*1000+type)
   if(type===6)room.city=takeMesh(room.scene)
   const first=await run({frames:3,fps:12})
   const second=await run({frames:3,fps:12})
   check(first[0].image!==first[2].image&&JSON.stringify(first)===JSON.stringify(second),'replay '+type)
 }
 const slide=readSlide('https://example.org/?slide=8&seed=8322')
 slide.aspect=width/height
 const base=room.scene=specimenScene(slide)
 const look=await run({raw:true})
 const limit=5e-19
 const plan={fps:12,duration:1,speed:0,easing:'linear',keyframes:[
   {at:1/12,field:look[0].field},{at:.5,field:limit},{at:11/12,field:look[0].field}]}
 const scale=await run({raw:true,frames:13,fps:12,...captureTrack(base,plan,13,{width,height})})
 for(const i of [0,12])check(JSON.stringify(scale[i])===JSON.stringify(look[0]),'changed film on return')
 check(Math.abs(scale[6].field/limit-1)<1e-9&&scale[6].linear!==look[0].linear,'scale crossing')
 uncover(false)
 room.team.forEach(w=>w.terminate())
 return 'Shutter / DNG equality, camera paths, cancellation, GPU retry, optical to 0.5 am round trip, flower, silk, wet-glass and Quay replay passed.'
}
"""

if __name__ == '__main__':
    root = Path(sys.argv[1] if len(sys.argv) > 1 else 'dist').resolve()
    with ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'), args=['--disable-webgpu'])
        page = browser.new_page()
        page.goto(f'http://127.0.0.1:{server.server_port}/credits.txt')
        # Use a single module graph so cloth and district caches share identity.
        revision = re.search(r'camera\.js(\?v=[0-9a-f]+)', (root / 'index.html').read_text())
        print(page.evaluate(CHECK, revision[1] if revision else ''))
        browser.close()
        server.shutdown()
