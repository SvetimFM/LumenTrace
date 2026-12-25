"""Exercise the camera controls on CPU-only Chromium. Set CHROMIUM to its path."""
from base64 import urlsafe_b64decode
from functools import partial
from http.server import ThreadingHTTPServer
import json
import os
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.
from convergence import Quiet


def check(browser, url, width, height):
    page = browser.new_page(viewport=dict(width=width, height=height),
                            is_mobile=width < 600, has_touch=width < 600)
    page.set_default_timeout(25000)
    issues = []
    page.on('pageerror', lambda err: issues.append(str(err)))
    ui = page.locator

    def shot(name):
        if folder := os.getenv('PREVIEWS'):
            page.screenshot(path=f'{folder}/{name}-{width}.png')

    def coordinates():
        ui('[data-mode=Camera]').click()
        ui('#share').click()
        data = ui('#setupURL').input_value().split('#v=')[1]
        ui('#close').click()
        ui('[data-mode=Objects]').click()
        return json.loads(urlsafe_b64decode(data + '==='))[3][-1][:3]

    page.goto(url + 'quay.html')
    ui('#load').wait_for(state='hidden')
    expect(ui('#new')).to_be_visible()
    ui('[data-mode=Street]').click()
    ui('[data-key=forecast]').click()
    ui('#dial button:text-is("Snow")').click()
    expect(ui('[data-key=forecast] b')).to_have_text('Snow')
    ui('#motion').click()
    page.wait_for_timeout(450)
    ui('#motion').click()
    page.wait_for_timeout(400)
    shot('snow')
    ui('[data-mode=Objects]').click()
    ui('#addObject').click()
    ui('#placeProp').click()
    expect(ui('#axes g')).to_have_count(3)
    shot('handles')
    base = coordinates()
    for i, key in enumerate('xyz'):
        x, y, dx, dy = ui(f'#axes [data-axis={key}] circle').evaluate('''e=>{
          const b=e.getBoundingClientRect(),s=e.ownerSVGElement.lastChild.getBoundingClientRect()
          const dx=b.x+b.width/2-s.x-s.width/2,dy=b.y+b.height/2-s.y-s.height/2
          return [b.x+b.width/2,b.y+b.height/2,dx*.45,dy*.45]
        }''')
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x+dx, y+dy, steps=4)
        page.mouse.up()
        moved = coordinates()
        assert [j for j in range(3) if base[j] != moved[j]] == [i], (base, moved)
        page.keyboard.press('Control+z')
        assert coordinates() == base
    ui('[data-mode=Camera]').click()
    expect(ui('#axes')).to_be_hidden()
    page.evaluate("""()=>{
      window.framesSeen=[]
      const proto=CanvasRenderingContext2D.prototype,put=proto.putImageData
      proto.putImageData=function(...args){
        if(this.canvas.id==='screen')framesSeen.push(['film',performance.now()])
        return put.apply(this,args)
      }
      const cover=document.getElementById('load')
      new MutationObserver(()=>framesSeen.push([cover.hidden?'hide':'show',performance.now()]))
        .observe(cover,{attributes:true,attributeFilter:['hidden']})
    }""")
    ui('#new').click()
    page.wait_for_function("framesSeen.some(e=>e[0]==='hide')")
    events = page.evaluate('framesSeen')
    labels = [e[0] for e in events]
    start = labels.index('show')
    end = labels.index('hide')
    assert 'film' in labels[start:end] and 'field=quay' in page.url, (events, page.url)
    print(width, 'XYZ, undo, snow, shuffle and first frame passed in',
          round(events[end][1]-events[start][1]), 'ms for shuffle', flush=True)
    ui('#world').click()
    ui('[data-shelf="3"]').click()
    ui('[data-destination="0"]').click()
    ui('#load').wait_for(state='hidden')
    ui('[data-mode=Objects]').click()
    ui('#addObject').click()
    expect(ui('#axes g')).to_have_count(3)
    shot('studio')
    assert not issues, issues
    page.close()


if __name__ == '__main__':
    handler = partial(Quiet, directory=str(Path('dist').resolve()))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
                                     args=['--disable-dev-shm-usage', '--disable-webgpu'])
        for size in [(390, 844), (1140, 780)]:
            check(browser, f'http://127.0.0.1:{server.server_port}/', *size)
        browser.close()
        server.shutdown()
