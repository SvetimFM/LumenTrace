"""Run CHROMIUM=/path/to/chromium python tests/micro-device.py [dist-or-staged-site]."""
import functools
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
import re
import sys
import threading

from playwright.sync_api import sync_playwright
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.
from unified import Quiet, SLIDE, probe


SETUP = """
Object.defineProperty(navigator, 'gpu', {value:undefined})
Object.defineProperty(navigator, 'hardwareConcurrency', {value:6,configurable:true})
Object.defineProperty(navigator, 'deviceMemory', {value:4})
localStorage.lumenEngine=JSON.stringify({backend:'cpu',side:1280,n:4,still:4,fps:60,detail:'detail',bounces:6})
window.films=[]
const put=CanvasRenderingContext2D.prototype.putImageData
CanvasRenderingContext2D.prototype.putImageData=function(image,...args){
  put.call(this,image,...args)
  if(this.canvas.id==='screen')films.push([image.width,image.height])
}
window.focusAt=offset=>{
  const input=document.querySelector('.scopeBench input')
  input.value=offset
  input.dispatchEvent(new Event('input'))
}
"""
SINGLE_LANE = """
Object.defineProperty(navigator,'hardwareConcurrency',{value:2,configurable:true})
"""


def check(browser, origin, role, width, height, scale, side):
    page = browser.new_page(viewport=dict(width=width, height=height),
                            device_scale_factor=scale, has_touch=True, is_mobile=True)
    page.set_default_timeout(120000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script(SETUP + (SINGLE_LANE if role == 'fallback' else ''))
    page.route(re.compile(r'/trace-worker\.js(\?|$)'), probe)
    page.goto(origin + '?slide=8')
    page.locator('#matter .scopeField').wait_for()
    assert page.locator('#matter canvas').count()==0
    page.wait_for_function(SLIDE)

    def read_passes():
        return [t for worker in page.workers for t in worker.evaluate('globalThis.traces?.splice(0)||[]')]

    initial = read_passes()
    assert any(t[0] == 'render' and t[1] == 3 for t in initial), initial
    if role == 'fallback':
        assert len([w for w in page.workers if 'trace-worker' in w.url]) == 1
    dims = page.evaluate('films.at(-1)')
    assert dims[0] * dims[1] <= side + max(dims)*2, dims
    page.evaluate('films.length=0;focusAt(17)')
    page.wait_for_function('films.length>=1 && (' + SLIDE + ')')
    frames = page.evaluate('films')
    assert frames[-1] == dims, frames
    # An objective refocus reuses the settled radiance at full resolution.
    passes = read_passes()
    assert not passes, passes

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
        page.wait_for_function("""!document.querySelector('#exposeLayer').disabled &&
             document.querySelector('.scopeToast').textContent.includes('Saved')""")
        # A draft comes first, then the picture from before the exposure.
        page.wait_for_function('([w,h])=>films.at(-1)[0]===w&&films.at(-1)[1]===h', arg=dims)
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
        check(browser, origin, 'phone', 390, 844, 3, 420000)
        check(browser, origin, 'tablet', 820, 1180, 2, 640000)
        check(browser, origin, 'fallback', 390, 844, 1, 320000)
        browser.close()
        server.shutdown()
