"""Offline offscreen production film, using the real orbital WASM worker."""
import functools
from http.server import ThreadingHTTPServer
from pathlib import Path
import os
import re
import sys
import threading
from playwright.sync_api import sync_playwright, expect
from convergence import Quiet


CHECK = r"""
async revision => {
 const [{earthOpening},{attach,street}]=await Promise.all(
   ['earth-zoom','streets'].map(k=>import('./'+k+'.js'+revision)))
 const check=(x,why)=>{if(!x)throw Error(why)}
 const width=160,height=90,map=await (await fetch('./locations/seattle.json')).json()
 attach('seattle',map)
 const base=street('seattle','Seattle')
 base.target=[-160,1.62,-214]
 const before=JSON.stringify(base)
 function take(signal){return earthOpening(base,{width,height,map,signal})}
 const track=take(),frames=[]
 for(const t of [0,.64,.95,1,.95,.64,0]){
   const img=await track.render(t)
   check(img.width===width&&img.height===height,'wrong film size')
   const {data}=img.getContext('2d').getImageData(0,0,width,height)
   const red=data.filter((v,i)=>i%4===0)
   check(Math.max(...red)-Math.min(...red)>20,'empty frame at '+t)
   frames.push(img.toDataURL())
 }
 track.dispose()
 check(new Set(frames).size===4,'a reverse pass changed its image')
 for(let i=0;i<3;i++)check(frames[i]===frames[6-i],'off-axis frame mismatch')
 const controller=new AbortController()
 const interrupted=take(controller.signal)
 const pending=interrupted.render(1)
 controller.abort()
 try{await pending;throw Error('abort ignored')}catch(e){check(e.name==='AbortError',e.message)}
 interrupted.dispose()
 check(before===JSON.stringify(base),'live camera changed')
}
"""


def gestures(page, origin):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(25000)
    page.goto(origin+'?continuum=1&flyover=seattle&altitude=360')
    ui = page.locator
    ui('.efPhoto:enabled').wait_for()
    cdp = page.context.new_cdp_session(page)
    def pinch(start, end):
        for event, span in [('touchStart',start),('touchMove',end),('touchEnd',0)]:
            pts = [{'x':195+dx, 'y':300, 'id':i} for i,dx in enumerate((-span,span))] if span else []
            cdp.send('Input.dispatchTouchEvent', {'type':event, 'touchPoints':pts})
    pinch(40, 84)
    ui('#earthFlight').wait_for(state='detached')
    alt = ui('#globe span')
    expect(alt).to_contain_text('350 m')
    pinch(40, 84)
    page.wait_for_function("parseFloat(document.querySelector('#globe span').textContent.split('·')[1]) < 340")
    for i in range(12):
        if '1.6 m' in alt.inner_text():
            break
        pinch(40, 84)
    expect(alt).to_contain_text('1.6 m')
    # At the wide end a two-finger pullback climbs smoothly even below 8 m.
    page.wait_for_timeout(350)  # Clear the landing input guard.
    page.mouse.move(195,300)
    for i in range(15):
        if ui('[data-key=lens] b').inner_text()=='6 mm':
            break
        page.mouse.wheel(0,120)
    expect(ui('[data-key=lens] b')).to_have_text('6 mm')
    pinch(84,40)
    page.wait_for_function("parseFloat(document.querySelector('#globe span').textContent.split('·')[1]) > 2")
    for i in range(19):
        if ui('#earthFlight').count():
            break
        page.mouse.wheel(0,120)
    ui('.efPhoto:enabled').wait_for()
    expect(ui('.efCoords')).to_contain_text('47.60778')
    expect(ui('.efCoords')).to_contain_text('122.34273')
    assert not errors, errors
    print('Touch descent through the district, 6 mm takeoff and unmodified wheel return passed.')


if __name__=='__main__':
    root = Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
    handler = functools.partial(Quiet, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
            args=['--disable-dev-shm-usage','--disable-webgpu'])
        page = browser.new_page()
        issues = []
        page.on('pageerror', lambda e: issues.append(str(e)))
        page.on('console', lambda m: issues.append(m.text) if m.type in ('error','warning') and not m.text.startswith('Canvas2D') else None)
        page.route('https://**/*', lambda route: route.abort())
        page.goto(f'http://127.0.0.1:{server.server_port}/credits.txt')
        revision = re.search(r'camera\.js(\?v=[0-9a-f]+)', (root / 'index.html').read_text())
        page.evaluate(CHECK, revision[1] if revision else '')
        assert not issues, issues
        print('Offline Earth frames retraced in reverse, cancelled and left the source camera intact.')
        page.close()
        gestures(browser.new_page(viewport={'width':390,'height':800},has_touch=True),
                 f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
