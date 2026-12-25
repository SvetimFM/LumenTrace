"""Verify continuity through both workers. Local fixtures replace both tile providers."""
import functools
from http.server import ThreadingHTTPServer
import io
import os
from pathlib import Path
import sys
import threading

from PIL import Image
from playwright.sync_api import sync_playwright, expect
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.
from convergence import Quiet


def check(page, origin):
    errors, requests, pending = [], [], []
    image = io.BytesIO()
    Image.new('RGB', (256, 256), (128, 32, 0)).save(image, 'PNG')

    def tiles(route):
        url = route.request.url
        requests.append(url)
        headers = {'Access-Control-Allow-Origin': '*'}
        if url == 'https://tiles.openfreemap.org/planet':
            pending.append(route)  # Keep the first provider slow until a preview appears.
        elif url.startswith('https://tiles.openfreemap.org/test/'):
            # Empty but valid vector tile. The sparse coverage case is deliberate.
            route.fulfill(headers=headers, content_type='application/x-protobuf', body=b'')
        elif url.startswith('https://s3.amazonaws.com/elevation-tiles-prod/'):
            route.fulfill(headers=headers, content_type='image/png', body=image.getvalue())
        else:
            route.abort()

    page.route('https://**/*', tiles)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text[:200]) if 'unavailable' in m.text else None)
    page.set_default_timeout(30000)
    # Inspect the main thread before structured cloning to verify identity,
    # even when two generated maps would otherwise look exactly alike.
    page.add_init_script("""{
      const post=Worker.prototype.postMessage, maps=new WeakMap()
      let count=0
      const log=window.observed={jobs:[],charts:[],poses:[],meshes:[],order:[]}
      const id=g=>{if(!maps.has(g))maps.set(g,++count);return maps.get(g)}
      Worker.prototype.postMessage=function(m,...args){
        const {job,site,pose}=m
        if(job?.kind==='map'||job?.kind==='synthetic')log.order.push(job.kind)
        if(job?.kind==='map')log.jobs.push([job.lat,job.lon])
        if(job?.kind==='mesh'&&job.g.ground)log.meshes.push([id(job.g),job.scene.seed])
        if(site?.key==='terrain'){
          if(site.map){
            window.lastMap=site.map
            log.charts.push([id(site.map),site.world.seed,site.map.relief?.base,!!site.home])
          }
          log.poses.push([pose[20],pose[21]])
        }
        return post.call(this,m,...args)
      }
    }""")
    ui = page.locator
    page.goto(origin + '?continuum=1')
    ui('.efPhoto:enabled').wait_for()
    ui('.efPlaces').click()
    expect(ui('#efPicker')).to_contain_text('OpenFreeMap')
    ui('#efPicker [aria-label=Latitude]').fill('46.127')
    ui('#efPicker [aria-label=Longitude]').fill('-121.234')
    ui('#efPicker form button[type=submit]').click()
    expect(ui('.efHint')).to_contain_text('2 km')
    assert not requests, requests
    ui('[data-zoom=".82"]').click()
    page.wait_for_function('observed.charts.length > 0')
    ui('.efPhoto:enabled').wait_for()
    assert page.evaluate('observed.order') == ['map', 'synthetic']
    assert len(pending) == 1
    pending.pop().fulfill(headers={'Access-Control-Allow-Origin': '*'},
                          json={'tiles': ['https://tiles.openfreemap.org/test/{z}/{x}/{y}.pbf']})
    expect(ui('.efZone')).to_have_text('Local map', timeout=25000)
    expect(ui('.efFilm')).to_contain_text('District', timeout=45000)
    assert requests and all('46.127' not in url and '121.234' not in url for url in requests)
    before = page.evaluate("observed")
    map_id, seed, elevation, generated = before['charts'][-1]
    assert not generated and elevation == 32, before
    assert before['jobs'] == [[46.127, -121.234]], before
    assert before['charts'][0][3], 'the provisional chart should appear before tiles return'
    # A restored custom pin can reuse an in-memory tile. No map or preview
    # is requested from the worker, even with the browser still online.
    assert page.evaluate("""async () => {
      const revision=new URL(document.querySelector('script[src*="camera.js"]').src).search
      const {earthScene,orbitView}=await import('./earth-render.js'+revision)
      const {universe,pier}=await import('./continuum.js'+revision)
      const controller=new AbortController()
      let ready
      const first=new Promise(resolve=>ready=resolve)
      const engine=await earthScene({...universe(),...pier},controller.signal,ready)
      engine.prepare(orbitView({lat:46.127,lon:-121.234,progress:.82},1040,730))
      await first
      controller.abort()
      return engine.film().district.map===window.lastMap
    }""")
    assert page.evaluate('observed.order') == before['order']
    # Pan once, then descend and return from the same eye. No more network.
    page.evaluate("Object.defineProperty(navigator,'onLine',{value:false})")
    page.keyboard.press('ArrowRight')
    page.wait_for_function("Math.abs(observed.poses.at(-1)[0]) > .01")
    eye = page.evaluate("observed.poses.at(-1)")
    page.mouse.move(500, 300)
    page.mouse.wheel(0, -125)
    ui('#earthFlight').wait_for(state='detached')
    expect(ui('#worldName')).to_contain_text('Map pin')
    ui('#share').click()
    expect(ui('#dialog')).to_contain_text('custom map')
    assert not ui('#setupURL').count()
    assert '46.127' not in page.url and '121.234' not in page.url
    ui('#close').click()
    landed = page.evaluate("observed")
    assert [map_id, seed] in landed['meshes'], landed
    count = len(landed['charts'])
    page.keyboard.down('e')
    try:
        ui('#earthFlight').wait_for()
    finally:
        page.keyboard.up('e')
    page.wait_for_function('n => observed.charts.length > n', arg=count)
    after = page.evaluate("observed")
    assert after['charts'][-1] == before['charts'][-1], after
    assert after['jobs'] == before['jobs'], after
    assert all(abs(a-b)<1e-5 for a,b in zip(eye,after['poses'][-1])), (eye, after)
    assert not errors, errors
    print('Selected pin, tile disclosure, regional requests, measured map, offline handoff and optical-axis round trip passed.')


if __name__ == '__main__':
    root = Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
    handler = functools.partial(Quiet, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
            args=['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--disable-webgpu'])
        check(browser.new_page(viewport=dict(width=1040,height=730),service_workers='block'),
              f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
