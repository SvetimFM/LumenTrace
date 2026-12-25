"""Save a private orbital view, reload, reopen and expose the exact same frame."""
import functools
from http.server import ThreadingHTTPServer
from io import BytesIO
import os
from pathlib import Path
import sys
import threading

from PIL import Image
from playwright.sync_api import expect, sync_playwright
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.

from convergence import Quiet


def check(page, origin):
    issues = []
    page.on('pageerror', lambda e: issues.append(str(e)))
    page.on('console', lambda c: print(c.text[:220],flush=True) if c.type == 'error' else None)
    full = os.environ.get('LUMEN_FULL_CAPTURE') == '1'
    page.add_init_script(f"Object.defineProperty(navigator,'deviceMemory',{{value:{8 if full else 2}}})")
    if full:
        page.add_init_script("Object.defineProperty(navigator,'hardwareConcurrency',{value:8})")
    page.on('response', lambda r: issues.append(r.url) if r.status >= 400 else None)
    page.set_default_timeout(60000)
    ui = page.locator

    def download(selector):
        print('Downloading',selector,flush=True)
        with page.expect_download(timeout=180000) as event:
            ui(selector).click()
        return event.value.path().read_bytes()

    def pose():
        return tuple(ui(s).inner_text() for s in ('.efCoords', '.efLevel output', '.efMeta'))

    def expose():
        ui('.efNegative').wait_for()
        jpeg = download('.efPhoto')
        raw = download('.efDNG')
        assert jpeg[:2] == b'\xff\xd8' and raw[:4] == b'II*\0'
        with Image.open(BytesIO(jpeg)) as image:
            print('Photo size', image.size, flush=True)
            # The whole 3:2 sensor, at the size the processor takes for a survey.
            assert image.size == (1050, 700)
            image.verify()
        expect(ui('.efReview')).to_have_text('Gallery ↗', timeout=15000)
        return jpeg, raw

    page.goto(origin + '?continuum=1')
    ui('.efPhoto:enabled').wait_for()
    ui('.efPlaces').click()
    ui('[aria-label=Latitude]').fill('44.53219')
    ui('[aria-label=Longitude]').fill('-107.23865')
    ui('#efPicker form button').click()
    ui('[data-zoom="0"]').click()
    page.keyboard.press('ArrowRight')
    page.keyboard.press('ArrowDown')
    expected = pose()
    print('Orbit before capture', expected,flush=True)
    assert '44.53219' in expected[0]
    first = expose()
    print('Direct capture', expected, tuple(map(len, first)), flush=True)
    ui('.efReview').click()
    expect(ui('#earthFlight')).to_have_count(0)
    expect(ui('#dialog .dialogTitle')).to_contain_text('Earth')
    assert download('#downloadDNG') == first[1]
    assert download('#dialog a[download]') == first[0]
    ui('#close').click()

    page.goto(origin + '?continuum=1&cafe=window')
    ui('#load').wait_for(state='hidden')
    expect(ui('#gallery b')).to_have_text('1', timeout=15000)
    ui('#gallery').click()
    expect(ui('[data-shot]')).to_have_count(1)
    ui('[data-shot="0"]').click()
    assert download('#downloadDNG') == first[1]
    assert download('#dialog a[download]') == first[0]
    ui('#reopen').click()
    ui('.efPhoto:enabled').wait_for()
    assert pose() == expected
    assert '44.53219' not in page.url and '107.23865' not in page.url
    second = expose()
    assert first[0] == second[0], 'The same camera gave a different JPEG after re-entry'
    assert first[1] == second[1], 'The same camera gave a different negative after re-entry'
    ui('.efClose').click()
    ui('#gallery').click()
    expect(ui('[data-shot]')).to_have_count(2)
    ui('[data-shot="1"]').click()
    ui('#removeShot').click()
    ui('#removeShot').click()
    expect(ui('[data-shot]')).to_have_count(1)
    assert not issues, issues
    print('Orbital Gallery saved, restored identical JPEG and DNG bytes, and deleted one frame.')


if __name__ == '__main__':
    root = Path(sys.argv[1] if len(sys.argv) > 1 else 'dist').resolve()
    handler = functools.partial(Quiet, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(
            executable_path=os.environ.get('CHROMIUM'),
            args=['--disable-dev-shm-usage', '--disable-webgl', '--disable-webgpu'])
        check(browser.new_page(viewport=dict(width=1240, height=610)), f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
