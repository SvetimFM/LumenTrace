"""Compare interactive path tracing at fixed altitudes across builds.

CHROMIUM=/path/to/chromium python tests/earth-drag.py ../v22/dist dist
Each round reverses the build order. Earth uses the main camera's shared
viewfinder and worker queue. We count writes to the
visible canvas and their actual pixel areas during pointer motion. Timing
excludes compositor delay, display scanout and physical input latency.
Core and RAM hints select a profile. They do not constrain the host.
"""
import argparse
from functools import partial
from http.server import ThreadingHTTPServer
import json
import os
from pathlib import Path
from statistics import median
import threading

from playwright.sync_api import sync_playwright
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.
from convergence import Quiet

OPEN = """
async alt=>{
  const result=await window.lumenMCP.callTool('lumen_camera',{altitude:alt,yaw:21.2})
  if(!result.ok)throw Error(result.error)
  const put=CanvasRenderingContext2D.prototype.putImageData
  window.traces=[]
  CanvasRenderingContext2D.prototype.putImageData=function(image,...args){
    put.call(this,image,...args)
    if(this.canvas.id==='screen')traces.push([performance.now(),image.width*image.height])
  }
  addEventListener('pointerdown',event=>window.down=event,true)
}
"""

SWEEP = """
()=>new Promise((resolve,reject)=>{
  const start=performance.now(),duration=2500
  const {target,pointerId,pointerType,clientX,clientY}=down
  if(!target.matches('.efField'))return reject(Error('Viewfinder did not capture pointer'))
  traces=[]
  function tick(){
    const now=performance.now(),phase=(now-start)/duration
    target.dispatchEvent(new PointerEvent('pointermove',{
      pointerId,pointerType,buttons:1,bubbles:true,isPrimary:true,
      clientX:clientX+85*Math.sin(phase*Math.PI*3),clientY:clientY+18*Math.sin(phase*Math.PI*4)
    }))
    if(phase<1)return requestAnimationFrame(tick)
    resolve({ms:now-start,frames:traces.map(([t,area])=>[t-start,area])})
  }
  requestAnimationFrame(tick)
})
"""


def sweep(browser, origin, metres):
    page = browser.new_page(viewport=dict(width=1040, height=730))
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.add_init_script("Object.defineProperty(navigator,'hardwareConcurrency',{value:8});"
                         "Object.defineProperty(navigator,'deviceMemory',{value:8});"
                         "localStorage.lumenEngine=JSON.stringify({backend:'cpu',side:0,n:0,still:4,fps:60})")
    page.goto(origin + '?continuum=1')
    page.wait_for_function('!!window.lumenMCP')
    page.locator('.efNegative').wait_for(timeout=60000)
    page.evaluate(OPEN, metres)
    page.locator('.efNegative').wait_for(timeout=60000)
    page.mouse.move(425, 310)
    page.mouse.down()
    result = page.evaluate(SWEEP)
    page.mouse.up()
    page.close()
    frames = result['frames']
    assert frames and not errors, (frames, errors)
    seconds = result['ms']/1000
    areas = [area for _, area in frames]
    return dict(altitude_m=metres, fps=round(len(frames)/seconds, 1), median_pixels=median(areas),
                megapixels_s=round(sum(areas)/1e6/seconds, 4), first_ms=round(frames[0][0], 1))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('builds', type=Path, nargs='*', default=[Path('dist')])
    parser.add_argument('--rounds', type=int, default=2)
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
            args=['--disable-dev-shm-usage', '--disable-webgpu', '--disable-webgl'])
        for i in range(args.rounds):
            for root in args.builds[::1 if i % 2 == 0 else -1]:
                handler = partial(Quiet, directory=str(root.resolve()))
                with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
                    threading.Thread(target=server.serve_forever, daemon=True).start()
                    base = f'http://127.0.0.1:{server.server_port}/'
                    for metres in (13500000, 520):
                        values = sweep(browser, base, metres)
                        print(json.dumps(dict(round=i+1, build=str(root), **values)), flush=True)
                    server.shutdown()
        browser.close()
