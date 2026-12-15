"""Run CHROMIUM=/path/to/chromium python tests/micro-device.py [dist-or-staged-site]."""
import functools
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
import re
import sys
import threading

from playwright.sync_api import sync_playwright
from unified import Quiet, SLIDE, probe


SETUP = """
Object.defineProperty(navigator, 'gpu', {value:undefined})
Object.defineProperty(navigator, 'hardwareConcurrency', {value:6})
Object.defineProperty(navigator, 'deviceMemory', {value:4})
window.films=[]
const put=CanvasRenderingContext2D.prototype.putImageData
CanvasRenderingContext2D.prototype.putImageData=function(image,...args){
  put.call(this,image,...args)
  if(this.canvas.matches('#matter canvas'))films.push([image.width,image.height])
}
window.focusAt=offset=>{
  const input=document.querySelector('.scopeBench input')
  input.value=offset
  input.dispatchEvent(new Event('input'))
}
"""
NO_WORKER = """
window.Worker=new Proxy(Worker,{construct(target,args){
  if(String(args[0]).includes('matter-worker')){
    window.disabledMicroscopeWorker=true
    throw Error('Test local rendering')
  }
  return new target(...args)
}})
"""


def check(browser, origin, role, width, height, scale, side):
    page = browser.new_page(viewport=dict(width=width, height=height),
                            device_scale_factor=scale, has_touch=True, is_mobile=True)
    page.set_default_timeout(120000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script(SETUP)
    if role == 'fallback':
        page.add_init_script(NO_WORKER)
    page.route(re.compile(r'/matter-worker\.js(\?|$)'), probe)
    page.goto(origin + '?slide=8')
    page.locator('#matter canvas').wait_for()
    page.wait_for_function(SLIDE)

    def read_passes():
        return [t for worker in page.workers for t in worker.evaluate('globalThis.traces?.splice(0)||[]')]

    initial = read_passes()
    if role == 'fallback':
        assert page.evaluate('window.disabledMicroscopeWorker')
    else:
        assert any(t[0] == 'microFilm' and t[1] == 3 for t in initial), initial

    page.evaluate('films.length=0;focusAt(17)')
    page.wait_for_function('films.length>=2 && (' + SLIDE + ')')
    frames = page.evaluate('films')
    assert max(frames[0]) < max(frames[-1]) == side, frames
    # A slow first motion frame can trigger a smaller motion grid. The
    # final exposure must still use its original unfiltered radiance.
    passes = read_passes()
    assert len(passes) <= 1 and all(t[1] == 0 and t[2:] == frames[0] for t in passes), passes

    # Allow the 180 ms settle timer to fire while the document is hidden.
    page.evaluate("""()=>{
      films.length=0
      Object.defineProperty(document,'hidden',{configurable:true,value:true})
      document.dispatchEvent(new Event('visibilitychange'))
      focusAt(-8)
    }""")
    page.wait_for_timeout(360)
    assert page.evaluate('films.length') == 0
    page.evaluate("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))")
    page.wait_for_function('films.length>=1 && (' + SLIDE + ')')
    assert page.evaluate('films.at(-1)') == frames[-1]
    if role == 'phone':
        page.locator('#exposeLayer').click()
        page.wait_for_function("""document.querySelector('#matter canvas').dataset.phase==='capture'
                                   && !document.querySelector('#exposeLayer').disabled""")
        assert max(page.evaluate('films.at(-1)')) == 1920
        assert 'Saved' in page.locator('.scopeToast').text_content()
    assert not errors, errors
    print(role, 'motion and settled sizes', frames, 'new traces on refocus', passes, flush=True)
    page.close()


if __name__ == '__main__':
    root = Path(sys.argv[1] if len(sys.argv) > 1 else 'dist').resolve()
    handler = functools.partial(Quiet, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
            args=['--disable-dev-shm-usage', '--disable-gpu', '--disable-software-rasterizer',
                  '--disable-webgpu', '--disable-webgl'])
        origin = f'http://127.0.0.1:{server.server_port}/'
        check(browser, origin, 'phone', 390, 844, 3, 960)
        check(browser, origin, 'tablet', 820, 1180, 2, 1280)
        check(browser, origin, 'fallback', 390, 844, 1, 844)
        browser.close()
        server.shutdown()
