"""Run against dist or a staged build with Playwright and Chromium."""
import functools
from http.server import ThreadingHTTPServer
from pathlib import Path
import os
import sys
import threading
from playwright.sync_api import sync_playwright, expect
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.
from convergence import Quiet


def check(page, origin):
    issues = []
    page.on('pageerror', lambda e: issues.append(str(e)))
    page.on('console', lambda m: print(m.text[:220], flush=True) if m.type in ('error', 'warning') else None)
    page.set_default_timeout(45000)
    page.add_init_script("Object.defineProperty(navigator,'onLine',{value:false})")
    page.route('https://**/*', lambda route: route.abort())
    ui = page.locator
    page.goto(origin+'?continuum=1')
    ui('.efPhoto:enabled').wait_for()
    ui('[data-zoom=".82"]').click()
    expect(ui('.efZone')).to_have_text('City map',timeout=20000)
    page.mouse.move(500,300)
    page.mouse.wheel(0,-120)
    ui('#earthFlight').wait_for(state='detached')
    alt = ui('#globe span')
    expect(alt).to_contain_text('350 m')
    heading = alt.inner_text().split('·')[0]
    print('At district',alt.inner_text(),flush=True)
    page.mouse.wheel(0,-145)
    page.wait_for_function("parseFloat(document.querySelector('#globe span').textContent.split('·')[1]) < 340")
    print('At roofs',alt.inner_text(),flush=True)
    page.keyboard.down('Shift')
    page.keyboard.down('e')
    try:
        ui('.efPhoto:enabled').wait_for()
        page.wait_for_function("document.querySelector('.efLevel output').textContent.includes('km')")
    finally:
        page.keyboard.up('e')
        page.keyboard.up('Shift')
    print('Back above district',ui('.efLevel output').inner_text(),flush=True)
    coords = ui('.efCoords').inner_text()
    assert '47.60778' in coords and '122.34273' in coords,coords
    page.keyboard.down('Shift')
    page.keyboard.down('q')
    try:
        ui('#earthFlight').wait_for(state='detached')
        page.wait_for_function("parseFloat(document.querySelector('#globe span').textContent.split('·')[1]) < 1.8",timeout=30000)
    finally:
        page.keyboard.up('q')
        page.keyboard.up('Shift')
    print('At ground',alt.inner_text(),flush=True)
    assert alt.inner_text().startswith(heading)
    expect(ui('#worldName')).to_contain_text('Seattle')
    assert not issues, issues
    print('Continuous wheel, E and Q, geographic and bearing round trip passed.')


if __name__=='__main__':
    root = Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
    handler = functools.partial(Quiet, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
            args=['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--disable-webgpu'])
        check(browser.new_page(viewport=dict(width=1140,height=780)),f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
