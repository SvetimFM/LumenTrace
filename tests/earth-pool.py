"""Check the real Earth film worker against a serial replay in Chromium.

CHROMIUM=/path/to/chromium python tests/earth-pool.py [dist] [--rounds 3]
The measured interval is dispatch to complete worker reply on warm maps, at
fixed pose, grid and samples. It excludes DOM updates and compositor time.
"""
import argparse
import functools
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
from statistics import median
import threading

from playwright.sync_api import sync_playwright
from convergence import Quiet

RUN = """
async ({lanes,rounds,fallback})=>{
 const [{loadLens},{coasts},{planetCamera},{orbitProgress},{orbitView,pins,sunlightVector},
   {clouds},{locationFrame},{universe}]=await Promise.all([
     'lens-module','earth-coast','earth-film','earth-flight','earth-navigation','earth-render','roam','continuum'
   ].map(path=>import('./'+path+'.js')))
 const [module,atlas,map]=await Promise.all([loadLens(),coasts(),
   fetch('./locations/seattle.json').then(r=>r.json())])
 const worker=new Worker('./earth-worker.js',{type:'module'})
 worker.postMessage({module})
 const {lat,lon}=pins.find(p=>p.city==='seattle')
 const state={...universe(),lat,lon,yaw:.37}
 const world=locationFrame(state,'seattle',lat,lon)
 const settings={seed:state.seed,type:12,film:0,wb:5400,iso:100,sensor:0,ev:0,raw:1,coating:0,
   auto:true,stop:8,shutter:1/250}
 let counter=0,sent=false,errors=[]
 const send=(heightM,width,height,samples,district,save=false,cancel=false)=>new Promise((resolve,reject)=>{
   const id=++counter
   const view=orbitView({...state,progress:orbitProgress(heightM)},width,height)
   const chart=heightM<4000
   if(chart)view.groundSeed=world.seed
   const pose=planetCamera(view,sunlightVector(state),clouds(state),7,state.seed,chart?2:0,width,height)
   const start=performance.now()
   const timer=setTimeout(()=>reject(Error('Earth worker timed out')),30000)
   worker.onerror=e=>reject(Error(e.message))
   worker.onmessage=({data})=>{
     if(data.id!==counter){if(!data.progress)errors.push('stale reply');return}
     if(data.error)return reject(Error(data.error))
     if(cancel&&data.progress){
       clearTimeout(timer)
       worker.postMessage({id:++counter})
       return resolve()
     }
     if(!data.finished)return
     if(cancel)return reject(Error('exposure completed before cancellation'))
     clearTimeout(timer)
     resolve({...data,ms:performance.now()-start})
   }
   worker.postMessage({id,lanes,atlas:id===1?atlas:null,
     chart:chart&&!sent?{map,settings:state}:null,
     site:district?{key:'seattle',world,map:sent?undefined:map}:null,
     settings,pose,width,height,samples,motion:samples===1,save})
   if(chart)sent=true
 })
 const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).join('-')
 const results={}
 try{
   await send(13500000,260,150,1,false)
   if(fallback){
     // Ensure real helpers have booted before simulating their loss.
     for(let i=0;i<10;i++){
       if((await send(13500000,260,150,1,false)).remoteRows)break
     }
     const replay=await send(13500000,420,252,3,false)
     if(!replay.remoteRows||replay.lanes!==1)errors.push('fallback was not exercised')
     return {results:await digest(replay.image),errors}
   }
   for(const [name,args] of Object.entries({
     orbit:[13500000,420,252,3,false],
     clouds:[24000,260,150,1,false],
     seattle:[520,176,104,2,true],
     drag:[520,120,75,1,true],
     atlas:[520,120,75,1,false],
     shutter:[520,96,64,4,true,true]
   })){
     await send(...args)
     const ms=[]
     let signature,rows=0,active=0
     for(let i=0;i<rounds;i++){
       const data=await send(...args)
       if(!!data.district!==args[4]||data.samples!==args[3])errors.push(name+' incorrect film')
       const hash=await digest(data.image)
       if(i&&signature!==hash)errors.push(name+' unstable output')
       signature=hash
       if(data.save)results.negative=await digest(await data.digital.arrayBuffer())
       ms.push(data.ms);rows+=data.remoteRows;active=data.lanes
     }
     results[name]={ms,rows,active,signature}
   }
   // Interrupt a long exposure while the extra lanes have active rows.
   // A valid follow-up must have neither missing rows nor old district rays.
   await send(520,640,360,4,true,true,true)
   const after=await send(13500000,420,252,3,false)
   if(await digest(after.image)!==results.orbit.signature)errors.push('bad cancellation replay')
   return {results,errors}
 }finally{worker.terminate()}
}
"""

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root', type=Path, default=Path('dist'), nargs='?')
    parser.add_argument('--rounds', type=int, default=3)
    args = parser.parse_args()
    handler = functools.partial(Quiet, directory=str(args.root.resolve()))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
            args=['--disable-dev-shm-usage', '--disable-webgpu', '--disable-webgl'])
        page = browser.new_page()
        page.on('console', lambda msg: print(msg.text[:250]) if msg.type in ('error','warning') else None)
        page.goto(f'http://127.0.0.1:{server.server_port}/credits.txt')

        def run(lanes, fallback=False):
            payload = page.evaluate(RUN, {'lanes': lanes, 'rounds': args.rounds, 'fallback': fallback})
            assert not payload['errors'], payload['errors']
            return payload['results']

        one, many = run(1), run(5)
        for label, film in one.items():
            other = many[label]
            if label == 'negative':
                assert film == other, 'different DNG bytes'
                continue
            assert film['signature'] == other['signature'], f'{label} changed'
            assert not film['rows'] and other['rows'] and other['active'] == 5, (label, other)
            first, second = median(film['ms']), median(other['ms'])
            print(f'{label} · serial {first:.1f} ms, 5 lanes {second:.1f} ms, {first/second:.2f}×')
        # Simulate losing every helper at the second sample. The coordinator
        # must replay their claimed rows exactly once on its own lens.
        def interrupt(route):
            response = route.fetch()
            route.fulfill(response=response, body=response.text() + '''
self.Worker = class extends Worker {
  postMessage(job, ...args){
    if(job.pass===1)throw Error('Simulated helper failure')
    return super.postMessage(job,...args)
  }
}
''')

        page.route('**/earth-worker.js*', interrupt)
        assert run(5, True) == one['orbit']['signature'], 'partial failure corrupted the film'
        print('Earth film, district hits, negative, cancellation, parallel traversal and recovery passed.')
        browser.close()
        server.shutdown()
