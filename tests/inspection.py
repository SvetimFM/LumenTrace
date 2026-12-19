"""Exercise real worker picks, camera transitions and the touch layout."""
import functools
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
import sys
import threading
from playwright.sync_api import sync_playwright, expect
from convergence import Quiet


def check(browser, url, width):
    page = browser.new_page(viewport={'width': width, 'height': 750}, has_touch=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(30000)
    page.goto(url + '?field=alpine&seed=8322')
    ui = page.locator
    ui('#surfaceTool').wait_for()
    ui('#load').wait_for(state='hidden')
    rect = ui('#screen').bounding_box()
    x, y = rect['x'] + rect['width']*.54, rect['y'] + rect['height']*.73
    label = ui('#surfaceWidth')
    original = ui('#params b').all_text_contents()
    if width > 700:
        page.mouse.dblclick(x, y, delay=40)
    else:
        ui('#surfaceTool').tap()
        page.touchscreen.tap(x, y)
    expect(label).to_contain_text('mm', timeout=20000)
    expect(ui('[data-key=stop] b')).to_have_text('Pinhole')
    for item in ['#surfaceLess', '#surfaceMore', '#surfaceDepth', '#surfaceMicro', '#surfaceBack']:
        assert ui(item).evaluate("""b=>{
           const r=b.getBoundingClientRect()
           return r.left>=0&&r.right<=innerWidth&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        }"""), (item, width)
    ui('#surfaceDepth').click()
    expect(ui('#surfaceDepth')).to_have_text('Lens DOF')
    expect(ui('[data-key=stop] b')).to_contain_text('4')
    ui('#surfaceDepth').click()
    before = label.inner_text()
    if width > 700:
        page.mouse.move(x, y)
        page.mouse.wheel(0, -110)
    else:
        cdp = page.context.new_cdp_session(page)
        def pinch(phase, span):
            points = [{'x': x+d, 'y': y, 'id': i} for i, d in enumerate((-span, span))] if span else []
            cdp.send('Input.dispatchTouchEvent', {'type':phase, 'touchPoints':points})
        pinch('touchStart', 35)
        pinch('touchMove', 55)
        pinch('touchEnd', 0)
    expect(label).not_to_have_text(before)
    after = label.inner_text()
    assert float(after.split()[-2]) < float(before.split()[-2]), (after, before)
    ui('#surfaceMicro').click()
    ui('#matter').wait_for()
    ui('#exitLayer').click()
    expect(label).to_have_text(after)
    page.keyboard.press('Escape')
    expect(label).to_be_hidden()
    assert original == ui('#params b').all_text_contents()
    if width > 700:
        page.wait_for_timeout(400)
        # Optical zoom keeps the selected point beneath the cursor.
        page.mouse.move(x, y)
        for _ in range(12):
            page.mouse.wheel(0, -120)
        expect(label).to_be_visible(timeout=15000)
        page.wait_for_timeout(300)
        ui('#surfaceMore').click()
        ui('#surfaceBack').click()
        expect(label).to_be_hidden()
        page.wait_for_timeout(400)
        page.mouse.dblclick(x, y)
        expect(label).to_be_visible()
        for _ in range(5):
            ui('#surfaceMore').click()
            if ui('#matter').count():
                break
        ui('#matter').wait_for()
        ui('#exitLayer').click()
        ui('#surfaceBack').click()
    assert not errors, errors
    print(width, before, '→', after, '→ slide and back')
    page.close()


if __name__ == '__main__':
    root = Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
    handler = functools.partial(Quiet, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0),handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
            args=['--disable-dev-shm-usage','--disable-webgpu'])
        for width in [1200,390,320]:
            check(browser, f'http://127.0.0.1:{server.server_port}/', width)
        browser.close()
        server.shutdown()
