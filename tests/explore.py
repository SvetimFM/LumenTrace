"""Free exploration and a pin without a map provider, against a staged build."""
import functools
from http.server import ThreadingHTTPServer
from pathlib import Path
import os
import re
import sys
import threading
from playwright.sync_api import sync_playwright, expect
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.
from convergence import Quiet


def check(page, origin):
    issues = []
    page.on('pageerror', lambda exc: issues.append(str(exc)))
    page.on('console', lambda msg: print(msg.text[:300]) if msg.type == 'error' or 'Passage' in msg.text else None)
    page.set_default_timeout(45000)
    page.add_init_script("Object.defineProperty(navigator, 'onLine', {value:false})")
    page.route('https://**/*', lambda route: route.abort())
    ui = page.locator
    page.goto(origin+'?continuum=1')
    ui('.efPlaces').click()
    ui('.efCities [data-city=nyc]').click()
    ui('.efGo:enabled').click()
    ui('#earthFlight').wait_for(state='detached')
    expect(ui('#worldName')).to_contain_text('Times Square',timeout=20000)
    alt = ui('#globe span')
    def height():
        return float(re.search(r'([0-9.]+) m',alt.inner_text()).group(1))
    initial = height()
    page.keyboard.down('e')
    try:
        page.wait_for_function("h => parseFloat(document.querySelector('#globe span').textContent.split('·')[1]) > h + .2", arg=initial)
    finally:
        page.keyboard.up('e')
    print('NYC altitude',initial,'to',height(),flush=True)
    page.keyboard.press('Escape')
    page.keyboard.press('o')
    ui('.efPlaces').click()
    ui('#efPicker [aria-label=Latitude]').fill('46.127')
    ui('#efPicker [aria-label=Longitude]').fill('-121.234')
    ui('#efPicker form button[type=submit]').click()
    ui('.efGo:enabled').click()
    ui('#earthFlight').wait_for(state='detached')
    expect(ui('#worldName')).to_contain_text('Generated forest',timeout=20000)
    ui('#share').click()
    expect(ui('#dialog')).to_contain_text('custom map')
    assert not ui('#setupURL').count()
    assert '46.127' not in page.url and '121.234' not in page.url
    ui('#close').click()
    page.keyboard.press('j')
    expect(ui('#worldName')).to_contain_text('Times Square',timeout=20000)
    assert not issues, issues
    print('Free landing, keyboard flight, Earth return, offline pin, privacy and backtracking passed.')


if __name__ == '__main__':
    root = Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
    handler = functools.partial(Quiet, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
            args=['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--disable-webgpu'])
        check(browser.new_page(viewport=dict(width=1140,height=780)), f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
