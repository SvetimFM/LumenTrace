"""Exercise high-rate pointer and wheel bursts on the WASM camera.

Run CHROMIUM=/path/to/chromium python tests/touch-input.py [dist-or-staged-site].
Use real touch capture and inject extra samples in the same task. Check work
counts instead of imposing wall-clock thresholds on slower machines.
"""
from functools import partial
from http.server import ThreadingHTTPServer
import math
import os
from pathlib import Path
import sys
import threading
from playwright.sync_api import sync_playwright
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.
from convergence import Quiet


PROBE = '''async()=>{
 const module=performance.getEntriesByType('resource').find(r=>new URL(r.name).pathname.endsWith('/darkroom.js'))
 const {Darkroom}=await import(module.name)
 const proto=Darkroom.prototype,update=proto.update
 const canvas=HTMLCanvasElement.prototype,width=Object.getOwnPropertyDescriptor(canvas,'width')
 const ctx=CanvasRenderingContext2D.prototype,fill=ctx.fillText
 const log=window.logInput={}
 window.reset=()=>Object.assign(log,{updates:[],allocations:0,labels:0})
 reset()
 proto.update=function(s,quick=false,...rest){
   log.updates.push({quick,lens:s.lens,yaw:s.yaw})
   return update.call(this,s,quick,...rest)
 }
 Object.defineProperty(canvas,'width',{...width,set(w){
   if(this.matches('.ruler canvas'))log.allocations++
   width.set.call(this,w)
 }})
 ctx.fillText=function(...args){
   if(this.canvas.matches('.ruler canvas'))log.labels++
   return fill.apply(this,args)
 }
 window.contact=[]
 document.addEventListener('pointerdown',e=>contact.push(e.pointerId),true)
 window.burst=(target,kind,count,x,y)=>{
   reset()
   const start=performance.now()
   for(let i=1;i<=count;i++){
     const event=kind==='move' ? new PointerEvent('pointermove',{
       pointerType:'touch',pointerId:contact.at(-1),clientX:x+i,clientY:y,buttons:1,bubbles:true
     }) : new WheelEvent('wheel',{deltaY:-4,bubbles:true,cancelable:true})
     // A wheel event would round its place to whole pixels.
     if(kind==='wheel')Object.defineProperties(event,{clientX:{value:x},clientY:{value:y}})
     target.dispatchEvent(event)
   }
   return performance.now()-start
 }
}'''


def check(browser, origin, size, dpr):
    page = browser.new_page(viewport=dict(zip(('width', 'height'), size)), device_scale_factor=dpr,
                            is_mobile=True, has_touch=True)
    page.set_default_timeout(90000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script('''
      Object.defineProperty(navigator,'hardwareConcurrency',{value:3})
      Object.defineProperty(navigator,'deviceMemory',{value:2})
      localStorage.lumenEngine=JSON.stringify({backend:'cpu',still:4,detail:'fast'})
    ''')
    page.goto(origin+'glass.html')
    page.locator("#load").wait_for(state="hidden")
    page.evaluate(PROBE)
    cdp = page.context.new_cdp_session(page)

    def touch(*points):
        cdp.send('Input.dispatchTouchEvent', dict(type='touchStart' if points else 'touchEnd',
                 touchPoints=[dict(x=x, y=y, id=i) for i,(x,y) in enumerate(points)]))

    # A zoom holds what is under the contact. In the exact middle of the
    # picture it does not turn the camera at all.
    center = page.locator('#screen').bounding_box()
    x, y = center['x']+center['width']/2, center['y']+center['height']/2
    ruler = page.locator('.ruler').bounding_box()
    rx, ry = round(ruler['x']+ruler['width']/2), round(ruler['y']+ruler['height']/2)
    start = float(page.locator('#kitFocal').text_content().split()[0])
    f = min(1, (rx+64-ruler['x']-17)/(ruler['width']-34))
    dial = round(6 * 400**f)
    zoom = round(dial * math.exp(64*4*.0018))
    for kind, selector, coords, expected in [
        ('orbit', '#screen', [(x,y)], start),
        ('pinch', '#screen', [(x-50,y),(x+50,y)], round(start*1.64)),
        ('dial', '.ruler', [(rx,ry)], dial),
        ('wheel', '#screen', [], zoom),
        ('dial wheel', '.ruler', [], zoom+64),
    ]:
        if coords:
            touch(*coords)
        tx, ty = coords[-1] if coords else (x,y)
        elapsed = page.evaluate('([s,k,x,y])=>burst(document.querySelector(s),k,64,x,y)',
                                [selector, 'move' if coords else 'wheel', tx, ty])
        page.evaluate('()=>new Promise(requestAnimationFrame)')
        if coords:
            touch()
        page.wait_for_function('logInput.updates.some(r=>!r.quick)')
        log = page.evaluate('logInput')
        updates = log['updates']
        print(size, kind, '64 events', round(elapsed,2), 'ms', len(updates), 'updates',
              log['allocations'], 'resizes', log['labels'], 'labels', updates[-1], flush=True)
        # A wheel asks once what is under the pointer, however many events it
        # sends. The answer can bring one more picture, and the macro that
        # begins with it brings its own controls.
        asked = kind=='wheel'
        quick = [r['quick'] for r in updates]
        assert quick==[True,False] or asked and quick==[True,True,False], (kind,updates)
        assert all(r['lens']==expected and math.isclose(r['yaw'], -64*.003) for r in updates), (expected,updates)
        assert int(page.locator('.ruler input').input_value()) == expected-6
        assert page.locator('#kitFocal').text_content()==f'{int(expected)} mm'
        assert log['allocations']<=asked and (kind!='orbit' or not log['labels']), (kind,log)
    # One undo reverses one scroll gesture, also the one that led into the
    # macro. A cancelled drag that ends in the same task must settle once,
    # without a trailing quick preview.
    for lens in (zoom,dial):
        page.evaluate("document.getElementById('undoCam').click()")
        assert int(page.locator('.ruler input').input_value())==lens-6
    touch((x,y))
    page.evaluate('''([x,y])=>{
      const c=document.getElementById('screen')
      burst(c,'move',64,x,y)
      c.dispatchEvent(new PointerEvent('pointercancel',{pointerId:contact.at(-1)}))
    }''', [x,y])
    touch()
    page.evaluate('()=>new Promise(requestAnimationFrame)')
    final = page.evaluate('logInput.updates')
    assert len(final)==1 and not final[0]['quick'] and final[0]['yaw']<-.192, final
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    root = Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root))) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
                   args=['--disable-dev-shm-usage','--disable-webgpu','--disable-webgl','--disable-gpu'])
        for size,dpr in [((390,844),3),((1024,768),2)]:
            check(browser,f'http://127.0.0.1:{server.server_port}/',size,dpr)
        browser.close()
        server.shutdown()
