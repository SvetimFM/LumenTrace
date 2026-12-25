"""Exercise the real liquid and camera controls, the WASM picker and a photo.

Set CHROMIUM to a system browser if needed. Run with an optional staged
site directory to test the versioned JS, worker and WASM imports together.
"""
from base64 import urlsafe_b64decode
from functools import partial
from http.server import ThreadingHTTPServer
import json
import os
from pathlib import Path
from struct import unpack_from
import sys
import threading
from playwright.sync_api import expect, sync_playwright
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.
from convergence import Quiet


def check_negative(raw):
    # A macro photograph has normal lens EXIF. Microscope exports omit it.
    assert raw.startswith(b'II*\x00')

    def tags(offset):
        count, = unpack_from('<H', raw, offset)
        return {tag: value for tag, _, _, value in (
            unpack_from('<HHII', raw, offset + 2 + i * 12) for i in range(count))}

    image = tags(unpack_from('<I', raw, 4)[0])
    assert image[279] == 2 * image[256] * image[257]
    assert image[273] + image[279] == len(raw)
    exif = tags(image[34665])
    assert raw[exif[42036]:].startswith(b'Ideal zoom\x00')
    for tag in (33434, 33437, 37386):
        value, scale = unpack_from('<II', raw, exif[tag])
        assert value > 0 and scale > 0


def exercise(browser, origin, mobile):
    width, height = (390, 844) if mobile else (1120, 760)
    page = browser.new_page(viewport=dict(width=width, height=height),
                            has_touch=mobile, is_mobile=mobile)
    page.set_default_timeout(45000)
    issues = []
    page.on('pageerror', lambda error: issues.append(str(error)))
    page.on('response', lambda r: issues.append(r.url) if r.status >= 400 else None)
    page.add_init_script("""if(location.protocol==='http:')localStorage.lumenEngine = JSON.stringify({
       backend:'cpu', still:4, detail:'fast', fps:60, side:0,
       n:4, bounces:10, spectral:1, raw:1
    })""")
    ui = page.locator

    def tap(selector):
        ui(selector).tap() if mobile else ui(selector).click()

    def setup():
        tap('#share')
        link = ui('#setupURL').input_value()
        assert '/rain-glass.html?' in link
        tap('#close')
        return link, json.loads(urlsafe_b64decode(link.split('#v=')[1] + '==='))[8]

    if mobile:
        page.goto(origin + 'rain-glass.html')
    else:
        page.goto(origin + 'glass.html')
        ui('#load').wait_for(state='hidden')
        tap('#world')
        tap('[data-shelf="3"]')
        tap('[data-destination="13"]')
    ui('#load').wait_for(state='hidden')
    expect(ui('[data-mode=Liquid]')).to_have_attribute('aria-pressed', 'true')
    assert ui('.chips').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    assert ui('#deck').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    expect(ui('#status span')).to_have_text('Ready', timeout=45000)
    # A centred drop has a shorter focus distance than a bare pane.
    tap('[data-key=sheet]')
    ui('input[aria-label="Wet film"]').press('Home')
    expect(ui('[data-key=sheet] b')).to_have_text('0%')
    tap('[data-key=density]')
    ui('input[aria-label="Rain"]').press('Home')
    expect(ui('[data-key=density] b')).to_have_text('Off')
    tap('[data-mode=Camera]')
    tap('#screen')
    expect(ui('[data-key=focus]')).to_have_attribute('aria-pressed', 'true')
    bare = float(ui('[data-key=focus] b').inner_text().split()[0])
    tap('[data-mode=Liquid]')
    tap('[data-key=dropRadius]')
    ui('input[aria-label="Drop size"]').press('End')
    expect(ui('[data-key=dropRadius] b')).to_have_text('3 mm')
    tap('#screen')
    expect(ui('#clearDabs')).to_be_visible()
    tap('#clearDabs')
    expect(ui('#clearDabs')).to_be_hidden()
    tap('#mobileUndo' if mobile else '#undoCam')
    expect(ui('#clearDabs')).to_be_visible()
    tap('[data-mode=Camera]')
    tap('#screen')
    expect(ui('[data-key=focus]')).to_have_attribute('aria-pressed', 'true')
    focus = ui('[data-key=focus] b').inner_text().split()
    assert focus[1] == 'mm' and 0.5 < bare - float(focus[0]) < 4, focus
    tap('[data-mode=Light]')
    expect(ui('[data-key=lightField] b')).to_have_text('Red Narrows')
    expect(ui('[data-key=samplePupil]')).to_have_count(0)
    tap('.chips button:has-text("Glass Quay")')
    expect(ui('[data-key=lightField] b')).to_have_text('Glass Quay')
    expect(ui('#status span')).to_have_text('Ready', timeout=45000)
    tap('.chips button:has-text("Sunrise")')
    tap('[data-key=samplePupil]')
    tap('.chips button:has-text("Sampled")')
    expect(ui('[data-key=samplePupil] b')).to_have_text('Sampled')
    tap('[data-mode=Liquid]')
    for name in ('Amber oil', 'Red wine', 'Glycerol'):
        tap(f'.chips button:has-text("{name}")')
        expect(ui('[data-key=fluid] b')).to_have_text(name)
    tap('#motion')
    expect(ui('[data-key=time] b')).not_to_have_text('0 s')
    page.keyboard.press('p')
    expect(ui('#motion')).to_have_text('Play')
    tap('[data-key=time]')
    ui('input[aria-label=Time]').press('Home')
    tap('[data-key=sheet]')
    ui('input[aria-label="Wet film"]').press('End')
    link, liquid = setup()
    assert liquid[0:2] == [1, 0] and liquid[4:6] == [1, 1] and liquid[7] == 0, liquid
    assert liquid[10] == 1
    assert len(liquid[8]) == 1 and liquid[8][0][2:] == [3, 0], liquid
    page.goto('about:blank')
    page.goto(link)
    ui('#load').wait_for(state='hidden')
    assert setup()[1] == liquid
    tap('#shoot')
    expect(ui('#gallery b')).to_have_text('1', timeout=90000)
    tap('#clearDabs')
    tap('#gallery')
    tap('[data-shot="0"]')
    expect(ui('#dialog .exif')).to_contain_text('WASM')
    with page.expect_download() as download:
        tap('#downloadDNG')
    check_negative(download.value.path().read_bytes())
    assert ui('#dialog .photo').evaluate('''async img=>{
        await img.decode()
        const c=document.createElement('canvas')
        c.width=c.height=32
        const ctx=c.getContext('2d')
        ctx.drawImage(img,0,0,32,32)
        const green=ctx.getImageData(0,0,32,32).data.filter((_,i)=>i%4===1)
        return img.naturalWidth>150 && img.naturalHeight>150 && Math.max(...green)-Math.min(...green)>30
    }''')
    tap('#reopen')
    expect(ui('#clearDabs')).to_be_visible()
    assert setup()[1] == liquid
    assert not issues, issues
    page.close()
    print(width, 'px · drops, autofocus, light, motion, share, spectral photo, gallery passed')


def mounted(browser, origin):
    # A photo and a link taken from a specific street keep its actual
    # composition, date and lighting. Return must restore the street itself.
    page = browser.new_page(viewport={'width': 980, 'height': 690})
    issues = []
    page.on('pageerror', lambda error: issues.append(str(error)))
    page.on('response', lambda r: issues.append(r.url) if r.status >= 400 else None)
    page.add_init_script("""if(location.protocol==='http:')localStorage.lumenEngine = JSON.stringify({
        backend:'cpu', still:2, detail:'fast', fps:60, side:0, n:4, bounces:10, spectral:1, raw:1
    })""")
    page.set_default_timeout(45000)
    ui = page.locator
    page.goto(origin + 'quay.html?seed=8322&date=2026-07-02&hour=16.75')
    ui('#load').wait_for(state='hidden')
    ui('#world').click()
    ui('[data-shelf="3"]').click()
    ui('[data-destination="13"]').click()
    ui('[data-mode=Light]').click()
    expect(ui('[data-key=lightField] b')).to_have_text('Glass Quay')
    ui('#share').click()
    link = ui('#setupURL').input_value()
    assert all(x in link for x in ['through=quay', 'siteSeed=8322', 'siteDate=2026-07-02', 'siteHour=16.75']), link
    ui('#close').click()
    page.keyboard.press('j')
    expect(ui('[data-mode=Street]')).to_be_visible()
    page.goto(link)
    ui('#load').wait_for(state='hidden')
    ui('[data-mode=Light]').click()
    expect(ui('[data-key=lightField] b')).to_have_text('Glass Quay')
    expect(ui('#status span')).to_have_text('Ready', timeout=45000)
    ui('#shoot').click()
    expect(ui('#gallery b')).to_have_text('1', timeout=120000)
    ui('#gallery').click()
    ui('[data-shot="0"]').click()
    with page.expect_download() as download:
        ui('#downloadDNG').click()
    check_negative(download.value.path().read_bytes())
    ui('#reopen').click()
    ui('[data-mode=Light]').click()
    expect(ui('[data-key=lightField] b')).to_have_text('Glass Quay')
    assert not issues, issues
    page.close()
    print('Mounted pane, Return, current location link, live spectral photo, DNG and Gallery passed')


if __name__ == '__main__':
    root = Path(sys.argv[1] if len(sys.argv) > 1 else 'dist').resolve()
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(root))) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
            args=['--disable-dev-shm-usage', '--disable-webgpu', '--disable-webgl'])
        for mobile in (True, False):
            exercise(browser, f'http://127.0.0.1:{server.server_port}/', mobile)
        mounted(browser, f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
