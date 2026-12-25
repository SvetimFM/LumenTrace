"""Verify the actual orbital district worker, chart switching and the handoff."""
import functools
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
import sys
import threading
import time
from playwright.sync_api import expect, sync_playwright
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.
from convergence import Quiet

def check(page, origin):
    failures = []
    ui = page.locator
    page.set_default_timeout(60000)
    page.on('pageerror', lambda err: failures.append(str(err)))
    page.on('response', lambda r: failures.append(r.url) if r.status >= 400 else None)
    page.on('console', lambda msg: print(msg.text[:220],flush=True) if msg.type in ('error','warning') else None)
    page.goto(origin+'?continuum=1&flyover=seattle&altitude=420&heading=32')
    def settled(name):
        t=time.monotonic()
        expect(ui('.efZone')).to_have_text('City map',timeout=30000)
        expect(ui('.efFilm')).to_contain_text('District',timeout=60000)
        draft=time.monotonic()-t
        expect(ui('.efFilm')).to_contain_text('2 spp',timeout=120000)
        print(name,'first and settled seconds',round(draft,2),round(time.monotonic()-t,2),flush=True)
        assert ui('.efNegative').evaluate('(c)=>c.width*c.height <= 420000 && c.width>300')
        if out:=os.getenv('PREVIEWS'):
            page.screenshot(path=str(Path(out)/('flight-'+name+'.jpg')),quality=94)
    settled('Seattle')
    expect(ui('.efLevel output')).to_contain_text('420 m')
    ui('.efPlaces').click()
    ui('.efCities [data-city="paris"]').click()
    expect(ui('.efPlace h1')).to_have_text('Paris')
    settled('Paris')
    page.keyboard.down('q')
    try:
        ui('#earthFlight').wait_for(state='detached')
    finally:
        page.keyboard.up('q')
    expect(ui('#worldName')).to_contain_text('Étoile')
    expect(ui('#globe span')).to_contain_text('32°')
    assert not failures, failures
    print('Flyover link, district replacement, exposure and descent passed.')

if __name__=='__main__':
    root=Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
    handler=functools.partial(Quiet,directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server,sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
            args=['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--disable-webgpu'])
        check(browser.new_page(viewport=dict(width=1040,height=730)),f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
