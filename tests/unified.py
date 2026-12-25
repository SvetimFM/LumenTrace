"""Exercise live and settled WASM frames on the real browser camera.

Run CHROMIUM=/path/to/chromium python tests/unified.py [dist-or-staged-site].
Set PREVIEWS to save full UI screenshots. Probes observe the canvas and
worker responses. The WASM binary, inputs, samples and outputs are untouched.
"""
import functools
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
import re
import sys
import threading
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.
from convergence import Quiet


# Observe requests as well as successful context creation. Disabling WebGL
# alone could hide a regression by silently activating a fallback.
CONTEXT_PROBE = """
for(const type of [globalThis.HTMLCanvasElement,globalThis.OffscreenCanvas]){
  if(!type)continue
  const get=type.prototype.getContext
  type.prototype.getContext=function(name,...args){
    if(/webgl/i.test(name))console.error('Unexpected context '+name)
    return get.call(this,name,...args)
  }
}
"""

# Read back the actual compiled entry points invoked by each worker. Keep
# just row zero per pass. Avoid relying on a UI label for transport identity.
WORKER_PROBE = CONTEXT_PROBE + """
globalThis.traces=[]
{
  const proto=WebAssembly.Instance.prototype
  const {get}=Object.getOwnPropertyDescriptor(proto,'exports')
  Object.defineProperty(proto,'exports',{get(){
    const api={...get.call(this)}
    for(const name of ['render','renderBatch']){
      const call=api[name]
      if(!call)continue
      api[name]=(...a)=>{
        const value=call(...a)
        if(!a[2])traces.push([name,a[4],...a.slice(0,2)])
        return value
      }
    }
    return api
  }})
}
"""

# Sample the actual film at presentation time, including transient frames
# which can finish and be replaced between two Playwright polls.
PAGE_PROBE = CONTEXT_PROBE + """
// Fix the worker budget and Earth sample count across machines.
Object.defineProperty(navigator,"hardwareConcurrency",{value:3})
Object.defineProperty(navigator,"deviceMemory",{value:2})
localStorage.lumenEngine=JSON.stringify({backend:'cpu',side:0,n:0,still:4,fps:60,detail:'fast'})
window.films=[]
const put=CanvasRenderingContext2D.prototype.putImageData
CanvasRenderingContext2D.prototype.putImageData=function(image,...args){
  put.call(this,image,...args)
  if(!window.watching||!this.canvas.matches(watching))return
  const {width:w,height:h,data}=image
  let sum=0,sq=0,n=0
  for(let i=0;i<data.length;i+=4*Math.max(1,Math.floor(w*h/4096))){
    const y=(data[i]+2*data[i+1]+data[i+2])/4
    sum+=y;sq+=y*y;n++
  }
  films.push({w,h,mean:sum/n,sd:Math.sqrt(sq/n-(sum/n)**2)})
}
"""

CAMERA = "document.querySelector('#status span').textContent==='Ready'"
EARTH = "/\\d+ spp/.test(document.querySelector('.efFilm')?.textContent)"
SLIDE = "document.querySelector('#matter .scopeField')?.dataset.phase==='settled'"
CASES = [
    ('studio', 'glass.html', '#screen', 'render', CAMERA),
    ('street', '?city=seattle', '#screen', 'render', CAMERA),
    ('silk', 'nocturne.html', '#screen', 'render', CAMERA),
    ('earth', '?continuum=1', '#screen', 'render', EARTH),
    ('slide', '?slide=0', '#screen', 'render', SLIDE),
    ('wing', '?slide=8', '#screen', 'render', SLIDE),
]


def probe(route):
    response = route.fetch()
    route.fulfill(response=response, body=WORKER_PROBE + response.text())


def check(browser, origin, name, path, selector, kernel, settled):
    page = browser.new_page(viewport=dict(width=760, height=500))
    page.set_default_timeout(90000)
    errors = []

    def problem(message):
        errors.append(message)
        print(name, message, flush=True)

    page.on('pageerror', lambda e: problem(str(e)))
    page.on('console', lambda msg: problem(msg.text) if msg.type == 'error' else None)
    page.on('response', lambda r: problem(r.url) if r.status >= 400 else None)
    retired = ('.frag', '/weave.js', '/city-gl.js', '/earth-shader.js', '/wing-worker.js',
               '/earth-worker.js', '/matter-worker.js', '/kit-worker.js', '/earth-strip-worker.js')
    page.on('request', lambda r: problem(r.url) if urlsplit(r.url).path.endswith(retired) else None)
    page.add_init_script(PAGE_PROBE)
    page.route(re.compile(r'/trace-worker\.js(\?|$)'), probe)
    page.goto(origin + path)
    canvas = page.locator(selector)
    canvas.wait_for()
    page.wait_for_function(settled)
    page.evaluate("s=>{window.watching=s}", selector)
    # Compare a small fixed grid before and after the gesture so a
    # correctly scheduled yet frozen camera also fails this test.
    fingerprint = '''c=>{
      const image=document.createElement('canvas')
      image.width=32;image.height=18
      image.getContext('2d').drawImage(c,0,0,32,18)
      return image.toDataURL()
    }'''
    initial = canvas.evaluate(fingerprint)
    for worker in page.workers:
        worker.evaluate("globalThis.traces?.splice(0)")
    if name == 'silk':
        page.locator('#gust').click()
        page.wait_for_function('films.length>=2')
        page.locator('#runSilk').click()
    else:
        pointer = {'slide': '.scopeField', 'wing': '.scopeField', 'earth': '.efField'}.get(name, selector)
        assert not page.locator('#matter canvas,#earthFlight canvas').count()
        page.locator(pointer).dispatch_event('wheel', {'deltaY': -120, 'clientX': 380, 'clientY': 250})
    page.wait_for_function('films.length>=3 && (' + settled + ')')
    assert initial != canvas.evaluate(fingerprint), f'{name}: unchanged composition'
    frames = page.evaluate('films')
    traces = [t for worker in page.workers for t in worker.evaluate('globalThis.traces||[]')]
    assert {t[0] for t in traces} == {kernel}, (name, traces)
    for frame in frames:
        assert [kernel, 0, frame['w'], frame['h']] in traces, (name, frame, traces)
    a, b = frames[0], frames[-1]
    samples = sorted(s for _, s, w, h in traces if (w, h) == (b['w'], b['h']))
    assert samples == list(range(4)), (name, traces)
    assert all(0 < f['mean'] < 254 and f['sd'] > 3 for f in frames), (name, frames)
    assert a['w'] * a['h'] < b['w'] * b['h'], (name, frames)
    assert abs(a['w']/a['h'] - b['w']/b['h']) < .035, (name, frames)
    assert not errors, (name, errors)
    print(f"{name}: {kernel} {a['w']}×{a['h']} → {b['w']}×{b['h']}, "
          f"{max(samples)+1} samples, σ {b['sd']:.1f}", flush=True)
    if folder := os.getenv('PREVIEWS'):
        page.screenshot(path=str(Path(folder)/f'unified-{name}.png'))
    page.close()


if __name__ == '__main__':
    root = Path(sys.argv[1] if len(sys.argv) > 1 else 'dist').resolve()
    handler = functools.partial(Quiet, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
            args=['--disable-dev-shm-usage', '--disable-webgpu', '--disable-webgl'])
        for case in CASES:
            check(browser, f'http://127.0.0.1:{server.server_port}/', *case)
        browser.close()
        server.shutdown()
