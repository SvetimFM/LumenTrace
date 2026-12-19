"""Follow a single camera gesture into matter and back to the Earth viewer."""
import os
import sys
from pathlib import Path
from http.server import ThreadingHTTPServer
from functools import partial
from threading import Thread

from playwright.sync_api import expect, sync_playwright
from convergence import Quiet


def journey(browser, url):
    page = browser.new_page(viewport=dict(width=1050, height=690))
    page.set_default_timeout(45000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    ui = page.locator
    page.goto(url + '?field=alpine&spot=grove&seed=8322')
    ui('#load').wait_for(state='hidden')
    frame = ui('#screen').bounding_box()
    page.mouse.move(frame['x']+.463*frame['width'], frame['y']+.48*frame['height'])
    label = ui('#surfaceWidth')
    for _ in range(64):
        if label.is_visible():
            break
        page.mouse.wheel(0, -120)
        page.wait_for_timeout(40)
    expect(label).to_contain_text('Bark', ignore_case=True)
    for _ in range(64):
        if ui('#matter').count():
            break
        page.mouse.wheel(0, -120)
        page.wait_for_timeout(35)
    scope = ui('#matter')
    scope.wait_for()
    ui('#scopeEntrance').wait_for(state='detached')
    expect(ui('#scopeLoop')).to_be_hidden()
    canvas = ui('#matter canvas').first
    canvas.hover(force=True)
    # Traces are asynchronous. Hit the upper limit with wheel events alone.
    for _ in range(64):
        if ui('#scopeLoop').is_visible():
            break
        page.mouse.wheel(0, -120)
    expect(ui('.depthReadout span')).to_contain_text('0.65 fm')
    expect(ui('#scopeLoop')).to_be_enabled(timeout=45000)
    page.mouse.wheel(0, -120)
    expect(ui('.depthReadout span')).to_contain_text('Limit')
    ui('#scopeLoop').click()
    scope.wait_for(state='detached')
    ui('#earthFlight .efPhoto:enabled').wait_for()
    expect(ui('#earthFlight canvas')).to_have_count(1, timeout=8000)
    ui('#earthFlight .efClose').click()
    expect(label).to_contain_text('Bark', ignore_case=True)
    ui('#surfaceBack').click()
    expect(label).to_be_hidden()
    assert not errors, errors
    page.close()
    print('Wheel from grove to quarks, physical limit, optional orbit and return passed')


if __name__ == '__main__':
    root = Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
    handler = partial(Quiet, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),
                                     args=['--disable-dev-shm-usage', '--disable-webgpu'])
        journey(browser, f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
