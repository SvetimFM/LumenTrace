"""Check finite microscope descent on actual worker films.

Run CHROMIUM=/path/to/chromium python tests/depth-browser.py [staged-directory].
Set PREVIEWS to a directory to keep screenshots of each stop.
"""
import functools
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
import sys
import threading
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.
from convergence import Quiet

LEVELS = ('slide', 'micro', 'nano', 'molecule', 'atom', 'nucleus', 'proton', 'quarks', 'limit')
# What forms the picture at each stop. The stops are the landmarks of
# matter-depth.js, so this also holds the hand-overs to their widths.
PROBES = {'slide': 'light', 'micro': 'electron microscope', 'nano': 'electron microscope',
          'molecule': 'electron microscope', 'atom': 'scattering', 'nucleus': 'scattering',
          'proton': 'scattering', 'quarks': 'scattering', 'limit': 'scattering'}
# A label can change before its film arrives. Observe presentations so an
# already-settled frame cannot pass for the next view.
INIT = """
Object.defineProperty(navigator, 'clipboard', {value:{
    writeText:async text=>window.slideURL=text
}})
localStorage.lumenEngine=JSON.stringify({backend:'cpu',side:1280,n:4,still:4,fps:60,detail:'fast'})
window.films=0
const put=CanvasRenderingContext2D.prototype.putImageData
CanvasRenderingContext2D.prototype.putImageData=function(...args){
  put.apply(this,args)
  if(this.canvas.matches('#screen'))window.films++
}
"""
SETTLED = """([level,before])=>{
  const scope=document.querySelector('#matter')
  return scope?.dataset.level===level && window.films>before &&
    scope.querySelector('.scopeField').dataset.phase==='settled'
}"""
PRINT = """c=>{
  const {width:w,height:h}=c, rgb=c.getContext('2d').getImageData(0,0,w,h).data
  let h32=1,lo=255,hi=0
  for(let i=0;i<rgb.length;i+=4*Math.max(1,Math.floor(w*h/4096))){
    const l=(rgb[i]+2*rgb[i+1]+rgb[i+2])/4
    lo=Math.min(lo,l); hi=Math.max(hi,l)
    h32=Math.imul(h32^((rgb[i]<<16)|(rgb[i+1]<<8)|rgb[i+2]),16777619)
  }
  return [h32,hi-lo]
}"""
OCCLUDED = """elements=>elements.filter(el=>{
   const r=el.getBoundingClientRect()
   return r.top<0||r.left<0||r.right>innerWidth||r.bottom>innerHeight||
     !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
}).map(el=>el.outerHTML.slice(0,120))"""


def check(browser, origin, width, height):
    mobile = width < 600
    page = browser.new_page(viewport={'width': width, 'height': height},
                            has_touch=mobile, is_mobile=mobile, reduced_motion='reduce')
    page.set_default_timeout(90000)
    problems = []
    page.on('pageerror', lambda e: problems.append(str(e)))
    page.on('response', lambda r: problems.append(r.url) if r.status >= 400 else None)
    page.add_init_script(INIT)
    ui = page.locator
    canvas = ui('#screen')
    plus = ui('#matter [aria-label="Zoom in"]')

    def settled(level, before=0):
        page.wait_for_function(SETTLED, arg=[level, before])
        code, spread = canvas.evaluate(PRINT)
        assert spread > 8, (width, level, 'blank image', spread)
        assert not problems, problems
        return code

    def frame(level):
        assert ui('.depthRail button[data-level]').count() == len(LEVELS)
        assert ui('.depthRail button[aria-pressed="true"]').get_attribute('data-level') == level
        # The probe is the default, and names itself at every stop.
        expect(ui('.scopeCaption small')).not_to_contain_text('Illustrative model')
        line = ui('#matter .probeLine').inner_text()
        assert PROBES[level] in line.lower() and 'resolves' in line, (level, line)
        assert ui('#matter .probeModel').is_visible() == (level != 'slide'), level
        blocked = ui('#matter button:visible, #matter input:visible, '
                     '#matter select:visible').evaluate_all(OCCLUDED)
        assert not blocked, (width, level, blocked)
        if directory := os.getenv('PREVIEWS'):
            page.screenshot(path=str(Path(directory) / f'depth-{width}-{level}.jpg'), quality=92)

    def share():
        page.evaluate('window.slideURL=null')
        ui('.scopeShare').click()
        page.wait_for_function('!!window.slideURL')
        url = page.evaluate('window.slideURL')
        assert urlsplit(url).fragment.startswith('scope=')
        return url

    def choose(level):
        button = ui(f'.depthRail button[data-level="{level}"]')
        before = page.evaluate('window.films')
        button.tap() if mobile else button.click()
        return settled(level, before)

    if mobile:
        leaf = origin+'drop.html?slide=6&seed=8322'
        if width == 390:
            page.goto(leaf)
            settled('slide')
            frame('slide')
        page.goto(leaf+'&scale=atom')
        first = settled('atom')
        frame('atom')
        link = share()
        query = parse_qs(urlsplit(link).query)
        assert query['seed'] == ['8322'] and query['slide'] == ['6']
        page.goto(link)
        assert settled('atom') == first
        # Check touch input on the image, away from the controls. The text
        # of the readout lies over it and lets the pinch through.
        row = ui('.depthReadout').bounding_box()
        session = page.context.new_cdp_session(page)
        old = ui('.scopeValue').inner_text()
        before = page.evaluate('window.films')
        for event, span in [('touchStart', 44), ('touchMove', 60), ('touchEnd', 0)]:
            points = [{'x':width/2+dx, 'y':row['y']+row['height']/2, 'id':i}
                      for i, dx in enumerate((-span,span))] if span else []
            session.send('Input.dispatchTouchEvent', {'type':event, 'touchPoints':points})
        expect(ui('.scopeValue')).not_to_have_text(old)
        assert settled('atom', before) != first
        choose('limit')
        expect(plus).to_be_disabled()
        expect(ui('.depthReadout span')).to_contain_text('0.5 am')
        frame('limit')
        choose('slide')
        expect(plus).to_be_enabled()
        frame('slide')
    else:
        page.goto(origin+'?field=alpine&spot=grove&seed=8322')
        ui('#surfaceTool').wait_for()
        ui('#load').wait_for(state='hidden')
        rect = ui('#screen').bounding_box()
        # The same trunk as a fraction of the sensor. A wide window used to
        # show 64 % of its height.
        page.mouse.dblclick(rect['x']+rect['width']*.463, rect['y']+rect['height']*.487, delay=40)
        expect(ui('#surfaceWidth')).to_contain_text('Bark', timeout=30000)
        identity = ui('#surfaceWidth').get_attribute('title').split(' · ')[-1]
        for _ in range(18):
            ui('#surfaceMicro').click()
        expect(ui('#matter')).to_have_count(0)
        expect(ui('#surfaceWidth')).to_contain_text('0.5 am')
        assert ui('#surfaceWidth').get_attribute('title').endswith(identity)
        ui('#surfaceBack').click()
        expect(ui('#surfaceWidth')).to_be_hidden()
        # Historical slide links still open all nine calibrated landmarks.
        page.goto(origin+'?slide=0&seed=8322')
        prints = {'slide': settled('slide')}
        frame('slide')
        for level in LEVELS[1:]:
            prints[level] = choose(level)
            frame(level)
        assert len(set(prints.values())) == len(LEVELS), prints
        expect(plus).to_be_disabled()
        saved = share()
        depth = parse_qs(urlsplit(saved).query)['depth'][0].split(',')
        assert float(depth[1]) == 5e-10, depth
        # The last view must stay bounded, then reverse through the same stack.
        page.mouse.move(width/2, height/2)
        page.mouse.wheel(0, -800)
        page.mouse.wheel(0, 800)
        expect(plus).to_be_enabled()
        ui('.scopeField').focus()
        page.keyboard.press('End')
        expect(plus).to_be_disabled()
        assert share() == saved
        ui('#exposeLayer').click()
        page.wait_for_function("""!document.querySelector('#exposeLayer').disabled && document.querySelector('.scopeToast').textContent.includes('Saved')""")
        expect(ui('.scopeToast')).to_contain_text('Saved')
        assert canvas.evaluate('c=>c.id') == 'screen'
        ui('#exitLayer').click()
        # Refresh to force IndexedDB to restore the actual saved record.
        page.reload()
        ui('#load').wait_for(state='hidden')
        expect(ui('#gallery b')).to_have_text('1', timeout=30000)
        ui('#gallery').click()
        ui('[data-shot="0"]').click()
        ui('#reopen').click()
        assert settled('limit') == prints['limit']
        assert share() == saved
        # Follow a link containing the actual tree's seed and specimen address.
        page.goto(saved)
        assert settled('limit') == prints['limit']
        assert share() == saved
        choose('nucleus')
        assert choose('atom') == prints['atom']
        # One switch exchanges the probe for the coloured drawing and back.
        # The drawing names itself on the screen, and the link keeps it.
        before = page.evaluate('window.films')
        ui('#matter .probeModel').click()
        drawn = settled('atom', before)
        assert drawn != prints['atom']
        expect(ui('.scopeCaption small')).to_contain_text('Illustrative model')
        expect(ui('#matter .probeLine')).to_contain_text('No radiation forms this picture')
        assert parse_qs(urlsplit(share()).query)['view'] == ['model']
        before = page.evaluate('window.films')
        ui('#matter .probeModel').click()
        assert settled('atom', before) == prints['atom']
        assert 'view' not in parse_qs(urlsplit(share()).query)
        # Continuous zoom must traverse the models even if the rail is never used.
        ui('.scopeField').focus()
        page.keyboard.press('Home')
        expect(ui('#matter')).to_have_attribute('data-level', 'slide')
        before = page.evaluate('window.films')
        visited = ['slide']
        for _ in range(65):
            page.keyboard.press('=')
            level = ui('#matter').get_attribute('data-level')
            if level != visited[-1]:
                visited.append(level)
            if plus.is_disabled():
                break
        assert tuple(visited) == LEVELS, visited
        expect(plus).to_be_disabled()
        settled('limit', before)
    ui('#exitLayer').click()
    expect(ui('#matter')).to_have_count(0)
    assert not problems, problems
    page.close()
    print(width, 'touch and linked scale' if mobile else 'tree, nine films, stop, return, model switch, Gallery and share', 'passed', flush=True)


if __name__ == '__main__':
    root = Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
    handler = functools.partial(Quiet, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),
            args=['--disable-dev-shm-usage','--disable-webgpu'])
        for size in [(1110,732),(390,844),(320,740)]:
            check(browser,f'http://127.0.0.1:{server.server_port}/',*size)
        browser.close()
        server.shutdown()
